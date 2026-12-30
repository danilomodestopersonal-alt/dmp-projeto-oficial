'use strict';
// Synthetic journal and in-memory Google Calendar. No network or account data.
const A=require('node:assert/strict');
const load=require('./p15-harness.cjs').loader();
const {InvalidCalendarChange86,closing86}=load('lib/schedule86/recovery.ts');
const {execute86,verifyProgress86}=load('lib/schedule86/execute.ts');
const {maintenanceHash}=load('lib/calendar/personal-maintenance.ts');
const zone='America/Sao_Paulo', week=7*86400000, copy=structuredClone;
const at=(date,hour)=>({dateTime:date+'T'+hour+':00-03:00',timeZone:zone});
const stamp=n=>new Date(n).toISOString().replace(/[-:]/g,'').replace('.000Z','Z');
const limits=new Map([
  [5, ['2026-10-19','09:00','10:00','MO','20270104T115959Z',11,10]],
  [25,['2026-07-30','07:30','08:00','TH','20270107T102959Z',23,15]],
  [28,['2026-08-20','11:30','12:00','TH','20270107T142959Z',20,14]]
]);
function fixture(opts={}) {
  const events=new Map(), children=[], steps=[], writes=[], completed=[], reads=[];
  const added=new Set([4,6,12,18,24,26,34]);
  for(let n=1;n<=38;++n) {
    const id='demo'+String(n).padStart(2,'0'), etag='old'+n, saved='new'+n;
    const base={id,etag,organizer:{self:true},status:'confirmed',summary:'Exemplo '+n,
      start:at('2026-10-19','06:30'),end:at('2026-10-19','07:30'),recurrence:['RRULE:FREQ=WEEKLY;BYDAY=MO']};
    if(limits.has(n)){
      const [date,begin,end,day,until,,size]=limits.get(n);
      const rule='RRULE:FREQ=WEEKLY;'+(n===5?'WKST=MO;INTERVAL=1;':'')+'BYDAY='+day;
      const start=at(date,begin),before={id,etag,summary:base.summary,start,end:at(date,end),recurrence:[rule],extendedProperties:{}};
      const exceptions=[];
      for(let k=0;k<size;++k){
        const original=Date.parse(start.dateTime)+k*week;
        const child={id:id+'_'+stamp(original),etag:'x'+k,recurringEventId:id,originalStartTime:{dateTime:new Date(original).toISOString(),timeZone:zone}};
        const live=n===25&&k<2;
        if(live)Object.assign(child,{status:'confirmed',start:child.originalStartTime,end:{dateTime:new Date(original+1800000).toISOString(),timeZone:zone}});
        else child.status='cancelled';
        children.push(child);
        exceptions.push({id:child.id,etag:child.etag,...(live?{}:{status:'cancelled',original})});
      }
      events.set(id,{...base,...copy(before),status:n===5?'tentative':'confirmed'});
      steps.push({kind:'patch',id,before,body:{recurrence:[rule+';UNTIL='+until]},exceptions});
    }else{
      const fields={extendedProperties:{private:{dmpFixed86:'1',marker:'rule'+n}}};
      if(added.has(n)){
        const body={id,start:at('2027-01-04','08:30'),end:at('2027-01-04','09:30'),recurrence:base.recurrence,summary:base.summary,...fields};
        steps.push({kind:'insert',id,body});
        if(n<=4)events.set(id,{...base,...copy(body),etag:saved});
      }else{
        steps.push({kind:'patch',id,before:copy(base),body:fields});
        events.set(id,n<=4?{...base,...copy(fields),etag:saved}:base);
      }
    }
    if(n<=4)completed.push(saved);
  }
  const plan={command:{kind:'all',from:'2027-01-04'},revision:'test',updates:[],steps,
    view:{rows:[],warnings:[],exceptions:[],students:25,visits:53,changes:38}};
  const digest=maintenanceHash(plan), originalPlan=copy(plan);
  let persisted={operationId:'test-recovery-0001',digest,plan,createdAt:'2026-12-30T11:00:00Z',before:[],attempted:4,completed};
  const save=async j=>{
    A.equal(j.digest,digest); A.equal(maintenanceHash(j.plan),digest); A.deepEqual(j.plan,originalPlan);
    A.deepEqual(j.completed.slice(0,4),['new1','new2','new3','new4']);
    persisted=JSON.parse(JSON.stringify(j));
  };
  function record(id){
    const n=Number(id.slice(4));
    A.ok(n>4 && !writes.includes(n),'A etapa '+n+' já foi confirmada');
    A.equal(persisted.attempted,n-1); A.equal(persisted.completed.length,n-1);
    writes.push(n);
  }
  const api={
    read:async id=>{
      reads.push(id);
      if(opts.loseRead&&writes.includes(5)&&id==='demo05'){opts.loseRead=false;throw Error('offline');}
      return copy(events.get(id)||null);
    },
    list:async q=>{A.equal(q.showDeleted,'true');return copy(children);},
    insert:async body=>{
      A.ok(!events.has(body.id)); record(body.id);
      const e={...copy(body),organizer:{self:true},etag:'new'+Number(body.id.slice(4)),status:'confirmed'};
      events.set(body.id,e);return copy(e);
    },
    patch:async(id,body,etag)=>{
      const e=events.get(id),n=Number(id.slice(4));
      A.equal(etag,e.etag);
      const update=copy(body);
      if(limits.has(n)){
        const [,, ,day,,count]=limits.get(n);
        A.deepEqual(body.start,e.start);A.deepEqual(body.end,e.end);
        A.equal(body.recurrence.length,1);
        A.match(body.recurrence[0],/^RRULE:FREQ=WEEKLY(?:;|$)/);
        const fields=Object.fromEntries(body.recurrence[0].slice(6).split(';').map(v=>v.split('=')));
        A.equal(fields.COUNT,String(count));A.ok(!fields.UNTIL);A.equal(fields.BYDAY||day,day);
        const last=Date.parse(body.start.dateTime)+(count-1)*week;
        if(n===5)update.recurrence=['RRULE:FREQ=WEEKLY;UNTIL='+stamp(last+(opts.wrongLast?week:0))+';BYDAY=MO;WKST=SU'];
        if(n===25)update.recurrence=['RRULE:FREQ=WEEKLY;COUNT=23;WKST=TU;BYDAY=TH;INTERVAL=1'];
        if(n===28)update.recurrence=['RRULE:FREQ=WEEKLY;BYDAY=TH;UNTIL=20270107T142959Z'];
        if(opts.wrongDay)update.recurrence=['RRULE:FREQ=WEEKLY;COUNT=11;BYDAY=TU'];
        if(opts.wrongStart)update.start=at('2026-10-19','09:30');
        if(opts.injectChild)children.push({...children[0],id:'unexpected'});
      }
      record(id);
      Object.assign(e,update,{etag:'new'+n});
      if(n===5&&opts.lost)throw Error('response lost');
      return copy(e);
    }
  };
  return {api,events,children,writes,reads,run:()=>execute86(copy(persisted),api,save),journal:()=>copy(persisted)};
}

(async()=>{
  const old=fixture(), saved=old.journal(),original=copy(saved);
  await verifyProgress86(saved,old.api);
  A.deepEqual(saved,original); A.deepEqual(old.writes,[]);
  A.deepEqual(old.reads,original.plan.steps.slice(0,5).map(s=>s.id));
  for(const change of [
    (f)=>f.events.delete('demo04'),
    (f)=>f.events.get('demo04').summary='outro',
    (f)=>f.events.get('demo01').etag='newer',
    (f)=>f.events.get('demo05').etag='newer',
    (f)=>f.children[0].etag='newer',
    (f)=>Object.assign(f.events.get('demo05'),closing86(saved.plan.steps[4]).body),
    (_,j)=>{j.attempted=6;},
    (_,j)=>{j.plan.revision='changed';}
  ]){
    const f=fixture(),j=f.journal();change(f,j);
    await A.rejects(verifyProgress86(j,f.api));A.deepEqual(f.writes,[]);
  }
  const oldInsert=fixture(), ins=oldInsert.journal();
  ins.completed.pop();ins.attempted=3;
  await A.rejects(verifyProgress86(ins,oldInsert.api));
  oldInsert.events.delete('demo04');
  await verifyProgress86(ins,oldInsert.api);A.deepEqual(oldInsert.writes,[]);
  console.log('PASS P86.1 • revisão da fila anterior somente em leitura, sem aceitar uma escrita não confirmada');
  for(const opts of [{},{lost:true},{lost:true,loseRead:true}]){
    const f=fixture(opts), initial=f.journal(), prior=copy([...f.events].slice(0,4)), exceptions=copy(f.children);
    if(opts.loseRead){
      await A.rejects(f.run(),/offline/);
      A.deepEqual(f.writes,[5]);A.equal(f.journal().attempted,4);
    }
    await f.run();
    A.equal(f.journal().completed.length,38);A.equal(f.journal().attempted,undefined);
    A.deepEqual(f.writes,Array.from({length:34},(_,i)=>i+5));
    A.ok(prior.every(([id,e])=>f.reads.includes(id)&&f.events.get(id).etag===e.etag));
    A.deepEqual(f.children,exceptions); A.equal(f.events.size,38);
    await f.run();
    A.equal(f.writes.length,34);A.equal(f.journal().digest,initial.digest);A.deepEqual(f.journal().plan,initial.plan);
  }
  console.log('PASS P86.1 • 4 etapas preservadas, 34 retomadas, 3 séries semanais equivalentes e 39 exceções intactas');
  for(const change of [
    f=>f.events.get('demo01').etag='external',
    f=>f.events.get('demo05').etag='external',
    f=>f.children[0].etag='external',
    f=>f.children.push({...f.children[0],id:'foreign'}),
    f=>f.children.shift()
  ]){
    const f=fixture();change(f);await A.rejects(f.run());A.deepEqual(f.writes,[]);
  }
  for(const opts of [{wrongLast:true},{wrongDay:true},{wrongStart:true},{injectChild:true}]){
    const f=fixture(opts);await A.rejects(f.run());A.deepEqual(f.writes,[5]);A.equal(f.journal().completed.length,4);
    await A.rejects(f.run());A.deepEqual(f.writes,[5]);
  }
  console.log('PASS P86.1 • resposta perdida, versão divergente, dia, hora, término e exceções conferidos sem repetir gravações');
  for(const altered of [false,true]){
    const f=fixture(),patch=f.api.patch;
    f.api.patch=async(id,body,etag)=>{
      const result=await patch(id,body,etag);
      if(id==='demo05'){
        Object.assign(f.children[0],{etag:'v3',sequence:3,updated:'2027-01-01T10:00:00Z'});
        if(altered)f.children[0].originalStartTime.dateTime='2026-10-19T11:30:00Z';
      }
      return result;
    };
    if(altered){
      await A.rejects(f.run(),/exceção/);await A.rejects(f.run(),/exceção/);A.deepEqual(f.writes,[5]);
    }else{
      await f.run();await verifyProgress86(f.journal(),f.api);
      A.equal(f.journal().completed.length,38);
    }
  }
  for(const refusal of ['eligible','changed-version','changed-child','uncertain','unrelated','rejected']){
    const f=fixture(),p=f.api.patch, attempts=[];
    f.api.patch=async(id,body,etag)=>{
      if(id!=='demo05')return p(id,body,etag);
      attempts.push(body);
      if(attempts.length===1){
        A.ok(body.recurrence[0].includes('COUNT=11'));
        if(refusal==='changed-version')f.events.get(id).etag='new';
        if(refusal==='changed-child')f.children[0].etag='new';
        if(refusal==='uncertain')throw Error('transport failure');
        throw new InvalidCalendarChange86('regra de repetição',refusal!=='unrelated');
      }
      A.equal(attempts.length,2);
      A.equal(body.recurrence[0],'RRULE:FREQ=WEEKLY;UNTIL=20261228T120000Z;BYDAY=MO');
      A.deepEqual(body.start,attempts[0].start); A.deepEqual(body.end,attempts[0].end);
      A.equal(etag,f.events.get(id).etag);
      if(refusal==='rejected')throw new InvalidCalendarChange86('regra de repetição',true);
      Object.assign(f.events.get(id),body,{etag:'after-alternate'});
      return copy(f.events.get(id));
    };
    if(refusal==='eligible'){
      await f.run();await verifyProgress86(f.journal(),f.api);A.equal(f.journal().completed.length,38);
    } else {
      await A.rejects(f.run());A.equal(f.journal().completed.length,4);A.deepEqual(f.writes,[]);
    }
    A.equal(attempts.length,['eligible','rejected'].includes(refusal)?2:1);
  }
  let response;
  const local=require('./p15-harness.cjs').loader({},async()=>response);
  const {scheduleRequest86,InvalidCalendarChange86:ProviderFailure}=local('lib/schedule86/recovery.ts');
  for(const [reason,msg,canReformat] of [['invalid','Invalid recurrence. secret-value',true],['badRequest','invalid time zone secret-value',false],['forbidden','secret-value',false],['','secret-value',false]]){
    response=Response.json({error:{errors:[{reason,message:msg}]}},{status:400});
    await A.rejects(scheduleRequest86('calendar',{method:'PATCH'}),e=>
      e instanceof ProviderFailure && e.canReformat===canReformat && !e.message.includes('secret-value'));
  }
  console.log('PASS P86.1 • fallback HTTP 400 só após nova conferência, sem expor dados da resposta do Google');
})().catch(e=>{console.error(e);process.exitCode=1});
