'use strict';
const A=require('node:assert/strict'),H=require('./p15-harness.cjs');
const {events:seed,people,now,from,all,date}=require('./p86-grade.cjs');
const Clock=global.Date,copy=structuredClone;
global.Date=class extends Clock {constructor(...args){super(...(args.length?args:[now]));}static now(){return Clock.parse(now)}};
const old='batch-pending-863-test',next='batch-reviewed-863-test',ptr='dmp_schedule86_pending';
const original='dmp_schedule86:'+old,proof='dmp_schedule862_check:'+old;
const mon='rec10900',wed='rec30930',manual=people[6];
const events=copy(seed);
Object.assign(events.get(mon),{status:'tentative',summary:manual.name});
const month=Date.parse(date('2026-10-19','09:00').dateTime);
for(let i=0;i<11;i++)if(i!==8)events.set('past'+i,{id:'past'+i,recurringEventId:mon,etag:'x'+i,
  originalStartTime:{dateTime:new Date(month+i*604800000).toISOString()},status:'cancelled'});
const immutable=()=>copy([...events.values()].filter(e=>[mon,wed].includes(e.recurringEventId||e.id)));
const priorEvents=immutable(),writes=[],forbidden=new Set([mon,wed]);
let offline=false,db=new Map(),tx,dbWrites=0,network=0,allowIndividual=false;
const client={async query(sql,[k,v]=[]){
  if(sql==='BEGIN'){A.ok(!tx);tx=copy(db)}
  else if(sql==='ROLLBACK'){db=tx;tx=undefined;}
  else if(sql==='COMMIT')tx=undefined;
  else if(sql.startsWith('SELECT payload'))return {rows:db.has(k)?[{payload:copy(db.get(k))}]:[]};
  else if(sql.startsWith('UPDATE')||sql.startsWith('INSERT')){db.set(k,JSON.parse(v));dbWrites++;}
  else A.fail(sql);
  return {rows:[]};
}};
function write(id,change){
  A.equal(tx,undefined);
  if(!allowIndividual){
    A.ok(!forbidden.has(id));A.ok(!JSON.stringify(change).includes(manual.name));
    for(const [k,v] of Object.entries(change.extendedProperties?.private||{})){
      if(k.startsWith('dmpRosterRule'))A.ok(!JSON.parse(v).ids.includes(manual.id));
    }
  }
  if(offline&&writes.length===2)throw Error('interrupção de teste');
  writes.push(id);
  events.set(id,{...events.get(id),...copy(change),id,etag:'after'+writes.length,organizer:{self:true}});
}
const api={
  async list(params){A.equal(params.singleEvents,'false');return copy([...events.values()]);},
  async read(id){if(!allowIndividual&&forbidden.has(id))network++;return copy(events.get(id)||null);},
  async patch(id,body,tag){A.equal(events.get(id)?.etag,tag);write(id,body);},
  async insert(body){A.ok(!events.has(body.id));write(body.id,body);},
  async finish862(){network++;A.fail('PUT legado');},async instances862(){network++;A.fail('consulta isolada antiga');}
};
const load=H.loader();
const {buildPlan86,publicPlan86}=load('lib/schedule86/plan.ts');
const {pending86,preview86,synchronize86,inspectOrFinish862}=load('lib/schedule86/service.ts');
const confirm=req=>synchronize86(client,req,async()=>api);
const review=()=>preview86(client,all,api,old);
async function run(){
  const plan=await buildPlan86(all,people,api,now);
  A.equal(plan.steps.length,38);A.equal(plan.steps[4].id,mon);
  const j={operationId:old,plan,digest:publicPlan86(plan).digest,completed:[],attempted:4,createdAt:now,before:[]};
  for(const s of plan.steps.slice(0,4)){
    if(s.kind==='patch')await api.patch(s.id,s.body,s.before.etag);else await api.insert(s.body);
    j.completed.push(events.get(s.id).etag);
  }
  writes.length=0;
  const refusal={prior:j.digest,outcome:'refused',code:400,protectedHash:'e'.repeat(64)};
  db=new Map([[original,copy(j)],[ptr,{operationId:old}],[proof,copy(refusal)],['students',copy(people)]]);
  const state=await pending86(client);
  A.deepEqual([state.manualName,state.needsReview,state.check862,state.completed],[manual.name,true,false,4]);
  await A.rejects(inspectOrFinish862(client,old,api,'x'.repeat(64)),/manual/);
  db.get(proof).prior='mismatch';await A.rejects(review());db.set(proof,copy(refusal));
  const first=events.get(plan.steps[0].id),etag=first.etag;
  first.etag='stale';await A.rejects(review(),/mudou/);first.etag=etag;
  const preview=await review();
  A.deepEqual([preview.manualName,preview.students,preview.visits,preview.rows.filter(r=>r.after.length).length,preview.exceptions.length],
    [manual.name,24,51,33,3]);
  A.ok(preview.warnings.includes('4 etapas anteriores conferidas. A grade tem 33 horários de início.'));
  A.deepEqual(preview.exceptions,['04/01/2027','06/01/2027','07/01/2027'].map(date=>date+' · 13:30 · cancelamento mantido'));
  A.ok(!preview.warnings.some(w=>w.includes('→')));
  for(const s of people.filter(x=>x.id!==manual.id)){
    const starts=preview.rows.filter(r=>r.after.includes(s.name)).map(r=>[r.day,r.start]);
    A.deepEqual(starts,load('lib/schedule86/shared.ts').readSlots86(s).map(slot=>[slot.day,slot.start]));
  }
  for(const r of preview.rows){
    A.ok(![...r.before,...r.after].includes(manual.name));
    A.ok(!([1,3].includes(r.day)&&['09:00','09:30'].includes(r.start)));
  }
  const req={operationId:next,command:all,digest:preview.digest,replaceId:old};
  await A.rejects(confirm({...req,digest:j.digest}));A.deepEqual([writes.length,dbWrites,network],[0,0,0]);
  offline=true;await A.rejects(confirm(req),/interrupção/);
  const partial=await pending86(client);
  A.equal(partial.operationId,next);A.equal(partial.completed,2);A.equal(partial.preview.manualName,manual.name);
  A.deepEqual(db.get('students'),people);A.deepEqual(immutable(),priorEvents);
  offline=false;
  const saved=await confirm({...req,replaceId:undefined});
  A.equal(await pending86(client),null);
  A.deepEqual(db.get(original),j);A.deepEqual(db.get(proof),refusal);
  A.equal(saved.filter(s=>s.schedule86).length,24);A.deepEqual(saved[6],manual);A.deepEqual(saved[25],people[25]);
  A.equal(new Set(writes).size,writes.length);A.deepEqual(immutable(),priorEvents);
  const count=writes.length;
  await confirm(req);A.equal(writes.length,count);
  const repeated=await preview86(client,all,api);
  A.deepEqual([repeated.manualName,repeated.students,repeated.visits,repeated.changes],[manual.name,24,51,0]);
  A.equal(network,0);
  const links=db.get('dmp_schedule86:'+next).plan.links87;
  A.equal(links.length,33);A.equal(new Set(links.map(l=>l.id)).size,33);
  A.ok(links.every(l=>events.has(l.id)&&!forbidden.has(l.id)&&!l.ids.includes(manual.id)));
  A.equal(links.flatMap(l=>l.ids).length,51);
  console.log('PASS P87 • 4 etapas verificadas, 24 alunos, 51 treinos, 33 inícios, 3 cancelamentos, retomada sem duplicar e duas séries intocadas');
  // Only an explicit individual edit releases the hold, never a preview.
  const command={kind:'student',studentId:manual.id,from,slots:[1,3].map(day=>({day,start:'08:30',end:'09:30'}))};
  const one=await preview86(client,command,api);
  A.equal(one.rows.filter(r=>r.start==='08:30'&&r.after.includes(manual.name)).length,2);
  A.equal((await preview86(client,all,api)).manualName,manual.name);
  A.deepEqual(immutable(),priorEvents);A.equal(writes.length,count);
  allowIndividual=true;
  const edited=await confirm({command,digest:one.digest,operationId:'individual-p863-test'});
  A.deepEqual(edited[6].schedule86.slots,command.slots);
  const after=await preview86(client,all,api);
  A.deepEqual([after.manualName,after.students,after.visits,after.changes],[undefined,25,53,0]);
  console.log('PASS P86.3 • cadastro liberado, ajuste individual confirmado, nova conferência coletiva sem alteração');
}
run().catch(error=>{console.error(error);process.exitCode=1}).finally(()=>{global.Date=Clock});
