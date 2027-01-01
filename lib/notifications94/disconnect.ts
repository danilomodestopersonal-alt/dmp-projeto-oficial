import { randomUUID } from "node:crypto";
import type { NextRequest } from "next/server";
import { pool } from "@/lib/db";
import { sessionHash92 } from "@/lib/sessions92";
import { preferences94, selected95, selected96 } from "./policy";

// Withdraw Google access immediately, without dropping student-only reminders.
// A deliberate "disable" still removes the entire subscription for this login.
export async function disconnect94(req:NextRequest, onlyGoogle=false) {
  const token=req.cookies.get("dmp_session")?.value;
  if (!token || !(await pool.query("SELECT to_regclass('dmp_push94') AS tab")).rows[0]?.tab) return;
  const hash=sessionHash92(token);
  if (!onlyGoogle) {
    await pool.query("DELETE FROM dmp_push94 WHERE token_hash=$1",[hash]);
    return;
  }
  const db=await pool.connect();
  try {
    await db.query("BEGIN");
    const row=(await db.query(`SELECT prefs,subscription_cipher<>'' AS usable
      FROM dmp_push94 WHERE token_hash=$1 AND (google_cipher<>'' OR subscription_cipher='') FOR UPDATE`,[hash])).rows[0];
    if (row) {
      const p=preferences94(row.prefs);
      if (row.usable && p && (selected95(p.students).length || selected96(p.finance).length)) {
        await db.query(`UPDATE dmp_push94 SET google_cipher='',prefs=$2::jsonb,
          revision=$3,next_check=NOW(),warning=$4 WHERE token_hash=$1`,
          [hash,JSON.stringify({...p,first:false,pending:false}),randomUUID(),
            "Avisos da agenda desligados. Para reativar, confira a conexão do Google e escolha os avisos de aula."]);
      } else await db.query("DELETE FROM dmp_push94 WHERE token_hash=$1",[hash]);
    }
    await db.query("COMMIT");
  } catch(e) {
    await db.query("ROLLBACK").catch(()=>{});
    throw e;
  } finally {db.release();}
}
