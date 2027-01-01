'use strict';
const A=require('node:assert/strict'),H=require('./p15-harness.cjs');
const {NextRequest,NextResponse}=require('next/server'),{randomBytes}=require('node:crypto');
const oldSecret=process.env.GOOGLE_CLIENT_SECRET;
process.env.GOOGLE_CLIENT_SECRET=randomBytes(32).toString('hex');
const realNow=Date.now,at=Date.parse('2027-01-04T14:00:00-03:00');
let time=at,live=true,enabled=true,savepoint=false,fail=false,phase='accepted',deletes=0;
Date.now=()=>time;
const sends=[],queue=[],rows=(...rows)=>({rows});
const initial=H.loader({'@/lib/db':{pool:{}}});
const {defaults94,defaults98}=initial('lib/notifications94/policy.ts');
const {encryptGoogle}=initial('lib/widget/devices.ts');
const recipient={revision:'rev-a',destination:'mobile',subscription_cipher:encryptGoogle(JSON.stringify({endpoint:'sample'})),
  prefs:{...defaults94,security:{...defaults98,access:true,key:true,password:true,protection:true,recovery:true}},
  expires_at:new Date(at+86400000),retiring:false};
const query=async sql=>{
 if(sql.startsWith('SELECT n.revision')){
   if(fail)throw Error('read failed');
   return enabled?rows({...recipient,retiring:savepoint}):rows();
 }
 if(sql.startsWith('SAVEPOINT')){savepoint=true;return rows()}
 if(sql.startsWith('ROLLBACK TO')){fail=false;return rows()}
 if(sql.startsWith('RELEASE SAVEPOINT')){savepoint=false;return rows()}
 if(sql.startsWith('SELECT 1 FROM dmp_push94'))return live?rows({}):rows();
 if(sql.startsWith('DELETE FROM dmp_push94')){deletes++;return rows()}
 throw Error('unexpected SQL');
};
const load=H.loader({
 'next/server':{after:task=>queue.push(task)},'@/lib/db':{pool:{query}},
 './push':{subscription94:s=>s,destination94:s=>s.endpoint==='sample'?'mobile':'other',
   transmit94:async(sub,keys,kind,until,night)=>{sends.push([kind,until,night]);return phase}},
 './store':{signing94:async()=>({})}
});
const {login98,snapshot98,alert98}=load('lib/notifications94/security98.ts');
const cookie='__Host-dmp_known98';
const req=value=>new NextRequest('https://test.invalid/api/auth/login',{headers:{cookie:cookie+'='+value}});
async function log(value='',recovery=false) {
 const response=NextResponse.json({ok:true});
 await login98(req(value),response,recovery);
 return response.cookies.get(cookie);
}
async function settle(...kinds){
 A.equal(sends.length,0);
 for(const run of queue.splice(0))await run();
 A.deepEqual(sends.map(a=>a[0]),kinds);
 A.ok(sends.every(x=>x[1]>time&&x[1]<=time+120000&&x[2]===false));sends.length=0;
}
async function test(){
 enabled=false;A.equal(await log(),undefined);await settle();
 enabled=true;
 const value=await log();
 A.ok(value.secure&&value.httpOnly&&value.path==='/'&&!value.domain&&value.maxAge===90*86400);
 await settle('securityAccess');
 A.equal(await log(value.value),undefined);await settle();
 await log(value.value,true);await settle('securityRecovery');
 await log('invalid');await settle('securityAccess');
 await log('',true);await settle('securityRecovery');
 recipient.prefs.security.recovery=false;await log('',true);await settle('securityAccess');
 recipient.prefs.security.recovery=true;
 await alert98('securityKeyAdded');live=false;await settle();
 const prior=await snapshot98({query},'securityPassword');
 A.ok(!savepoint&&prior.rows.length===1);
 await alert98('securityDisabled',prior);await settle();
 await alert98('securityPassword',prior);await settle('securityPassword');
 fail=true;
 const unavailable=await snapshot98({query},'securityPassword');
 A.ok(!fail&&!savepoint);await alert98('securityPassword',unavailable);await settle();
 live=true;await alert98('securityCodes');time+=125000;await settle();
 time=at;phase='expired';
 await alert98('securityEnabled');await settle('securityEnabled');A.equal(deletes,1);
 recipient.prefs.pauseUntil='2027-01-04';await alert98('securityKeyRemoved');await settle();
 recipient.prefs.pauseUntil='';
 time=at+91*86400000;recipient.expires_at=new Date(time+86400000);
 A.ok((await log(value.value))?.value);await settle('securityAccess');
 console.log('PASS P98 ENVIO • sessão, reconhecimento, aviso final, falha de leitura, preferências e validade.');
}
test().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{
 Date.now=realNow;if(oldSecret===undefined)delete process.env.GOOGLE_CLIENT_SECRET;else process.env.GOOGLE_CLIENT_SECRET=oldSecret;
});
