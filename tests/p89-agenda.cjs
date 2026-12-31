'use strict';
const A=require('node:assert/strict'),setup=require('./p88_1-quinta.cjs');
async function scenario(){
  const events=new Map(),writes=[];
  const api={read:async id=>structuredClone(events.get(id)||null),list:async()=>[...events.values()],
    insert:()=>A.fail(),patch:()=>A.fail(),remove:()=>A.fail()};
  const x=await setup({'@/lib/calendar/retired89':{retired89:async e=>e?.id==='rec40730'},
    '@/lib/schedule86/google862':{googleApi862:()=>api},
    './duplicates89':{cleanDates89:async(_a,old,dest)=>{
      writes.push([old,dest]);return {remaining:0,removed:3,checked:true,skipped:0};
    }}});
  const hash=x.load('lib/calendar/personal-maintenance.ts').maintenanceHash;
  const a=x.load('lib/schedule86/quinta881.ts').scope881(x.j,x.state);
  const backup={from:a.digest,a:{parent:{...a.old7.before,created:'2026-06-01T00:00:00Z'}}};
  const key='dmp_schedule881:'+x.j.operationId;
  x.db.set(key,{digest:a.digest,backup,checksum:hash(backup),verified:[]});
  for(const step of [a.new7,a.new10]){
    events.set(step.id,{...structuredClone(step.body),id:step.id,etag:'live',organizer:{self:true},status:'confirmed'});
  }
  const post=async(action='agenda89',extra={})=>{
    const r=await x.route.POST({json:async()=>({action,...extra})});
    return {...await r.json(),status:r.status};
  };
  return {x,post,a,writes,events};
}
async function check(){
  const {x,post,a,writes}=await scenario();
  const initial=structuredClone(x.db.get('students'));
  A.ok((await x.pending()).automatic89);
  A.equal((await post('agenda89',{id:'other'})).status,400);
  A.equal((await x.send()).status,409);
  A.ok((await post('pull')).continue89);A.equal(x.writes.length,0);
  x.busy(true);A.equal((await post()).status,409);x.busy(false);
  x.rollback(true);A.notEqual((await post()).status,200);x.rollback(false);
  A.equal(x.db.get('dmp_schedule87_links').length,31);
  A.equal(x.db.has('dmp_schedule89_calendar'),false);
  const attemptsBeforeCommit=x.writes.length;
  const active=await post();
  A.equal(active.status,200,JSON.stringify(active));A.ok(active.continue89);
  A.equal(await x.pending(),null);
  A.deepEqual(writes,[]);A.equal(x.repairs,0);
  const links=x.db.get('dmp_schedule87_links');
  A.equal(links.length,33);A.equal(links.flatMap(l=>l.ids).length,51);
  A.ok(!links.some(l=>[a.old7.id,a.old11.id].includes(l.id)));
  A.deepEqual(x.db.get('dmp_schedule89_calendar').before,x.links);
  A.ok(!(await post()).continue89);A.equal((await post()).status,200);
  A.deepEqual(writes,[[a.old7.id,a.new7.id]]);
  A.deepEqual(x.db.get('students'),initial);A.ok(!x.writes.includes('students'));
  A.equal(x.writes.slice(attemptsBeforeCommit).filter(k=>k==='dmp_schedule87_links').length,1);
  const edited=await scenario();
  A.ok((await edited.post()).continue89);
  edited.events.get(edited.a.new7.id).summary='Outra aula';
  A.ok(!(await edited.post()).continue89);
  A.equal(edited.writes.length,0);
  for(const mutate of [
    t=>t.events.delete(t.a.new10.id),
    t=>t.events.get(t.a.new7.id).start.dateTime='2027-01-07T09:00:00-03:00',
    t=>t.x.db.get('dmp_schedule87_links')[0].ids=['unauthorized'],
    t=>t.x.db.get('students').find(s=>s.schedule86?.slots.length).schedule86.slots[0].start='11:12',
    t=>t.x.db.get('dmp_schedule881:'+t.x.j.operationId).checksum='corrupt'
  ]){
    const t=await scenario();mutate(t);
    A.notEqual((await t.post()).status,200);A.equal(t.x.writes.length,0);A.equal(t.writes.length,0);
  }
  console.log('PASS P89 • 33 horários, 51 treinos, restauração transacional, versão antiga bloqueada e cadastros preservados');
  await require('./p89-feed.cjs')();
  await require('./p89-dates.cjs')();
}
check().catch(e=>{console.error(e);process.exitCode=1});
