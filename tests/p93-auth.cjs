'use strict';
// Local-only contract with an in-memory pg adapter. Browser assertions in this
// suite use a deterministic verifier double. The actual WebAuthn library also
// generates the challenge options and rejects an invalid assertion below.
const A=require('node:assert/strict');
const {NextRequest}=require('next/server');
const {randomBytes,createHash}=require('node:crypto');
const web=require('@simplewebauthn/server');
const H=require('./p15-harness.cjs');
const origin='https://dmp-projeto-oficial.onrender.com';
const rp=new URL(origin).hostname, email='owner@example.invalid';
const secret=()=>randomBytes(32).toString('base64url');
const digest=v=>createHash('sha256').update(v).digest('hex');
const password=secret();
let sessions=new Set(),flows=new Map(),owner,snapshot,deny=false,forceFailure=false;
const result=(rows=[])=>({rows,rowCount:rows.length});
const db={release(){},async query(raw,p=[]){
  const sql=raw.trim().replace(/\s+/g,' ');
  if(sql.startsWith('CREATE TABLE'))return result();
  if(sql.startsWith('INSERT INTO dmp_auth_attempts'))return result(deny?[]:[{}]);
  if(sql==='BEGIN'){A.ok(!snapshot);snapshot=structuredClone({sessions,flows,owner});return result();}
  if(sql==='ROLLBACK'){({sessions,flows,owner}=snapshot);snapshot=null;return result();}
  if(sql==='COMMIT'){A.ok(snapshot);snapshot=null;return result();}
  if(sql.startsWith('SELECT payload FROM dmp_data')){
    A.deepEqual(p,['access_v1']);
    if(snapshot)A.match(sql,/FOR UPDATE$/);
    return result([{payload:structuredClone(owner)}]);
  }
  if(sql.startsWith('SELECT 1 FROM dmp_sessions'))return result(sessions.has(p[0])?[{}]:[]);
  if(sql.startsWith('DELETE FROM dmp_sessions WHERE expires_at'))return result();
  if(sql.startsWith('INSERT INTO dmp_sessions')){A.ok(snapshot);sessions.add(p[0]);return result([{}]);}
  if(sql==='DELETE FROM dmp_sessions WHERE token_hash <> $1'){
    A.ok(snapshot && sessions.has(p[0]));sessions=new Set([p[0]]);return result();
  }
  if(sql.startsWith('UPDATE dmp_data')){
    A.ok(snapshot);A.equal(p[0],'access_v1');
    if(forceFailure) throw Error('synthetic failure');
    Object.assign(owner,JSON.parse(p[1]));return result([{}]);
  }
  if(sql.startsWith('DELETE FROM dmp_key_flows93 WHERE expires_at'))return result();
  if(sql.startsWith('INSERT INTO dmp_key_flows93')){
    A.ok(snapshot);flows.set(p[0],{scope:p[1],binding:p[2],data:JSON.parse(p[3])});return result([{}]);
  }
  if(sql.startsWith('DELETE FROM dmp_key_flows93 WHERE flow_hash')){
    A.match(sql,/expires_at>NOW\(\) RETURNING data/);
    A.ok(!snapshot);
    const f=flows.get(p[0]);
    if(!f || f.scope!==p[1] || f.binding!==p[2] || f.expired)return result();
    flows.delete(p[0]);return result([{data:f.data}]);
  }
  throw Error('Unexpected operation in isolated auth test.');
}};
const verify=o=>{
  A.equal(o.expectedOrigin,origin);A.equal(o.expectedRPID,rp);
  A.equal(o.expectedChallenge,o.response.challenge);A.equal(o.requireUserVerification,true);
};
const loader=H.loader({'@/lib/db':{pool:{query:db.query,connect:async()=>db}},'@simplewebauthn/server':{
  ...web,
  verifyRegistrationResponse:async o=>{
    verify(o);A.equal(o.requireUserPresence,true);
    return {verified:true,registrationInfo:{userVerified:true,credential:{
      publicKey:Uint8Array.from(randomBytes(32)),counter:0,id:o.response.id}}};
  },
  verifyAuthenticationResponse:async o=>{
    verify(o);A.equal(o.credential.id,o.response.id);
    return {verified:true,authenticationInfo:{userVerified:!o.response.unverified,credentialID:o.response.id,newCounter:o.credential.counter+1}};
  }
}});
const manage=loader('app/api/settings/passkeys/route.ts');
const signin=loader('app/api/auth/passkeys/route.ts');
const passwordLogin=loader('app/api/auth/login/route.ts');
const passwords=loader('lib/password.ts');
const sessionCookie='dmp_session',flowCookie='dmp_webauthn93';
function req(body,t,overrides={}){
  return new NextRequest(origin+'/api/settings/passkeys',{method:body?'POST':'GET',headers:{
    origin,'content-type':'application/json','sec-fetch-site':'same-origin',
    ...(t?{cookie:sessionCookie+'='+t}:{}),...overrides
  },...(body?{body:JSON.stringify(body)}:{})});
}
async function check(p,expected=200){
  const response=await p;
  A.equal(response.status,expected);
  A.match(response.headers.get('cache-control'),/no-store/);
  if(expected!==200)A.equal(response.cookies.get(sessionCookie),undefined);
  const value=await response.json();
  for(const field of [password,owner.passwordHash,...sessions,...(owner.passkeys93?.recovery||[])])
    A.equal(JSON.stringify(value).includes(field),false);
  return {value,cookies:response.cookies};
}
const signIn=(code,status=200)=>check(passwordLogin.POST(req({email,password,recoveryCode:code})),status);
let me;
const post=async(action,body={},status=200,t=me,headers={})=>(await check(manage.POST(req({action,...body},t,headers)),status)).value;
const start=async(action,label)=>post(action,{label,currentPassword:password});
const read=async()=>(await check(manage.GET(req(null,me)))).value;
function answer(p,id,extra={}){
  return {flow:p.flow,response:{id,rawId:id,challenge:p.options.challenge,type:'public-key',
    response:{clientDataJSON:Buffer.from('{}').toString('base64url')},...extra}};
}
async function register(label){
  const begin=await start('registerStart',label);
  const id=secret();
  A.equal(begin.options.rp.id,rp);
  A.equal(begin.options.authenticatorSelection.residentKey,'required');
  A.equal(begin.options.authenticatorSelection.userVerification,'required');
  const count=(await read()).keys.length;
  const test=await post('registerFinish',answer(begin,id));
  A.equal((await read()).keys.length,count);
  A.equal(test.options.allowCredentials[0].id,id);
  await post('confirmRegister',answer(test,id));
  await post('confirmRegister',answer(test,id),409);
  A.equal((await read()).keys.length,count+1);
  return id;
}
async function prepare(id){
  const p=await start('protectStart');
  const result=await post('protectProve',answer(p,id));
  A.equal(new Set(result.codes).size,6);
  for(const c of result.codes) {
    A.match(c,/^(?:[A-F0-9]{4}-){5}[A-F0-9]{4}$/);
    A.ok(!JSON.stringify([owner,...flows.values()]).includes(c));
  }
  return result;
}
async function main(){
  owner={email,passwordHash:await passwords.hashPassword(password),unrelated:99};
  const other=(await signIn()).cookies.get(sessionCookie).value;
  me=(await signIn()).cookies.get(sessionCookie).value;
  A.deepEqual(await read(),{protected:false,remaining:0,keys:[]});
  await check(manage.GET(req(null)),401);
  await post('protectStart',{currentPassword:password},409);
  await post('registerStart',{label:'a',currentPassword:password},403,me,{origin:'https://example.invalid'});
  await post('registerStart',{label:'a',currentPassword:'wrong'},403);
  await post('registerStart',{label:'a',currentPassword:password},401,secret());
  deny=true;await post('registerStart',{label:'a',currentPassword:password},429);deny=false;
  const stale=await start('registerStart','expired');
  flows.get(digest(stale.flow)).expired=true;
  await post('registerFinish',answer(stale,secret()),409);
  const first=await register('Mobile');
  const proof=await start('protectStart');
  await post('protectProve',answer(proof,first),409,other);
  await post('protectProve',answer(proof,first,{unverified:true}),403);
  await post('protectProve',answer(proof,first),409);
  const cancelled=await prepare(first);
  await post('protectConfirm',{flow:cancelled.flow,code:'no'},409);
  A.equal((await read()).protected,false);
  A.ok(sessions.has(digest(other)));
  const fresh=await prepare(first);
  await post('protectConfirm',{flow:fresh.flow,code:fresh.codes[0]});
  A.equal((await read()).protected,true);
  A.equal((await read()).remaining,6);
  A.deepEqual([...sessions],[digest(me)]);
  const keyAlias=(await read()).keys[0].id;
  A.notEqual(keyAlias,first);
  A.ok(!JSON.stringify(await read()).includes(first));
  await post('remove',{id:keyAlias,currentPassword:password},409);
  A.equal((await signIn(undefined,403)).value.recoveryRequired,true);
  await signIn(cancelled.codes[1],403);
  const errors=[],originalError=console.error;
  try {
    forceFailure=true;
    console.error=(...args)=>errors.push(args);
    await signIn(fresh.codes[1],503);
  } finally {
    console.error=originalError;
    forceFailure=false;
  }
  A.deepEqual(errors,[['Falha ao concluir login.']]);
  A.equal((await read()).remaining,6);
  A.equal(sessions.size,1);
  const recovered=(await signIn(fresh.codes[1].toLowerCase().replaceAll('-',' '))).cookies.get(sessionCookie).value;
  await signIn(fresh.codes[1],403);
  A.equal((await read()).remaining,5);
  const challenge=await start('disable');
  A.equal(challenge.stepUp,true);
  A.equal((await read()).protected,true);
  await post('elevate',answer(challenge,first));
  const second=await register('Notebook');
  await post('remove',{id:keyAlias,currentPassword:password});
  A.ok(!sessions.has(digest(recovered)));
  A.equal((await read()).keys.length,1);
  const replacement=await prepare(second);
  await post('protectConfirm',{flow:replacement.flow,code:replacement.codes[0]});
  await signIn(fresh.codes[0],403);
  const login=await check(signin.POST(req({action:'loginStart'})));
  const cookie=login.cookies.get(flowCookie);
  A.ok(cookie.httpOnly && cookie.secure && cookie.sameSite==='strict');
  A.equal(login.value.options.userVerification,'required');
  A.ok(!login.value.options.allowCredentials?.length);
  const response=answer(login.value,second);
  response.response.response.userHandle=owner.passkeys93.handle;
  const finish=t=>signin.POST(req({action:'loginFinish',...response},null,{cookie:flowCookie+'='+t}));
  await check(finish(secret()),409);
  const success=await check(finish(cookie.value));
  A.ok(success.cookies.get(sessionCookie).httpOnly);
  await check(finish(cookie.value),409);
  const again=await start('disable');
  A.equal(again.stepUp,true);
  await post('elevate',answer(again,second));
  await start('disable');
  A.equal((await read()).protected,false);
  A.equal((await read()).remaining,0);
  A.equal((await read()).keys.length,1);
  await signIn();
  A.equal(owner.unrelated,99);
  A.ok(!snapshot);
  // Real library contract: empty responses never authenticate.
  await A.rejects(()=>web.verifyAuthenticationResponse({response:{},expectedOrigin:origin,expectedRPID:rp,
    expectedChallenge:secret(),credential:{id:secret(),counter:0,publicKey:Uint8Array.of(0)},requireUserVerification:true}));
  console.log('PASS P93 • cadastro confirmado, origem, vínculo com sessão, proteção opcional, códigos, troca de chave e recuperação.');
}
main().catch(e=>{console.error('Falha na validação de acesso P93.',e.stack?.split('\n').filter(s=>s.includes('p93-auth.cjs')).slice(0,3).join('\n'));process.exitCode=1;});
