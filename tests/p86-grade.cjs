'use strict';
const A=require('node:assert/strict'),H=require('./p15-harness.cjs');
const original=H.loader()('lib/students/lifecycle.ts');
const load=H.loader({'@/lib/students/lifecycle':{...original,saoPauloDate:()=> '2026-12-30'}});
const {describe86}=load('lib/schedule86/shared.ts');
const {buildPlan86,publicPlan86}=load('lib/schedule86/plan.ts');
const {gridPlan86}=load('lib/schedule86/grid.ts');
const {pending86,preview86,synchronize86}=load('lib/schedule86/service.ts');
const {InvalidCalendarChange86}=load('lib/schedule86/recovery.ts');
const {matchCalendarEvents}=load('lib/widget/home-source.ts');
const {calendarRoster}=load('lib/calendar/roster.ts');
const from='2027-01-04',now='2026-12-30T12:00:00Z', all={kind:'all',from};
const clock=global.Date;
const profiles=[
 "1-05:30 4-05:30 5-05:30",
 "1-07:30 2-06:30 3-07:30 4-10:00",
 "1-07:30 3-07:30",
 "1-07:30 3-07:30",
 "1-08:00 3-08:00 5-08:00",
 "1-08:30 3-08:30",
 "1-09:30 3-09:30",
 "1-11:30 5-11:00",
 "1-13:30",
 "1-13:30 3-13:30 4-13:30",
 "1-18:30 3-18:30 5-17:30",
 "2-05:30 3-05:30 4-05:30",
 "2-06:30 5-05:30",
 "2-07:00 4-07:00",
 "2-07:00 5-07:30",
 "2-07:30 3-06:30 5-07:30",
 "2-18:00 4-18:00",
 "2-18:00 4-18:00",
 "3-05:30 5-05:30",
 "3-05:30 5-06:30",
 "3-13:30 5-08:30",
 "4-10:30",
 "4-18:00",
 "5-08:30",
 "5-15:00"
];
const key=(d,h)=>d+'-'+h;
const earlier=['1-08:30','1-09:30','2-07:00','3-08:00','4-07:00','4-10:00','5-08:00'];
const oldOnly=['1-09:00','4-07:30','4-11:30'];
const half=['1-07:30','3-09:30','5-08:30','4-07:30','4-11:30'];
const hm=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
const add=(start,n)=>hm(Number(start.slice(0,2))*60+Number(start.slice(3))+n);
const date=(day,h)=>({dateTime:day+'T'+h+':00-03:00',timeZone:'America/Sao_Paulo'});
const pad=n=>String(n).padStart(2,'0');
const s=v=>({day:+v[0],start:v.slice(2),end:add(v.slice(2),60)});
const people=profiles.concat('').map((p,i)=>({id:'s'+i,name:'Demo '+i,status:'ACTIVE',sessions:[],assessments:[],workouts:[],
  ...describe86(p?p.split(' ').map(s):[])}));
const events=new Map();
for(const k of new Set(profiles.flatMap(p=>p.split(' ')).filter(t=>!earlier.includes(t)).concat(oldOnly))){
  const {day,start}=s(k),end=add(start,half.includes(k)?30:60);
  const ids=people.filter((_,i)=>profiles[i]?.split(' ').includes(k)).map(x=>x.id);
  if(!ids.length)ids.push(k==='1-09:00'?'s6':'s1');
  const id='rec'+k.replace(/[-:]/g,''),dt='2026-10-'+pad(18+day);
  const initial={op:'p86-demo',scope:'following',at:1,from:date(dt,start).dateTime,eventId:id,ids,add:[],remove:[]};
  events.set(id,{id,summary:'Aula',start:date(dt,start),end:date(dt,end),etag:'ver1',organizer:{self:true},
    extendedProperties:{private:{dmpRosterRuleDemo:JSON.stringify(initial)}},recurrence:['RRULE:FREQ=WEEKLY;BYDAY='+['','MO','TU','WE','TH','FR'][day]]});
  if(start==='13:30')events.set('ex'+id,{id:'ex'+id,etag:'cancel',recurringEventId:id,status:'cancelled',originalStartTime:date('2027-01-'+pad(3+day),start)});
}
let fault=false,conflict=false,refusal=false,patches=0,inserts=0,dbWrites=0;
const api={
 read:async id=>structuredClone(events.get(id)||null),list:async()=>structuredClone([...events.values()]),
 patch:async(id,body,etag)=>{
   A.equal(events.get(id).etag,etag);
   if(refusal)throw new InvalidCalendarChange86('regra de repetição',true);
   if(conflict)throw Error('offline');
   const next={...events.get(id),...body,etag:'new'+(++patches)};events.set(id,next);return next;
 },
 insert:async body=>{
   A.ok(!events.has(body.id));inserts++;events.set(body.id,{...body,organizer:{self:true},etag:'insert'+inserts});
   if(fault){fault=false;conflict=true;throw Error('lost reply');}
 }
};
const ptr='dmp_schedule86_pending',prefix='dmp_schedule86:',oldId='operation86-test-legacy',id='operation86-test-new';
let db=new Map(),backup;
const client={async query(sql,params=[]){
 const [k,v]=params;
 if(sql==='BEGIN')backup=structuredClone(db);
 else if(sql==='COMMIT')backup=undefined;
 else if(sql==='ROLLBACK'){db=backup;backup=undefined;}
 else if(sql.startsWith('SELECT payload'))return {rows:db.has(k)?[{payload:structuredClone(db.get(k))}]:[]};
 else if(sql.startsWith('UPDATE')||sql.startsWith('INSERT')){db.set(k,JSON.parse(v));dbWrites++;}
 else throw Error(sql);
 return {rows:[]};
}};
async function test(){
 // Reproduce the interrupted legacy operation against the in-memory calendar.
 const p=await buildPlan86(all,people,api,now);
 A.equal(p.steps.length,38);A.equal(p.view.exceptions.length,3);
 const j={operationId:oldId,plan:p,digest:publicPlan86(p).digest,completed:[],attempted:4,createdAt:now,before:[]};
 for(const step of p.steps.slice(0,4)){
   if(step.kind==='patch')await api.patch(step.id,step.body,step.before.etag);else await api.insert(step.body);
   j.completed.push(events.get(step.id).etag);
 }
 const before=structuredClone(j);db=new Map([['students',people],[ptr,{operationId:oldId}],[prefix+oldId,j]]);
 A.equal((await pending86(client)).needsReview,true);
 const start=async(req)=>synchronize86(client,req,async()=>api);
 await A.rejects(start({operationId:oldId,command:all,digest:j.digest}),/nova grade/);
 await A.rejects(preview86(client,all,api,'stale'));
 const realDate=Date;
 // Freeze the application clock in memory. This regression must survive 2027.
 global.Date=class extends realDate {constructor(...args){super(...(args.length?args:[now]));}static now(){return realDate.parse(now);}};
 const preview=await preview86(client,all,api,oldId);
 A.deepEqual([dbWrites,patches,inserts],[0,3,1]);
 const rows=preview.rows.filter(r=>r.after.length);
 A.deepEqual([rows.length,preview.students,preview.visits,preview.exceptions.length],[35,25,53,3]);
 A.ok(rows.every(r=>r.end===add(r.start,half.includes(key(r.day,r.start))?30:60)));
 A.equal(new Set(rows.map(r=>key(r.day,r.start))).size,35);
 for(const [i,profile] of profiles.entries()){
   const starts=rows.filter(r=>r.after.includes('Demo '+i)).map(r=>key(r.day,r.start)).sort();
   A.deepEqual(starts,profile.split(' ').sort());
 }
 A.ok(!preview.warnings.some(x=>x.includes('3 alunos')));
 A.deepEqual(rows.find(r=>r.day===1&&r.start==='09:30').after,['Demo 6']);
 A.equal(rows.find(r=>r.day===2&&r.start==='07:30').after.length,1);
 A.equal(rows.find(r=>r.day===5&&r.start==='08:30').after.length,2);
 A.equal(rows.find(r=>r.day===4&&r.start==='10:30').after.length,1);
 const req={operationId:id,command:all,digest:preview.digest,replaceId:oldId};
 await A.rejects(start({...req,digest:'0'.repeat(64)}));
 A.equal(dbWrites,0);
 refusal=true;await A.rejects(start({...req,operationId:id+'-refused'}),/HTTP 400/);
 A.equal((await pending86(client)).operationId,oldId);A.deepEqual(db.get(prefix+oldId),before);
 refusal=false;fault=true;
 await A.rejects(start(req),/offline/);
 const pending=await pending86(client);A.equal(pending.needsReview,false);A.equal(pending.operationId,id);
 A.deepEqual(db.get(prefix+oldId),before);A.deepEqual(db.get('students'),people);
 conflict=false;const saved=await start({...req,replaceId:undefined});
 A.equal(await pending86(client),null);A.equal(saved.filter(x=>x.schedule86).length,25);
 A.equal(saved[25].schedule86,undefined);
 const both=[patches,inserts];await start(req);A.deepEqual([patches,inserts],both);
 const after=await gridPlan86(all,saved,api,undefined,now);
 A.deepEqual([after.steps.length,after.updates.length],[0,0]);
 A.equal(events.get(p.steps[3].id).start.dateTime.slice(11,16),'08:30');
 const snapshots=[];
 for(const e of events.values()){
   if(!e.recurrence||e.recurrence.some(r=>/COUNT=|UNTIL=/.test(r)))continue;
   const day=new Date(e.start.dateTime).getUTCDay(),t=e.start.dateTime.slice(11,16);
   const event={id:e.id,summary:e.summary,calendarRoster:calendarRoster(e.extendedProperties.private),
    start:date('2027-01-'+pad(10+day),t).dateTime,end:date('2027-01-'+pad(10+day),add(t,60)).dateTime};
   const ids=matchCalendarEvents([event],saved)[0].matchedStudentIds;
   snapshots.push(...ids.map(id=>id+'@'+day+'-'+t));
 }
 A.deepEqual(snapshots.sort(),saved.flatMap(st=>(st.schedule86?.slots||[]).map(t=>st.id+'@'+key(t.day,t.start))).sort());
 const special=start=>({kind:'student',studentId:'s25',from,slots:[{day:1,start,end:add(start,60)}]});
 const overlap=await gridPlan86(special('08:00'),saved,api,undefined,now);
 A.equal(overlap.steps.length,1);
 A.deepEqual(overlap.view.rows.map(r=>[r.day,r.start,r.after.length]),[[1,'08:00',2]]);
 const free=await gridPlan86(special('14:45'),saved,api,undefined,now);
 A.equal(free.steps.length,1);
 const full=await gridPlan86(special('07:30'),saved,api,undefined,now);
 A.equal(full.view.rows.find(r=>r.day===1&&r.start==='07:30').after.length,4);
 A.ok(!full.view.warnings.some(w=>/3 alunos|4 participantes/.test(w)));
 console.log('PASS P87 • nova prévia obrigatória, 25 alunos, 53 atendimentos, 35 inícios, histórico e 3 cancelamentos preservados');
 console.log('PASS P87 • reserva atômica, retomada após interrupção, sem duplicar, aulas simultâneas, quatro participantes e horário especial');
}
if(require.main===module)test().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{global.Date=clock;});
// Reuse the same anonymous 25-student fixture in the separate recovery test.
else module.exports={events,people,now,from,all,date};
