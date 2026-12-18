'use strict';
const A=require('node:assert/strict'),H=require('./p15-harness.cjs'),crypto=require('node:crypto');
const empty={rows:[]},sessions=new Map(),attempts=new Map(),trace=[];
let access,snapshot,clock=0,failInsert=false,failDelete=false;
const db={release(){},async query(raw,args=[]){
 const sql=raw.trim().replace(/\s+/g,' ');trace.push(sql);
 if(sql==='BEGIN'){snapshot={access:structuredClone(access),sessions:structuredClone(sessions)};return empty;}
 if(sql==='COMMIT'){snapshot=null;return empty;}
 if(sql==='ROLLBACK'){if(snapshot){access=snapshot.access;sessions.clear();for(const [k,v] of snapshot.sessions)sessions.set(k,v);snapshot=null;}return empty;}
 if(sql.startsWith('CREATE TABLE'))return empty;
 if(sql.startsWith('INSERT INTO dmp_auth_attempts')){let row=attempts.get(args[0]);if(!row||row.expiry<=clock)row={count:0,expiry:clock+60};if(row.count>=8)return empty;row.count++;attempts.set(args[0],row);return {rows:[{attempts:row.count}]};}
 if(sql.startsWith('SELECT payload FROM dmp_data'))return {rows:[{payload:structuredClone(access)}]};
 if(sql.startsWith('UPDATE dmp_data')){access={...access,...JSON.parse(args[1])};return empty;}
 if(sql==='DELETE FROM dmp_sessions'){sessions.clear();return empty;}
 if(sql.startsWith('DELETE FROM dmp_sessions WHERE expires_at'))return empty;
 if(sql.startsWith('DELETE FROM dmp_sessions WHERE token_hash')){if(failDelete)throw Error('synthetic failure');sessions.delete(args[0]);return empty;}
 if(sql.startsWith('INSERT INTO dmp_sessions')){if(failInsert)throw Error('synthetic failure');sessions.set(args[0],true);return empty;}
 if(sql.startsWith('SELECT 1 FROM dmp_sessions'))return {rows:sessions.has(args[0])?[{}]:[]};
 throw Error(sql);
}};
const L=H.loader({'@/lib/db':{pool:{query:db.query,connect:async()=>db}}});
const P=L('lib/password.ts'),S=L('lib/auth.ts'),Login=L('app/api/auth/login/route.ts'),Change=L('app/api/settings/access/route.ts'),Logout=L('app/api/auth/logout/route.ts');
const email='synthetic@example.invalid',original='test-password-original',next='test-password-changed';
const req=(method,body,token,site='same-origin',origin)=>({method,json:async()=>body,headers:new Headers({...site?{'sec-fetch-site':site}:{},...origin?{origin}:{}}),nextUrl:new URL('https://dmp.test'),cookies:{get:()=>token?{value:token}:undefined}});
const login=(password=original,site='same-origin')=>Login.POST(req('POST',{email,password},undefined,site));
const change=(token,password=original,newPassword=next)=>Change.PUT(req('PUT',{email,currentPassword:password,newPassword},token));
const token=r=>r.cookies.get('dmp_session')?.value;
(async()=>{
 const oldSalt=crypto.randomBytes(16),oldHash='scrypt$'+oldSalt.toString('hex')+'$'+crypto.scryptSync(original,oldSalt,64).toString('hex');
 A.equal(await P.verifyPassword(original,oldHash),true);A.equal(await P.verifyPassword('wrong',oldHash),false);
 for(const bad of ['scrypt$$','scrypt$00$00','scrypt$'+ '00'.repeat(16)+'$','scrypt$'+'xx'.repeat(16)+'$'+'00'.repeat(64),null])A.equal(await P.verifyPassword(original,bad),false);
 A.equal(await P.verifyPassword(original,P.legacyPasswordHash(original)),true);
 A.equal(await P.verifyPassword(original,await P.hashPassword(original)),true);
 access={email,passwordHash:P.legacyPasswordHash(original),keep:'preserved'};
 A.equal((await login(original,'cross-site')).status,403);
 A.equal(S.browserMutationAllowed(req('POST',null,null,'','https://foreign.test')),false);
 A.equal(S.browserMutationAllowed(req('POST',null,null,'','https://dmp.test')),true);
 for(let i=0;i<8;i++)A.equal((await login('wrong')).status,401);
 const mark=trace.length;A.equal((await login()).status,429);A.ok(!trace.slice(mark).some(s=>s.startsWith('SELECT payload')));
 clock=60;const a=await login(),b=await login();A.equal(a.status,200);A.equal(b.status,200);
 const t1=token(a),t2=token(b);A.match(t1,/^[a-f0-9]{64}$/);A.notEqual(t1,t2);A.ok(!sessions.has(t1));A.ok(sessions.has(crypto.createHash('sha256').update(t1).digest('hex')));
 A.equal(access.keep,'preserved');A.equal(P.needsPasswordUpgrade(access.passwordHash),false);
 const readStart=trace.length;A.equal(await S.isAuthorized(req('GET',null,t1)),true);A.ok(trace.slice(readStart).every(s=>s.startsWith('SELECT')));
 A.equal(await S.isAuthorized(req('POST',null,t1,'cross-site')),false);
 A.equal((await change(t1,'wrong')).status,401);A.equal((await change(t1,original,'short')).status,400);
 failInsert=true;A.equal((await change(t1)).status,503);failInsert=false;
 A.equal(await P.verifyPassword(original,access.passwordHash),true);A.equal(await S.isValidSessionToken(t2),true);
 const c=await change(t1);A.equal(c.status,200);const t3=token(c);A.equal(await S.isValidSessionToken(t1),false);A.equal(await S.isValidSessionToken(t2),false);A.equal(await S.isValidSessionToken(t3),true);A.equal(await P.verifyPassword(next,access.passwordHash),true);
 failDelete=true;const failed=await Logout.POST(req('POST',null,t3));A.equal(failed.status,503);A.equal(token(failed),undefined);A.equal(await S.isValidSessionToken(t3),true);
 failDelete=false;const success=await Logout.POST(req('POST',null,t3));A.equal(success.status,200);A.equal(token(success),'');A.equal(await S.isValidSessionToken(t3),false);
 const config=L('next.config.ts').default;const headers=await config.headers();A.ok(headers.every(r=>r.headers.some(h=>h.key==='Cache-Control'&&h.value.includes('no-store'))));
 const ui=H.read('components/DmpApp.tsx');A.match(ui,/if \(!response.ok \|\| !result.ok\)/);A.match(ui,/window.location.replace\("\/login"\)/);
 console.log('PASS S3 • formato legado, hashes inválidos, limitação, origem, sessões, troca atômica, rollback, logout, cache e cabeçalhos.');
})().catch(e=>{console.error(e);process.exitCode=1;});
