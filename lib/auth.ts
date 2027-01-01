import {createHash,randomBytes} from "node:crypto";
import type {NextRequest} from "next/server";
import type {PoolClient} from "pg";
import {pool} from "@/lib/db";

const SESSION_COOKIE="dmp_session";
const SESSION_DAYS=7;
type Queryable=Pick<PoolClient,"query">;
const tokenFormat=(value:unknown):value is string=>typeof value==="string"&&/^[a-f0-9]{64}$/.test(value);
const hashToken=(value:string)=>createHash("sha256").update(value,"utf8").digest("hex");
let ready:Promise<void>|undefined;

export async function ensureSessionTable(){
  if(!ready)ready=pool.query(`CREATE TABLE IF NOT EXISTS dmp_sessions (
    token_hash TEXT PRIMARY KEY,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL
  )`).then(()=>{}).catch(error=>{ready=undefined;throw error;});
  await ready;
}
// Called with the credential row locked by login/change-access. Expired
// tokens are removed on issuance, not on every authenticated read.
export async function createSession(client?:Queryable, previous?:string){
  if(!client)await ensureSessionTable();
  const db=client||pool;
  const token=randomBytes(32).toString("hex");
  await db.query("DELETE FROM dmp_sessions WHERE expires_at <= NOW()");
  await db.query("INSERT INTO dmp_sessions (token_hash,expires_at) VALUES ($1,NOW()+INTERVAL '7 days')",[hashToken(token)]);
  // A successful re-login replaces this browser's cookie. Retire only
  // that former session and the alerts bound to it, in the same transaction.
  if (client && tokenFormat(previous))
    await db.query("DELETE FROM dmp_sessions WHERE token_hash = $1",[hashToken(previous)]);
  return token;
}
export async function isValidSessionToken(token:string|undefined|null,client?:Queryable){
  if(!tokenFormat(token))return false;
  if(!client)await ensureSessionTable();
  const result=await (client||pool).query("SELECT 1 FROM dmp_sessions WHERE token_hash = $1 AND expires_at > NOW() LIMIT 1",[hashToken(token)]);
  return Boolean(result.rows[0]);
}
// Browser mutation with explicitly foreign Origin/Fetch Metadata is denied.
// Absent browser metadata is allowed for existing native/legacy clients.
export function browserMutationAllowed(request:NextRequest){
  const site=request.headers?.get("sec-fetch-site");
  if(site==="same-origin")return true; // Browser-generated, also works behind the reverse proxy.
  if(site&&site!=="none")return false;
  const origin=request.headers?.get("origin");
  if(origin){
    try{return new URL(origin).origin===new URL(process.env.APP_URL||request.nextUrl.origin).origin;}
    catch{return false;}
  }
  return true;
}
export async function isAuthorized(request:NextRequest){
  if(request.method&&!["GET","HEAD","OPTIONS"].includes(request.method.toUpperCase())&&!browserMutationAllowed(request))return false;
  return isValidSessionToken(request.cookies.get(SESSION_COOKIE)?.value);
}
export async function revokeSession(token:string|undefined|null){
  if(!tokenFormat(token))return;
  await ensureSessionTable();
  await pool.query("DELETE FROM dmp_sessions WHERE token_hash = $1",[hashToken(token)]);
}
export const sessionCookieOptions={
  httpOnly:true,sameSite:"lax" as const,secure:process.env.NODE_ENV==="production",
  path:"/",maxAge:60*60*24*SESSION_DAYS
};
