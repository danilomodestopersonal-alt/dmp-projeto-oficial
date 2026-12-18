import pg from "pg";
import crypto from "node:crypto";
import policy from "../lib/backup-policy.cjs";

import { pathToFileURL } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";

const {isSensitiveId:isSensitive,backupExcludedId,backupChecksum}=policy;
const retryCodes=new Set(["ECONNRESET","ETIMEDOUT","EPIPE","ECONNREFUSED","EAI_AGAIN",
  "ENETUNREACH","EHOSTUNREACH","08000","08001","08003","08006","08007","40001",
  "40P01","55P03","57P01","57P02","57P03","53300"]);
function temporary(err){
  return retryCodes.has(err?.code)||(!err?.code&&
    /^(Connection (terminated( unexpectedly)?|ended unexpectedly)|timeout expired|Query read timeout)$/i.test(err?.message||""));
}

async function store(client){
  await client.query(`CREATE TABLE IF NOT EXISTS dmp_backups (id TEXT PRIMARY KEY, kind TEXT NOT NULL, payload JSONB NOT NULL, checksum TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`);
  await client.query(`CREATE INDEX IF NOT EXISTS dmp_backups_created_at_idx ON dmp_backups (created_at DESC)`);

  await client.query("SELECT pg_advisory_xact_lock(6502, 2)");
  const latest = await client.query(`SELECT created_at FROM dmp_backups WHERE kind='AUTO' ORDER BY created_at DESC LIMIT 1`);
  if (latest.rows[0] && Date.now() - new Date(latest.rows[0].created_at).getTime() < 20*60*60*1000) {
    return "Backup automático recente já existe.";
  } else {
    const result = await client.query("SELECT id,payload,updated_at FROM dmp_data ORDER BY id");
    const excludedIds=[]; const rows=[];
    for (const row of result.rows) {
      if (isSensitive(String(row.id))) { const excluded=backupExcludedId(String(row.id)); if(!excludedIds.includes(excluded))excludedIds.push(excluded); continue; }
      rows.push({id:String(row.id),payload:row.payload,updatedAt:row.updated_at?new Date(row.updated_at).toISOString():null});
    }
    if(!rows.some(row=>row.id==="students"))throw Error("Missing roster");
    const base={format:"dmp-full-backup",version:1,createdAt:new Date().toISOString(),appVersion:"4.7.2",kind:"AUTO",rowCount:rows.length,rows,excludedIds};
    const checksum=backupChecksum(base);
    const payload={...base,checksum};
    const id=`backup-auto-${base.createdAt.replace(/[:.]/g,"-")}-${crypto.randomUUID()}`;
    await client.query(`INSERT INTO dmp_backups (id,kind,payload,checksum,created_at) VALUES ($1,'AUTO',$2,$3,$4)`,[id,JSON.stringify(payload),checksum,base.createdAt]);
    const check=await client.query("SELECT payload, checksum FROM dmp_backups WHERE id=$1",[id]);
    const stored=check.rows[0];
    const {checksum:embedded,...saved}=stored?.payload??{};
    if(stored?.checksum!==checksum||embedded!==checksum||backupChecksum(saved)!==checksum)
      throw Error("Backup verification failed");
    await client.query(`DELETE FROM dmp_backups WHERE kind='AUTO' AND created_at < NOW() - INTERVAL '45 days'`);
    return "Backup automático criado e conferido.";
  }
}

export async function daily({makeClient,wait=sleep,log=console.log,warn=console.warn}){
  const delays=[10000,30000,90000];
  for(let attempt=0;;attempt++){
    const client=makeClient();
    client.on("error",()=>{ /* A failed connection is discarded after each attempt. */ });
    let inTransaction=false;
    try{
      await client.connect();
      await client.query("BEGIN");
      inTransaction=true;
      const result=await store(client);
      await client.query("COMMIT");
      inTransaction=false;
      log(result);
      return;
    }catch(err){
      if(inTransaction)await client.query("ROLLBACK").catch(()=>{});
      if(attempt>=delays.length||!temporary(err))throw err;
    }finally{
      await client.end().catch(()=>{});
    }
    warn("Falha temporária. Nova tentativa em "+delays[attempt]/1000+" s.");
    await wait(delays[attempt]);
  }
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{
    const connectionString=process.env.DATABASE_URL;
    if(!connectionString)throw Error("Missing database configuration");
    await daily({makeClient:()=>new pg.Client({connectionString,
      ssl:connectionString.includes("localhost")?false:{rejectUnauthorized:false},
      connectionTimeoutMillis:15000,statement_timeout:60000,query_timeout:65000,
      lock_timeout:15000,idle_in_transaction_session_timeout:90000})});
  }catch(err){
    const code=/^[A-Z0-9]{5}$/.test(err?.code||"")?err.code:"sem código";
    console.error("Backup automático não confirmado ("+code+"). Verifique a execução.");
    process.exitCode=1;
  }
}
