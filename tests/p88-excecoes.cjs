'use strict';
// Local Calendar double only. No network, live students or live event IDs.
const A=require('node:assert/strict');
const load=require('./p15-harness.cjs').loader();
const {execute86,verifyProgress86,matches88}=load('lib/schedule86/execute.ts');
const {maintenanceHash}=load('lib/calendar/personal-maintenance.ts');
const copy=structuredClone;
const zone='America/Sao_Paulo',from='2027-01-04',id='exampleMonday';
const point=(day,hour='11:30')=>({dateTime:day+'T'+hour+':00-03:00',timeZone:zone});
const suffix='0123456789abcdef0123',key='dmpRosterRule'+suffix;
const rule=JSON.stringify({scope:'following',eventId:id,op:'p86-'+suffix,at:2,
  from:point(from).dateTime,ids:['a','b'],add:['b'],remove:[]});
const fields={dmpFixed86:'1',[key]:rule};
const previous={dmpRosterRuleOld:'old rule',privateNote:'keep'};

function fixture(opts={}){
  const old={id,etag:'old',start:point('2026-10-26'),end:point('2026-10-26','12:30'),
    recurrence:['RRULE:FREQ=WEEKLY;BYDAY=MO'],summary:'Exemplo',
    extendedProperties:{private:{...previous},shared:{note:'group'}}};
  const parent={...copy(old),organizer:{self:true},status:'confirmed'};
  const children=Array.from({length:opts.empty?0:9},(_,i)=>{
    const day=new Date(Date.UTC(2026,10,2+i*7)).toISOString().slice(0,10);
    const e={id:'instance'+i,recurringEventId:id,etag:'e'+i,originalStartTime:point(day),status:'cancelled'};
    if(i===5||i===6)Object.assign(e,{status:'confirmed',summary:'Personal',
      start:point(day),end:point(day,'12:30'),location:'Studio',attendees:[]});
    if(i===1)e.extendedProperties={};
    if(i===2)e.extendedProperties={private:{}};
    if(i===3)e.extendedProperties={shared:{keep:'yes'}};
    if(i===4)e.extendedProperties={private:{dmpFixed86:'1'}};
    if(i===5)e.extendedProperties={private:{...previous},shared:{override:'yes'}};
    if(i===6)e.extendedProperties={private:{...previous}};
    return e;
  });
  const exceptions=children.map(e=>({id:e.id,etag:e.etag,...(e.status==='cancelled'?
    {status:e.status,original:Date.parse(e.originalStartTime.dateTime)}:{})}));
  const body=opts.close?{recurrence:[old.recurrence[0]+';UNTIL=20270104T142959Z']}:
    {extendedProperties:{private:{...previous,...fields}}};
  const step={kind:'patch',id,before:old,body,...(exceptions.length?{exceptions}:{})};
  const plan={command:{kind:'all',from},steps:[step],revision:'synthetic',updates:[],
    view:{rows:[],warnings:[],exceptions:[],students:2,visits:2,changes:1}};
  let saved={operationId:'resume-test-88',createdAt:'2026-12-31T12:00:00Z',
    before:[],completed:[],plan:copy(plan),digest:maintenanceHash(plan)};
  let writes=0,interrupt=opts.interrupt;
  const api={
    list:async q=>{A.deepEqual(q,{singleEvents:'false',showDeleted:'true'});return copy(children);},
    read:async eventId=>{
      A.equal(eventId,id);
      if(writes&&interrupt){interrupt=false;throw Error('offline');}
      return copy(parent);
    },
    insert:async()=>A.fail('unexpected insert'),
    patch:async(eventId,change,tag)=>{
      A.equal(eventId,id);A.equal(tag,old.etag);A.equal(writes++,0,'duplicate PATCH');
      A.equal(saved.attempted,0);
      A.equal(Object.keys(saved.childHashes[0]).length,exceptions.length);
      if(opts.close)Object.assign(parent,copy(change));
      else {
        A.deepEqual(change,body);
        parent.extendedProperties.private=copy(change.extendedProperties.private);
      }
      parent.etag='saved';
      for(const [index,child] of children.entries()){
        Object.assign(child,{etag:'new'+index,sequence:1,updated:'2026-12-31T12:00:01Z'});
        if(opts.close||index===8)continue;
        const ext=child.extendedProperties??={};
        ext.private={...ext.private,...(index===6?{[key]:rule}:index===7?{dmpFixed86:'1'}:fields)};
      }
      opts.after?.(parent,children);
      if(opts.lost)throw Error('lost response');
      return copy(parent);
    }
  };
  async function run(){
    await execute86(copy(saved),api,async j=>{
      A.equal(j.digest,maintenanceHash(plan));A.deepEqual(j.plan,plan);
      saved=JSON.parse(JSON.stringify(j));
    });
  }
  return {run,children,parent,step,journal:()=>saved,writes:()=>writes,verify:()=>verifyProgress86(copy(saved),api)};
}
(async()=>{
  for(const options of [{},{lost:true},{interrupt:true,lost:true},{close:true},{close:true,interrupt:true}]){
    const f=fixture(options);
    if(options.interrupt){
      await A.rejects(f.run(),/offline/);
      A.equal(f.journal().attempted,0);A.deepEqual(f.journal().completed,[]);
      A.equal(f.writes(),1);
    }
    await f.run();
    A.equal(matches88(f.parent,f.step),true);
    A.equal(f.children.filter(e=>e.status==='cancelled').length,7);
    A.equal(f.children.filter(e=>e.status==='confirmed').length,2);
    A.deepEqual(f.journal().completed,['saved']);A.equal(f.journal().attempted,undefined);
    await f.verify();await f.run();A.equal(f.writes(),1);
  }
  console.log('PASS P88 • nove exceções, sete cancelamentos, herança parcial e completa, encerramento, recuperação sem repetir a escrita');
  for(const mutate of [
    list=>list.pop(),list=>list.push(copy(list[0])),list=>list[0].status='confirmed',
    list=>list[5].status='cancelled',list=>list[6].recurringEventId='another',
    list=>list[0].originalStartTime=point(from),list=>list[6].originalStartTime=point(from),
    list=>list[5].start=point(from,'07:30'),list=>list[5].end=point(from,'08:30'),
    list=>list[6].location='other',list=>list[6].summary='changed',
    list=>list[5].attendees.push({self:false}),list=>list[5].extendedProperties.shared.override='no',
    list=>list[6].extendedProperties.private.privateNote='changed',
    list=>list[5].extendedProperties.private.dmpRosterRuleOld='changed',
    list=>list[5].extendedProperties.private[key]='foreign',
    list=>list[1].extendedProperties.private.dmpFixed86='0',
    list=>list[5].extendedProperties.private.other='foreign',
    list=>list[5].extendedProperties.private.dmpRosterRule11111111111111111111=rule,
    list=>delete list[5].extendedProperties.private.dmpRosterRuleOld
  ]){
    const f=fixture({after:(_,list)=>mutate(list)});
    await A.rejects(f.run(),/exceção/);await A.rejects(f.run(),/exceção/);
    A.equal(f.writes(),1);A.equal(f.journal().completed.length,0);
  }
  for(const mutate of [
    parent=>parent.start=point(from,'07:00'),parent=>parent.end=point(from,'08:00'),
    parent=>parent.summary='another',parent=>parent.recurrence=['RRULE:FREQ=WEEKLY;BYDAY=TU'],
    parent=>parent.extendedProperties.private[key]='wrong',
    parent=>parent.extendedProperties.private.newEntry='other',
    parent=>parent.extendedProperties.shared.note='changed',
    parent=>parent.status='cancelled',parent=>parent.recurringEventId='other'
  ]){
    const f=fixture({interrupt:true});
    await A.rejects(f.run(),/offline/);mutate(f.parent);
    A.equal(matches88(f.parent,f.step),false);
    await A.rejects(f.run());A.equal(f.writes(),1);A.equal(f.journal().completed.length,0);
  }
  const empty=fixture({empty:true});
  empty.children.push({id:'new',recurringEventId:id,status:'cancelled',originalStartTime:point(from)});
  await A.rejects(empty.run(),/exceção/);A.equal(empty.writes(),0);
  const unsent=fixture();
  unsent.children[1].etag='another-version';
  await A.rejects(unsent.run(),/exceção/);A.equal(unsent.writes(),0);
  const legacy=fixture({interrupt:true});await A.rejects(legacy.run(),/offline/);
  delete legacy.journal().childHashes;
  await A.rejects(legacy.run(),/exceção/);A.equal(legacy.writes(),1);
  const later=fixture();await later.run();later.children[6].summary='changed';
  await A.rejects(later.verify(),/exceção/);A.equal(later.writes(),1);
  console.log('PASS P88 • alterações reais na série ou nas exceções continuam bloqueadas, inclusive na retomada');
})().catch(e=>{console.error(e);process.exitCode=1;});
