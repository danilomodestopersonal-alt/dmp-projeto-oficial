'use strict';
const A=require('node:assert/strict'),H=require('./p15-harness.cjs'),{randomBytes}=require('node:crypto');
const {NextRequest}=require('next/server');
const id=()=>randomBytes(32).toString('hex');
const token=id(),current=id(),password=id(),code=id(),email='demo@dmp.invalid',origin='https://dmp.invalid';
let trace=[],locked=false,protectedAccount=false,failCommit=false,quota=true,allowed=true;
const order=(...items)=>A.deepEqual(trace,items);
const data=(...rows)=>({rows});
const db={
 release(){trace.push('release')},
 async query(sql){
   if(sql==='BEGIN'){A.ok(!locked);locked=true;return data()}
   if(sql==='COMMIT'&&failCommit)throw Error('offline');
   if(sql==='COMMIT'||sql==='ROLLBACK'){locked=false;trace.push(sql);return data()}
   if(sql.startsWith('SELECT payload'))return data({payload:{email,passwordHash:'synthetic'}});
   if(sql.startsWith('UPDATE dmp_data'))return data();
   if(sql==='DELETE FROM dmp_sessions'){trace.push('revoke');return data()}
   throw Error('unexpected statement');
 }
};
let snapshot,delivered;
const load=H.loader({
 '@/lib/db':{pool:{connect:async()=>db}},
 '@/lib/auth':{isAuthorized:async()=>allowed,isValidSessionToken:async()=>allowed,browserMutationAllowed:()=>allowed,
   ensureSessionTable:async()=>{},createSession:async()=>token,sessionCookieOptions:{httpOnly:true}},
 '@/lib/auth-attempts':{reserveAuthAttempt:async()=>quota},
 '@/lib/password':{verifyPassword:async p=>p===password,needsPasswordUpgrade:()=>false,hashPassword:async()=>id()},
 '@/lib/key-state93':{readKeys93:()=>({protected:protectedAccount}),recover93:(_,c)=>c===code,grant93:()=>{},hash93:()=>id(),saveKeys93:async()=>{}},
 '@/lib/notifications94/security98':{
   denied98:async()=>{trace.push('denied');throw Error('offline')},
   login98:async(req,res,recovered)=>{delivered=res;trace.push(recovered?'recovery':'login');throw Error('offline')},
   snapshot98:async(tx,kind)=>{trace.push(tx===db&&locked?'snapshot':'wrong');return snapshot={kind,rows:[],at:Date.now()}},
   alert98:async(kind,snap)=>{trace.push(snapshot===snap&&kind===snap?.kind?kind:'wrong');throw Error('offline')}
 }
});
const login=load('app/api/auth/login/route.ts').POST,change=load('app/api/settings/access/route.ts').PUT;
async function run(route,body,expected) {
 trace=[];snapshot=delivered=null;
 const req=new NextRequest(origin+'/api/test',{method:route===login?'POST':'PUT',headers:{
   origin,'content-type':'application/json',cookie:'dmp_session='+current},body:JSON.stringify(body)});
 const res=await route(req);
 A.equal(res.status,expected);A.ok(!locked);
 const user=res.cookies.get('dmp_session')?.value;
 if(expected===200)A.equal(user,token);else A.ok(!user);
 if(delivered)A.equal(delivered,res);
}
async function test(){
 const credentials={email,password},update={email,currentPassword:password,newPassword:id()};
 allowed=false;await run(login,credentials,403);order();await run(change,update,401);order();allowed=true;
 quota=false;await run(login,credentials,429);order();quota=true;
 await run(login,{},400);order();
 await run(login,{email,password:id()},401);order('ROLLBACK','release','denied');
 await run(login,credentials,200);order('COMMIT','release','login');
 protectedAccount=true;
 await run(login,credentials,403);order('ROLLBACK','release');
 await run(login,{...credentials,recoveryCode:id()},403);order('ROLLBACK','release','denied');
 await run(login,{...credentials,recoveryCode:code},200);order('COMMIT','release','recovery');
 await run(change,{...update,currentPassword:id()},401);order('ROLLBACK','release');
 failCommit=true;
 await run(change,update,503);order('snapshot','revoke','ROLLBACK','release');
 await run(login,{...credentials,recoveryCode:code},503);order('ROLLBACK','release');
 failCommit=false;
 await run(change,update,200);order('snapshot','revoke','COMMIT','release','securityPassword');
 console.log('PASS P98 ACESSO • só operações confirmadas, recusas reais, recuperação e envio indisponível.');
}
test().catch(e=>{console.error(e);process.exitCode=1});
