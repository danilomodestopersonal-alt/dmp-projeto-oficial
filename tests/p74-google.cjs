'use strict';
const A = require('node:assert/strict');
const H = require('./p15-harness.cjs');
const cal = 'https://www.googleapis.com/calendar/v3/calendars/primary';
const email = 'owner@example.invalid';
const other = 'other@example.invalid';
const start = {dateTime:'2026-12-23T11:00:00-03:00'};
const event = {
  id:'pilates_20261223T140000Z', summary:'Pilates', etag:'"v1"', status:'confirmed',
  organizer:{self:true,email}, start, end:{dateTime:'2026-12-23T12:00:00-03:00'},
  recurringEventId:'pilates', originalStartTime:start
};
const cmd = {
  operationId:'p74-google-operation-01', calendarId:'primary', id:event.id,
  etag:event.etag, parentEtag:'"p1"', scope:'single', confirmed:true
};
const config = {method:'POST',headers:{'content-type':'application/json'}};

function fixture({single=false}={}) {
  const item=structuredClone(event), command={...cmd};
  const series={...structuredClone(event),id:'pilates',etag:cmd.parentEtag,recurrence:['RRULE:FREQ=WEEKLY']};
  delete series.recurringEventId; delete series.originalStartTime;
  if(single) {
    delete item.recurringEventId; delete item.originalStartTime;
    item.id=command.id='ordinary'; command.parentEtag='';
  }
  const agenda=new Map([[item.id,item],[series.id,series],['pilates_20261230T140000Z',{...item,id:'pilates_20261230T140000Z'}]]);
  const state={agenda,item,command,series,calls:[],writes:[],journal:undefined,saves:0,owner:email};
  const client={
    release(){},
    async query(sql,args=[]) {
      if(sql.includes('pg_try_advisory_lock'))return {rows:[{locked:true}]};
      if(sql.includes('pg_advisory_unlock'))return {rows:[]};
      if(args[0]==='students')return {rows:[{payload:[]}]};
      if(sql.startsWith('SELECT'))return {rows:state.journal?[{payload:structuredClone(state.journal)}]:[]};
      if(sql.startsWith('INSERT')){state.journal=JSON.parse(args[1]);state.saves++;return {rows:[]};}
      throw Error('Unexpected SQL');
    }
  };
  async function network(url,init={}) {
    state.calls.push(url);
    if(url===cal)return new Response(null,{status:403}); // only calendar.events granted
    if(url.startsWith(cal+'/events?'))return Response.json({items:[{organizer:{self:true,email:state.owner}}]});
    const id=decodeURIComponent(new URL(url).pathname.split('/').at(-1));
    if(init.method!=='GET') {
      state.writes.push({url,method:init.method,etag:init.headers['If-Match'],body:init.body,intent:state.journal?.attempted});
      if(state.conflict)return new Response(null,{status:412});
      if(single)agenda.delete(id);else agenda.set(id,{id,status:'cancelled',recurringEventId:series.id,originalStartTime:start});
      if(state.lost)throw TypeError('Lost response');
      return new Response(null,{status:204});
    }
    if(state.offline&&state.writes.length)throw TypeError('Offline');
    return agenda.has(id)?Response.json(agenda.get(id)):new Response(null,{status:404});
  }
  const route=H.loader({
    '@/lib/auth':{isAuthorized:async()=>true},'@/lib/widget/devices':{sameOrigin:()=>true},
    '@/lib/db':{pool:{connect:async()=>client}},
    '@/lib/google-calendar':{getGoogleAccessToken:async()=>({accessToken:'synthetic'}),setGoogleCookies(){}}
  },network)('app/api/google/appointment/delete/route.ts');
  state.post=async patch=>{
    const r=await route.POST(new Request('https://app.example.invalid/api/google/appointment/delete',{...config,body:JSON.stringify({...command,...patch})}));
    return {code:r.status,...await r.json()};
  };
  return state;
}

async function testRoute() {
  for(const stored of [false,true]){
    const s=fixture();
    if(stored)s.journal={command:cmd,before:event,calendarIdentity:email};
    const r=await s.post({verifyOnly:true});
    A.equal(r.code,409); A.equal(r.pending,false); A.equal(r.canReconfirm,true);
    A.equal(s.saves,0); A.deepEqual(s.calls,[]);
  }
  for(const single of [false,true]){
    const s=fixture({single}), parent=structuredClone(s.series);
    const next=structuredClone(s.agenda.get('pilates_20261230T140000Z'));
    s.lost=true;
    const r=await s.post({verifyOnly:false}); A.equal(r.code,200,r.message); A.equal(r.confirmed,true);
    A.equal(s.journal.done,true); A.equal(s.journal.calendarIdentity,email);
    // PostgreSQL JSONB may reorder command keys on read.
    s.journal.command=Object.fromEntries(Object.entries(s.journal.command).reverse());
    A.equal((await s.post({verifyOnly:true,etag:'changed'})).code,409);
    A.equal((await s.post({verifyOnly:true})).confirmed,true);
    A.equal((await s.post()).confirmed,true);
    A.deepEqual(s.writes,[{method:'DELETE',url:cal+'/events/'+s.item.id+'?sendUpdates=none',body:undefined,etag:cmd.etag,intent:true}]);
    A.deepEqual(s.agenda.get('pilates'),parent);
    A.deepEqual(s.agenda.get(next.id),next);
    A.ok(!s.calls.includes(cal),'no calendars.get for owner with calendar.events');
  }
  for(const single of [false,true]){
    const s=fixture({single}); s.offline=true;
    A.equal((await s.post()).pending,true); s.offline=false;
    s.owner=s.series.organizer.email=other;
    A.equal((await s.post({verifyOnly:true})).code,409); A.ok(!s.journal.done);
    s.owner=s.series.organizer.email=email;
    A.equal((await s.post({verifyOnly:true})).confirmed,true); A.equal(s.writes.length,1);
  }
  const conflict=fixture(); conflict.conflict=true;
  A.equal((await conflict.post()).canReconfirm,true);
  A.equal((await conflict.post({verifyOnly:true})).canReconfirm,true); A.equal(conflict.writes.length,1);
  const unknown=fixture(); delete unknown.item.organizer.email;
  const blocked=await unknown.post(); A.equal(blocked.notAttempted,true); A.equal(blocked.pending,false); A.equal(unknown.writes.length,0);
  for(const mutate of [
    s=>s.command.scope='series', s=>s.command.verifyOnly='false', s=>s.command.etag='stale',
    s=>s.command.id=s.series.id, s=>s.series.etag='modified', s=>s.series.organizer.email=other,
    s=>s.item.organizer.self=false, s=>s.item.attendees=[{self:false}], s=>s.item.originalStartTime={},
    s=>s.item.summary='Tênis Kids Laranja',s=>s.item.locked=true
  ]){
    const s=fixture(); mutate(s);
    const r=await s.post(); A.ok(r.code>=400,String(mutate)); A.equal(s.writes.length,0);
  }
}

async function testDialog(){
  // Simulate an old session whose original request failed before saving an intent.
  const key='dmp.appointment.delete:'+event.id, store=new Map([[key,JSON.stringify(cmd)]]);
  const originalStorage=Object.getOwnPropertyDescriptor(globalThis,'sessionStorage');
  const originalDocument=Object.getOwnPropertyDescriptor(globalThis,'document');
  Object.defineProperty(globalThis,'sessionStorage',{configurable:true,value:{
    getItem:k=>store.get(k), setItem:(k,v)=>store.set(k,v), removeItem:k=>store.delete(k)
  }});
  Object.defineProperty(globalThis,'document',{configurable:true,value:{activeElement:null}});
  try{
    const slots=[],sent=[],ops=[],s=fixture();
    const view={...event,start:event.start.dateTime,end:event.end.dateTime};
    let i=0,mounted=false;
    const hooks={
      useState(init){const n=i++; if(!(n in slots))slots[n]=typeof init==='function'?init():init;return [slots[n],v=>{slots[n]=typeof v==='function'?v(slots[n]):v;}];},
      useRef(init){return slots[i++]??={current:init};},
      useEffect(fn){if(!mounted)fn();}
    };
    async function network(url,init){
      if(url.startsWith('/api/google/appointment?'))return Response.json({event:view,canEdit:true,parentEtag:cmd.parentEtag});
      const body=JSON.parse(init.body); sent.push(body);
      const r=await s.post(body);return Response.json(r,{status:r.code});
    }
    const dialog=H.loader({react:hooks},network)('components/calendar/CalendarAppointmentDetails.tsx').default;
    function render(){i=0;const tree=dialog({event:view,onSaved(){ops.push('saved');},onClose(){ops.push('closed');}});mounted=true;return tree;}
    const tick=()=>new Promise(r=>setImmediate(r));
    function walk(n){
      if(Array.isArray(n))return n.flatMap(walk);
      if(!n?.props)return [];
      return n.type==='button'?[n.props]:walk(n.props.children);
    }
    async function click(text){
      const button=walk(render()).find(p=>p.children===text);
      A.ok(button,text); A.ok(!button.disabled,text); button.onClick(); await tick();
    }
    render();await tick();
    await click('Conferir resultado'); A.equal(sent[0].verifyOnly,true); A.equal(s.writes.length,0);
    A.equal(store.has(key),false); A.deepEqual(ops,[]);
    await click('Reabrir para revisar');await click('Excluir compromisso'); A.equal(s.writes.length,0);
    await click('Excluir somente esta ocorrência');
    A.equal(sent[1].verifyOnly,false); A.notEqual(sent[1].operationId,cmd.operationId);
    A.equal(s.writes.length,1); A.equal(store.has(key),false); A.deepEqual(ops,['saved','closed']);
  } finally {
    if(originalStorage)Object.defineProperty(globalThis,'sessionStorage',originalStorage);else delete globalThis.sessionStorage;
    if(originalDocument)Object.defineProperty(globalThis,'document',originalDocument);else delete globalThis.document;
  }
}
(async()=>{
  await testRoute(); await testDialog();
  console.log('PASS P74 Google | ocorrência isolada, evento comum, série preservada, verificação sem exclusão, recuperação e atualização do painel. Somente simulações.');
})().catch(e=>{console.error(e);process.exitCode=1;});
