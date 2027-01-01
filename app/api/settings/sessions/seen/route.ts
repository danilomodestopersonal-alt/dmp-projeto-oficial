import type { NextRequest } from "next/server";
import { isAuthorized } from "@/lib/auth";
import { pool } from "@/lib/db";
import { expired92, localPost92, prepareDetails92, reply92, sessionHash92, sessionLabel92 } from "@/lib/sessions92";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  if (!localPost92(req) || req.headers.get("x-dmp-session") !== "present") return reply92({ok:false}, 403);
  try {
    if (!await isAuthorized(req)) return expired92();
    await prepareDetails92();
    const self = sessionHash92(req.cookies.get("dmp_session")!.value);
    await pool.query(`INSERT INTO dmp_session_info92(token_hash, label, last_seen_at)
      SELECT token_hash, $2, NOW() FROM dmp_sessions WHERE token_hash=$1 AND expires_at>NOW()
      ON CONFLICT (token_hash) DO UPDATE SET label=EXCLUDED.label,last_seen_at=EXCLUDED.last_seen_at
      WHERE dmp_session_info92.last_seen_at < NOW() - INTERVAL '1 minute'`,
      [self, sessionLabel92(req.headers.get("user-agent"))]);
    return reply92({ok:true});
  } catch {
    return reply92({ok:false}, 503);
  }
}
