'use strict';
// Exercise the real planner, executor and event projection. No database,
// credentials or remote calls. All registrations and events are synthetic.
const A=require('node:assert/strict'),load=require('./p15-harness.cjs').loader();
const {gridPlan86}=load('lib/schedule86/grid.ts');
const {publicPlan86,command86}=load('lib/schedule86/plan.ts');
const {execute86}=load('lib/schedule86/execute.ts');
const {hourLater87,starts87,describe86}=load('lib/schedule86/shared.ts');
const {calendarRoster,rosterIds,projectRoster}=load('lib/calendar/roster.ts');
const {matchCalendarEvents}=load('lib/widget/home-source.ts');
const from='2027-01-04',later='2027-01-11',now='2026-12-31T12:00:00Z';
const point=(d,t)=>({dateTime:d+'T'+t+':00-03:00',timeZone:'America/Sao_Paulo'});
const student=(id,start)=>({id,name:'Perfil '+id,status:'ACTIVE',sessions:[],workouts:[],assessments:[],
  ...describe86([{day:1,start,end:hourLater87(start)}])});
const command=(id,start,d=from)=>({kind:'student',studentId:id,from:d,slots:[{day:1,start}]});
const all={kind:'all',from};
function fixture(){
  const data=['07:30','07:30','07:30','08:00','08:30','09:00'].map((time,i)=>student(String(i+1),time));
  const events=new Map(),writes=[];
  const save=(id,patch)=>{
    writes.push(id);
    events.set(id,{...events.get(id),...structuredClone(patch),etag:'v'+writes.length,organizer:{self:true}});
  };
  const api={
    async list(){return structuredClone([...events.values()]);},
    async read(id){return structuredClone(events.get(id)||null);},
    async patch(id,body,etag){A.equal(etag,events.get(id).etag);save(id,body);},
    async insert(body){A.ok(!events.has(body.id));save(body.id,body);}
  };
  const run=input=>gridPlan86(input,data,api,undefined,now);
  const apply=async plan=>{
    const journal={operationId:'p87-example',completed:[],plan,digest:publicPlan86(plan).digest};
    await execute86(journal,api,async()=>{});
    for(const update of plan.updates)Object.assign(data.find(s=>s.id===update.id),update);
  };
  const master=t=>[...events.values()].find(e=>e.recurrence&&e.start.dateTime.slice(11,16)===t);
  function participants(start,d){
    const g=master(start);
    const e={id:g.id+'_occurrence',recurringEventId:g.id,start:point(d,start).dateTime,
      end:point(d,hourLater87(start)).dateTime,summary:g.summary,calendarRoster:calendarRoster({},g.extendedProperties.private)};
    return matchCalendarEvents([e],data)[0].matchedStudentIds;
  }
  return {run,apply,master,participants,events,writes,data};
}
async function main(){
  A.deepEqual([hourLater87(''),hourLater87('24:00'),hourLater87('23:00')],['','','']);
  A.equal(starts87.length,46);
  for(const [i,t] of starts87.entries()){
    A.equal(Date.parse(point(from,t).dateTime)-Date.parse(point(from,'00:00').dateTime),i*1800000);
    const slot=command86(command('1',t),from).slots[0];
    A.equal(slot.start,t);A.equal(Date.parse(point(from,slot.end).dateTime)-Date.parse(point(from,t).dateTime),3600000);
  }
  for(const invalid of [null,{},'23:30','24:00','07:60'])A.throws(()=>command86(command('1',invalid),from));
  A.throws(()=>command86({...command('1','08:00'),slots:[{day:1,start:'07:30'},{day:1,start:'08:00'}]},from));
  const f=fixture(),initial=await f.run(all);
  A.deepEqual(initial.links87.map(l=>[l.start,l.ids]),[['07:30',['1','2','3']],['08:00',['4']],['08:30',['5']],['09:00',['6']]]);
  A.equal(publicPlan86(initial).links87,undefined);
  A.equal(f.writes.length,0);
  await f.apply(initial);
  A.equal(f.events.size,4);
  const id=t=>f.master(t).id;
  const prev=structuredClone(f.data);
  const move=await f.run(command('1','08:00'));
  A.deepEqual(move.links87.map(l=>[l.id,l.ids]),[[id('07:30'),['2','3']],[id('08:00'),['1','4']]]);
  A.deepEqual(move.steps.map(s=>s.kind),['patch','patch']);
  A.deepEqual(move.updates.map(s=>s.id),['1']);
  await f.apply(move);
  A.equal(f.events.size,4);
  A.deepEqual(f.data.slice(1),prev.slice(1));
  A.equal(f.data[0].trainingSchedule,'Seg 08:00');
  A.deepEqual(f.participants('07:30',from),['2','3']);
  A.deepEqual(f.participants('08:00',from),['1','4']);
  A.equal(f.master('07:30').summary,'Perfil 2 · Perfil 3');
  A.equal(f.master('08:00').summary,'Perfil 1 · Perfil 4');
  const stable=await f.run(all);
  A.deepEqual([stable.steps.length,stable.updates.length,stable.links87.length],[0,0,4]);
  const old=structuredClone(f.master('07:30'));
  const undo=await f.run(command('1','07:30',later));
  A.ok(undo.steps.every(s=>s.kind==='patch'&&!s.body.summary&&!s.body.recurrence));
  await f.apply(undo);
  A.deepEqual(f.participants('08:00',from),['1','4']);
  A.deepEqual(f.participants('07:30',from),['2','3']);
  A.deepEqual(f.participants('07:30',later),['1','2','3']);
  A.deepEqual(f.participants('08:00',later),['4']);
  A.equal(f.master('07:30').summary,old.summary);
  A.deepEqual(f.master('07:30').recurrence,old.recurrence);
  const tomorrow=await f.run(command('1','08:00','2027-01-18'));
  A.deepEqual(tomorrow.view.rows.map(r=>r.start),['07:30','08:00']);
  console.log('PASS P87 • 46 inícios, quatro horários simultâneos, troca individual, títulos futuros, vínculos da série e histórico.');

  const g=fixture();await g.apply(await g.run(all));
  g.master('08:00').summary='Aula personalizada';
  g.master('08:00').end=point(from,'08:30');
  const cancelled={id:'cancel-1',status:'cancelled',etag:'v1',recurringEventId:g.master('07:30').id,
    originalStartTime:point(later,'07:30')};
  g.events.set(cancelled.id,structuredClone(cancelled));
  const c=await g.run(command('1','08:00'));
  A.ok(c.steps.every(s=>s.kind==='patch'&&!s.body.summary&&!s.body.recurrence));
  A.equal(c.updates[0].schedule86.slots[0].end,'08:30');
  await g.apply(c);
  A.deepEqual(g.events.get(cancelled.id),cancelled);
  A.deepEqual(g.participants('08:00',later),['4']);
  // A different student's update must not undo the cancellation a previous
  // transfer carried to this still-active group.
  await g.apply(await g.run(command('4','09:00')));
  A.deepEqual(g.participants('08:00',later),[]);
  A.deepEqual(g.participants('08:00','2027-01-18'),['1']);
  A.deepEqual(g.participants('09:00',later),['4','6']);
  A.equal(g.master('08:00').summary,'Aula personalizada');
  A.deepEqual(g.events.get(cancelled.id),cancelled);
  const p=g.master('08:00');
  p.start=point(from,'07:00');p.end=point(from,'07:30');
  A.deepEqual(g.participants('07:00',from),['1']);
  A.deepEqual(g.participants('07:00',later),[]);
  A.deepEqual(g.participants('07:00','2027-01-18'),['1']);
  const atSeven=await g.run(command('1','07:00'));
  A.equal(atSeven.steps.length,0);A.equal(atSeven.links87[0].id,p.id);
  const duplicate=structuredClone(p);duplicate.id='duplicate';g.events.set(duplicate.id,duplicate);
  await A.rejects(g.run(command('1','07:00')),/duas aulas/);
  console.log('PASS P87 • término técnico preservado, cancelamento mantido após duas trocas e início antecipado no Google.');

  const stamp=t=>Date.parse(point(from,t).dateTime);
  const rule={eventId:'parent',op:'p86-rule',at:1,scope:'following',from:point(from,'09:00').dateTime,
    ids:['1','2'],remove:[],add:[],absent86:[[stamp('09:00'),'2']]};
  const shifted={id:'event',recurringEventId:'parent',start:point(from,'08:30').dateTime,
    summary:'Título',calendarRoster:{rules:[rule]}};
  A.deepEqual(rosterIds(shifted,[]),['1']);
  A.deepEqual(rosterIds({...shifted,start:point(from,'09:30').dateTime},[]),['1']);
  A.deepEqual(rosterIds({...shifted,originalStartTime:point('2026-12-28','09:00').dateTime},['9']),['9']);
  A.deepEqual(rosterIds({...shifted,start:point('2027-01-05','09:00').dateTime,originalStartTime:shifted.start},[]),['1']);
  A.deepEqual(rosterIds({...shifted,calendarRoster:{rules:[{...rule,op:'legacy',add:['3']}]}},['7']),['7']);
  A.deepEqual(rosterIds({...shifted,calendarRoster:{rules:[{...rule,skip86:[stamp('09:00')]}]}},['7']),['7']);
  A.deepEqual(rosterIds({...shifted,calendarRoster:{rules:[rule],single:{...rule,scope:'single',ids:['4']}}},[]),['4']);
  A.equal(projectRoster(shifted,[],f.data).summary,'Perfil 1');
  console.log('PASS P87 • dia original das exceções, regras antigas por instante e edição avulsa preservados.');

  const {createElement}=require('react'),{renderToStaticMarkup}=require('react-dom/server');
  const {MobileWeek}=load('components/mobile/MobileWeek.tsx');
  const mobile=(at,end,kind='personal')=>{
    const clock=Date.now;
    try{
      Date.now=()=>stamp(at);
      return renderToStaticMarkup(createElement(MobileWeek,{
        days:[from],today:from,connected:true,events:[{id:'a',summary:'Aula',start:point(from,'08:00').dateTime,end:point(from,end).dateTime}],
        info:()=>({people:kind==='personal'?[f.data[0]]:[],absent:()=>false,ball:kind==='kids'?'RED':undefined}),
        dayOf:()=>from,timeOf:()=>'08:00',open:A.fail,pick:A.fail,fit:A.fail
      }));
    }finally{Date.now=clock;}
  };
  const before=mobile('07:59','08:30'),during=mobile('08:59','08:30'),past=mobile('09:00','10:00');
  A.match(before,/data-state87="future"/);
  A.match(during,/data-state87="running"/);A.match(during,/>Em aula</);
  A.doesNotMatch(during,/data-ended=|08:30/);
  A.match(past,/data-state87="past"/);A.match(past,/>Encerrada</);A.match(past,/data-ended="true"/);
  A.doesNotMatch(past,/10:00/);
  const kids=mobile('08:31','08:30','kids');
  A.match(kids,/data-ended="true"/);A.doesNotMatch(kids,/data-state87|Em aula|Encerrada/);
  A.doesNotMatch(mobile('09:00','10:00','appointment'),/data-ended|data-state87/);
  console.log('PASS P87 • no celular, Personal muda de cor após 60 minutos. Kids e compromissos seguem o término do evento.');
}
main().catch(error=>{console.error(error);process.exitCode=1;});
