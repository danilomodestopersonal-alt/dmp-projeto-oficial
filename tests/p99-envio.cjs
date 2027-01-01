'use strict';
const A=require('node:assert/strict'),vm=require('node:vm'),H=require('./p15-harness.cjs');
const {NextRequest}=require('next/server');
const {randomBytes,createECDH,createHash}=require('node:crypto');
const origin='https://dmp.invalid',token=randomBytes(32).toString('hex');
const hash=value=>createHash('sha256').update(value).digest('hex');
const key=createECDH('prime256v1');key.generateKeys();
const endpoint='https://fcm.googleapis.com/fcm/send/'+randomBytes(48).toString('base64url');
const subscription={endpoint,keys:{auth:randomBytes(16).toString('base64url'),p256dh:key.getPublicKey('base64url')}};
const input={action:'watchTest',subscription,body:'texto-externo',url:'https://example.invalid',prefs:{first:true}};
const realNow=Date.now;
let now=Date.parse('2027-01-01T21:35:00-03:00');
Date.now=()=>now;
async function test(){
 const sent=[],wait=[],limits=[],reads=[];
 let live=true,allowed=true,revision=null,matches=true,status=201,snapshots=0,writes=0,change=()=>{};
 const pub=randomBytes(48).toString('base64url'),priv=randomBytes(32).toString('hex');
 const load=H.loader({
  'node:timers/promises':{setTimeout:async ms=>{wait.push(ms);now+=ms;change()}},
  'web-push':{sendNotification:async(sub,payload,opts)=>{
   sent.push({sub,data:JSON.parse(payload),ttl:opts.TTL,when:now});
   if(status!==201)throw {statusCode:status,endpoint};
   return {statusCode:status};
  }},
  '@/lib/db':{pool:{query:async(sql,params)=>{
   reads.push({sql,params});
   return {rows:live?[{matches,revision}]:[]};
  }}},
  '@/lib/auth-attempts':{reserveAuthAttempt:async scope=>{limits.push(scope);return allowed}},
  '@/lib/auth':{browserMutationAllowed:()=>true,isAuthorized:async req=>live&&req.cookies.get('dmp_session')?.value===token},
  '@/lib/google-calendar':{googleConfigured:()=>false},
  '@/lib/notifications94/store':{
   ready94:async()=>{},signing94:async()=>({publicKey:pub,privateKey:priv}),
   status94:async()=>{snapshots++;return {active:!!revision,connected:false,publicKey:pub,prefs:{days:[2]}}},
   enable94:async()=>{writes++;return false}
  },
  '@/lib/notifications94/disconnect':{disconnect94:async()=>{writes++}}
 });
 const {POST}=load('app/api/settings/notifications/route.ts');
 async function call(expected=200,body=input,site='same-origin'){
  const req=new NextRequest(origin+'/api/settings/notifications',{method:'POST',headers:{
   origin,'sec-fetch-site':site,'content-type':'application/json',cookie:'dmp_session='+token
  },body:JSON.stringify(body)});
  const before=snapshots;
  const res=await POST(req);
  A.equal(res.status,expected);A.match(res.headers.get('cache-control'),/no-store/);
  if(expected===429)A.equal(res.headers.get('retry-after'),'60');
  A.equal(snapshots,before+(expected===200?1:0));
  const output=await res.json();
  for(const secret of [token,hash(token),endpoint,hash(endpoint),priv,subscription.keys.auth,input.body,input.url])
   A.ok(!JSON.stringify(output).includes(secret));
  return output;
 }
 await call(403,input,'cross-site');
 live=false;await call(401);live=true;
 await call(400,{...input,action:'watch'});
 await call(400,{...input,subscription:{...subscription,endpoint:'https://example.invalid'}});
 await call(400,{...input,body:'a'.repeat(8200)});
 A.equal(limits.length,0);
 allowed=false;await call(429);allowed=true;
 A.equal(reads.length,0);
 matches=false;await call(409);matches=true;
 A.equal(wait.length,0);A.equal(sent.length,0);
 const start=now;
 const off=await call();
 A.equal(off.active,false);A.match(off.message,/aceito pelo serviço/);
 A.deepEqual(off.prefs,{days:[2]});
 A.deepEqual(wait,[10000]);A.equal(sent.length,1);
 A.deepEqual(sent[0],{sub:subscription,data:{kind:'test',day:'2027-01-01',until:start+70000,watch:true},ttl:60,when:start+10000});
 revision='first';
 A.equal((await call()).active,true);A.equal(sent.length,2);
 change=()=>{live=false};await call(401);live=true;
 change=()=>{revision=null};await call(409);
 change=()=>{revision='new'};await call(409);
 change=()=>{revision='other'};await call(409);
 change=()=>{matches=false};await call(409);matches=true;
 A.equal(sent.length,2);
 change=()=>{};status=410;await call(502);status=503;await call(502);
 A.equal(sent.length,4);
 status=201;await call(200,{...input,action:'test'});
 A.equal(sent.length,5);A.equal(sent[4].data.kind,'test');
 A.deepEqual(wait,Array(9).fill(10000));A.equal(writes,0);
 A.ok(limits.every(value=>value==='push-test94'));
 for(const {sql,params} of reads){
  A.match(sql,/^SELECT /);A.match(sql,/expires_at>NOW\(\)/);
  A.deepEqual(params,[hash(token),hash(endpoint)]);
 }
 const listeners={},seen=[],opened=[];
 class Clock extends Date{constructor(...args){super(...(args.length?args:[now]))}static now(){return now}}
 const self={location:{origin},addEventListener:(type,fn)=>listeners[type]=fn,
  registration:{showNotification:(title,options)=>seen.push({title,...options})},
  clients:{openWindow:link=>opened.push(link)}};
 vm.runInNewContext(H.read('public/dmp-push94.js'),{self,Intl,Date:Clock,URL});
 function push(payload){listeners.push({data:{json:()=>({...payload,url:input.url,body:input.body})},waitUntil(){}})}
 for(const {data,when} of sent.slice(0,2)){now=when;push(data)}
 push({...sent[0].data,until:now});push({...sent[0].data,kind:'watch'});
 A.equal(seen.length,2);A.notEqual(seen[0].tag,seen[1].tag);
 A.equal(seen[0].title,'DMP · Teste do relógio');
 A.doesNotMatch(JSON.stringify(seen),/texto-externo|example\.invalid/);
 A.deepEqual(Object.keys(seen[0].data).sort(),['day','kind']);
 listeners.notificationclick({notification:{data:seen[0].data,close(){}},waitUntil(){}});
 A.deepEqual(opened,[origin+'/app?avisos=1&teste=relogio']);
 console.log('PASS P99 ENVIO • teste único após 10 s, cota, sessão, inscrição, expiração e destino do aviso.');
}
test().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{Date.now=realNow});
