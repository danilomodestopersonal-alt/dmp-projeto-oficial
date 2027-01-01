import type { NextRequest } from "next/server";
import { GET as pinStatus } from "@/app/api/finance/pin/route";
import { pool } from "@/lib/db";
import { expired92, reply92, sessionHash92 } from "@/lib/sessions92";
import { clock94, defaults96, preferences94, scheduled96 } from "@/lib/notifications94/policy";
import { ready94 } from "@/lib/notifications94/store";
import { finance96, sql96 } from "@/lib/notifications94/finance96";
import type { FinanceData } from "@/types/financeiro";

export const runtime="nodejs";

// Read-only report. Use the very same PIN check (including the trusted-device
// cookie path) as Finance, without opening a month or creating any invoices.
export async function GET(req:NextRequest) {
  const failed=()=>reply92({message:"Não foi possível conferir os avisos financeiros agora."},503);
  const locked=()=>reply92({message:"Abra o Financeiro para liberar o acesso."},403);
  try {
    const site=req.headers.get("sec-fetch-site");
    if (site && site!=="same-origin") return locked();
    const response=await pinStatus(req);
    if (!response.ok) return response.status===401 ? expired92() : failed();
    const access=await response.json();
    if (access.unlocked!==true || !(access.until>Date.now())) return locked();
    const hash=sessionHash92(req.cookies.get("dmp_session")!.value);
    await ready94();
    const {rows}=await pool.query<{payload:FinanceData}>(sql96);
    if (!rows[0]?.payload) return failed();
    const prefs=await pool.query<{prefs:unknown}>(`SELECT n.prefs FROM dmp_sessions s
      LEFT JOIN dmp_push94 n ON n.token_hash=s.token_hash AND n.subscription_cipher<>''
      WHERE s.token_hash=$1 AND s.expires_at>NOW()`,[hash]);
    if (!prefs.rows.length) return expired92();
    const options=preferences94(prefs.rows[0].prefs)?.finance || defaults96;
    const {day,weekday}=clock94(Date.now());
    const report=finance96(rows[0].payload,day,options.lead);
    if (access.until<=Date.now()) return locked();
    return reply92({day,report,selected:scheduled96(options,weekday),lead:options.lead});
  } catch {
    return failed();
  }
}
