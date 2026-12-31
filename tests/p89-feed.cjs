'use strict';
// Exercise the actual calendar feed with a synthetic, in-memory parent.
// Only the local test loader sees the fixture fingerprint.
const A=require('node:assert/strict'),H=require('./p15-harness.cjs'),crypto=require('node:crypto');
const week=604800000,half=1800000,base=Date.parse('2026-07-30T07:30:00-03:00');
const date=t=>({dateTime:new Date(t).toISOString(),timeZone:'America/Sao_Paulo'});
async function feed89(){
  const m={id:'fixture_R20260730T103000Z',summary:'Aula fictícia',created:'2026-07-01T11:00:00Z',
    updated:'2026-12-31T09:00:00Z',organizer:{self:true},status:'confirmed',eventType:'default',
    start:date(base),end:date(base+half),recurrence:['RRULE:FREQ=WEEKLY;BYDAY=TH']};
  const file='lib/calendar/retired89.ts',source=H.read(file);
  const digest=crypto.createHash('sha256').update(JSON.stringify([m.id,m.summary,Date.parse(m.created)])).digest('hex');
  const fixture=source.replace(/const identity='[0-9a-f]{64}'/,"const identity='"+digest+"'");
  A.notEqual(fixture,source);
  A.equal(await H.loader()(file).retired89(m),false);
  const load=H.loader(),{retired89}=load(file,fixture);
  const {attachCalendarRosters}=load('lib/calendar/roster.ts');
  A.equal(await retired89(m),true);
  for(const patch of [
    {id:'new-booking'},{created:'2026-07-02T11:00:00Z'},{summary:'Outra aula'},
    {organizer:{self:false}},{description:'Compromisso'},{location:'Quadra'},
    {recurrence:['RRULE:FREQ=WEEKLY;BYDAY=TH;COUNT=23']},{end:date(base+2*half)},
    {attendees:[{self:true}]},{locked:true},{extendedProperties:{private:{note:'keep'}}}
  ])A.equal(await retired89({...m,...patch}),false);
  const child=i=>{
    const t=base+i*week,{recurrence,...fields}=m;
    return {...fields,id:'fixture_'+i,recurringEventId:m.id,originalStartTime:date(t),start:date(t),end:date(t+half)};
  };
  const first=child(23),history=Array.from({length:23},(_,i)=>child(i));
  A.equal(history[22].start.dateTime.slice(0,10),'2026-12-31');
  A.equal(first.start.dateTime.slice(0,10),'2027-01-07');
  const generated=Array.from({length:52},(_,i)=>child(i+23));
  const manual={op:'one-day',at:1,from:first.start.dateTime,ids:['fixture-id'],add:[],remove:[],scope:'single',eventId:'manual'};
  const exceptions=[
    {start:date(base+23*week+half)}, {end:date(base+23*week+2*half)},
    {originalStartTime:date(base+22*week)}, {originalStartTime:undefined},
    {updated:'2026-12-31T09:01:00Z'},{description:'Alteração'},{summary:'Outro nome'},
    {location:'Quadra'},{attendees:[{}]},{privateCopy:true},{organizer:{self:false}},
    {eventType:'outOfOffice'},{attachments:[{}]},{conferenceData:{}},{locked:true},
    {attendeesOmitted:true},{extendedProperties:{private:{note:'ajuste pontual'}}}
  ].map((p,i)=>({...first,id:'exception_'+i,...p}));
  const t=base+23*week-half;
  const unrelated=[
    {...first,id:'personal',recurringEventId:undefined,originalStartTime:undefined},
    {...first,id:'rebooked',recurringEventId:'new-booking'},
    {...first,id:'replacement',recurringEventId:'new-0700',originalStartTime:date(t),start:date(t),end:date(t+2*half)},
    {...first,id:'manual',extendedProperties:{private:{dmpRosterV1:JSON.stringify(manual)}}}
  ];
  const keep=[...history,...exceptions,...unrelated];
  const input=[...history,...generated,...exceptions,...unrelated],copy=structuredClone(input);
  const calls=[],fetchParent=async id=>{
    calls.push(id);
    if(id==='new-0700')return {...m,id,start:date(t),end:date(t+2*half)};
    return {...m,id};
  };
  const out=await attachCalendarRosters(input,fetchParent);
  A.deepEqual(input,copy);
  A.deepEqual(out.map(e=>e.id),keep.map(e=>e.id));
  A.deepEqual(out.find(e=>e.id==='manual').calendarRoster.single,manual);
  A.deepEqual(calls.sort(),[m.id,'new-booking','new-0700'].sort());
  // No shared cache: an edited parent must be seen immediately on the next read.
  const edited=await attachCalendarRosters([first],async()=>({...m,description:'Editada'}));
  A.equal(edited.length,1);
  await A.rejects(attachCalendarRosters([first],async()=>({...m,id:'unrelated'})));
  console.log('PASS P89 • agenda filtrada por identidade, histórico e exceções preservados');
}
module.exports=feed89;
if(require.main===module)feed89().catch(e=>{console.error(e);process.exitCode=1;});
