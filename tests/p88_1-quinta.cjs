'use strict';
// Real planner, scope validation, schedule service and route. Only the calendar
// repair itself is mocked here. Its wire-level tests live in p88_1-historico.
const A=require('node:assert/strict'), H=require('./p15-harness.cjs'),copy=structuredClone;
const Real=global.Date,fixture=require('./p88-cadastros.cjs');
const {date}=require('./p86-grade.cjs');
const linksKey='dmp_schedule87_links',active='dmp_schedule86_pending',manual='dmp_schedule863_manual';
function exceptions(j,id,day,start,end,skips,edits=[]){
  const row=j.plan.steps.find(t=>t.id===id);
  row.before.start=date(day,start);
  row.before.end=date(day,end);
  const first=Date.parse(row.before.start.dateTime);
  row.exceptions=[...skips,...edits].sort((a,b)=>a-b).map(i=>({
    id:id+'-child-'+i,etag:'v'+i,...(skips.includes(i)?{status:'cancelled',original:first+604800000*i}:{})
  }));
}
async function setup(overrides={}){
  const x=await fixture(),j=copy(x.jr),operationId=j.operationId;
  const op='dmp_schedule86:'+operationId;
  exceptions(j,'rec40730','2026-07-30','07:30','08:00',[0,1,2,5,6,7,9,10,14,15,16,21,22],[8,18]);
  exceptions(j,'rec41130','2026-08-20','11:30','12:00',[1,2,3,5,6,7,8,9,10,11,12,13,18,19]);
  const writes=[];
  let held=false,inTransaction=false,repairs=0,hook,external=false,failCommit=false;
  const client={release(){},async query(sql,params=[]){
    if(sql.includes('pg_try_advisory_lock')){
      const locked=!held&&!external;
      if(locked)held=true;
      return {rows:[{locked}]};
    }
    if(sql.includes('pg_advisory_unlock')){A.ok(held);held=false;return {rows:[]};}
    if(sql==='BEGIN')inTransaction=true;
    if(sql==='COMMIT'||sql==='ROLLBACK')inTransaction=false;
    if(sql.startsWith('UPDATE')||sql.startsWith('INSERT')){
      A.ok(held);writes.push(params[0]);
      if(failCommit&&params[0]===linksKey)throw Error('synthetic database failure');
    }
    return x.client.query(sql,params);
  }};
  const load=H.loader({
    ...overrides,
    '@/lib/db':{pool:{query:client.query,connect:async()=>client}},
    '@/lib/auth':{isAuthorized:async()=>true},
    '@/lib/widget/devices':{sameOrigin:()=>true},
    '@/lib/google-calendar':{getGoogleAccessToken:async()=>({accessToken:'local'}),setGoogleCookies:()=>A.fail()}
  });
  const {maintenanceHash:hash}=load('lib/calendar/personal-maintenance.ts');
  const {derive88,registrations88,current88,key88,released88}=load('lib/schedule86/cadastros88.ts');
  j.digest=hash(j.plan);
  const {plan:p,digest}=derive88(j),backup=key88(operationId);
  const before=x.prior.filter(st=>p.updates.some(a=>a.id===st.id)).map(({id,weeklyFrequency,trainingSchedule})=>({id,weeklyFrequency,trainingSchedule}));
  const state={operationId,digest,createdAt:j.createdAt,before,linksBefore:[],anchors:{},published:[],
    progress:{},pending:[5,6,7,8],issues:['old message']};
  for(const [i,step] of p.steps.entries()){
    const children=Object.fromEntries((step.exceptions||[]).map(child=>[child.id,hash(child)]));
    state.progress[i]=i===6||i===8?{attempted:0,completed:[],childHashes:{0:children}}:{completed:['ok-'+i]};
  }
  const links=released88(p,state);
  state.published=links.map(l=>l.id);
  const students=registrations88(copy(x.prior),p);
  const q=load('lib/schedule86/quinta881.ts'),scope=q.scope881(j,state);
  A.equal(scope.old7.id,'rec40730');A.equal(scope.old11.id,'rec41130');
  A.equal(links.length,31);A.equal(q.links881(scope,students,links).length,33);
  const corrupt=copy(state);delete corrupt.progress[6].childHashes[0][scope.old7.exceptions[0].id];
  A.throws(()=>q.scope881(j,corrupt));
  for(const [k,v] of [[op,j],[backup,state],[manual,p.manual863],[linksKey,links],
    ['students',students],[active,{}],[current88,{operationId}]])x.db.set(k,copy(v));
  q.repairCalendar881=async(a,state,api,receipt,save)=>{
    A.equal(a.digest,scope.digest);
    A.ok(held&&!inTransaction);
    repairs++;
    if(hook)await hook();
    const backup={synthetic:true};
    const proof={backup,checksum:hash(backup),digest:a.digest,verified:[6,8]};
    await save(proof);
    return proof;
  };
  const route=load('app/api/students/schedule/route.ts');
  const pending=async()=>{const r=await route.GET({});A.equal(r.status,200);return (await r.json()).pending;};
  const request={action:'fix881',operationId,digest:scope.digest,confirmed:true};
  const send=async extra=>{
    const r=await route.POST({json:async()=>({...request,...extra})});
    return {...await r.json(),status:r.status};
  };
  return {get db(){return x.db;},route,load,client,j,state,students,links,writes,op,backup,current88,pending,request,send,
    get held(){return held;}, get repairs(){return repairs;},
    busy:v=>external=v,callback:fn=>hook=fn,rollback:v=>failCommit=v};
}
async function check(){
  const t=await setup(),view=await t.pending();
  A.equal(view.repair881,true);A.ok(view.partial88&&view.cadastros88);
  A.equal(view.preview.digest,t.request.digest);A.notEqual(view.preview.digest,t.state.digest);
  A.equal(view.cancelled881.length,14);A.equal(view.cancelled881[0],'2026-08-27');A.equal(view.cancelled881.at(-1),'2026-12-31');
  A.ok(!view.issues88.includes('old message'));
  for(const extra of [{confirmed:false},{digest:'f'.repeat(64)},{digest:t.state.digest},
    {operationId:'different-operation-881'},{action:'apply88',digest:t.state.digest}]){
    const rejected=await t.send(extra);A.ok([400,409].includes(rejected.status),JSON.stringify(extra));
    A.equal(t.held,false);
  }
  t.busy(true);A.equal((await t.send()).status,409);t.busy(false);
  const st=t.db.get('students').find(r=>r.id==='s13');
  const saved=copy(st);st.schedule86.slots.find(slot=>slot.day===4).start='09:00';
  A.equal((await t.send()).status,409);Object.assign(st,saved);
  const occupied={id:'third-party',day:4,start:'07:00',ids:['test-other']};
  t.db.get(linksKey).push(occupied);A.equal((await t.send()).status,409);t.db.get(linksKey).pop();
  A.equal(t.repairs,0);A.deepEqual(t.writes,[]);
  let resume,entered;
  const start=new Promise(resolve=>{entered=resolve;});
  const pause=new Promise(resolve=>{resume=resolve;});
  t.callback(async()=>{entered();await pause;});
  const accepted=t.send();
  await Promise.race([start,accepted.then(v=>A.fail(v.message||'missing calendar request'))]);
  A.equal((await t.send()).status,409);A.equal(t.repairs,1);
  resume();const result=await accepted;
  A.equal(result.status,200,result.message);A.equal(result.done,true);A.deepEqual(result.data,t.students);
  A.equal(t.held,false);A.equal(await t.pending(),null);
  A.deepEqual(t.db.get('students'),t.students);A.deepEqual(t.db.get(t.op),t.j);
  A.equal(t.db.get(t.backup).done,true);A.deepEqual(t.db.get(t.backup).before,t.state.before);
  const links=t.db.get(linksKey);A.equal(links.length,33);A.equal(links.flatMap(l=>l.ids).length,51);
  for(const l of t.links)A.deepEqual(links.find(x=>x.id===l.id),l);
  A.deepEqual(links.filter(x=>!t.state.published.includes(x.id)).map(x=>x.start).sort(),['07:00','10:00']);
  const again=await t.send();A.ok(again.done===true||again.status===409);
  A.equal(t.repairs,1);A.equal(t.writes.filter(k=>k===linksKey).length,1);A.ok(!t.writes.includes('students'));
  const u=await setup();u.rollback(true);
  const rejected=await u.send();A.notEqual(rejected.done,true);
  A.deepEqual(u.db.get(linksKey),u.links);A.deepEqual(u.db.get('students'),u.students);
  A.ok((await u.pending()).repair881);A.ok(!u.writes.includes('students'));
  u.rollback(false);A.equal((await u.send()).done,true);A.equal(u.db.get(linksKey).length,33);
  console.log('PASS P88.1 • duas pendências de quinta, prévia, proteção da versão anterior, concorrência, 33 vínculos, 51 treinos e retomada sem gravar alunos.');
}
module.exports=setup;
if(require.main===module)check().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{global.Date=Real;});
