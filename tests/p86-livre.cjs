'use strict';
// Exercise the actual schedule service and the Home reader against local
// Calendar and PostgreSQL doubles. The harness rejects any outgoing fetch.
const A=require('node:assert/strict'),load=require('./p15-harness.cjs').loader();
const {preview86,synchronize86,pending86}=load('lib/schedule86/service.ts');
const {describe86,readSlots86}=load('lib/schedule86/shared.ts');
const {attachCalendarRosters}=load('lib/calendar/roster.ts');
const {matchCalendarEvents,getCalendarEventStudents}=load('lib/widget/home-source.ts');
const from='2099-01-05',later='2099-01-12',all={kind:'all',from};
const slot={day:1,start:'07:30',end:'08:30'},overlap={day:1,start:'08:00',end:'09:00'};
const people=Array.from({length:8},(_,i)=>({
  id:'00000000-0000-4000-8000-00000000000'+i,name:'Modelo '+(i+1),status:'ACTIVE',
  sessions:[],workouts:[],assessments:[],...describe86([slot])
}));
const individual=(i,s=slot)=>({kind:'student',studentId:people[i].id,from:later,slots:[s]});
const names=n=>people.slice(0,n).map(s=>s.name);
const ids=n=>people.slice(0,n).map(s=>s.id);

function fixture(initial){
  const events=new Map(),calls=[];
  let db=new Map([['students',structuredClone(initial)]]),backup,serial=0;
  const client={async query(sql,[key,value]=[]){
    if(sql==='BEGIN') backup=structuredClone(db);
    else if(sql==='COMMIT') backup=undefined;
    else if(sql==='ROLLBACK'){db=backup;backup=undefined;}
    else if(sql.startsWith('SELECT payload'))return {rows:db.has(key)?[{payload:structuredClone(db.get(key))}]:[]};
    else if(sql.startsWith('INSERT')||sql.startsWith('UPDATE'))db.set(key,JSON.parse(value));
    else A.fail(sql);
    return {rows:[]};
  }};
  const api={
    list:async()=>structuredClone([...events.values()]),
    read:async id=>structuredClone(events.get(id)||null),
    async insert(body){
      A.ok(!events.has(body.id));calls.push('insert');
      events.set(body.id,{...structuredClone(body),organizer:{self:true},etag:'v'+calls.length});
    },
    async patch(id,body,etag){
      A.equal(events.get(id)?.etag,etag);calls.push('patch');
      events.set(id,{...events.get(id),...structuredClone(body),etag:'v'+calls.length});
    }
  };
  const preview=async command=>{
    const result=await preview86(client,command,api);
    for(const warning of result.warnings)
      A.doesNotMatch(warning,/\b(?:3|três) alunos|\d+ participantes|capacidade|lota[çc][aã]o|limite de alunos/i);
    return result;
  };
  async function confirm(command,n){
    const before=calls.length,p=await preview(command);
    A.equal(calls.length,before);
    A.equal(p.rows.length,1);
    A.deepEqual(p.rows[0].after,names(n));
    A.deepEqual(p.rows[0].before,command.kind==='all'?[]:names(n-1));
    A.deepEqual([p.changes,p.students,p.visits],[1,...(command.kind==='all'?[n,n]:[1,1])]);
    const approval={operationId:'p863-regression-free-'+(++serial),command,digest:p.digest};
    const saved=await synchronize86(client,approval,async()=>api);
    A.equal(await pending86(client),null);
    A.equal(events.size,1);
    A.deepEqual(calls.slice(before),[command.kind==='all'?'insert':'patch']);
    A.deepEqual(saved,db.get('students'));
    A.deepEqual(saved.filter(s=>readSlots86(s).length).map(s=>s.id),ids(n));
    for(const student of saved.slice(0,n))A.deepEqual(student.schedule86.slots,[slot]);
    // A replay of a successful confirmation must not write a second series.
    await synchronize86(client,approval,async()=>api);
    A.equal(calls.length,before+1);
  }
  async function read(date,n){
    const parent=[...events.values()][0],students=db.get('students');
    const instance={id:parent.id+'_'+date.replaceAll('-','')+'T103000Z',recurringEventId:parent.id,
      start:date+'T07:30:00-03:00',end:date+'T08:30:00-03:00',summary:parent.summary};
    const attached=await attachCalendarRosters([instance],api.read);
    const event=matchCalendarEvents(attached,students)[0];
    A.deepEqual(event.matchedStudentIds,ids(n));
    A.deepEqual(getCalendarEventStudents(event,students).map(s=>s.id).sort(),ids(n));
    A.deepEqual(event.summary.split(' · '),names(n));
  }
  return {preview,confirm,read,calls};
}

async function test(){
  // New collective schedule, including the former warning threshold.
  for(const n of [3,4,5,8]){
    const f=fixture(people.slice(0,n));
    await f.confirm(all,n);
    await f.read(from,n);
    await f.read(later,n);
    A.equal((await f.preview(all)).changes,0);
  }
  // Register the fourth and subsequent students one by one. The first
  // week's roster must remain unchanged, even after five revisions.
  const f=fixture(people.map((s,i)=>i<3?s:{...s,...describe86([])}));
  await f.confirm(all,3);
  for(let i=3;i<people.length;i++){
    await f.confirm(individual(i),i+1);
    await f.read(from,3);
    await f.read(later,i+1);
  }
  const stable=await f.preview({...all,from:later});
  A.deepEqual([stable.changes,stable.students,stable.visits],[0,8,8]);
  A.deepEqual(stable.rows[0].after,names(8));
  // A second start at 08:00 must preserve the remaining seven at 07:30.
  const change=await f.preview(individual(7,overlap));
  A.deepEqual(change.rows.map(r=>[r.start,r.after]),[['07:30',names(7)],['08:00',[people[7].name]]]);
  A.equal(f.calls.length,6);
  await f.read(later,8);
  const concurrent=fixture([...people.slice(0,7),{...people[7],...describe86([overlap])}]);
  const fresh=await concurrent.preview(all);
  A.deepEqual(fresh.rows.map(r=>[r.start,r.after]),[['07:30',names(7)],['08:00',[people[7].name]]]);
  A.deepEqual(concurrent.calls,[]);
  console.log('PASS P87 • 3 a 8 alunos no mesmo horário, cadastro individual, grade coletiva, histórico e inícios simultâneos');
}
test().catch(e=>{console.error(e);process.exitCode=1;});
