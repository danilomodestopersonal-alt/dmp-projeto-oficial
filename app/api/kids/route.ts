import {createKidsSeed} from "@/lib/kids/seed";
import { activeKidsSemester, kidsSemesterDay, protectKidsSemester, currentKidsOnly } from "@/lib/kids/semesters";
import { preserveExternalReplacements, ExternalReplacementError } from "@/lib/kids/external-replacement";
import {teachingMetadataPreserved} from "@/lib/kids/personal-teaching";
import { applyKidsClassChange } from "@/lib/kids/class-history";
import { reconcileChamadaReplacements } from "@/lib/kids/chamada-replacement";
import { settleAddedMakeups70 } from "@/lib/kids/automatic-attendance";
import { AbsenceError, reconcileAbsenceRights } from "@/lib/kids/individual-absence";
import { isAuthorized } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";
import { pool } from "@/lib/db";
import type { KidsData } from "@/types/kids";

export const runtime = "nodejs";
const DATA_ID = "kids_v1";
const VERSION_HEADER = "x-dmp-expected-updated-at";

function iso(value: unknown) {
  return value ? new Date(value instanceof Date ? value.getTime() : String(value)).toISOString() : null;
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

    const active=result.rows[0]?.payload ? activeKidsSemester(result.rows[0].payload) : null;
    const history=request.headers?.get?.("x-dmp-kids-history")==="1";
    return NextResponse.json({
      ok: true,
      data: active&&!history ? currentKidsOnly(active) : active,
      ...(!active && history ? {initialData:createKidsSeed()} : {}),
      updatedAt: iso(result.rows[0]?.updated_at),
    },{headers:{"Cache-Control":"private, no-store","Vary":"x-dmp-kids-history"}});
  } catch (error) {
    console.error("Erro ao ler Aulas Kids:", error);

    return NextResponse.json(
      {
        ok: false,
        data: null,
        error: "Erro ao ler Aulas Kids.",
      },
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
    let body = (await request.json()) as KidsData & {_classChange?:import("@/lib/kids/class-history").KidsClassChange};
    const classChange=body._classChange;delete body._classChange;

    if (
      !body ||
      body.version !== 1 ||
      !Array.isArray(body.classes) ||
      !Array.isArray(body.lessons)
    ) {
      return NextResponse.json(
        { ok: false, error: "Formato inválido." },
        { status: 400 }
      );
    }

    const expected = request.headers.get(VERSION_HEADER);

    await client.query("BEGIN");

    const current = await client.query(
      "SELECT payload, updated_at FROM dmp_data WHERE id = $1 FOR UPDATE",
      [DATA_ID]
    );

    const today=kidsSemesterDay();
    if (current.rows.length > 0) {
      current.rows[0].payload=activeKidsSemester(current.rows[0].payload,today);
      const currentUpdatedAt = iso(current.rows[0].updated_at);

      if (!expected || expected !== currentUpdatedAt) {
        await client.query("ROLLBACK");

        return NextResponse.json(
          {
            ok: false,
            conflict: true,
            error: "As Aulas Kids foram alteradas em outra aba ou dispositivo.",
            currentUpdatedAt,
          },
          { status: 409 }
        );
      }
      if(!teachingMetadataPreserved(current.rows[0].payload,body)){await client.query("ROLLBACK");return NextResponse.json({ok:false,error:"A substituição de professor mudou. Atualize Aulas Kids antes de salvar."},{status:409});}
    } else if (expected) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        {
          ok: false,
          conflict: true,
          error: "A versão carregada das Aulas Kids não corresponde ao banco.",
          currentUpdatedAt: null,
        },
        { status: 409 }
      );
    }

    if(classChange){
      if(!current.rows.length) throw new AbsenceError("CLASS_BASE","Carregue o cadastro antes de editar a turma.");
      body=applyKidsClassChange({...body,classes:current.rows[0].payload.classes},classChange,today);
    }
    body=protectKidsSemester(current.rows[0]?.payload||null,body,today);
    if (!current.rows.length) delete body.automaticAttendanceAudit;
    if (current.rows.length) {
      // Automatic audit is also server-owned; old clients cannot erase or forge it.
      if(current.rows[0].payload.automaticAttendanceAudit)body.automaticAttendanceAudit=current.rows[0].payload.automaticAttendanceAudit;else delete body.automaticAttendanceAudit;
      // Home audit is server-owned, including when an older Kids tab saves.
      if(current.rows[0].payload.homeAttendanceAudit)body.homeAttendanceAudit=current.rows[0].payload.homeAttendanceAudit;else delete body.homeAttendanceAudit;
      body = reconcileChamadaReplacements(current.rows[0].payload as KidsData, body);
      body = reconcileAbsenceRights(current.rows[0].payload as KidsData, body);
    }

    body = preserveExternalReplacements(current.rows[0]?.payload || null, body);
    if(current.rows.length)body=settleAddedMakeups70(current.rows[0].payload,body,new Date().toISOString());

    const result = await client.query(
      `
        INSERT INTO dmp_data (id, payload, updated_at)
        VALUES ($1, $2, NOW())
        ON CONFLICT (id)
        DO UPDATE
        SET payload = EXCLUDED.payload,
            updated_at = NOW()
        RETURNING updated_at
      `,
      [DATA_ID, JSON.stringify(body)]
    );

    await client.query("COMMIT");

    return NextResponse.json({
      ok: true,
      data: body,
      updatedAt: iso(result.rows[0].updated_at),
    });
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch {}

    if(error instanceof ExternalReplacementError)return NextResponse.json({ok:false,code:error.code,error:error.message},{status:error.status});
    if(error instanceof AbsenceError) return NextResponse.json({ok:false,code:error.code,error:error.message},{status:error.status});

    console.error("Erro ao salvar Aulas Kids:", error);

    return NextResponse.json(
      { ok: false, error: "Erro ao salvar Aulas Kids." },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}
