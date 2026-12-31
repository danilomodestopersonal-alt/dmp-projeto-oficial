import {feeEdits90,ratesPreserved90} from "@/lib/financeiro/rates90";
import {SEPTEMBER_MIGRATION_PLANS} from "@/lib/financeiro/personal-sync";
import {aliasPairs} from "@/lib/financeiro/kids-sync";
import {pausedBillingPreserved} from "@/lib/students/lifecycle";
import {newMonthOpeningPreserved} from "@/lib/financeiro/rollover-policy";
import {settlementLinksPreserved} from "@/lib/financeiro/ds-bank-return";
import { isAuthorized } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";
import { pool } from "@/lib/db";
import {otherReceiptsPreserved} from "@/lib/financeiro/other-receipts";

import {financeSeedAugust2026} from "@/lib/financeiro/agosto2026";
import {cancellationsPreserved} from "@/lib/financeiro/invoice-cancellation";

export const runtime = "nodejs";
const DATA_ID = "finance_v1";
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

    if (result.rows.length === 0) {
      return NextResponse.json({
        ok: true,
        data: null,
        updatedAt: null,
      }, {headers:{"Cache-Control":"no-store, private"}});
    }

    return NextResponse.json({
      ok: true,
      data: result.rows[0].payload,
      // Historical fallback is delivered only after server-side authorization.
      legacyHistory: financeSeedAugust2026.history || [],
      reconciliation: {personal:SEPTEMBER_MIGRATION_PLANS,kids:aliasPairs},
      updatedAt: iso(result.rows[0].updated_at),
    }, {headers:{"Cache-Control":"no-store, private"}});
  } catch (error) {
    console.error("Erro ao ler Financeiro do DMP:", error);

    return NextResponse.json(
      { ok: false, error: "Erro ao ler dados financeiros." },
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

    if (body?.version !== 1) {
      return NextResponse.json(
        { ok: false, error: "Formato financeiro inválido." },
        { status: 400 }
      );
    }

    const expected = request.headers.get(VERSION_HEADER);

    await client.query("BEGIN");

    const current = await client.query(
      "SELECT payload, updated_at FROM dmp_data WHERE id = $1 FOR UPDATE",
      [DATA_ID]
    );

    const studentRows = await client.query("SELECT payload FROM dmp_data WHERE id=$1 FOR SHARE", ["students"]);
    if (!pausedBillingPreserved(current.rows[0]?.payload, body, studentRows.rows[0]?.payload || [])) {
      await client.query("ROLLBACK");
      return NextResponse.json({ok:false,error:"Há uma inativação de aluno mais recente. Atualize o Financeiro; meses suspensos não geram mensalidades automáticas."},{status:409});
    }

    if (current.rows.length > 0) {
      const edits=feeEdits90(current.rows[0].payload,body);
      if(edits.length){
        const op=(await client.query("SELECT payload FROM dmp_data WHERE id=$1",["dmp_schedule86_pending"])).rows[0]?.payload?.operationId;
        const change=op&&(await client.query("SELECT payload FROM dmp_data WHERE id=$1",["dmp_monthly90:"+op])).rows[0]?.payload?.change;
        if(change?.fee&&edits.some(i=>i.studentId===change.fee.studentId&&i.competence>=change.fee.from&&
          (!change.view.until||i.competence<change.view.until))){
          await client.query("ROLLBACK");
          return NextResponse.json({ok:false,error:"Há uma alteração de mensalidade em andamento para este aluno. Atualize o Financeiro após a confirmação."},{status:409});
        }
      }
      if (!ratesPreserved90(current.rows[0].payload,body,studentRows.rows[0]?.payload||[])) {
        await client.query("ROLLBACK");
        return NextResponse.json({ok:false,error:"A mensalidade mudou. Atualize o Financeiro para ver os valores do cadastro."},{status:409});
      }
      if (!newMonthOpeningPreserved(current.rows[0].payload, body)) {
        await client.query("ROLLBACK");
        return NextResponse.json({error:"A partir de novembro, novos meses não transportam saldo DS automaticamente. Atualize o aplicativo e confira a competência."},{status:409});
      }
      if (!settlementLinksPreserved(current.rows[0].payload, body)) {
        await client.query("ROLLBACK");
        return NextResponse.json({error:"Vínculos e histórico protegidos. Use a ação específica de devolução DS ou pendência anterior."},{status:409});
      }
      if (!cancellationsPreserved(current.rows[0].payload, body)) {
        await client.query("ROLLBACK");
        return NextResponse.json({error:"Cancelamentos protegidos. Atualize e use a ação específica da cobrança."},{status:409});
      }
      if (!otherReceiptsPreserved(current.rows[0].payload, body)) {
        await client.query("ROLLBACK");
        return NextResponse.json({ok:false,error:"Os outros recebimentos mudaram. Atualize o Financeiro antes de salvar."},{status:409});
      }
      const currentUpdatedAt = iso(current.rows[0].updated_at);

      if (!expected || expected !== currentUpdatedAt) {
        await client.query("ROLLBACK");

        return NextResponse.json(
          {
            ok: false,
            conflict: true,
            error: "O Financeiro foi alterado em outra aba ou dispositivo.",
            currentUpdatedAt,
          },
          { status: 409 }
        );
      }
    } else if (expected) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        {
          ok: false,
          conflict: true,
          error: "A versão carregada do Financeiro não corresponde ao banco.",
          currentUpdatedAt: null,
        },
        { status: 409 }
      );
    }

    if(current.rows.length && Object.keys(body.competences||{}).some(c=>c>="2026-11"&&!current.rows[0].payload.competences[c])) {
      await client.query("INSERT INTO dmp_data(id,payload,updated_at) VALUES($1,$2,NOW()) ON CONFLICT(id) DO NOTHING",[
        "finance_rollover_backup:"+iso(current.rows[0].updated_at),JSON.stringify(current.rows[0].payload)
      ]);
    }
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
      updatedAt: iso(result.rows[0].updated_at),
    });
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch {}

    console.error("Erro ao salvar Financeiro do DMP:", error);

    return NextResponse.json(
      { ok: false, error: "Erro ao salvar dados financeiros." },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}
