'use strict';
const A=require('node:assert/strict'),H=require('./p15-harness.cjs');
const {events:seed,people,now,from,all,date}=require('./p86-grade.cjs');
const oldId='batch-jan-demo-12345',newId='recovered-jan-98765';
const main='dmp_schedule86_pending',oldKey='dmp_schedule86:'+oldId,receipt='dmp_schedule862_check:'+oldId;
const first=Date.parse(date('2026-10-19','09:00').dateTime),week=604800000;
const calendarId='rec10900',closedRule=['RRULE:FREQ=WEEKLY;WKST=MO;INTERVAL=1;BYDAY=MO;UNTIL=20270104T025959Z'];
const Clock=global.Date,copy=structuredClone;
global.Date=class extends Clock {constructor(...args){super(...(args.length?args:[now]))}static now(){return Clock.parse(now)}};
let events,db,tx,locked=false,mode='success',writes=0,puts=0,dbWrites=0,version=0;
const client={async query(sql,args=[]){
 const [key,v]=args;
 if(sql.includes('pg_try_advisory_lock')){if(locked)return {rows:[{locked:false}]};locked=true;return {rows:[{locked:true}]};}
 if(sql.includes('pg_advisory_unlock')){locked=false;return {rows:[{pg_advisory_unlock:true}]};}
 if(sql==='BEGIN'){A.ok(!tx);tx=copy(db)}
 else if(sql==='COMMIT')tx=undefined;
 else if(sql==='ROLLBACK'){db=tx;tx=undefined;}
 else if(sql.startsWith('SELECT payload'))return {rows:db.has(key)?[{payload:copy(db.get(key))}]:[]};
 else if(sql.startsWith('UPDATE')||sql.startsWith('INSERT')){db.set(key,JSON.parse(v));dbWrites++;}
 else throw Error(sql);
 return {rows:[]};
},release(){A.equal(locked,false)}};
const instance=i=>{
 const start={dateTime:new Date(first+i*week).toISOString(),timeZone:'America/Sao_Paulo'};
 return {id:'slot'+i,recurringEventId:calendarId,originalStartTime:start,start,status:'tentative',
   end:{dateTime:new Date(first+i*week+3600000).toISOString(),timeZone:start.timeZone}};
};
const current=()=>events.get(calendarId);
function expand(){
 const closed=/COUNT|UNTIL/.test(current().recurrence[0]);
 const arr=mode==='no-history'?[]:[instance(8)];
 if(!closed||mode==='future-remains')for(let i=11;i<63;i++)arr.push(instance(i));
 return arr;
}
function close(rule=closedRule){
 Object.assign(current(),{etag:'"new"',recurrence:copy(rule)});
 for(const x of events.values())if(x.recurringEventId===calendarId)x.etag='edited'+x.id;
}
const api={
 read:async id=>copy(events.get(id)||null),
 list:async p=>{
   if(p.singleEvents!=='true')return copy([...events.values()]);
   const arr=expand().filter(e=>Date.parse(e.start.dateTime)>=Date.parse(p.timeMin)&&Date.parse(e.start.dateTime)<Date.parse(p.timeMax));
   if(mode==='new-split')arr.push({...instance(12),recurringEventId:'duplicate'});
   return arr;
 },
 instances862:async(id,p)=>{A.equal(id,calendarId);A.equal(p.showDeleted,'false');return expand()},
 finish862:async(e,step)=>{
  A.equal(locked,true);A.equal(tx,undefined);
  A.equal(db.get(receipt).outcome,'reserved');A.equal(e.id,step.id);A.equal(e.id,calendarId);
  A.deepEqual(e,current());A.equal(e.status,'tentative');
  if(mode==='blocked')throw new BeforeWrite862('Leitura bloqueada');
  puts++;
  if(mode==='refuse')throw new InvalidCalendarChange86('PUT • motivo badRequest • campo recurrence',false);
  if(mode==='no-reply')throw Error('lost');
  close();
  if(mode==='lost')throw Error('response lost');
  if(mode==='post-failure')events.delete('slot0');
  if(mode==='changed-field')current().description='different';
 },
 patch:async(id,body,etag)=>{
  A.notEqual(id,calendarId);
  A.equal(events.get(id).etag,etag);Object.assign(events.get(id),copy(body),{etag:'m'+(++version)});writes++;
 },
 insert:async b=>{A.ok(!events.has(b.id));events.set(b.id,{...copy(b),etag:'i'+(++version),organizer:{self:true}});writes++}
};
const load=H.loader({
 '@/lib/db':{pool:{query:client.query,connect:async()=>client}},
 '@/lib/auth':{isAuthorized:async()=>true},
 '@/lib/widget/devices':{sameOrigin:()=>true},
 '@/lib/google-calendar':{getGoogleAccessToken:async()=>({accessToken:'fixture'})}
});
const {BeforeWrite862}=load('lib/schedule86/google862.ts');
const {InvalidCalendarChange86}=load('lib/schedule86/recovery.ts');
const {buildPlan86,publicPlan86}=load('lib/schedule86/plan.ts');
const {pending86}=load('lib/schedule86/service.ts');
const {gridPlan86}=load('lib/schedule86/grid.ts');
const post=async body=>{
 const response=await route.POST({json:async()=>body});
 return {code:response.status,...await response.json()};
};
const adapter=load('lib/schedule86/google862.ts');
adapter.googleApi862=()=>api;
const route=load('app/api/students/schedule/route.ts');
const inspect=()=>post({action:'inspect',replaceId:oldId});
const finish=digest=>post({action:'finish',replaceId:oldId,digest,confirmed:true});
const review=()=>post({action:'preview',replaceId:oldId,command:all});
const sync=digest=>post({action:'execute',replaceId:oldId,command:all,operationId:newId,confirmed:true,digest});
async function init(){
 events=copy(seed);db=new Map();const e=current();
 A.ok(e);
 Object.assign(e,{status:'tentative',summary:'Demo 6',recurrence:['RRULE:FREQ=WEEKLY;WKST=MO;INTERVAL=1;BYDAY=MO']});
 for(let i=0;i<11;i++)if(i!==8)events.set('slot'+i,{...instance(i),status:'cancelled',etag:'c'+i});
 const plan=await buildPlan86(all,people,api,now);
 A.equal(plan.steps.length,38);A.equal(plan.steps[4].id,calendarId);
 const j={plan,operationId:oldId,completed:[],attempted:4,createdAt:now,before:[],digest:publicPlan86(plan).digest};
 for(const s of plan.steps.slice(0,4)){
  if(s.kind==='patch')await api.patch(s.id,s.body,s.before.etag);else await api.insert(s.body);
  j.completed.push(events.get(s.id).etag);
 }
 db=new Map([[oldKey,copy(j)],[main,{operationId:oldId}],['students',copy(people)]]);
 return copy({j,db,events});
}
async function test(){
 const state=await init();
 function reset(m='success'){db=copy(state.db);events=copy(state.events);writes=puts=dbWrites=0;mode=m;}
 reset();A.equal((await pending86(client)).check862,true);
 const before=await inspect();
 A.equal(before.ok,true,before.message);A.equal(before.check.state,'open');
 A.deepEqual(Object.keys(before.check).sort(),['digest','from','label','state']);
 const {digest}=before.check;
 A.equal((await post({action:'finish',replaceId:oldId,digest})).code,400);
 A.equal((await post({action:'inspect',replaceId:oldId,confirmed:true})).code,400);
 A.equal((await finish('1'.repeat(64))).ok,false);
 A.equal((await review()).ok,false);
 A.equal((await sync('1'.repeat(64))).ok,false);
 A.deepEqual([dbWrites,writes,puts],[0,0,0]);
 for(const move of [
   ()=>events.delete(calendarId),()=>current().status='cancelled',()=>current().summary='Other',
   ()=>current().start=date('2026-10-19','09:30'),()=>current().etag='stale',
   ()=>events.get(state.j.plan.steps[0].id).etag='conflict',
   ()=>events.delete('slot1'),()=>events.get('slot2').originalStartTime=instance(7).start,
   ()=>events.get('slot3').status='confirmed',()=>db.get('students')[1].trainingSchedule='',
   ()=>close(['RRULE:FREQ=WEEKLY;COUNT=10;BYDAY=MO']),()=>close(['RRULE:FREQ=WEEKLY;COUNT=12;BYDAY=MO']),
   ()=>{mode='new-split'},()=>{mode='no-history'},()=>{close();mode='future-remains'}
 ]){
   reset();move();A.equal((await finish(digest)).ok,false,String(move));A.deepEqual([dbWrites,writes,puts],[0,0,0]);
 }
 console.log('PASS P86.2 • prévia sem escrita, versão da fila, 15 divergências bloqueadas, confirmação separada');
 for(const failure of ['refuse','no-reply','post-failure','changed-field']){
   reset(failure);
   const rejected=await finish(digest);
   A.equal(rejected.ok,false,failure);
   if(failure==='refuse')A.match(rejected.message,/HTTP 400.*badRequest.*recurrence/);
   A.equal((await finish(digest)).ok,false);
   const reviewed=await review();
   if(failure==='refuse'){
     A.equal(reviewed.ok,true,reviewed.message);A.equal(reviewed.preview.manualName,'Demo 6');
     A.equal(reviewed.preview.students,24);A.equal(reviewed.preview.visits,51);
   }else A.equal(reviewed.ok,false);
   A.equal(puts,1);A.equal(writes,0);A.deepEqual(db.get(main),{operationId:oldId});A.deepEqual(db.get(oldKey),state.j);
   A.deepEqual(db.get('students'),people);
 }
 reset('blocked');A.equal((await finish(digest)).ok,false);A.equal(puts,0);mode='success';A.equal((await inspect()).check.state,'open');
 console.log('PASS P86.2 • HTTP 400, resposta ambígua e exceções alteradas sem nova tentativa nem gravação de alunos');
 for(const scenario of ['external','lost','success']){
  reset(scenario);if(scenario==='external')close(['RRULE:FREQ=WEEKLY;COUNT=11;BYDAY=MO']);
  const r=scenario==='external'?await inspect():await finish(digest);
  A.equal(r.ok,true,r.message);A.equal(r.check.state,'closed');
  A.equal((await finish(digest)).check.state,'closed');
  A.equal(writes,0);A.deepEqual(db.get(oldKey),state.j);A.deepEqual(db.get('students'),people);
  A.equal(puts,scenario==='external'?0:1);
  const rev=await review();A.equal(rev.ok,true,rev.message);
  const v=rev.preview;
  A.deepEqual([v.students,v.visits,v.exceptions.length,v.rows.filter(row=>row.after.length).length],[25,53,3,35]);
  A.ok(!v.rows.some(row=>row.day===1&&row.start==='09:00'));
  const success=await sync(v.digest);A.equal(success.ok,true,success.message);
  A.equal((await pending86(client)),null);
  A.equal(db.get('students').filter(s=>s.schedule86).length,25);
  A.deepEqual(db.get(oldKey),state.j);A.equal(puts,scenario==='external'?0:1);
  const after=await gridPlan86(all,db.get('students'),api,undefined,now);
  A.equal(after.steps.length+after.updates.length,0);
 }
 console.log('PASS P87 • encerramento externo, resposta perdida e gravação normal. 25 cadastros, 53 treinos, 35 inícios, 3 exceções e nenhuma repetição');
}
test().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{global.Date=Clock});
