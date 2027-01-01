import { randomBytes, randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import type { PoolClient } from "pg";
import {
  generateAuthenticationOptions, generateRegistrationOptions, verifyAuthenticationResponse,
  verifyRegistrationResponse, type AuthenticationResponseJSON, type RegistrationResponseJSON,
} from "@simplewebauthn/server";
import { pool } from "@/lib/db";
import { ensureSessionTable, createSession, isAuthorized, sessionCookieOptions } from "@/lib/auth";
import { reserveAuthAttempt } from "@/lib/auth-attempts";
import { verifyPassword } from "@/lib/password";
import {
  alert98, denied98, login98, snapshot98, type SecurityEvent98, type Snapshot98
} from "@/lib/notifications94/security98";
import {
  codeDigest93, grant93, hash93, matches93, nonce93, publicState93, readKeys93, saveKeys93,
  type Key93, type Keys93, type Owner93
} from "@/lib/key-state93";

// Never take a WebAuthn origin or RP ID from request headers.
const ORIGIN93 = 'https://dmp-projeto-oficial.onrender.com';
const RP = new URL(ORIGIN93).hostname;
const COOKIE = "dmp_webauthn93";
const invalid = "Sessão inválida. Entre novamente no DMP.";
const retry = "A confirmação expirou ou o acesso mudou. Comece novamente.";
const badKey = "O aparelho não confirmou a chave. Tente de novo ou use outra forma de entrada.";
const headers = {"Cache-Control":"private, no-store","Cross-Origin-Resource-Policy":"same-origin"};
const ok = (data:object={ok:true}) => NextResponse.json(data,{headers});
class AccessError extends Error {
  constructor(readonly status:number,message:string){ super(message); }
}
function fail(status:number,message:string):never { throw new AccessError(status,message); }
function errorResponse(e:unknown) {
  const status=e instanceof AccessError?e.status:503;
  const message=e instanceof AccessError?e.message:"Não foi possível concluir agora. Confira o acesso e tente de novo.";
  return NextResponse.json({message},{status,headers:{...headers,...(status===429?{"Retry-After":"60"}:{})}});
}
type Purpose = "loginFinish"|"registerFinish"|"confirmRegister"|"protectProve"|"protectConfirm"|"elevate";
type Pending = {
  stamp:string; challenge?:string; label?:string; handle?:string; key?:Key93; digests?:string[];
};
type Input = Record<string,unknown>;
let ready:Promise<void>|undefined;
async function prepare() {
  if(!ready) ready=pool.query("CREATE TABLE IF NOT EXISTS dmp_key_flows93 (flow_hash TEXT PRIMARY KEY, scope TEXT NOT NULL, binding TEXT NOT NULL, data JSONB NOT NULL, expires_at TIMESTAMPTZ NOT NULL)")
    .then(()=>{}).catch(e=>{ready=undefined;throw e;});
  return ready;
}
async function issue(db:PoolClient, scope:Purpose, binding:string, data:Pending) {
  const flow=nonce93();
  await db.query("DELETE FROM dmp_key_flows93 WHERE expires_at <= NOW()");
  await db.query("INSERT INTO dmp_key_flows93(flow_hash,scope,binding,data,expires_at) VALUES($1,$2,$3,$4::jsonb,NOW()+$5::integer*INTERVAL '1 second')",
    [hash93(flow),scope,binding,JSON.stringify(data),scope==="protectConfirm"?600:180]);
  return flow;
}
async function consume(scope:string,binding:string,flow:unknown):Promise<Pending>{
  if(typeof flow!=="string"||!/^[A-Za-z0-9_-]{43}$/.test(flow)) fail(409,retry);
  // Consume in an independent statement, even a failed verification is single-use.
  const result=await pool.query("DELETE FROM dmp_key_flows93 WHERE flow_hash=$1 AND scope=$2 AND binding=$3 AND expires_at>NOW() RETURNING data",
    [hash93(flow),scope,binding]);
  if(result.rows.length!==1) fail(409,retry);
  return result.rows[0].data;
}
function stampOf(owner:Owner93,s:Keys93) {
  return hash93(JSON.stringify([owner.email,owner.passwordHash,s.revision]));
}
async function ownerRow(db: Pick<PoolClient,"query">, lock:boolean):Promise<Owner93>{
  const row=(await db.query("SELECT payload FROM dmp_data WHERE id=$1"+(lock?" FOR UPDATE":""),["access_v1"])).rows[0]?.payload;
  if(!row?.email||!row?.passwordHash) fail(409,"Configure o acesso ao DMP primeiro.");
  return row;
}
function checkContext(r:AuthenticationResponseJSON|RegistrationResponseJSON) {
  if(!r?.id || typeof r.id!=="string" || r.id.length>1500 || r.id!==r.rawId || r.type!=="public-key") fail(403,badKey);
  const context=JSON.parse(Buffer.from(r.response.clientDataJSON,"base64url").toString("utf8"));
  if(context.crossOrigin || context.topOrigin) fail(403,badKey);
}
async function assertion(keys:Key93[],handle:string,challenge:string,body:Input,discoverable=false) {
  try {
    const r=body.response as AuthenticationResponseJSON;
    checkContext(r);
    const key=keys.find(k=>k.credentialId===r.id);
    if(!key || ((discoverable||r.response.userHandle!=null) && r.response.userHandle!==handle)) fail(403,badKey);
    const result=await verifyAuthenticationResponse({
      response:r, expectedChallenge:challenge, expectedOrigin:ORIGIN93, expectedRPID:RP,
      requireUserVerification:true,
      credential:{id:key.credentialId,publicKey:Uint8Array.from(Buffer.from(key.publicKey,"base64url")),counter:key.counter}
    });
    const info=result.authenticationInfo;
    if(!result.verified || !info.userVerified || info.credentialID!==key.credentialId) fail(403,badKey);
    key.counter=info.newCounter;
    key.lastUsedAt=new Date().toISOString();
  } catch { fail(403,badKey); }
}
async function candidate(pending:Pending,body:Input):Promise<Key93> {
  try {
    const r=body.response as RegistrationResponseJSON;
    checkContext(r);
    const result=await verifyRegistrationResponse({
      response:r, expectedOrigin:ORIGIN93, expectedRPID:RP, expectedChallenge:pending.challenge!,
      requireUserVerification:true, requireUserPresence:true
    });
    if(!result.verified||!result.registrationInfo.userVerified) fail(403,badKey);
    const c=result.registrationInfo.credential;
    if(c.id!==r.id || r.clientExtensionResults?.credProps?.rk===false) fail(403,badKey);
    return {id:randomUUID(),label:pending.label!,publicKey:Buffer.from(c.publicKey).toString("base64url"),
      credentialId:c.id,counter:c.counter,createdAt:new Date().toISOString(),lastUsedAt:null};
  } catch { fail(403,badKey); }
}
async function ask(db:PoolClient,scope:Purpose,binding:string,p:Pending,keys?:Key93[]){
  const options=await generateAuthenticationOptions({rpID:RP,timeout:90000,userVerification:"required",
    ...(keys?{allowCredentials:keys.map(k=>({id:k.credentialId}))}:{})});
  const flow=await issue(db,scope,binding,{...p,challenge:options.challenge});
  return {flow,options};
}
async function revokeOthers(db:PoolClient,binding:string){
  await db.query("DELETE FROM dmp_sessions WHERE token_hash <> $1",[binding]);
}
async function checkPassword(body:Input,owner:Owner93) {
  if(typeof body.currentPassword!=="string" || !body.currentPassword ||
    !await verifyPassword(body.currentPassword,owner.passwordHash)) fail(403,"Senha atual inválida.");
}
async function quota(scope:Parameters<typeof reserveAuthAttempt>[0]) {
  if(!await reserveAuthAttempt(scope)) fail(429,"Aguarde um minuto antes de tentar novamente.");
}
export async function keyStatus93(req: NextRequest) {
  try {
    if(!await isAuthorized(req)) fail(401,invalid);
    return ok(publicState93(readKeys93(await ownerRow(pool,false))));
  } catch(e) {return errorResponse(e);}
}
const admin=["registerStart","registerFinish","confirmRegister","protectStart","protectProve","protectConfirm","disable","remove","elevate"];
const protectedOps=["registerStart","protectStart","remove","disable"];
const finishes=["loginFinish","registerFinish","confirmRegister","protectProve","protectConfirm","elevate"];

export async function keyAction93(req: NextRequest, settings:boolean) {
  let db:PoolClient|undefined;
  let loginFinish=false;
  let afterRelease:(()=>Promise<unknown>)|undefined;
  try {
    const site=req.headers.get("sec-fetch-site");
    if(req.headers.get("origin")!==ORIGIN93 || (site&&site!=="same-origin") ||
       req.headers.get("content-type")?.split(";")[0].trim().toLowerCase()!=="application/json")
      fail(403,"Acesse o endereço oficial do DMP para usar as chaves.");
    if(settings && !await isAuthorized(req)) fail(401,invalid);
    if(Number(req.headers.get("content-length"))>98000) fail(413,"Resposta muito grande.");
    const body:Input=await req.json().catch(()=>null);
    const action=body?.action;
    if(typeof action!=="string"||!(settings?admin:["loginStart","loginFinish"]).includes(action)) fail(400,"Pedido inválido.");
    if(!settings) await quota(action==="loginStart"?"key-start93":"key-login93");
    if(protectedOps.includes(action)) await quota("key-admin93");
    await ensureSessionTable();
    await prepare();
    const secret=settings?req.cookies.get("dmp_session")?.value:
      action==="loginStart"?nonce93():req.cookies.get(COOKIE)?.value;
    if(!secret) fail(409,retry);
    const binding=hash93(secret);
    const pending=finishes.includes(action)?await consume(action,binding,body.flow):undefined;
    db=await pool.connect();
    await db.query("BEGIN");
    const owner=await ownerRow(db,true);
    if(settings) {
      const alive=await db.query("SELECT 1 FROM dmp_sessions WHERE token_hash=$1 AND expires_at>NOW() FOR UPDATE",[binding]);
      if(!alive.rows[0]) fail(401,invalid);
    }
    const s=readKeys93(owner);
    const stamp=stampOf(owner,s);
    if(pending&&pending.stamp!==stamp) fail(409,retry);
    loginFinish=action==="loginFinish";
    const event:{kind?:SecurityEvent98;snapshot?:Snapshot98}={};
    const response=await perform(db,owner,s,stamp,binding,body,action,
      (kind,snapshot)=>{event.kind=kind;event.snapshot=snapshot;},pending,req.cookies.get("dmp_session")?.value);
    await db.query("COMMIT");
    if(!settings) response.cookies.set(COOKIE,action==="loginStart"?secret:"",{
      httpOnly:true,secure:true,sameSite:"strict",path:"/api/auth/passkeys",maxAge:action==="loginStart"?180:0
    });
    if(loginFinish) afterRelease=()=>login98(req,response,false);
    else if(event.kind){
      const {kind,snapshot}=event;
      afterRelease=()=>alert98(kind,snapshot);
    }
    return response;
  }catch(e){
    if(db) await db.query("ROLLBACK").catch(()=>{});
    if(loginFinish && e instanceof AccessError && e.status===403 && e.message===badKey)
      afterRelease=()=>denied98();
    return errorResponse(e);
  }finally{
    db?.release();
    // A notification failure must never change the result of authentication.
    if(afterRelease) try{await afterRelease();}catch{}
  }
}

async function perform(db:PoolClient,owner:Owner93,s:Keys93,stamp:string,binding:string,
                       body:Input,action:string,record:(kind:SecurityEvent98,snapshot?:Snapshot98)=>void,
                       p?:Pending,previous?:string) {
  if(action==="loginStart") return ok(await ask(db,"loginFinish",binding,{stamp}));
  if(action==="loginFinish") {
    await assertion(s.keys,s.handle,p!.challenge!,body,true);
    const token=await createSession(db,previous);
    grant93(s,hash93(token));
    await saveKeys93(db,s);
    const reply=ok();
    reply.cookies.set("dmp_session",token,sessionCookieOptions);
    return reply;
  }
  if(action==="elevate"){
    await assertion(s.keys,s.handle,p!.challenge!,body);
    grant93(s,binding);
    await saveKeys93(db,s);
    return ok();
  }
  if(protectedOps.includes(action)){
    await checkPassword(body,owner);
    if(s.protected && action!=="protectStart" &&
        (s.recent?.session!==binding || s.recent.until<=Date.now())){
      return ok({stepUp:true,...await ask(db,"elevate",binding,{stamp},s.keys)});
    }
  }
  if(action==="registerStart"){
    const label=typeof body.label==="string"?body.label.trim():"";
    if(!label || label.length>40 || /[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(label))
      fail(400,"Escolha um nome de até 40 caracteres.");
    if(s.keys.length>=10) fail(409,"Remova uma chave antiga antes de cadastrar outra.");
    if(s.keys.some(k=>k.label.toLowerCase()===label.toLowerCase())) fail(409,"Escolha um nome diferente para esta chave.");
    const handle=s.handle||nonce93();
    const options=await generateRegistrationOptions({
      rpID:RP,rpName:"DMP",userName:"DMP",userDisplayName:"DMP",
      userID:Uint8Array.from(Buffer.from(handle,"base64url")),
      timeout:90000,attestationType:"none",
      excludeCredentials:s.keys.map(k=>({id:k.credentialId})),
      authenticatorSelection:{residentKey:"required",requireResidentKey:true,userVerification:"required"}
    });
    const flow=await issue(db,"registerFinish",binding,{stamp,handle,label,challenge:options.challenge});
    return ok({flow,options});
  }
  if(action==="registerFinish"){
    const key=await candidate(p!,body);
    if(s.keys.some(k=>k.credentialId===key.credentialId)) fail(409,"Esta chave já está cadastrada.");
    return ok(await ask(db,"confirmRegister",binding,{stamp,handle:p!.handle,key},[key]));
  }
  if(action==="confirmRegister"){
    const key=p!.key!;
    await assertion([key],p!.handle!,p!.challenge!,body);
    s.handle=p!.handle!;
    s.keys.push(key);
    s.revision=nonce93();
    grant93(s,binding);
    await saveKeys93(db,s);
    record("securityKeyAdded");
    return ok();
  }
  if(action==="protectStart"){
    if(!s.keys.length) fail(409,"Cadastre e teste uma chave primeiro.");
    return ok(await ask(db,"protectProve",binding,{stamp},s.keys));
  }
  if(action==="protectProve"){
    await assertion(s.keys,s.handle,p!.challenge!,body);
    await saveKeys93(db,s);
    // Raw emergency codes are shown only once. Neither logs nor the database
    // receive their plaintext, even while confirmation is pending.
    const codes=Array.from({length:6},()=>randomBytes(12).toString("hex").toUpperCase().match(/.{4}/g)!.join("-"));
    const digests=codes.map(code=>codeDigest93(code)!);
    return ok({codes,flow:await issue(db,"protectConfirm",binding,{stamp,digests})});
  }
  let kind:SecurityEvent98;
  if(action==="protectConfirm"){
    if(!s.keys.length || p?.digests?.length!==6 || !matches93(p.digests[0],body.code))
      fail(409,"Código diferente. Gere um novo conjunto de códigos.");
    kind=s.protected?"securityCodes":"securityEnabled";
    s.recovery=p.digests;
    s.protected=true;
    grant93(s,binding);
  } else if(action==="remove") {
    const index=s.keys.findIndex(k=>k.id===body.id);
    if(index<0) fail(409,"Esta chave já não está na lista.");
    if(s.protected && s.keys.length===1) fail(409,"Cadastre outra chave ou desative a proteção antes de remover a última.");
    kind="securityKeyRemoved";
    s.keys.splice(index,1);
  } else if(action==="disable"){
    if(!s.protected) fail(409,"A proteção já está desativada.");
    kind="securityDisabled";
    s.protected=false;
    s.recovery=[];
    delete s.recent;
  } else fail(400,"Operação inválida.");
  s.revision=nonce93();
  record(kind,await snapshot98(db,kind,binding));
  await revokeOthers(db,binding);
  await saveKeys93(db,s);
  return ok();
}
