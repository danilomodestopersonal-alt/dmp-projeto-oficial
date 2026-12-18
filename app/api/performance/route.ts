import {uniqueSessions} from "@/components/desktop/modalities";
import { isAuthorized } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";
import { pool } from "@/lib/db";
import type { PerformanceData } from "@/types/performance";

export const runtime = "nodejs";

const DATA_ID = "performance_v1";
const VERSION_HEADER = "x-dmp-expected-updated-at";

function iso(value: unknown) {
  return value ? new Date(String(value)).toISOString() : null;
}

export async function GET(request: NextRequest) {
  if (!(await isAuthorized(request))) {
    return NextResponse.json(
      { message: "Sessão inválida. Entre novamente no DMP." },
      { status: 401 }
    );
  }
  const month=request.nextUrl?.searchParams.get("homeMonth");
  if(month!=null&&!/^\d{4}-(0[1-9]|1[0-2])$/.test(month))
    return NextResponse.json({ok:false},{status:400});
  try {
    const result = await pool.query(
      "SELECT payload, updated_at FROM dmp_data WHERE id = $1",
      [DATA_ID]
    );

    if(month){
      const data:PerformanceData|undefined=result.rows[0]?.payload;
      if(result.rows.length&&(!data||!Array.isArray(data.activities)||
        data.activities.some(a=>!a||typeof a.id!=="string"||!a.id||typeof a.date!=="string"||!/^\d{4}-\d{2}-\d{2}/.test(a.date))||
        (data.gears!=null&&!Array.isArray(data.gears))))
        return NextResponse.json({ok:false},{status:503});
      // Use the same global duplicate resolution as the full history before selecting a month.
      const activities=uniqueSessions(data?.activities??[]).filter(a=>a.date.slice(0,7)===month);
      return NextResponse.json({ok:true,homeMonth:month,data:{activities,gears:data?.gears??[]}},
        {headers:{"Cache-Control":"private, no-store"}});
    }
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
      updatedAt: iso(result.rows[0].updated_at),
    });
  } catch (error) {
    console.error("Erro ao ler Performance do DMP:", error);

    return NextResponse.json(
      {
        ok: false,
        error: "Erro ao ler dados de Performance.",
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
    const body = (await request.json()) as PerformanceData;

    if (body?.version !== 1) {
      return NextResponse.json(
        {
          ok: false,
          error: "Formato de Performance inválido.",
        },
        { status: 400 }
      );
    }

    const expected = request.headers.get(VERSION_HEADER);

    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(hashtext($1))",[DATA_ID]);

    const current = await client.query(
      "SELECT payload, updated_at FROM dmp_data WHERE id = $1 FOR UPDATE",
      [DATA_ID]
    );

    if (current.rows.length > 0) {
      const currentUpdatedAt = iso(current.rows[0].updated_at);

      if (
        !expected ||
        !currentUpdatedAt ||
        iso(expected) !== currentUpdatedAt
      ) {
        await client.query("ROLLBACK");

        return NextResponse.json(
          {
            ok: false,
            conflict: true,
            error:
              "Performance alterado em outra aba ou dispositivo.",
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
          error:
            "A versão do Performance não corresponde ao servidor.",
          currentUpdatedAt: null,
        },
        { status: 409 }
      );
    }

    const previous=current.rows[0]?.payload as PerformanceData|undefined;
    if(previous){
      if(!body.gears&&previous.gears)body.gears=previous.gears;
      body.activities=body.activities.map(a=>{
        const old=previous.activities.find(o=>o.id===a.id);
        if(!old||a.source!=='STRAVA')return a;
        const next={...old,...a};
        if(a.type==='CYCLING'&&a.cyclingKind!==old.cyclingKind&&!['SPORT','GEAR','UNKNOWN'].includes(a.cyclingKindSource||''))next.cyclingKindSource='MANUAL';
        return next;
      });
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

    console.error("Erro ao salvar Performance do DMP:", error);

    return NextResponse.json(
      {
        ok: false,
        error: "Erro ao salvar dados de Performance.",
      },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}