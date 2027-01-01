'use strict';
// Only synthetic requests, in-memory transactions and local doubles. Neither the
// push service nor real owners, passkeys, sessions or calendars are consulted.
const A=require('node:assert/strict');
const {NextRequest}=require('next/server');
const {randomBytes,createHash}=require('node:crypto');
const H=require('./p15-harness.cjs');
const origin='https://dmp-projeto-oficial.onrender.com';
const secret=()=>randomBytes(32).toString('base64url');
const digest=v=>createHash('sha256').update(v).digest('hex');
const session=secret(),currentPassword=secret(),token=secret();
const rows=(...rows)=>({rows,rowCount:rows.length});
let owner={email:'owner@example.invalid',passwordHash:secret()},before,failCommit=false;
let snapshot,request,returned,failPush=false;
const trace=[],flows=new Map();
const db={release(){trace.push('release');},async query(sql,p=[]){
  if(sql.startsWith('CREATE TABLE'))return rows();
  if(sql==='BEGIN'){before=structuredClone(owner);return rows();}
  if(sql==='ROLLBACK'){trace.push('rollback');owner=before;return rows();}
  if(sql==='COMMIT'){if(failCommit)throw Error('synthetic failure');trace.push('commit');return rows();}
  if(sql.startsWith('SELECT payload FROM dmp_data'))return rows({payload:structuredClone(owner)});
  if(sql.startsWith('SELECT 1 FROM dmp_sessions'))return rows({});
  if(sql.startsWith('DELETE FROM dmp_sessions WHERE token_hash <>')){
    trace.push('revoke');return rows();
  }
  if(sql.startsWith('UPDATE dmp_data')){Object.assign(owner,JSON.parse(p[1]));return rows({});}
  if(sql.startsWith('DELETE FROM dmp_key_flows93 WHERE expires_at'))return rows();
  if(sql.startsWith('INSERT INTO dmp_key_flows93')){
    flows.set(p[0],{scope:p[1],binding:p[2],data:JSON.parse(p[3])});return rows();
  }
  if(sql.startsWith('DELETE FROM dmp_key_flows93 WHERE flow_hash')){
    const flow=flows.get(p[0]);
    if(!flow||flow.scope!==p[1]||flow.binding!==p[2])return rows();
    flows.delete(p[0]);return rows({data:flow.data});
  }
  throw Error('Unexpected SQL in isolated test.');
}};
function sent(value){trace.push(value);if(failPush)throw Error('synthetic push failure');}
const load=H.loader({
  '@/lib/db':{pool:{connect:async()=>db,query:db.query}},
  '@/lib/auth':{isAuthorized:async()=>true,ensureSessionTable:async()=>{},createSession:async()=>token,sessionCookieOptions:{}},
  '@/lib/auth-attempts':{reserveAuthAttempt:async()=>true},
  '@/lib/password':{verifyPassword:async p=>p===currentPassword},
  '@/lib/notifications94/security98':{
    async snapshot98(client,kind,binding){
      trace.push(client===db&&binding===digest(session)?'snapshot:'+kind:'wrong binding');
      return snapshot={kind,rows:[],at:Date.now()};
    },
    async alert98(kind,snap){
      sent((kind==='securityKeyAdded'?snap===undefined:snap===snapshot&&snap?.kind===kind)?kind:'wrong snapshot');
    },
    async login98(req,response,recovery){
      returned=response;
      sent(req===request&&response.cookies.get('dmp_session')?.value===token&&recovery===false?'login':'wrong login');
    },
    async denied98(){sent('denied');}
  },
  '@simplewebauthn/server':{
    generateRegistrationOptions:async()=>({challenge:secret()}),
    generateAuthenticationOptions:async()=>({challenge:secret()}),
    verifyRegistrationResponse:async o=>({verified:true,registrationInfo:{userVerified:true,credential:{
      publicKey:Uint8Array.from(randomBytes(32)),counter:0,id:o.response.id}}}),
    verifyAuthenticationResponse:async o=>({verified:true,authenticationInfo:{
      userVerified:!o.response.unverified,credentialID:o.response.id,newCounter:o.credential.counter+1}})
  }
});
const manage=load('app/api/settings/passkeys/route.ts'),login=load('app/api/auth/passkeys/route.ts');
const success=['commit','release'],rejected=['rollback','release'];
const revoking=kind=>['snapshot:'+kind,'revoke',...success,kind];
let cookie;
async function post(action,body={},expected=success,status=200){
  const signIn=action.startsWith('login');
  snapshot=returned=undefined;
  trace.length=0;
  request=new NextRequest(origin+'/api/'+(signIn?'auth':'settings')+'/passkeys',{method:'POST',headers:{
    origin,'content-type':'application/json','sec-fetch-site':'same-origin',
    cookie:signIn?'dmp_webauthn93='+(cookie||''):'dmp_session='+session
  },body:JSON.stringify({action,...body})});
  const response=await (signIn?login:manage).POST(request);
  A.equal(response.status,status,action);
  A.deepEqual(trace,expected,action);
  if(action==='loginStart')cookie=response.cookies.get('dmp_webauthn93').value;
  if(action==='loginFinish'&&status===200)A.equal(returned,response);
  if(status!==200)A.equal(response.cookies.get('dmp_session'),undefined);
  return response.json();
}
function answer(p,id,unverified=false){
  return {flow:p.flow,response:{id,rawId:id,type:'public-key',unverified,response:{
    clientDataJSON:Buffer.from('{}').toString('base64url'),userHandle:owner.passkeys93?.handle}}};
}
async function register(label){
  const id=secret(),begin=await post('registerStart',{label,currentPassword});
  const proof=await post('registerFinish',answer(begin,id));
  await post('confirmRegister',answer(proof,id),[...success,'securityKeyAdded']);
  await post('confirmRegister',answer(proof,id),[],409);
  return id;
}
async function protection(id,kind){
  const begin=await post('protectStart',{currentPassword});
  const proof=await post('protectProve',answer(begin,id));
  if(!kind)return post('protectConfirm',{flow:proof.flow,code:'invalid'},rejected,409);
  await post('protectConfirm',{flow:proof.flow,code:proof.codes[0]},revoking(kind));
}
async function main(){
  const first=await register('A');
  await post('protectProve',answer(await post('protectStart',{currentPassword}),first,true),rejected,403);
  await protection(first,null);
  await protection(first,'securityEnabled');
  await protection(first,'securityCodes');
  const alias=owner.passkeys93.keys[0].id;
  await post('remove',{id:alias,currentPassword},rejected,409);
  delete owner.passkeys93.recent;
  const challenge=await post('disable',{currentPassword});
  A.equal(challenge.stepUp,true);
  await post('elevate',answer(challenge,first));
  const second=await register('B');
  failCommit=true;
  await post('remove',{id:alias,currentPassword},['snapshot:securityKeyRemoved','revoke',...rejected],503);
  failCommit=false;
  await post('remove',{id:alias,currentPassword},revoking('securityKeyRemoved'));
  await post('disable',{currentPassword},revoking('securityDisabled'));
  await post('disable',{currentPassword},rejected,409);
  const bad=answer(await post('loginStart'),second,true);
  await post('loginFinish',bad,[...rejected,'denied'],403);
  await post('loginFinish',bad,[],409);
  const pending=answer(await post('loginStart'),second);
  failCommit=true;
  await post('loginFinish',pending,rejected,503);
  failCommit=false;
  failPush=true;
  await post('loginFinish',answer(await post('loginStart'),second),[...success,'login']);
  await post('loginFinish',answer(await post('loginStart'),second,true),[...rejected,'denied'],403);
  await protection(second,'securityEnabled');
  A.equal(owner.passkeys93.protected,true);
  console.log('PASS P98 CHAVES | confirmação, troca de códigos, remoção, acesso, recusa e falhas isoladas');
}
main().catch(error=>{console.error(error);process.exitCode=1;});
