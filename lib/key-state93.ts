import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import type { PoolClient } from "pg";

// The single DMP owner record is already excluded from data backup, export
// and restore. All writers must first lock access_v1 in their transaction.
export type Key93 = {
  id: string; label: string; credentialId: string; publicKey: string;
  counter: number; createdAt: string; lastUsedAt: string | null;
};
export type Keys93 = {
  protected: boolean; keys: Key93[]; handle: string; revision: string;
  recovery: string[]; recent?: { session: string; until: number };
};
export type Owner93 = {email: string; passwordHash: string; passkeys93?: Keys93};

export const nonce93 = () => randomBytes(32).toString("base64url");
export const hash93 = (value: string) => createHash("sha256").update(value, "utf8").digest("hex");
export function readKeys93(row: Owner93): Keys93 {
  if (row.passkeys93 === undefined) return {protected:false, keys:[], handle:"", revision:"initial", recovery:[]};
  const s = row.passkeys93;
  if (!s || typeof s.protected !== "boolean" || !Array.isArray(s.keys) || !Array.isArray(s.recovery) ||
      !s.handle || !s.revision || (s.protected && !s.keys.length)) throw Error("Unusable access policy");
  return s;
}
export function publicState93(s: Keys93) {
  return {
    protected: s.protected, remaining: s.recovery.length,
    keys: s.keys.map(({id,label,createdAt,lastUsedAt})=>({id,label,createdAt,lastUsedAt}))
  };
}
export async function saveKeys93(db: PoolClient, s: Keys93) {
  const result = await db.query("UPDATE dmp_data SET payload=payload||$2::jsonb,updated_at=NOW() WHERE id=$1",
    ["access_v1",JSON.stringify({passkeys93:s})]);
  if (result.rowCount !== 1) throw Error("No owner");
}
export function grant93(s: Keys93, sessionHash: string) {
  s.recent = {session:sessionHash,until:Date.now()+10*60_000};
}
export function codeDigest93(raw: unknown) {
  if (typeof raw !== "string" || raw.length > 80) return null;
  const normalized = raw.toUpperCase().replace(/[\s-]/g,"");
  if (!/^[A-F0-9]{24}$/.test(normalized)) return null;
  return hash93("dmp/recovery/93/" + normalized);
}
export function matches93(digest: string, raw: unknown) {
  const value = codeDigest93(raw);
  return !!value && /^[a-f0-9]{64}$/.test(digest) &&
    timingSafeEqual(Buffer.from(digest,"hex"), Buffer.from(value,"hex"));
}
export function recover93(s: Keys93, raw: unknown) {
  if (!s.protected) return false;
  const index = s.recovery.findIndex(d => matches93(d, raw));
  if (index < 0) return false;
  s.recovery.splice(index,1);
  // A recovery invalidates any previously prepared enrollment or activation.
  s.revision = nonce93();
  return true;
}
