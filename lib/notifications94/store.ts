import { randomUUID } from "node:crypto";
import { generateVAPIDKeys, type PushSubscription, type VapidKeys } from "web-push";
import { pool } from "@/lib/db";
import { ensureSessionTable } from "@/lib/auth";
import { decryptGoogle, encryptGoogle } from "@/lib/widget/devices";
import { defaults94, preferences94, type Preferences94 } from "./policy";
import { destination94 } from "./push";

// Operational tables only. DMP exports/backups read dmp_data, never these tables.
// The browser session owns its grant. A logout/revocation deletes it by FK cascade.
let opening: Promise<void> | undefined;
export function ready94() {
  return opening ??= prepare94().catch(error => { opening = undefined; throw error; });
}
async function prepare94() {
  await ensureSessionTable();
  const db = await pool.connect();
  try {
    await db.query("BEGIN");
    await db.query("SELECT pg_advisory_xact_lock(hashtext('dmp-push-schema94'))");
    await db.query(`CREATE TABLE IF NOT EXISTS dmp_push_key94 (
      id INTEGER PRIMARY KEY CHECK (id=1), public_key TEXT NOT NULL, private_cipher TEXT NOT NULL)`);
    await db.query(`CREATE TABLE IF NOT EXISTS dmp_push94 (
      token_hash TEXT PRIMARY KEY REFERENCES dmp_sessions(token_hash) ON DELETE CASCADE,
      destination TEXT NOT NULL UNIQUE, revision UUID NOT NULL UNIQUE,
      subscription_cipher TEXT NOT NULL, google_cipher TEXT NOT NULL,
      prefs JSONB NOT NULL, next_check TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      warning TEXT NOT NULL DEFAULT '')`);
    await db.query(`CREATE TABLE IF NOT EXISTS dmp_push_log94 (
      destination TEXT NOT NULL, day DATE NOT NULL, kind TEXT NOT NULL,
      PRIMARY KEY(destination, day, kind))`);
    await db.query("COMMIT");
  } catch (e) {
    await db.query("ROLLBACK").catch(() => {}); throw e;
  } finally { db.release(); }
}

type StoredKey = {public_key:string; private_cipher:string};
async function stored94(): Promise<StoredKey> {
  const select = async () => (await pool.query<StoredKey>(
    "SELECT public_key,private_cipher FROM dmp_push_key94 WHERE id=1")).rows[0];
  const existing = await select();
  if (existing) return existing;
  const pair = generateVAPIDKeys();
  await pool.query(`INSERT INTO dmp_push_key94(id,public_key,private_cipher)
    VALUES(1,$1,$2) ON CONFLICT(id) DO NOTHING`,
    [pair.publicKey,encryptGoogle("dmp94-key:" + pair.privateKey)]);
  return select();
}

export async function signing94():Promise<VapidKeys> {
  const pair = await stored94();
  const value = decryptGoogle(pair.private_cipher);
  if (!value.startsWith("dmp94-key:")) throw Error("Assinatura indisponível.");
  return {publicKey:pair.public_key, privateKey:value.slice("dmp94-key:".length)};
}

export async function status94(hash:string,connected:boolean) {
  const row = (await pool.query(`SELECT s.expires_at, n.prefs, n.warning, (n.subscription_cipher='') AS reconnect FROM dmp_sessions s
    LEFT JOIN dmp_push94 n ON n.token_hash=s.token_hash
    WHERE s.token_hash=$1 AND s.expires_at>NOW()`,[hash])).rows[0];
  if (!row) return null;
  const prefs = row.reconnect ? null : preferences94(row.prefs);
  return {publicKey:(await stored94()).public_key,connected:connected && !row.reconnect,prefs:prefs || defaults94,
    active:!!prefs, warning:row.warning || "", expiresAt:new Date(row.expires_at).toISOString()};
}

export async function enable94(hash:string, refresh:string, sub:PushSubscription, prefs:Preferences94) {
  const db = await pool.connect();
  const destination = destination94(sub);
  try {
    await db.query("BEGIN");
    const session = (await db.query("SELECT 1 FROM dmp_sessions WHERE token_hash=$1 AND expires_at>NOW() FOR UPDATE",[hash])).rows[0];
    if (!session) { await db.query("ROLLBACK"); return false; }
    // One endpoint may have been used in a previous login from this same browser.
    await db.query("DELETE FROM dmp_push94 WHERE token_hash=$1 OR destination=$2",[hash,destination]);
    await db.query(`INSERT INTO dmp_push94(token_hash,destination,revision,subscription_cipher,google_cipher,prefs)
      VALUES($1,$2,$3,$4,$5,$6::jsonb)`,
      [hash,destination,randomUUID(),encryptGoogle(JSON.stringify(sub)),refresh ? encryptGoogle(refresh) : "",JSON.stringify(prefs)]);
    await db.query("COMMIT");
    return true;
  } catch (e) {
    await db.query("ROLLBACK").catch(() => {}); throw e;
  } finally { db.release(); }
}
