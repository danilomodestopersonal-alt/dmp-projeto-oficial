import { studentPhotoKey } from "@/lib/students/photo-key";
import {lifecyclePreserved} from "@/lib/students/lifecycle";
import { isAuthorized } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { canonicalRoster } from "@/lib/students/revision";
import { validRoster } from "@/lib/students/validate.cjs";
import { pool } from "@/lib/db";
import {correctedSessionsPreserved} from "@/lib/calendar/corrected-session-guard";
import type {Student} from "@/types/models";

export const runtime = "nodejs";

const DATA_ID = "students";

function scheduleGuard(previous: Student[], next: Student[]) {
  const byId = new Map(next.map(s => [s.id,s]));
  const fields = (s: Student) => canonicalRoster([s.trainingSchedule,s.weeklyFrequency,s.schedule86]);
  let changed = previous.length !== next.length;
  for (const old of previous) {
    const incoming = byId.get(old.id);
    byId.delete(old.id);
    if (!incoming) {
      if (old.status === "ACTIVE" && old.schedule86?.slots?.length) return "linked";
      changed = true;
      continue;
    }
    const edited = fields(old) !== fields(incoming);
    if (edited && (old.schedule86 || incoming.schedule86)) return "linked";
    changed ||= edited || old.name !== incoming.name || old.status !== incoming.status;
  }
  if ([...byId.values()].some(s => s.schedule86)) return "linked";
  return changed ? "check" : "ok";
}

function getSessionIds(value: unknown): Set<string> {
  const ids = new Set<string>();

  if (!Array.isArray(value)) return ids;

  for (const student of value) {
    if (!student || typeof student !== "object") continue;

    const sessions = Array.isArray((student as { sessions?: unknown[] }).sessions)
      ? (student as { sessions: unknown[] }).sessions
      : [];

    for (const session of sessions) {
      if (!session || typeof session !== "object") continue;

      const id = (session as { id?: unknown }).id;

      if (typeof id === "string" && id) {
        ids.add(id);
      }
    }
  }

  return ids;
}

export async function GET(request: NextRequest) {
  if (!(await isAuthorized(request))) {
    return NextResponse.json(
      { message: "Sessão inválida. Entre novamente no DMP." },
      { status: 401 }
    );
  }
  try {
    const result = await pool.query(
      "SELECT payload, updated_at FROM dmp_data WHERE id = $1",
      [DATA_ID]
    );

    if (result.rows.length === 0) {
      return NextResponse.json({
        ok: true,
        data: null,
        updatedAt: null,
      });
    }

    return NextResponse.json({
      ok: true,
      data: result.rows[0].payload,
      updatedAt: result.rows[0].updated_at,
    });
  } catch (error) {
    console.error("Erro ao ler dados do DMP:", error);

    return NextResponse.json(
      { ok: false, error: "Erro ao ler dados." },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  if (!(await isAuthorized(request))) {
    return NextResponse.json(
      { message: "Sessão inválida. Entre novamente no DMP." },
      { status: 401 }
    );
  }
  const client = await pool.connect();

  try {
    const body = await request.json();

    if (!validRoster(body)) {
      return NextResponse.json(
        { ok: false, error: "Formato de dados inválido." },
        { status: 400 }
      );
    }

    const expected = request.headers.get("x-dmp-roster-revision");
    if (!expected || !/^[a-f0-9]{64}$/.test(expected)) {
      return NextResponse.json({ok:false,error:"Atualize o DMP antes de salvar."},{status:428});
    }
    await client.query("BEGIN");
    // Existing row locks coordinate with Watch/Widget; table lock also protects first insert.
    await client.query("LOCK TABLE dmp_data IN ROW EXCLUSIVE MODE");
    await client.query("SELECT pg_advisory_xact_lock(6502, 1)");

    const current = await client.query(
      "SELECT payload FROM dmp_data WHERE id = $1 FOR UPDATE",
      [DATA_ID]
    );

    const previous = current.rows[0]?.payload ?? null;
    const actual = createHash("sha256").update(canonicalRoster(previous)).digest("hex");
    if (expected !== actual) {
      // A lost HTTP response can be retried without rewriting an identical snapshot.
      if (canonicalRoster(previous) === canonicalRoster(body)) {
        await client.query("COMMIT");
        return NextResponse.json({ok:true,unchanged:true});
      }
      await client.query("ROLLBACK");
      return NextResponse.json({ok:false,error:"Os dados mudaram em outro dispositivo. Gravação bloqueada; confira antes de atualizar."},{status:409});
    }
    // The reviewed fee timeline is owned by the monthly editor. Saving a
    // note, photo or another field may not drop it or change its last rate.
    const oldById90=new Map<string,Student>((previous||[]).map((s:Student)=>[s.id,s]));
    const altered90=(body as Student[]).filter(s=>{
      const old=oldById90.get(s.id);
      return !!old&&(old.monthlyAmount!==s.monthlyAmount||old.financeDueDay!==s.financeDueDay||
        old.financialActive!==s.financialActive||old.startDate!==s.startDate);
    });
    if((body as Student[]).some(s=>{
      const old=oldById90.get(s.id);
      return canonicalRoster([s.monthlyRates90])!==canonicalRoster([old?.monthlyRates90])||
        (old?.monthlyRates90&&s.monthlyAmount!==old.monthlyAmount);
    })){
      await client.query("ROLLBACK");
      return NextResponse.json({ok:false,error:"Use Editar ao lado dos horários para mudar a mensalidade e o mês de início."},{status:409});
    }
    if(altered90.length){
      const op=(await client.query("SELECT payload FROM dmp_data WHERE id = $1",["dmp_schedule86_pending"])).rows[0]?.payload?.operationId;
      const pending=op&&(await client.query("SELECT payload FROM dmp_data WHERE id = $1",["dmp_schedule86:"+op])).rows[0]?.payload?.plan;
      if(pending?.feeRef90&&altered90.some(s=>s.id===pending.command.studentId)){
        await client.query("ROLLBACK");
        return NextResponse.json({ok:false,error:"Aguarde a confirmação da mensalidade deste aluno."},{status:409});
      }
    }
    // The schedule API reserves the roster under the same row lock before
    // touching Google. Other changes (e.g. attendance) can still be saved.
    const schedule = scheduleGuard(Array.isArray(previous) ? previous : [], body);
    if (schedule === "linked" || (schedule === "check" &&
        (await client.query("SELECT payload FROM dmp_data WHERE id = $1",["dmp_schedule86_pending"])).rows[0]?.payload?.operationId)) {
      await client.query("ROLLBACK");
      return NextResponse.json({ok:false,error:schedule === "linked"
        ? "Altere os horários vinculados pelo cadastro do aluno e confirme a prévia da agenda."
        : "Conclua a sincronização dos horários antes de alterar o cadastro."},{status:409});
    }
    if (current.rows.length > 0) {
      if (!lifecyclePreserved(current.rows[0].payload, body)) {
        await client.query("ROLLBACK");
        return NextResponse.json({ok:false,error:"A situação do aluno mudou. Atualize o cadastro e use Inativar aluno ou Reativar aluno no caderno."},{status:409});
      }
      if (!correctedSessionsPreserved(current.rows[0].payload, body)) {
        await client.query("ROLLBACK");
        return NextResponse.json({ok:false,error:"O histórico contém uma correção de presença mais recente. Atualize os dados antes de salvar."},{status:409});
      }
      const currentIds = getSessionIds(current.rows[0].payload);
      const incomingIds = getSessionIds(body);

      const missingIds = [...currentIds].filter(id => !incomingIds.has(id));

      const explicitSingleDelete =
        request.headers.get("x-dmp-session-delete") === "1" &&
        missingIds.length === 1;

      if (missingIds.length > 0 && !explicitSingleDelete) {
        await client.query("ROLLBACK");

        console.error(
          `DMP SAFETY: gravação bloqueada porque removeria ${missingIds.length} sessão(ões).`
        );

        return NextResponse.json(
          {
            ok: false,
            error:
              `Proteção do histórico acionada. ` +
              `Esta gravação tentaria remover ${missingIds.length} sessão(ões) já existentes.`,
          },
          { status: 409 }
        );
      }
    }

    // Only an actual roster deletion discards a portrait. Archiving keeps it.
    // The roster lock above serializes this with concurrent photo writes.
    if (Array.isArray(previous)) {
      const kept = new Set(body.map((s: {id:string}) => s.id));
      const removed = previous.filter(s => typeof s?.id === "string" && !kept.has(s.id));
      if (removed.length) {
        await client.query("DELETE FROM dmp_data WHERE id = ANY($1::text[])",
          [removed.map(s => studentPhotoKey(s.id))]);
      }
    }

    const result = await client.query(
      `
        INSERT INTO dmp_data (id, payload, updated_at)
        VALUES ($1, $2, NOW())
        ON CONFLICT (id)
        DO UPDATE SET
          payload = EXCLUDED.payload,
          updated_at = NOW()
        RETURNING updated_at
      `,
      [DATA_ID, JSON.stringify(body)]
    );

    await client.query("COMMIT");

    return NextResponse.json({
      ok: true,
      updatedAt: result.rows[0].updated_at,
    });
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch {}

    console.error("Erro ao salvar dados do DMP:", error);

    return NextResponse.json(
      { ok: false, error: "Erro ao salvar dados." },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}
