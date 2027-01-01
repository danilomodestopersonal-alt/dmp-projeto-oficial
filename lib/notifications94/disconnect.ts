import type { NextRequest } from "next/server";
import { pool } from "@/lib/db";
import { sessionHash92 } from "@/lib/sessions92";

// Disconnecting or replacing Google on this device also withdraws its
// background read permission. Do not create a subscription on a Google login.
export async function disconnect94(req:NextRequest) {
  const token = req.cookies.get("dmp_session")?.value;
  if (token && (await pool.query("SELECT to_regclass('dmp_push94') AS tab")).rows[0]?.tab)
    await pool.query("DELETE FROM dmp_push94 WHERE token_hash=$1",[sessionHash92(token)]);
}
