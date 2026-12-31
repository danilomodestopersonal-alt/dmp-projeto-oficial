'use strict';
// Real plan, journal, executor and service. No network or persistent data.
const A=require('node:assert/strict'),load=require('./p15-harness.cjs').loader(),copy=structuredClone;
const {maintenanceHash:hash}=load('lib/calendar/personal-maintenance.ts');
const {describe86,hourLater87}=load('lib/schedule86/shared.ts');
const {gridPlan86}=load('lib/schedule86/grid.ts');
const {execute86}=load('lib/schedule86/execute.ts');
const {pull87,agenda89}=load('lib/schedule86/service.ts');
const from='2099-01-05',now='2099-01-02T11:00:00Z',operationId='test-891-operation-001';
const pending='dmp_schedule86_pending',journal='dmp_schedule86:'+operationId,links='dmp_schedule87_links';
const slot=(day,start)=>({day,start,end:hourLater87(start)});
const profile=(id,name,slots)=>({id,name,status:'ACTIVE',sessions:[],workouts:[],assessments:[],notes:'preservar',
  ...describe86(slots),schedule86:{from,slots}});
const data=[profile('a','Pessoa Alfa',[slot(1,'07:30'),slot(2,'06:30'),slot(3,'07:30'),slot(4,'10:00')]),
  profile('b','Pessoa Beta',[slot(1,'07:30'),slot(2,'06:30'),slot(3,'07:30'),slot(5,'09:00')]),
  profile('c','Pessoa Gama',[slot(1,'07:30'),slot(3,'07:30')])];
const command={kind:'student',studentId:'a',from,slots:[slot(2,'06:30'),slot(4,'06:30')]};
const master=body=>({...copy(body),etag:'"first"',eventType:'default',status:'confirmed',organizer:{self:true}});
async function scenario(){
  const events=new Map(),list=async()=>copy([...events.values()]);
  const seed=await gridPlan86({kind:'all',from},copy(data),{list},undefined,now);
  for(const s of seed.steps)events.set(s.id,master(s.body));
  const plan=await gridPlan86(copy(command),copy(data),{list},undefined,now,false,undefined,seed.links87);
  A.equal(plan.gridVersion,1);A.equal(plan.updates.length,1);A.equal(plan.updates[0].id,'a');
  A.deepEqual(plan.steps.map(s=>s.kind),['patch','patch','insert','patch']);
  const close=plan.steps[3],id=close.id;
  A.deepEqual(close.exceptions,[]);
  A.equal(close.before.extendedProperties.private.dmpFixed86,'1');
  A.equal(close.before.start.dateTime,'2099-01-08T10:00:00-03:00');
  A.equal(close.body.extendedProperties.private.dmpRetired86,String(Date.parse(close.before.start.dateTime)));
  A.deepEqual(close.body.recurrence,['RRULE:FREQ=WEEKLY;BYDAY=TH;UNTIL=20990108T130000Z','EXDATE:20990108T130000Z']);
  const cancelled={...events.get(id),status:'cancelled',etag:'"closed"',
    recurrence:['EXDATE;TZID=America/Sao_Paulo:20990108T100000','RRULE:FREQ=WEEKLY;UNTIL=20990108T130000Z;BYDAY=TH']};
  delete cancelled.extendedProperties;
  const {trainingSchedule,weeklyFrequency,schedule86}=data[0];
  const j={operationId,createdAt:now,plan,digest:hash(plan),completed:[],before:[{id:'a',trainingSchedule,weeklyFrequency,schedule86}]};
  const writes=[];
  const api={list,read:async k=>copy(events.get(k)||null),
    insert:async b=>{A.ok(!events.has(b.id));writes.push(b.id);events.set(b.id,master(b));},
    patch:async(k,body,etag)=>{
      A.equal(events.get(k).etag,etag);writes.push(k);
      if(k===id){A.deepEqual(body,close.body);events.set(k,copy(cancelled));throw Error('response lost');}
      events.set(k,{...events.get(k),...copy(body),etag:'"edited"'});
    }};
  // The checkpoint immediately before the fourth write represents the old
  // installed version. The provider has already cancelled its only slot.
  let saved;
  await execute86(j,api,async state=>{if(state.attempted===3)saved=copy(state);});
  A.deepEqual(writes,plan.steps.map(s=>s.id));A.equal(j.completed.length,4);
  A.equal(saved.completed.length,3);A.equal(saved.attempted,3);
  A.deepEqual(saved.childHashes[3],{});
  const base=new Map([[journal,saved],[pending,{operationId}],['students',copy(data)],[links,seed.links87]]);
  return {base,events,id};
}
function harness(input,fail=false){
  let {base:db,events,id}=copy(input),transaction;
  const writes=[],external=[];
  const client={async query(sql,[k,v]=[]){
    if(sql==='BEGIN'){A.ok(!transaction);transaction=copy(db);}
    else if(sql==='ROLLBACK'){db=transaction;transaction=undefined;}
    else if(sql==='COMMIT'){A.ok(transaction);transaction=undefined;}
    else if(sql.startsWith('SELECT payload'))return {rows:db.has(k)?[{payload:copy(db.get(k))}]:[]};
    else if(sql.startsWith('INSERT')||sql.startsWith('UPDATE')){
      A.ok([journal,pending,'students',links].includes(k),k);
      if(k!==journal)A.ok(transaction,'non-transactional write '+k);
      if(k==='students'&&fail){fail=false;throw Error('rollback');}
      writes.push(k);db.set(k,JSON.parse(v));
    }else A.fail(sql);
    return {rows:[]};
  }};
  const forbidden=async()=>{external.push(1);A.fail('unexpected Google write');};
  const api={list:async()=>copy([...events.values()]),read:async k=>copy(events.get(k)||null),
    patch:forbidden,insert:forbidden,remove:forbidden};
  return {id,events,external,writes,get:k=>db.get(k),pull:()=>pull87(client,async()=>api),run:()=>agenda89(client,async()=>api)};
}
async function main(){
  const fixture=await scenario(),h=harness(fixture);
  A.ok((await h.pull()).continue89);A.deepEqual(h.writes,[]);
  await h.run();
  A.deepEqual(h.get(pending),{});A.equal(h.get(journal).done,true);
  A.deepEqual(h.get('students'),[profile('a','Pessoa Alfa',command.slots),...data.slice(1)]);
  A.deepEqual(h.get(links).map(l=>[l.day,l.start,l.ids]).sort(),[
    [1,'07:30',['b','c']],[2,'06:30',['a','b']],[3,'07:30',['b','c']],[4,'06:30',['a']],[5,'09:00',['b']]]);
  A.ok(h.get(links).every(l=>l.id!==h.id));
  const writes=copy(h.writes);await h.run();
  A.deepEqual(h.writes,writes);A.equal(h.external.length,0);
  const rollback=harness(fixture,true);
  await rollback.run().catch(()=>{});
  A.deepEqual(rollback.get('students'),data);A.deepEqual(rollback.get(links),fixture.base.get(links));
  A.equal(rollback.get(pending).operationId,operationId);A.ok(!rollback.get(journal).done);
  await rollback.run();A.ok(rollback.get(journal).done);A.equal(rollback.external.length,0);
  for(const change of [
    t=>t.events.delete(t.id),
    t=>t.events.get(t.id).start.dateTime='2099-01-08T10:30:00-03:00',
    t=>t.events.get(t.id).recurrence[0]='EXDATE;TZID=America/Sao_Paulo:20990108T110000',
    t=>t.events.get(t.get(journal).plan.steps[0].id).etag='"changed"',
    t=>t.events.set('manual',{id:'manual',etag:'v1',status:'confirmed',recurringEventId:t.id,
      originalStartTime:t.events.get(t.id).start}),
    t=>t.get(journal).digest='0'.repeat(64)
  ]){
    const t=harness(fixture);change(t);await t.run().catch(()=>{});
    A.equal(t.get(pending).operationId,operationId);A.ok(!t.get(journal).done);
    A.deepEqual(t.get('students'),data);A.deepEqual(t.get(links),fixture.base.get(links));
    A.equal(t.external.length,0);
  }
  console.log('PASS P89.1 • troca, encerramento sem histórico, retomada sem reenvio, falha de gravação e divergências');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
