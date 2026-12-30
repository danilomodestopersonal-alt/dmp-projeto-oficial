'use strict';
// Exercise the shipping adapter through its HTTP boundary. The loader supplies
// a private in-memory network, never a Google token, event, or account.
const A=require('node:assert/strict');
const {loader}=require('./p15-harness.cjs');
let calls=[],get,put;
const load=loader({},async(url,init={})=>{
  const call={url:new URL(url),...init};
  calls.push(call);
  if(init.method==='GET')return get(call);
  if(init.method==='PUT')return put(call);
  throw Error('Unexpected method');
});
const {googleApi862,BeforeWrite862}=load('lib/schedule86/google862.ts');
const {InvalidCalendarChange86,closing86}=load('lib/schedule86/recovery.ts');
const {MaintenanceError}=load('lib/calendar/personal-maintenance.ts');
const id='demo_R20261019T120000',api=googleApi862('local-only');
const zone='America/Sao_Paulo';
const at=h=>({dateTime:'2026-10-19T'+h+':00:00-03:00',timeZone:zone});
const secret='no-provider-text';
const original='RRULE:FREQ=WEEKLY;WKST=MO;INTERVAL=1;BYDAY=MO';
const expected=original+';UNTIL=20270104T025959Z';
const event={
  id,kind:'calendar#event',created:'2020-08-01T10:00:00Z',updated:'2026-12-01T10:00:00Z',
  status:'tentative',summary:'Demonstração',etag:'"v1"',sequence:4,organizer:{self:true},
  creator:{self:true},iCalUID:'synthetic',htmlLink:'https://example.invalid/meeting',eventType:'default',
  recurrence:[original],start:at('09'),end:at('10'),description:'<p>Exemplo</p>',location:'Quadra',
  visibility:'private',transparency:'opaque',colorId:'7',guestsCanModify:false,guestsCanInviteOthers:false,
  guestsCanSeeOtherGuests:false,reminders:{useDefault:true},
  extendedProperties:{private:{a:'a'.repeat(232),b:'b'.repeat(247)},shared:{demo:'1'}}
};
const prior=({id,etag,summary,extendedProperties,start,end,recurrence})=>({id,etag,summary,extendedProperties,start,end,recurrence});
const stepFor=e=>({kind:'patch',id:e.id,before:prior(e),body:{recurrence:[e.recurrence[0]+';UNTIL=20270104T115959Z']}});
function reset(e=event) {
  calls=[];get=()=>Response.json(e);put=()=>Response.json({ok:true});
}
const methods=()=>calls.map(c=>c.method);
const attempt=(e=event,step=stepFor(e))=>api.finish862(e,step);
async function test() {
  for(const e of [event,{...event,status:'confirmed',colorId:undefined,eventLabelId:'demoLabel',reminders:{useDefault:false,overrides:[{method:'popup',minutes:15}]}}]){
    const canonical=JSON.parse(JSON.stringify(e)),backup=structuredClone(canonical);
    reset(canonical);
    const step=stepFor(canonical),approved=structuredClone(step);
    await attempt(canonical,step);
    A.deepEqual(canonical,backup);A.deepEqual(step,approved);
    A.deepEqual(methods(),['GET','PUT']);
    const [read,write]=calls;
    A.equal(read.url.pathname,'/calendar/v3/calendars/primary/events/'+id);
    A.equal(read.url.search,'');A.equal(read.cache,'no-store');A.equal(write.url.pathname,read.url.pathname);
    A.equal(write.url.searchParams.get('sendUpdates'),'none');
    A.equal(write.url.searchParams.get('conferenceDataVersion'),'1');
    A.equal(write.url.searchParams.get('supportsAttachments'),'true');
    A.equal(write.url.searchParams.get('eventLabelVersion'),e.eventLabelId?'1':null);
    A.equal(write.headers['If-Match'],e.etag);A.equal(write.redirect,'error');
    const body=JSON.parse(write.body);
    const {id:_,kind,etag,created,updated,organizer,creator,iCalUID,htmlLink,eventType,...payload}=backup;
    A.deepEqual(body,{...payload,recurrence:[expected]});
    A.ok(closing86(step).equivalent(body));
    A.equal(Date.parse('2027-01-04T02:59:59Z')+1000,Date.parse('2027-01-04T00:00:00-03:00'));
  }
  console.log('PASS P86.2 • GET completo, PUT único condicional, fuso, status provisório, rótulo, sequência e propriedades preservados.');
  for (const extra of [
    {locked:true},{organizer:{self:false}},{status:'cancelled'},{eventType:'birthday'},
    {unknownField:secret},{attendees:[{self:false}]},{attendeesOmitted:true},{conferenceData:{}},
    {attachments:[{fileUrl:'https://example.invalid/file'}]},{privateCopy:true},{endTimeUnspecified:true},
    {start:at('08')},{end:at('11')},{start:{...at('09'),timeZone:'UTC'}},
    {recurringEventId:'other'},{etag:'*'},{etag:'W/"weak"'},{recurrence:[original,'EXDATE:20261214T120000Z']},
    {recurrence:[original+';COUNT=11']},{recurrence:['RRULE:FREQ=DAILY']},
  ]) {
    const e={...event,...extra};reset(e);
    await A.rejects(attempt(e),BeforeWrite862);
    A.ok(!methods().includes('PUT'));
  }
  for (const changed of [{...event,etag:'"new"'},{...event,description:'changed'},{...event,id:'other'},{...event,status:'confirmed'}]){
    reset(changed);
    await A.rejects(attempt(),BeforeWrite862);A.deepEqual(methods(),['GET']);
  }
  for(const mismatch of [{body:{recurrence:[original+';UNTIL=20270111T115959Z']}},
    {body:{...stepFor(event).body,summary:'other'}},{before:{...prior(event),extendedProperties:{}}},
    {before:{...prior(event),summary:'other'}},{before:{...prior(event),etag:'"new"'}},{kind:'insert'}]){
    reset();
    await A.rejects(attempt(event,{...stepFor(event),...mismatch}),BeforeWrite862);
    A.ok(!methods().includes('PUT'));
  }
  for(const fault of [()=>Response.json(null,{status:404}),()=>{throw Error(secret)}]){
    reset();get=fault;
    await A.rejects(attempt(),e=>e instanceof BeforeWrite862&&!e.message.includes(secret));A.deepEqual(methods(),['GET']);
  }
  console.log('PASS P86.2 • bloqueio sem escrita em série divergente, desconhecida, já encerrada, com convidados ou leitura incompleta.');
  for (const [status,reason,location,pattern] of [
    [400,'invalid','recurrence',/PUT.*invalid.*recurrence/],
    [400,secret,secret,/motivo não informado.*campo não informado/],
    [403,'forbidden',secret,/HTTP 403.*forbidden/],
    [412,secret,secret,/HTTP 412/],
    [503,secret,secret,/HTTP 503/],
  ]) {
    reset();put=()=>Response.json({error:{message:secret,errors:[{reason,location,message:secret}]}},{status});
    await A.rejects(attempt(),e=>e instanceof MaintenanceError&&!(e instanceof BeforeWrite862)&&pattern.test(e.message)&&!e.message.includes(secret)&&
      (status!==400||e instanceof InvalidCalendarChange86&&!e.canReformat)&&e.status===(status===412?409:502));
    A.deepEqual(methods(),['GET','PUT']);
  }
  reset();put=()=>new Response('not-json '+secret,{status:400});
  await A.rejects(attempt(),e=>e instanceof InvalidCalendarChange86&&!e.message.includes(secret));
  A.deepEqual(methods(),['GET','PUT']);
  for(const [msg,hint] of [['Event status tentative','status da série'],['Invalid recurrence','regra de repetição'],
    ['Invalid start date','início ou término'],['Organizer mismatch','organizador ou convidados'],['Invalid event','dados do evento']]){
    reset();put=()=>Response.json({error:{errors:[{reason:'badRequest',message:msg+' '+secret}]}},{status:400});
    await A.rejects(attempt(),e=>e instanceof InvalidCalendarChange86&&e.message.includes('indicação de '+hint)&&
      !e.message.includes(secret)&&!e.message.includes(msg));
    A.deepEqual(methods(),['GET','PUT']);
  }
  reset();put=()=>{throw Error(secret)};
  await A.rejects(attempt(),e=>e instanceof MaintenanceError&&!(e instanceof BeforeWrite862)&&e.status===502&&/incerto/.test(e.message)&&!e.message.includes(secret));
  A.deepEqual(methods(),['GET','PUT']);
  console.log('PASS P86.2 • erro 400 com diagnóstico limitado, versão 412, recusa, rede e resposta perdida sem repetir o PUT.');
  reset();
  const timeMin='2026-12-01T00:00:00-03:00',timeMax='2027-02-01T00:00:00-03:00';
  get=({url})=>Response.json(url.searchParams.has('pageToken')?{items:[{id:'two'}]}:{items:[{id:'one'}],nextPageToken:'second'});
  A.deepEqual(await api.instances862(id,{timeMin,timeMax,showDeleted:'true',timeZone:zone}),[{id:'one'},{id:'two'}]);
  A.deepEqual(methods(),['GET','GET']);
  for(const call of calls){
    A.equal(call.url.pathname,'/calendar/v3/calendars/primary/events/'+id+'/instances');
    for (const [k,v] of Object.entries({timeMin,timeMax,showDeleted:'true',timeZone:zone}))A.equal(call.url.searchParams.get(k),v);
  }
  A.equal(calls[1].url.searchParams.get('pageToken'),'second');
  for(const key of ['originalStart','originalTime']){
    reset();get=()=>Response.json({items:[]});
    await api.instances862(id,{[key]:timeMin,showDeleted:'true'});
    A.equal(calls[0].url.searchParams.get('originalStart'),timeMin);
  }
  reset();
  for(const q of [{timeMin},{timeMin:timeMax,timeMax:timeMin},{timeMin,timeMax,fields:'id'},{timeMin,timeMax,originalStart:timeMin}]){
    await A.rejects(api.instances862(id,q),MaintenanceError);
  }
  await A.rejects(api.instances862('../other',{timeMin,timeMax}),MaintenanceError);A.deepEqual(calls,[]);
  console.log('PASS P86.2 • ocorrências paginadas por período ou horário original, inclusive cancelamentos.');
}
test().catch(error=>{console.error(error);process.exitCode=1});
