'use strict';
// Real planner + route, transactional fake Postgres and Google in memory.
// No credentials, student data or event IDs from production.
const A=require('node:assert/strict'),H=require('./p15-harness.cjs'),copy=structuredClone;
const {people,events:seed,now,date,all}=require('./p86-grade.cjs');
const Real=Date;
global.Date=class extends Real {constructor(...a){super(...(a.length?a:[now]));}static now(){return Real.parse(now)}};
const k='dmp_schedule86:',links='dmp_schedule87_links',ptr='dmp_schedule86_pending';
const old='old-early-four-steps',id='p87-interrupted-at-start',backupKey='dmp_schedule88:'+id;
async function fixture(){
 const students=copy(people),events=copy(seed),writes=[];
 for(let i=0;i<11;i++)students.push({...copy(students[1]),id:'inact'+i,name:'Arquivado '+i,status:'ARCHIVED'});
 students[7].trainingSchedule='Segundas 11h30 e sextas 11h00';
 students[7].weeklyFrequency='2x semana';
 students[5].notes='Não alterar';
 students[0].sessions=[{id:'demo',date:'2026-11-15',workoutName:'Aula',completedExercises:[]}];
 students[1].assessments=[{id:'demo2',date:'2026-12-31',measurements:{example:1},photos:[]}];
 students[3].workouts=[{id:'demo3',name:'Ficha',exercises:[]}];
 const prior=copy(students);
 for(const [key,ids] of Object.entries({rec20630:[12,14],rec20730:[13,15],rec30830:[4,5],rec40730:[13],rec41130:[1],rec50830:[4,20,23],rec51100:[1,7]})){
   const p=events.get(key).extendedProperties.private;
   p.dmpRosterRuleDemo=JSON.stringify({...JSON.parse(p.dmpRosterRuleDemo),ids:ids.map(n=>'s'+n)});
 }
 for(const code of ['rec10900','rec11130','rec20630','rec40730','rec41130']){
  const e=events.get(code);if(code==='rec10900'){e.status='tentative';e.summary=students[6].name;}
  for(let i=0;i<(code==='rec10900'?10:9);i++){
    const eventId=code+'-old-'+i;
    const originalStartTime={dateTime:new Date(Date.parse(e.start.dateTime)+i*604800000).toISOString()};
    events.set(eventId,{id:eventId,etag:'old'+i,status:'cancelled',recurringEventId:code,originalStartTime});
  }
 }
 let db=new Map([['students',students]]),tx,badSave=false,fault='',dropped=false,live=false;
 const client={release(){},async query(sql,[key,v]=[]){
    if(sql==='BEGIN'){A.ok(!tx);tx=copy(db);}
    else if(sql==='COMMIT'){A.ok(tx);tx=undefined;}
    else if(sql==='ROLLBACK'){db=tx;tx=undefined;}
    else if(sql.includes('pg_try_advisory_lock'))return {rows:[{locked:true}]};
    else if(sql.includes('pg_advisory_unlock'))return {rows:[]};
    else if(sql.startsWith('SELECT payload'))return {rows:db.has(key)?[{payload:copy(db.get(key))}]:[]};
    else if(sql.startsWith('UPDATE')||sql.startsWith('INSERT')){
      if(key==='students'&&badSave)throw Error('forced rollback');
      db.set(key,JSON.parse(v));
    }else A.fail(sql);
    return {rows:[]};
 }};
 function write(eid,change){
    A.ok(!tx);
    if(live){
      A.equal(db.get(backupKey).before.length,24);
      A.ok(db.get('students').filter(s=>s.schedule86).length>=24);
      A.ok(!['rec10900','rec30930','rec11130','rec11330','rec31330','rec41330'].includes(eid));
    }
    if(fault===eid)throw Error('offline');
    writes.push(eid);
    events.set(eid,{...events.get(eid),...copy(change),id:eid,organizer:{self:true},etag:'write-'+writes.length});
 }
 const api={
    list:async()=>{A.ok(!tx);return copy([...events.values()]);},read:async id=>copy(events.get(id)||null),
    patch:async(id,b,t)=>{A.equal(events.get(id).etag,t);write(id,b);},
    insert:async b=>{A.ok(!events.has(b.id));write(b.id,b);if(!dropped&&live){dropped=true;throw Error('reply lost');}}
 };
 const actual=H.loader()('lib/calendar/personal-maintenance.ts');
 const load=H.loader({
   '@/lib/db':{pool:{query:client.query,connect:async()=>client}},
   '@/lib/auth':{isAuthorized:async()=>true},'@/lib/widget/devices':{sameOrigin:()=>true},
   '@/lib/google-calendar':{getGoogleAccessToken:async()=>({accessToken:'local'}),setGoogleCookies:()=>A.fail()},
   '@/lib/calendar/personal-maintenance':{...actual,personalCalendarApi:()=>api}
 });
 const service=load('lib/schedule86/service.ts'),route=load('app/api/students/schedule/route.ts');
 const {buildPlan86,publicPlan86}=load('lib/schedule86/plan.ts');
 const {gridPlan86}=load('lib/schedule86/grid.ts');
 const op=await buildPlan86(all,students,api,now);
 A.equal(op.steps.length,38);A.equal(op.steps[4].id,'rec10900');
 const j={operationId:old,createdAt:now,plan:op,completed:[],attempted:4,digest:publicPlan86(op).digest,before:[]};
 for(const st of op.steps.slice(0,4)){write(st.id,st.body);j.completed.push(events.get(st.id).etag);}
 db.set(k+old,copy(j));db.set('dmp_schedule862_check:'+old,{outcome:'refused',code:400,protectedHash:'e'.repeat(64),prior:j.digest});
 const hold={studentId:'s6',seriesIds:['rec10900','rec30930']};
 const p=await gridPlan86(all,students,api,j,now,false,hold);
 A.equal(p.steps.length,31);A.equal(p.steps[0].id,'rec11130');
 const first=p.steps[0];
 const jr={operationId:id,createdAt:now,plan:p,digest:publicPlan86(p).digest,completed:[],attempted:0,before:[],childHashes:{0:{}}};
 for(const e of events.values())if(e.recurringEventId===first.id){jr.childHashes[0][e.id]='previous';e.etag+='changed';}
 db.set(k+id,copy(jr));db.set(ptr,{operationId:id});write(first.id,first.body);
 const preserved=copy(events);
 writes.length=0;live=true;
 const post=async body=>{const r=await route.POST({json:async()=>body});return {...await r.json(),status:r.status};};
 const pending=async()=> (await(await route.GET({})).json()).pending;
 const preview=await pending();
 A.equal(preview.cadastros88,true);A.equal(preview.partial88,false);
 const v=preview.preview;A.deepEqual([v.students,v.visits,v.changes,v.rows.filter(r=>r.action==='keep').length,v.exceptions.length],[24,51,12,23,3]);
 const request={action:'apply88',operationId:id,digest:v.digest,confirmed:true};
 const run=overrides=>post({...request,...overrides});
 return {prior,preserved,get db(){return db},events,writes,run,pending,api,service,client,post,jr,
   fault:id=>fault=id,bad:v=>badSave=v};
}
async function main(){
 const x=await fixture();
 A.equal((await x.run({confirmed:false})).status,400);
 A.equal((await x.run({digest:'0'.repeat(64)})).status,409);
 A.equal((await x.run({action:'execute',digest:x.jr.digest,command:all})).status,409);
 x.db.get('students')[1].trainingSchedule='Seg 05:00';
 A.equal((await x.run()).status,409);x.db.set('students',copy(x.prior));
 x.bad(true);A.equal((await x.run()).status,502);x.bad(false);
 A.equal(x.db.has(backupKey),false);A.equal(x.db.get(ptr).operationId,id);
 A.deepEqual(x.db.get('students'),x.prior);A.equal(x.writes.length,0);
 x.db.get('students')[5].notes='Nota registrada enquanto a prévia estava aberta';
 x.prior[5].notes=x.db.get('students')[5].notes;
 const tuesday=x.jr.plan.steps.find(s=>s.kind==='insert'&&s.body.start.dateTime.startsWith('2027-01-05'));
 x.fault(tuesday.id);
 const partial=await x.run();
 A.equal(partial.status,200,partial.message);A.equal(partial.done,false);
 A.ok(partial.pending.issues88.some(s=>s.includes('07:00')));
 A.equal(x.writes.length,9);A.ok(!x.writes.includes('rec20630'));A.ok(!x.writes.includes('rec20730'));
 A.equal((await x.pending()).partial88,true);
 A.equal(x.db.get(links).length,30);
 const edit={kind:'student',studentId:'s14',slots:[{day:2,start:'10:00'}],from:all.from};
 A.equal((await x.post({action:'preview',command:edit})).status,409);
 const different={...edit,studentId:'s24',slots:[{day:5,start:'16:00'}]};
 A.equal((await x.post({action:'preview',command:different})).status,200);
 const event=x.events.get('rec21800'),snapshot=copy(event);
 Object.assign(event,{start:date('2026-10-20','07:00'),end:date('2026-10-20','08:00'),etag:'external'});
 A.equal((await x.post({action:'pull'})).count,0);
 x.events.set('rec21800',snapshot);
 x.fault('');
 const result=await x.run();
 A.equal(result.done,true,JSON.stringify(result.pending?.issues88));
 A.equal(result.data.length,37);A.equal(result.data.filter(s=>s.schedule86).length,24);
 A.equal(x.db.get(links).length,33);
 A.equal(x.db.get(links).flatMap(l=>l.ids).length,51);
 A.equal(x.db.get(backupKey).before.find(s=>s.id==='s7').trainingSchedule,x.prior[7].trainingSchedule);
 A.deepEqual(x.db.get(k+id),x.jr);
 A.equal(x.writes.length,12);A.equal(new Set(x.writes).size,12);
 for(const [i,s] of result.data.entries()){
   if(i===6||i>=25){A.deepEqual(s,x.prior[i]);continue;}
   const fields=({weeklyFrequency,trainingSchedule,schedule86,...all})=>all;
   A.deepEqual(fields(s),fields(x.prior[i]));
 }
 for(const [id,e] of x.preserved)if(!x.writes.includes(id))A.deepEqual(x.events.get(id),e);
 A.equal(await x.pending(),null);
 A.equal((await x.run()).done,true);A.equal(x.writes.length,12);
 const repeat=await x.post({action:'preview',command:all});
 A.equal(repeat.status,200,repeat.message);A.equal(repeat.preview.changes,0);
 const moved=x.events.get('rec11830');moved.start=date('2026-10-19','19:00');moved.end=date('2026-10-19','20:00');moved.etag='external';
 const outcome=await x.post({action:'pull'});A.equal(outcome.count,1,outcome.warning);
 A.ok(x.db.get('students')[10].trainingSchedule.includes('19:00'));
 A.equal(x.writes.length,12);
 const split=copy(moved);
 split.id='dmptime-split-demo';
 split.extendedProperties.private.dmpPrevious87=moved.id;split.extendedProperties.private.dmpTimeOperationV1='op';
 split.start=date('2027-01-11','19:30');split.end=date('2027-01-11','20:30');
 moved.recurrence[0]+=';UNTIL=20270110T025959Z';x.events.set(split.id,split);
 A.equal((await x.post({action:'pull'})).count,1);
 A.ok(x.db.get('students')[10].trainingSchedule.includes('19:30'));
 const z=await fixture();
 z.fault(tuesday.id);A.equal((await z.run()).done,false);
 for(const [day,rule] of [['05','COUNT=8;BYDAY=TU'],['05','UNTIL=20270207T112959Z'],['04','BYDAY=MO,TU']]){
  z.events.set('extra',{id:'extra',start:date('2027-01-'+day,'07:00'),recurrence:['RRULE:FREQ=WEEKLY;'+rule]});
  z.fault('');
  const clash=await z.run();
  A.equal(clash.done,false);A.ok(clash.pending.issues88[0].includes('Outro evento'));A.equal(z.writes.length,9);
  z.events.delete('extra');
 }
 const move={kind:'student',studentId:'s4',from:'2027-01-11',slots:[{day:1,start:'08:00'},{day:3,start:'09:00'},{day:5,start:'08:00'}]};
 const planned=await z.post({action:'preview',command:move});
 A.equal(planned.status,200,planned.message);
 const apply=await z.post({action:'execute',command:move,digest:planned.preview.digest,operationId:'move-during-rebuild',confirmed:true});
 A.equal(apply.done,true,apply.message);z.fault('');
 A.equal((await z.run()).done,true);A.equal(z.db.get(links).length,33);
 A.deepEqual(z.db.get(links).filter(l=>l.day===3&&l.ids.includes('s4')).map(l=>l.start),['09:00']);
 const add={kind:'student',studentId:'s25',from:'2027-01-11',slots:[{day:1,start:'07:30'},{day:4,start:'21:30'}]};
 const approved=await z.post({action:'preview',command:add});
 A.equal(approved.status,200,approved.message);
 const addResult=await z.post({action:'execute',command:add,digest:approved.preview.digest,operationId:'new-student-without-schedule',confirmed:true});
 A.equal(addResult.done,true,addResult.message);
 A.equal(z.db.get(links).find(l=>l.day===1&&l.start==='07:30').ids.length,4);
 const y=await fixture();
 y.events.get('rec11130').start=date('2026-10-19','12:00');
 A.equal((await y.run()).status,409);A.equal(y.writes.length,0);
 A.deepEqual(y.db.get('students'),y.prior);
 console.log('PASS P88 • 37 cadastros preservados, 24 horários fixos, 51 treinos, 33 inícios, 23 mantidos, 12 mudanças, três cancelamentos, erro isolado, backup, retomada e retorno do Google.');
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{global.Date=Real});
else module.exports=fixture;
