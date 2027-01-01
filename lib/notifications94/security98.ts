import {after, type NextRequest, type NextResponse} from "next/server";
import type {PoolClient} from "pg";
import {pool} from "@/lib/db";
import {encryptGoogle, decryptGoogle} from "@/lib/widget/devices";
import {allowed98, clock94, minute94, preferences94, type Preferences94, type SecurityEvent98} from "./policy";
import {destination94, subscription94, transmit94} from "./push";
import {signing94} from "./store";

export type {SecurityEvent98} from "./policy";
type Recipient98 = {
  revision:string; subscription_cipher:string; destination:string;
  prefs:unknown; retiring:boolean; expires_at:Date;
};
export type Snapshot98 = {kind:SecurityEvent98; rows:Recipient98[]; at:number};
const marker="__Host-dmp_known98";
const lifetime=90*86400;

// An opaque, expiring browser hint only. Session validation and identity
// verification never consult it. It carries no user or session identifier.
function known98(req:NextRequest) {
  try {
    const raw=req.cookies.get(marker)?.value;
    if (!raw || raw.length>200 || !/^[A-Za-z0-9_-]+$/.test(raw)) return false;
    const decoded=decryptGoogle(Buffer.from(raw,"base64url").toString("base64"));
    const match=/^browser98:(\d{13})$/.exec(decoded);
    const expiry=match && Number(match[1]);
    return !!expiry && expiry>Date.now() && expiry<=Date.now()+lifetime*1000;
  } catch { return false; }
}
export function remember98(response:NextResponse) {
  try {
    const value=encryptGoogle("browser98:"+(Date.now()+lifetime*1000));
    response.cookies.set(marker,Buffer.from(value,"base64").toString("base64url"),{
      httpOnly:true,secure:true,sameSite:"lax",path:"/",maxAge:lifetime
    });
  } catch { /* Recognition cannot block login or a settings update. */ }
}

const select98=`SELECT n.revision,n.subscription_cipher,n.destination,n.prefs,s.expires_at,
  (n.token_hash IS DISTINCT FROM $1::text) AS retiring
  FROM dmp_push94 n JOIN dmp_sessions s USING(token_hash)
  WHERE s.expires_at>NOW() AND n.subscription_cipher<>'' AND n.prefs ? 'security'`;

// Called inside an existing credential update before session revocation.
// Keep opted-in ciphertext in this request only. A failed optional query
// must never roll back the enclosing account operation.
export async function snapshot98(db:PoolClient, kind:SecurityEvent98, retained?:string):Promise<Snapshot98> {
  const at=Date.now(),empty={kind,rows:[],at};
  if (!process.env.GOOGLE_CLIENT_SECRET) return empty;
  try {
    await db.query("SAVEPOINT alerts98");
    try {
      const result=await db.query<Recipient98>(select98+" ORDER BY s.token_hash FOR UPDATE OF s,n NOWAIT",[retained??null]);
      const rows=result.rows.filter(row=>{
        const p=preferences94(row.prefs);
        return p && allowed98(p,kind,at);
      });
      await db.query("RELEASE SAVEPOINT alerts98");
      return {kind,rows,at};
    } catch {
      await db.query("ROLLBACK TO SAVEPOINT alerts98");
      await db.query("RELEASE SAVEPOINT alerts98");
    }
  } catch { /* May be running during an upgrade with no push tables yet. */ }
  return empty;
}

async function current98() {
  if (!process.env.GOOGLE_CLIENT_SECRET) return [];
  const result=await pool.query<Recipient98>(select98,[null]);
  return result.rows.map(row=>({...row,retiring:false}));
}

// A single bounded row per opted-in subscription. The fifth rejection in
// a rolling ten-minute window claims a notification atomically. Store no
// submitted credentials, address, IP, device name, or request metadata.
let opening:Promise<void>|undefined;
async function threshold98(revision:string) {
  opening??=pool.query(`CREATE TABLE IF NOT EXISTS dmp_failed98 (
    revision UUID PRIMARY KEY REFERENCES dmp_push94(revision) ON UPDATE CASCADE ON DELETE CASCADE,
    recent TIMESTAMPTZ[] NOT NULL, last_alert TIMESTAMPTZ)`)
    .then(()=>{}).catch(e=>{opening=undefined;throw e;});
  await opening;
  const result=await pool.query(`INSERT INTO dmp_failed98 AS f(revision,recent)
    SELECT n.revision,ARRAY[statement_timestamp()] FROM dmp_push94 n JOIN dmp_sessions s USING(token_hash)
    WHERE n.revision=$1 AND s.expires_at>NOW()
    ON CONFLICT(revision) DO UPDATE SET
      recent=CASE WHEN cardinality(f.recent)=4 AND f.recent[1]>=statement_timestamp()-INTERVAL '10 minutes'
        THEN ARRAY[]::timestamptz[] ELSE
        (f.recent || ARRAY[statement_timestamp()])[GREATEST(1,cardinality(f.recent)-2):] END,
      last_alert=CASE WHEN cardinality(f.recent)=4 AND f.recent[1]>=statement_timestamp()-INTERVAL '10 minutes'
        THEN statement_timestamp() ELSE f.last_alert END
    WHERE f.last_alert IS NULL OR f.last_alert<=statement_timestamp()-INTERVAL '30 minutes'
    RETURNING cardinality(recent)=0 AS claimed`,[revision]);
  return result.rows[0]?.claimed===true;
}

function eligible(p:Preferences94,event:SecurityEvent98,at:number) {
  return allowed98(p,event,at) && allowed98(p,event,Date.now()) &&
    clock94(at).day===clock94(Date.now()).day && Date.now()<at+2*minute94;
}
async function send98(row:Recipient98,event:SecurityEvent98,at:number) {
  const prefs=preferences94(row.prefs);
  if (!prefs || !eligible(prefs,event,at)) return;
  if (event==="securityAttempts" && !await threshold98(row.revision)) return;
  const sub=subscription94(JSON.parse(decryptGoogle(row.subscription_cipher)));
  if (!sub || destination94(sub)!==row.destination) return;
  const keys=await signing94();
  // A retired subscription can only get the final security notice for the
  // successful operation that closed it. No Google grant is copied or reused.
  if (!row.retiring && !(await pool.query(`SELECT 1 FROM dmp_push94 n JOIN dmp_sessions s USING(token_hash)
      WHERE n.revision=$1 AND n.destination=$2 AND s.expires_at>NOW() AND n.subscription_cipher<>''`,
      [row.revision,row.destination])).rows.length) return;
  if (!eligible(prefs,event,at)) return;
  const until=Math.min(at+2*minute94,new Date(row.expires_at).getTime());
  if (!(until>Date.now())) return;
  const result=await transmit94(sub,keys,event,until,prefs.security?.overnight);
  if (!row.retiring && result==="expired") await pool.query("DELETE FROM dmp_push94 WHERE revision=$1",[row.revision]);
  if (result==="uncertain") console.error("DMP P98 • Entrega do aviso sem confirmação.");
}

// Commit first. Keep the provider call off the response path on Next.js.
// Local hosts without a request scope can await the same bounded operation.
async function later98(task:()=>Promise<void>) {
  const safe=async()=>{
    try { await task(); } catch { console.error("DMP P98 • Aviso de segurança indisponível."); }
  };
  try { after(safe); } catch { await safe(); }
}
async function emit98(rows:Recipient98[],kind:SecurityEvent98,at:number,newBrowser=false) {
  await Promise.all(rows.map(async row=>{
    try {
      const event=kind==="securityRecovery" && newBrowser && !preferences94(row.prefs)?.security?.recovery
        ? "securityAccess" : kind;
      await send98(row,event,at);
    } catch { console.error("DMP P98 • Falha ao preparar um aviso de segurança."); }
  }));
}
export async function alert98(kind:SecurityEvent98,snapshot?:Snapshot98) {
  if (!process.env.GOOGLE_CLIENT_SECRET || snapshot && snapshot.kind!==kind) return;
  const at=snapshot?.at??Date.now();
  await later98(async()=>emit98(snapshot?.rows??await current98(),kind,at));
}
export async function denied98() { await alert98("securityAttempts"); }

export async function login98(req:NextRequest,response:NextResponse,recovered:boolean) {
  try {
    const fresh=!known98(req);
    if (!fresh && !recovered) return;
    const at=Date.now(),rows=await current98();
    if (fresh && rows.some(r=>preferences94(r.prefs)?.security?.access)) remember98(response);
    if (rows.length) await later98(()=>emit98(rows,recovered?"securityRecovery":"securityAccess",at,fresh));
  } catch { /* The authenticated response must always remain available. */ }
}
