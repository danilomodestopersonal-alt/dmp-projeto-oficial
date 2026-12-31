'use strict';
// Exercises the real time-change API, using only synthetic calendar data.
const A=require('node:assert/strict'),H=require('./p15-harness.cjs');
const students=['Alina Dias','Neide Luz','Cecilia Sul','Vera Mais','Olivia Mar'].map((name,i)=>({id:'p'+i,name,sessions:[],status:'ACTIVE'}));
const first='2098-12-29',day='2099-01-05',next='2099-01-12',last='2099-01-19';
const when=(time,date=day)=>date+'T'+time+':00-03:00';
const lesson=(id,summary,start,end,date=day)=>({id,etag:id+'-v1',summary,organizer:{self:true},start:{dateTime:when(start,date)},end:{dateTime:when(end,date)}});
const origin=lesson('instance','Aula · Alina Dias','09:00','10:00');
const group=lesson('group','Aula · Neide Luz · Cecilia Sul · Vera Mais · Olivia Mar','07:30','08:30');
const command={id:origin.id,etag:origin.etag,start:when('08:00'),end:when('09:00'),scope:'single',operationId:'demo-time-87-test-only'};
const state={};
const client={release(){state.released=true;},query:async(sql,args)=>{
  if(sql.includes('pg_try_advisory_lock'))return {rows:[{locked:true}]};
  if(sql.includes('pg_advisory_unlock'))state.unlocked=true;
  if(sql.includes('SELECT payload')&&args?.[0]==='students')return {rows:[{payload:students}]};
  if(sql.startsWith('INSERT'))state.writes.push(args[0]);
  return {rows:[]};
}};
const load=H.loader({
  '@/lib/auth':{isAuthorized:async()=>true},'@/lib/db':{pool:{connect:async()=>client}},
  '@/lib/google-calendar':{googleConfigured:()=>true,getGoogleAccessToken:async()=>({accessToken:'test-only'})},
  '@/lib/calendar/time-change-google':{
    calendarTimeApi:()=>({read:async id=>state.records.find(e=>e.id===id)||null,list:async p=>p.singleEvents==='true'?state.occupied:state.series}),
    executeTimePlan:async(j,api,save)=>{state.executed++;state.plan=j.plan;j.done=true;await save(j);}
  },
  'next/server':{NextResponse:{json:(body,init)=>({status:init?.status||200,body})}}
});
const route=load('app/api/google/event-time/route.ts'),time=load('lib/calendar/time-change.ts');
async function change(occupied,expected=200,event=origin,cmd=command,series=[]){
  Object.assign(state,{occupied,records:[event,...series],series,writes:[],executed:0,unlocked:false,released:false,plan:null});
  const r=await route.POST({json:async()=>({...cmd})});
  A.equal(r.status,expected,r.body.error||'unexpected acceptance');A.ok(state.released&&state.unlocked);
  A.equal(state.executed,expected===200?1:0);
  A.deepEqual(state.writes,expected===200?Array(2).fill('calendar_time_change:'+cmd.operationId):[]);
  return r.body;
}
(async()=>{
  await change([group]);
  await change([{...group,start:{dateTime:when('08:00')}}]);
  await change([{...group,summary:'Reunião',end:{dateTime:when('08:00')}}]);
  await change([{...group,summary:'Reunião',transparency:'transparent'},{...group,status:'cancelled'}]);
  for(const other of [
    {...group,summary:'Consulta · Neide Luz',matchedStudentIds:['p1']},
    {...group,summary:'Aula · Alina Dias'},
    {...group,summary:'Aula sem alunos'},
    {...group,summary:'Kids · Verde'},
    {...group,id:'dmp-kids:demo'},
    {...group,organizer:{self:false}},
    {...group,eventType:'focusTime'},
    {...group,start:{date:day},end:{date:'2099-01-06'}},
  ])await change([group,other],409);
  await change([group],409,{...origin,summary:'Reunião',matchedStudentIds:['p0']});
  A.ok(time.sameTimeCommand(command,Object.fromEntries(Object.entries(command).reverse())));
  A.equal(time.sameTimeCommand(command,{...command,end:when('10:00')}),false);
  console.log('PASS P87 intervalos Personal, grupos, compromissos, Kids, aluno duplicado e retomada');

  const epoch=date=>Date.parse(when('09:00',date)),offset=3600000;
  const rule={scope:'following',op:'p86-demo',eventId:'parent',from:when('09:00',first),at:1,ids:['p0','p1'],add:[],remove:[],
    skip86:[epoch(first),epoch(last)],absent86:[[epoch(first),'p1'],[epoch(next),'p1']]};
  const parent={...lesson('parent','Aula · Alina Dias','09:00','10:00',first),recurrence:['RRULE:FREQ=WEEKLY;COUNT=4'],
    extendedProperties:{private:{dmpRosterRuleA:JSON.stringify(rule),another:'keep',dmpPrevious87:'older'}}};
  const instance={...origin,recurringEventId:parent.id,originalStartTime:origin.start};
  const following={...command,scope:'following'};
  const overlap=lesson('overlap','Aula · Neide Luz','08:30','09:30',next);
  await change([overlap],200,instance,following,[parent]); // Neide is absent on that date.
  const fresh=state.plan.newSeries,fields=fresh.extendedProperties.private;
  A.equal(fields.dmpPrevious87,parent.id);A.equal(fields.another,'keep');
  A.equal(parent.extendedProperties.private.dmpPrevious87,'older');
  A.deepEqual(JSON.parse(parent.extendedProperties.private.dmpRosterRuleA),rule);
  A.deepEqual(JSON.parse(fields.dmpRosterRuleA),{...rule,skip86:[epoch(first),epoch(last)-offset],absent86:[[epoch(first),'p1'],[epoch(next)-offset,'p1']]});
  await change([group],409,instance,following,[parent]); // Same student, another date.
  await change([group],409,instance,command,[parent]); // Single moved instance reads parent.
  const second={...fresh,etag:'v2',organizer:{self:true}};
  const moved=lesson('moved','Aula · Alina Dias','08:00','09:00',next);
  const again=time.buildTimePlan({...following,id:moved.id,etag:moved.etag,start:when('07:30',next),end:when('08:30',next),operationId:'demo-time-87-second'},
    {...moved,recurringEventId:second.id,originalStartTime:moved.start},second,[]);
  A.equal(again.newSeries.extendedProperties.private.dmpPrevious87,second.id);
  const firstOnly=time.buildTimePlan({...following,start:when('08:00',first),end:when('09:00',first)},
    {...instance,start:parent.start,end:parent.end,originalStartTime:parent.start},parent,[]);
  A.equal(firstOnly.newSeries.extendedProperties.private.dmpPrevious87,'older');
  console.log('PASS P87 participantes por data, exceções, troca consecutiva de série e referência anterior');

  const shared=lesson('fixed','Aula · Cecilia Sul','08:00','09:00');
  const fixed={...shared,id:'fixed-instance',recurringEventId:shared.id,originalStartTime:shared.start};
  const existing={...shared,recurrence:['RRULE:FREQ=WEEKLY']};
  const conflict=await change([fixed],409,instance,following,[parent,existing]);
  A.match(conflict.error,/cadastro/);
  await change([shared],200,instance,following,[parent]); // Same start but one-off.
  await change([{...fixed,originalStartTime:{dateTime:when('10:00')}}],200,instance,following,[parent,existing]);
  await change([{...fixed,start:{dateTime:when('08:30')},originalStartTime:{dateTime:when('08:30')}}],200,instance,following,[parent,existing]);
  await change([overlap],409,instance,following,[parent,{...lesson('exception','Aula · Neide Luz','09:00','10:00',next),
    recurringEventId:parent.id,originalStartTime:{dateTime:when('09:00',next)},
    extendedProperties:{private:{dmpRosterV1:JSON.stringify({...rule,op:'one-off',scope:'single',eventId:'exception',ids:['p1']})}}}]);
  await change([{...overlap,summary:'Consulta'}],200,instance,following,[parent,
    {id:'cancelled',etag:'ce',status:'cancelled',recurringEventId:parent.id,originalStartTime:{dateTime:when('09:00',next)}}]);
  console.log('PASS P87 horários fixos coincidentes, aulas avulsas, exceções e cancelamentos');
})().catch(e=>{console.error(e);process.exitCode=1;});
