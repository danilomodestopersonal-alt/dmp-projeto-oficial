'use strict';
// A fully in-memory calendar. No production identifiers, fixtures or network.
const A=require('node:assert/strict'), load=require('./p15-harness.cjs').loader();
const {cleanDates89}=load('lib/schedule86/duplicates89.ts');
const zone='America/Sao_Paulo',week=604800000,half=1800000;
const now=Date.parse('2026-12-31T11:00:00-03:00'), jan=Date.parse('2027-01-07T07:00:00-03:00');
const original=Date.parse('2026-07-30T07:30:00-03:00');
const date=t=>({dateTime:new Date(t).toISOString(),timeZone:zone});
const clone=structuredClone;
function fixture(){
  const parent=(id,t,duration)=>({id,summary:'Aula de exemplo '+id,etag:'"initial"',created:'2026-07-01T00:00:00Z',
    updated:'2026-12-01T00:00:00Z',eventType:'default',organizer:{self:true},status:'confirmed',
    recurrence:['RRULE:FREQ=WEEKLY;BYDAY=TH'],start:date(t),end:date(t+duration),reminders:{useDefault:true}});
  const old=parent('old_R20260730T103000Z',original,half),next=parent('next',jan,2*half);
  next.extendedProperties={private:{dmpFixed86:'1'}};
  const expected={summary:old.summary,created:old.created};
  const make=(m,offset)=>Array.from({length:52},(_,i)=>{
    const t=jan+offset+i*week;
    const {recurrence,extendedProperties,...e}=clone(m);
    return {...e,id:(m===old?'prev_':'new_')+i,recurringEventId:m.id,originalStartTime:date(t),
      start:date(t),end:date(t+2*half-offset)};
  });
  const before=make(old,half),after=make(next,0);
  const writes=[],cfg={},raw=[],all=[old,next,...before,...after],scan=[];
  const api={
    async read(id){
      cfg.onRead?.(id);
      return clone(all.find(e=>e.id===id)||null);
    },
    async list(q,path){
      scan.push({q,path});
      if(!path)return clone(raw);
      return clone((path==='/'+old.id+'/instances'?before:after).filter(e=>e.status!=='cancelled'));
    },
    async patch(id,body,etag){
      const e=before.find(x=>x.id===id);
      A.ok(e); A.deepEqual(body,{status:'cancelled'}); A.equal(e.status,'confirmed');
      A.equal(e.etag,etag);
      if(cfg.conflict===id)throw Error('precondition failed');
      writes.push([id,etag]);
      e.status='cancelled';
      // Like Google, rotate all generated versions, even on untouched dates.
      for(const row of [old,...before]){
        row.etag='"r'+writes.length+'"';
        row.updated=new Date(now+writes.length*1000).toISOString();
      }
      if(cfg.lost===id)throw Error('lost reply');
      return clone(e);
    }
  };
  return {old,next,before,after,expected,cfg,writes,raw,scan,
    run:(limit,t=now)=>cleanDates89(api,old.id,next.id,expected,t,limit)};
}

async function dates89(){
  const f=fixture(),untouched=clone(f.after);
  A.deepEqual(await f.run(),{checked:true,remaining:49,removed:3,skipped:0});
  A.deepEqual(f.writes,[['prev_0','"initial"'],['prev_1','"r1"'],['prev_2','"r2"']]);
  A.deepEqual(f.scan.filter(x=>x.path).map(x=>x.path).sort(),['/next/instances','/'+f.old.id+'/instances'].sort());
  for(const {q} of f.scan){
    A.equal(q.timeZone,zone);
    A.equal(Date.parse(q.timeMin),Date.parse('2027-01-07T00:00:00-03:00'));
    A.equal(Date.parse(q.timeMax),Date.parse('2028-01-01T00:00:00-03:00'));
  }
  for(let i=0;i<17;i++)A.equal((await f.run()).checked,true);
  A.equal(f.writes.length,52);
  A.deepEqual(f.after,untouched);
  A.deepEqual(await f.run(),{checked:true,removed:0,remaining:0,skipped:0});
  const partial=fixture();
  partial.cfg.lost='prev_1';
  A.equal((await partial.run()).checked,false);
  A.equal(partial.writes.length,2);
  A.equal((await partial.run(1)).remaining,49);
  A.equal(partial.writes[2][0],'prev_2');
  const stale=fixture();stale.cfg.conflict='prev_0';
  A.equal((await stale.run()).checked,false);A.equal(stale.writes.length,0);
  for(const alter of [
    t=>t.old.organizer.self=false,t=>t.next.attendees=[{}],t=>t.old.summary='Outra aula',
    t=>t.expected.created='2026-01-02T00:00:00Z',t=>t.next.start=date(jan+half),
    t=>t.old.recurrence=['RRULE:FREQ=WEEKLY;COUNT=23;BYDAY=TH'],
    t=>t.old.start=date(original+week),t=>t.old.locked=true,t=>t.next.end=date(jan+half)
  ]){
    const x=fixture();alter(x);
    A.equal((await x.run()).checked,false);A.equal(x.writes.length,0);
  }
  const protectedRows=fixture(),{before,after}=protectedRows;
  before[0].summary='Pontual';before[1].start=date(jan+week+half+60000);
  before[2].extendedProperties={private:{note:'nova'}};
  before[3].attendees=[{self:true}];before[4].updated='2026-12-29T01:00:00Z';
  before[5].organizer.self=false;before[6].end=date(jan+6*week+3*half);
  after[7].status='cancelled';after[8].summary='Outra aula';after[9].locked=true;
  protectedRows.raw.push(clone(before[10]),clone(after[11]));
  A.deepEqual(await protectedRows.run(1),{remaining:51,skipped:12,removed:1,checked:true});
  A.deepEqual(protectedRows.writes.map(x=>x[0]),['prev_12']);
  const past=fixture();
  A.equal((await past.run(1,jan+half)).skipped,1);A.equal(past.writes[0][0],'prev_1');
  for(const alter of [x=>x.after[0].status='cancelled',x=>x.before[0].location='Editada',x=>x.before[0].start=date(jan+60000)]){
    const x=fixture();x.cfg.onRead=id=>{if(id==='prev_0')alter(x);};
    A.equal((await x.run()).checked,false);A.equal(x.writes.length,0);
  }
  A.deepEqual(await fixture().run(0),{remaining:52,skipped:0,removed:0,checked:true});
  console.log('PASS P89 • 52 quintas, versões por ocorrência, retomada e proteção das exceções');
}
module.exports=dates89;
if(require.main===module)dates89().catch(e=>{console.error(e);process.exitCode=1;});
