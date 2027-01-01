import type { NextRequest } from "next/server";
import { isAuthorized } from "@/lib/auth";
import { pool } from "@/lib/db";
import { expired92, reply92, sessionHash92 } from "@/lib/sessions92";
import { clock94, defaults95, preferences94, selected95 } from "@/lib/notifications94/policy";
import { ready94 } from "@/lib/notifications94/store";
import { studentDataSQL95, students95 } from "@/lib/notifications94/students95";
import type { Student } from "@/types/models";

export const runtime="nodejs";

// Only the signed-in page reads this projection. A push contains no student ID,
// name or detail. Recalculate today rather than persisting a second student list.
export async function GET(req: NextRequest) {
  try {
    if (!await isAuthorized(req)) return expired92();
    await ready94();
    const token=sessionHash92(req.cookies.get("dmp_session")!.value);
    const {rows}=await pool.query<{payload:Student[]}>(studentDataSQL95);
    const prefs=await pool.query<{prefs:unknown}>(`SELECT n.prefs FROM dmp_sessions s
      LEFT JOIN dmp_push94 n ON n.token_hash=s.token_hash AND n.subscription_cipher<>''
      WHERE s.token_hash=$1 AND s.expires_at>NOW()`,[token]);
    if (!prefs.rows.length) return expired92();
    const options=preferences94(prefs.rows[0].prefs)?.students || defaults95;
    const {day}=clock94(Date.now());
    const items=students95(rows[0]?.payload,day,options);
    return reply92({day,items,selected:selected95(options),assessmentDays:options.assessmentDays});
  } catch {
    return reply92({message:"Não foi possível conferir os avisos agora. Tente novamente."},503);
  }
}
