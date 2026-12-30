'use strict';
const A=require('node:assert/strict'), load=require('./p15-harness.cjs').loader();
const {buildPlan86,publicPlan86,command86}=load('lib/schedule86/plan.ts');
const {readSlots86,describe86}=load('lib/schedule86/shared.ts');
const {calendarRoster}=load('lib/calendar/roster.ts');
const {matchCalendarEvents}=load('lib/widget/home-source.ts');
const now='2026-12-30T19:00:00Z', from='2027-01-04', all={kind:'all',from};
const point=(date,time)=>({dateTime:date+'T'+time+':00-03:00',timeZone:'America/Sao_Paulo'});
const student=(id,name,trainingSchedule='',weeklyFrequency='',ref='old')=>({
  id,name,status:'ACTIVE',trainingSchedule,weeklyFrequency,sessions:ref?[{calendarEvent:{id:ref+'_20261207T093000Z'}}]:[]
});
const master=(extra={})=>({id:'old',summary:'Alva Baltazar',etag:'a',organizer:{self:true},
  start:point('2026-12-07','06:30'),end:point('2026-12-07','07:30'),
  recurrence:['RRULE:FREQ=WEEKLY;BYDAY=MO'],...extra});
const occurrence=(status='cancelled',date=from,extra={})=>({
  id:'ex'+date,etag:'ex1',status,recurringEventId:'old',originalStartTime:point(date,'06:30'),...extra});
const individual=(studentId,slots,date=from)=>({kind:'student',studentId,slots,from:date});
const slot=(day,start,end)=>({day,start,end});
const run=(students,events,command=all,clock=now)=>buildPlan86(command,students,{list:async q=>{
  A.deepEqual(q,{singleEvents:'false',showDeleted:'true'});return structuredClone(events);
}},clock);
function apply(plan,students,events){
 for(const u of plan.updates)Object.assign(students.find(s=>s.id===u.id),u);
 for(const s of plan.steps)if(s.kind==='patch'){
   const e=events.find(x=>x.id===s.id);A.equal(s.before.etag,e.etag);Object.assign(e,s.body,{etag:e.etag+'p'});
 }else{
   A.match(s.id,/^[a-v0-9]{5,}$/);A.ok(!events.some(e=>e.id===s.id));
   events.push({...s.body,organizer:{self:true},etag:'inserted'});
 }
}
function lookup(e,students,date,single={}){
 const roster=calendarRoster(single,e.extendedProperties?.private);
 return matchCalendarEvents([{id:e.id+'_20261207T093000Z',recurringEventId:e.id,summary:e.summary,
  start:point(date,e.start.dateTime.slice(11,16)).dateTime,end:point(date,e.end.dateTime.slice(11,16)).dateTime,calendarRoster:roster}],students)[0];
}
async function test(){
 const x=student('a','Alva Modelo','Segundas e quartas 6h30','2x por semana');
 const y=student('b','Baltazar Neves','Seg 07:00, ter 06:30 e qua 06:30','3 x semana');
 const z=student('z','Zuleica Teste'), archival={...student('t','Tito Antigo','texto livre'),status:'ARCHIVED'};
 const base=[x,y,z,archival];
 A.deepEqual(readSlots86(x),[slot(1,'06:30','07:30'),slot(3,'06:30','07:30')]);
 A.deepEqual(readSlots86(z),[]);
 A.equal(readSlots86({...y,weeklyFrequency:'2x semana'}),null);
 A.equal(readSlots86({...x,trainingSchedule:'Seg qua 6h30 quinzenal'}),null);
 A.deepEqual(readSlots86({...z,weeklyFrequency:'Seg, Qua e Qui 13h30'}).map(s=>s.day),[1,3,4]);
 A.deepEqual(readSlots86({...z,...describe86(readSlots86(y))}),readSlots86(y));
 for(const bad of [[],[slot(0,'01:00','02:00')],[slot(1,'25:00','26:00')],[slot(1,'07:00','07:00')],[slot(1,'07:00','08:00'),slot(1,'07:30','08:30')]]){
   if(bad.length)A.throws(()=>command86(individual('a',bad),'2026-12-30'));
 }
 A.throws(()=>command86({...all,from:'2027-02-30'},'2026-12-30'));
 A.throws(()=>command86({...all,from:'2026-12-29'},'2026-12-30'));
 await A.rejects(run(base,[],individual('t',[])),/ativo/);
 await A.rejects(run([archival,{...x,trainingSchedule:'seg ou qui'}],[]),/Confira/);
 const students=structuredClone(base),events=[master(),occurrence(),master({id:'kids',summary:'Kids Vermelha',start:point('2026-12-07','06:00')})];
 const p=await run(students,events);
 A.deepEqual([p.view.students,p.view.visits,p.view.rows.length,p.steps.length,p.updates.length],[2,5,4,4,2]);
 A.equal(p.view.exceptions.length,2);
 A.equal(p.steps.filter(s=>s.kind==='patch').length,1);
 A.deepEqual(p.view.rows.map(s=>s.after.length),[1,1,1,2]);
 A.equal(p.steps[0].body.recurrence,undefined);
 A.ok(p.steps[1].body.recurrence.includes('EXDATE:20270104T100000Z'));
 A.equal(publicPlan86(p).digest,publicPlan86(await run([...students].reverse(),[...events].reverse())).digest);
 A.notEqual(publicPlan86(p).digest,publicPlan86(await run(students,[master({etag:'b'}),...events.slice(1)])).digest);
 apply(p,students,events);
 const old=events[0];
 A.deepEqual(lookup(old,students,'2026-12-28').matchedStudentIds,['a','b']);
 A.deepEqual(lookup(old,students,'2027-01-11').matchedStudentIds,['a']);
 A.equal(lookup(old,students,'2027-01-11').summary,x.name);
 A.deepEqual(lookup(old,students,'2027-01-11',{dmpRosterV1:JSON.stringify({op:'once',scope:'single',at:1,
  eventId:'special',from:'2027-01-11T06:30:00-03:00',ids:['b'],remove:[],add:[]})}).matchedStudentIds,['b']);
 const again=await run(students,events);
 A.equal(again.steps.length+again.updates.length,0);
 const solo=await run(students,events,individual('a',[slot(1,'07:00','08:00')],'2027-01-11'));
 A.equal(solo.updates.length,1);A.equal(solo.updates[0].weeklyFrequency,'1x por semana');
 A.deepEqual(solo.view.rows.map(s=>s.action),['close','update','update']);
 A.deepEqual(solo.view.rows.map(s=>s.after.length),[0,2,1]);
 A.ok(solo.steps[0].body.recurrence[0].includes('UNTIL=20270111T092959Z'));
 apply(solo,students,events);
 const next=await run(students,events,solo.command);
 A.equal(next.steps.length+next.updates.length,0);
 const clear=await run(students,events,individual('a',[],'2027-01-11'));
 A.deepEqual(clear.view.rows[0].after,[y.name]);A.equal(clear.updates[0].trainingSchedule,'');
 A.equal(clear.steps.length,1);
 const shared=[student('a','Alva Modelo','Seg 6h30'),student('b','Baltazar Neves','Seg 06h30')];
 shared[0].sessions.push({source:'ABSENCE',date:from,absenceMode:'ADVANCE_CANCELLATION'});
 const plan=await run(shared,[]), inserted=plan.steps[0].body;
 A.deepEqual(lookup(inserted,shared,from).matchedStudentIds,['b']);
 A.equal(lookup(inserted,shared,'2027-01-11').matchedStudentIds.length,2);
 const oneOff={id:'special',summary:'Reserva',start:point(from,'06:30'),end:point(from,'07:30')};
 const other=await run([x],[oneOff]);A.ok(other.steps[0].body.recurrence.includes('EXDATE:20270104T093000Z'));
 const moved=occurrence('confirmed','2027-01-18',{start:point('2027-01-19','11:30'),end:point('2027-01-19','12:30')});
 const closing=await run([x],[master({summary:'Alva'}),moved],individual('a',[]));
 A.equal(closing.steps.length,1);A.equal(closing.steps[0].exceptions[0].id,moved.id);
 A.ok(closing.steps[0].body.recurrence[0].includes('UNTIL=20270118T093000Z'));
 A.equal(closing.steps[0].body.recurrence[1],'EXDATE:20270104T093000Z,20270111T093000Z');
 const future=[master({summary:'Alva'}),moved],one=[structuredClone(x)];
 apply(closing,one,future);
 A.equal((await run(one,future,individual('a',[]))).steps.length,0);
 const sameDay=await run([x],[master({summary:'Alva'})],individual('a',[slot(1,'12:00','13:00')]),'2027-01-04T11:00:00Z');
 A.ok(sameDay.steps.find(s=>s.kind==='insert').body.recurrence.includes('EXDATE:20270104T150000Z'));
 const shorter=await run([x],[master({summary:'Alva',end:point('2026-12-07','07:00')})]);
 A.equal(shorter.updates[0].schedule86.slots[0].end,'07:00');
 const duration=await run([x],[master({summary:'Alva'}),occurrence()],individual('a',[slot(1,'06:30','07:15')]));
 A.deepEqual(duration.steps.map(s=>s.kind),['patch','insert']);
 A.ok(duration.steps[1].body.recurrence.includes('EXDATE:20270104T093000Z'));
 await A.rejects(run([x,y],[master()],individual('a',[slot(1,'06:30','07:15')])),/compartilhada/);
 const today=await run([x],[],all,'2027-01-04T11:00:00Z');
 A.ok(today.steps[0].body.start.dateTime.startsWith('2027-01-11'));
 for(const e of [master({organizer:{self:false}}),master({attendees:[{self:false}]}),master({locked:true}),
    master({summary:'Reunião particular'}),master({recurrence:['RRULE:FREQ=WEEKLY;INTERVAL=2']}),master({id:'new-id'})])
   await A.rejects(run(base,[e]));
 await A.rejects(run(base,[master(),master({id:'old_R20261214T093000'})]),/duas aulas/);
 const unrelated=await run(base,[master({summary:'Almoço',start:point('2026-12-07','12:00'),end:point('2026-12-07','13:00')})]);
 A.ok(unrelated.steps.every(step=>step.kind==='insert'));
 console.log('PASS P86 • grade semanal, início, histórico, aulas compartilhadas, exceções, troca de horário e repetição segura');
}
test().catch(e=>{console.error(e);process.exitCode=1});
