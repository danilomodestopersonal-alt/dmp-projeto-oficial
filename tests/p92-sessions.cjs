'use strict';
const A=require('node:assert/strict');
const {randomBytes,createHash}=require('node:crypto');
const H=require('./p15-harness.cjs');
const token=()=>randomBytes(32).toString('hex');
const sha=t=>createHash('sha256').update(t).digest('hex');
const me=token(), phone=token(), laptop=token(), previous=token(), extra=token();
const secret=token(), userAgent='Mozilla/5.0 (Linux; Android 16; '+token()+') Chrome/123.0 Mobile Safari/537.36';
let credentials, dbRows=new Map(), rollback, quota=0, forced='', attempts=[], closed=0;
const add=(t,expired=false)=>dbRows.set(sha(t),{token_hash:sha(t),created_at:new Date(),
  expires_at:new Date(Date.now()+(expired?-1:86400000)),label:null,last_seen_at:null});
const active=v=>v&&v.expires_at>new Date();
const rows=(list=[])=>({rows:list,rowCount:list.length});
const db={
  release(){closed++;},
  async query(raw,p=[]){
    const sql=raw.replace(/\s+/g,' ').trim();
    if(sql.startsWith('CREATE TABLE'))return rows();
    if(sql.startsWith('SELECT 1 FROM dmp_sessions'))return rows(active(dbRows.get(p[0]))?[{}]:[]);
    if(sql.startsWith('INSERT INTO dmp_auth_attempts')){
      A.equal(p[0],'revoke-sessions');
      attempts.push(p[0]);
      return rows(++quota<=8?[{}]:[]);
    }
    if(sql.startsWith('INSERT INTO dmp_session_info92')){
      A.ok(active(dbRows.get(p[0])));
      Object.assign(dbRows.get(p[0]),{label:p[1],last_seen_at:new Date()});
      return rows();
    }
    if(sql==='BEGIN'){A.ok(!rollback);rollback=structuredClone(dbRows);return rows();}
    if(sql==='ROLLBACK'){A.ok(rollback);dbRows=rollback;rollback=null;return rows();}
    if(sql==='COMMIT'){A.ok(rollback);rollback=null;return rows();}
    if(sql.startsWith('SELECT payload FROM dmp_data')){
      A.ok(rollback);A.match(sql,/FOR UPDATE$/);A.deepEqual(p,['access_v1']);
      if(forced==='lost')dbRows.delete(sha(me));
      return rows([{payload:credentials}]);
    }
    if(sql.startsWith('SELECT s.token_hash')){
      if(rollback)A.match(sql,/FOR UPDATE OF s$/);
      A.match(sql,/expires_at > NOW\(\)/);
      return rows([...dbRows.values()].filter(active));
    }
    if(sql.startsWith('DELETE FROM dmp_sessions')){
      A.ok(rollback);A.match(sql,/token_hash <> \$1 AND token_hash = ANY\(\$2::text\[\]\)/);
      A.equal(p[0],sha(me));A.ok(!p[1].includes(p[0]));A.ok(!p[1].includes(sha(previous)));
      const n=p[1].filter(k=>dbRows.delete(k)).length;
      if(forced==='fault')throw Error('isolated test failure');
      return {rowCount:forced==='changed'?0:n,rows:[]};
    }
    throw Error('Unexpected query in session test');
  }
};
const load=H.loader({'@/lib/db':{pool:{...db,connect:async()=>db}}});
const routes=load('app/api/settings/sessions/route.ts'),seen=load('app/api/settings/sessions/seen/route.ts');
const {isValidSessionToken}=load('lib/auth.ts');
const {hashPassword}=load('lib/password.ts');
const headers={'content-type':'application/json','sec-fetch-site':'same-origin','x-dmp-session':'present','user-agent':userAgent};
const req=(t,body,metadata=headers)=>({method:body===undefined?'GET':'POST',nextUrl:{origin:'https://example.invalid'},
  cookies:{get:key=>key==='dmp_session'&&t?{value:t}:undefined},headers:new Headers(metadata),json:async()=>body});
async function result(p,status){
  const res=await p;
  A.equal(res.status,status);
  A.match(res.headers.get('cache-control'),/no-store/);
  const raw=await res.text();
  for(const key of [me,phone,laptop,previous,extra,secret,credentials.passwordHash,userAgent,...dbRows.keys()])
    A.ok(!raw.includes(key),'Private details must stay server-side');
  return JSON.parse(raw);
}
(async()=>{
  credentials={passwordHash:await hashPassword(secret)};
  add(me);add(phone);add(laptop);add(previous,true);
  await result(routes.GET(req(null)),401);
  await result(routes.GET(req(previous)),401);
  await result(seen.POST(req(null,{})),401);
  await result(seen.POST(req(phone,{},{})),403);
  await result(seen.POST(req(phone,{})),200);
  const list=async(t=me)=>result(routes.GET(req(t)),200);
  const first=await list(),mine=first.sessions[0],mobile=first.sessions.find(s=>s.lastSeenAt);
  A.equal(first.sessions.length,3);A.ok(mine.current);A.equal(mine.lastSeenAt,null);
  A.equal(mobile.label,'Chrome · Android');A.ok(!mobile.current);
  A.equal((await list(phone)).sessions.some(s=>s.id===mobile.id),false);
  const args={target:mobile.id,currentPassword:secret,challenge:first.challenge};
  const post=(over,status,h=headers,t=me)=>result(routes.POST(req(t,{...args,...over},h)),status);
  for(const h of [{},{...headers,'sec-fetch-site':'cross-site'},{...headers,'content-type':'text/plain'},{origin:'https://foreign.invalid','content-type':'application/json'}])
    await post({},403,h);
  await post({},401,headers,previous);
  await post({target:sha(phone)},400);
  await post({currentPassword:'x'.repeat(4097)},400);
  A.equal(attempts.length,0);
  await post({currentPassword:token()},403);
  await post({target:mine.id},409);
  await post({},409,headers,phone);
  add(extra);
  await post({target:'others'},409);
  const next=await list();
  A.ok(await isValidSessionToken(extra));
  const change={challenge:next.challenge};
  for(const [mode,status] of [['lost',401],['fault',503],['changed',409]]){
    forced=mode;await post(change,status);forced='';
    A.ok(await isValidSessionToken(phone));A.ok(await isValidSessionToken(me));A.ok(!rollback);
  }
  A.deepEqual(await post(change,200),{ok:true,removed:1});
  A.equal(await isValidSessionToken(phone),false);
  A.ok(await isValidSessionToken(laptop));A.ok(await isValidSessionToken(me));
  A.equal(closed,8);
  await post(change,429);
  A.equal(closed,8);
  quota=0;
  await post(change,409);
  const rest=await list();
  A.deepEqual(await post({target:'others',challenge:rest.challenge},200),{ok:true,removed:2});
  A.equal((await list()).sessions.length,1);
  A.ok(await isValidSessionToken(me));A.ok(dbRows.has(sha(previous)));
  A.equal(await isValidSessionToken(laptop),false);A.equal(await isValidSessionToken(extra),false);
  A.equal(rollback,null);
  console.log('PASS P92 • lista, privacidade, sessão atual, confirmação, concorrência, cota e reversão transacional.');
})().catch(e=>{console.error(e.message);process.exitCode=1;});
