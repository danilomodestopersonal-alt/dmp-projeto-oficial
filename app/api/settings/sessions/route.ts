import { timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import type { PoolClient } from "pg";
import { isAuthorized, isValidSessionToken } from "@/lib/auth";
import { reserveAuthAttempt } from "@/lib/auth-attempts";
import { pool } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { expired92, localPost92, prepareDetails92, reply92, snapshot92 } from "@/lib/sessions92";

export const runtime = "nodejs";
const changed = () => reply92({message:"A lista de sessões mudou. Confira os acessos e confirme de novo."}, 409);
const failure = () => reply92({message:"Não foi possível confirmar a operação. Atualize a lista de sessões."}, 503);

export async function GET(req: NextRequest) {
  try {
    if (!await isAuthorized(req)) return expired92();
    await prepareDetails92();
    const snapshot = await snapshot92(req.cookies.get("dmp_session")!.value);
    return snapshot ? reply92(snapshot.view) : expired92();
  } catch {
    return failure();
  }
}

export async function POST(req: NextRequest) {
  let db: PoolClient | undefined;
  try {
    if (!localPost92(req)) return reply92({message:"Abra o DMP para fazer esta alteração."}, 403);
    if (!await isAuthorized(req)) return expired92();
    const token = req.cookies.get("dmp_session")!.value;
    const body = await req.json().catch(() => null);
    if (!body || typeof body.currentPassword !== "string" || !body.currentPassword ||
        Buffer.byteLength(body.currentPassword, "utf8") > 4096 ||
        typeof body.target !== "string" || (body.target !== "others" && !/^s-[a-f0-9]{64}$/.test(body.target)) ||
        typeof body.challenge !== "string" || !/^[a-f0-9]{64}$/.test(body.challenge)) {
      return reply92({message:"Confira a sessão escolhida e informe sua senha atual."}, 400);
    }
    if (!await reserveAuthAttempt("revoke-sessions"))
      return reply92({message:"Aguarde um minuto antes de tentar novamente."}, 429);

    await prepareDetails92();
    db = await pool.connect();
    await db.query("BEGIN");
    // Use the same lock order as login and credential rotation.
    const owner = (await db.query("SELECT payload FROM dmp_data WHERE id=$1 FOR UPDATE", ["access_v1"])).rows[0]?.payload;
    if (!await isValidSessionToken(token, db)) {
      await db.query("ROLLBACK");
      return expired92();
    }
    if (!owner?.passwordHash || !await verifyPassword(body.currentPassword, owner.passwordHash)) {
      await db.query("ROLLBACK");
      return reply92({message:"Senha atual inválida. Nenhuma sessão foi encerrada."}, 403);
    }
    const snapshot = await snapshot92(token, db);
    if (!snapshot) {
      await db.query("ROLLBACK");
      return expired92();
    }
    if (!timingSafeEqual(Buffer.from(body.challenge, "hex"), Buffer.from(snapshot.view.challenge, "hex")) ||
        !snapshot.targets.size || (body.target !== "others" && !snapshot.targets.has(body.target))) {
      await db.query("ROLLBACK");
      return changed();
    }
    const selected = body.target === "others" ? [...snapshot.targets.values()] : [snapshot.targets.get(body.target)!];
    const result = await db.query(`DELETE FROM dmp_sessions
      WHERE token_hash <> $1 AND token_hash = ANY($2::text[]) AND expires_at > NOW()`, [snapshot.self, selected]);
    if (result.rowCount !== selected.length) {
      await db.query("ROLLBACK");
      return changed();
    }
    await db.query("COMMIT");
    return reply92({ok:true, removed:result.rowCount});
  } catch {
    if (db) await db.query("ROLLBACK").catch(() => {});
    return failure();
  } finally {
    db?.release();
  }
}
