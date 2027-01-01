'use strict';
// The production feed and roster projection run against a synthetic Google server.
const A = require('node:assert/strict'), H = require('./p15-harness.cjs');
Object.assign(process.env,{GOOGLE_CLIENT_ID:'test-only',GOOGLE_CLIENT_SECRET:'test-only'});
const day='2027-01-04', start=day+'T07:30:00-03:00', path='/calendar/v3/calendars/primary/events';
const direct='synthetic-access', refresh='synthetic-refresh', renewed='synthetic-new';
const cookies={dmp_google_access:direct,dmp_google_refresh:refresh};
const ids=n=>Array.from({length:n},(_,i)=>'series'+i);
const edit=(id,revision)=>({op:'p86-'+id,scope:'following',from:start,at:12,ids:[id+'-person'+revision],add:[],remove:[],eventId:id});
const single={...edit('single',0),op:'exception',scope:'single',at:25,ids:['replacement']};
function parent(id,revision){
  return {id,summary:'PRIVATE_TITLE',extendedProperties:{private:{
    dmpRosterRule1:JSON.stringify(edit(id,revision)),other:'PRIVATE_MARKER'
  }}};
}
function occurrences(count,revision){
  const rows=ids(count).map(id=>({
    id:'event-'+id,recurringEventId:id,status:'confirmed',etag:'"etag-'+id+'"',summary:'Aula',
    start:{dateTime:start},end:{dateTime:day+'T08:30:00-03:00'},originalStartTime:{dateTime:start}
  }));
  const changed={...rows[0],id:'moved',start:{dateTime:day+'T08:00:00-03:00'},
    extendedProperties:{private:{dmpRosterV1:JSON.stringify(single),other:'PRIVATE_MARKER'}}};
  return [...rows,{...rows[1],id:'removed',status:'cancelled',recurringEventId:'cancelledonly'},
    {...changed,status:revision?'cancelled':'confirmed'},
    {id:'day',summary:'Compromisso',start:{date:day},end:{date:'2027-01-05'}}];
}
function batchReply(requested,scenario) {
  const boundary='batch_100_reply';
  const parts=requested.map((id,i)=>{
    const status=i<2 && scenario.inner || 200;
    const body=status===200?parent(id,scenario.rev):{error:{message:'PRIVATE_MARKER'}};
    if(i===0&&scenario.swap)body.id=requested[1];
    const json=i===0&&scenario.broken?'not JSON':JSON.stringify(body);
    return ['--'+boundary,'Content-Type: application/http','Content-ID: <response-'+i+'>','',
      'HTTP/1.1 '+status+(status===200?' OK':' Error'),'Content-Type: application/json; charset=UTF-8','',json,''].join('\r\n');
  });
  if(scenario.missing)parts.pop();
  return new Response(parts.join('')+'--'+boundary+'--\r\n',{
    headers:{'Content-Type':'multipart/mixed; boundary="'+boundary+'"'}
  });
}
const R=(data,status=200)=>Response.json(data,{status});
let scenario;
async function transport(url,init) {
  const s=scenario, method=init.method||'GET', headers=new Headers(init.headers);
  A.ok(init.signal); A.equal(init.cache,'no-store');
  if(url==='https://oauth2.googleapis.com/token'){
    A.equal(method,'POST');A.equal(init.body.get('refresh_token'),refresh);
    s.refreshes++;
    await new Promise(r=>setImmediate(r));
    return R({access_token:renewed,expires_in:3600});
  }
  const u=new URL(url), auth=headers.get('authorization');
  A.equal(u.origin,'https://www.googleapis.com');
  A.ok(auth==='Bearer '+direct||auth==='Bearer '+renewed);
  A.equal(headers.has('cookie'),false);
  if(u.pathname===path){
    A.equal(method,'GET');
    A.equal(u.searchParams.get('singleEvents'),'true');
    A.equal(u.searchParams.get('timeZone'),'America/Sao_Paulo');
    const token=u.searchParams.get('pageToken'), rows=occurrences(s.n,s.rev);
    s.pages.push(token);
    if(!token)return R({items:rows.slice(0,2),nextPageToken:'next 100'});
    A.equal(token,'next 100');
    return R({items:rows.slice(2)});
  }
  if(u.pathname==='/batch/calendar/v3'){
    A.equal(method,'POST');
    const type=headers.get('content-type');
    A.match(type,/^multipart\/mixed;/i);
    const boundary=type.match(/boundary="?([^";\s]+)"?/i)[1];
    const raw=String(init.body);
    A.doesNotMatch(raw,/content-id:|authorization:|cookie:|PRIVATE_|synthetic-|person|event-|cancelledonly/i);
    const blocks=raw.trimEnd().split('--'+boundary);
    A.equal(blocks.shift(),'');A.equal(blocks.pop(),'--');
    A.ok(blocks.length>0&&blocks.length<=40);
    const requested=blocks.map(block=>{
      A.match(block,/content-type:\s*application\/http/i);
      const lines=block.split('\r\n').filter(line=>line.startsWith('GET '));
      A.equal(lines.length,1);
      const id=lines[0].split(' ')[1].split('/').at(-1);
      A.equal(lines[0],'GET '+path+'/'+id+' HTTP/1.1');
      A.ok(ids(s.n).includes(id));
      return id;
    });
    s.batches.push(requested);
    if(s.outer)return R({error:'PRIVATE_MARKER'},s.outer);
    return batchReply(requested,s);
  }
  A.equal(method,'GET');
  const id=decodeURIComponent(u.pathname.split('/').at(-1));
  A.equal(u.pathname,path+'/'+id);A.ok(ids(s.n).includes(id));s.reads.push(id);
  if(s.failGet)return R({error:'PRIVATE_MARKER'},s.failGet);
  if(s.inner===401&&auth==='Bearer '+direct)return R({},401);
  return R(parent(id,s.rev));
}
const load=H.loader({
  '@/lib/auth':{isAuthorized:async()=>!scenario.denied},
  '@/lib/db':{pool:{query(){throw Error('DB access forbidden');}}}
},async(url,init)=>{
  try{return await transport(String(url),init);}
  catch(error){scenario.errors.push(error);throw error;}
});
const api=load('app/api/google/calendar/route.ts');
const {rosterIds}=load('lib/calendar/roster.ts');
async function read(options={}) {
  const s=scenario={n:33,rev:0,pages:[],batches:[],reads:[],refreshes:0,errors:[],...options};
  const response=await api.GET({cookies:{get:k=>cookies[k]?{value:cookies[k]}:undefined},
    nextUrl:new URL('https://test.invalid/?date='+day+'&days=45'),headers:new Headers()});
  const body=await response.json();
  if(s.errors.length)throw s.errors[0];
  A.doesNotMatch(JSON.stringify(body),/PRIVATE_|synthetic-|access_token|extendedProperties/);
  if(s.denied){
    A.equal(response.status,401);A.equal(s.reads.length+s.pages.length+s.batches.length+s.refreshes,0);
    return;
  }
  A.equal(response.headers.get('Cache-Control'),'no-store');
  A.deepEqual(s.pages,[null,'next 100']);
  if(s.failure){
    A.ok(response.status>=500);A.equal(body.events,undefined);
    A.equal(response.cookies.get('dmp_google_refresh'),undefined);
    return s;
  }
  A.equal(response.status,200,JSON.stringify(body));
  A.deepEqual(body.range,{date:day,days:45});
  const original=occurrences(s.n,s.rev).filter(e=>e.status!=='cancelled');
  A.deepEqual(body.events.map(e=>e.id),original.map(e=>e.id));
  body.events.forEach((e,i)=>{
    const source=original[i];
    A.equal(e.summary,source.summary);A.equal(e.etag,source.etag);
    A.equal(e.start,source.start.dateTime||source.start.date);
    A.equal(e.allDay,!!source.start.date);
    A.equal(e.originalStartTime,source.originalStartTime?.dateTime||'');
    const id=source.recurringEventId;
    const expected=id?edit(id,s.rev):null;
    A.deepEqual(e.calendarRoster.rules,expected?[expected]:[]);
    A.deepEqual(rosterIds(e,[]),e.id==='moved'?single.ids:expected?.ids||[]);
  });
  if(s.inner===401) A.equal(response.cookies.get('dmp_google_access').value,renewed);
  return s;
}
(async()=>{
  await read({denied:true});
  const small=await read({n:4});
  A.equal(small.batches.length,0);A.deepEqual(small.reads.sort(),ids(4));
  for(const rev of [0,1]){
    const s=await read({rev});
    A.equal(s.batches.length,1);A.deepEqual(s.batches.flat().sort(),ids(33).sort());
    A.equal(s.reads.length,0);
  }
  const large=await read({n:85});
  A.equal(large.batches.length,3);A.deepEqual(large.batches.flat().sort(),ids(85).sort());
  A.equal(large.reads.length,0);
  for(const bad of ['broken','swap','missing']){
    const recovered=await read({[bad]:true,n:5});
    A.ok(recovered.reads.length>0&&recovered.reads.length<=5);
  }
  await read({missing:true,failGet:404,failure:true});
  const auth=await read({inner:401});
  A.equal(auth.refreshes,1);A.ok(auth.reads.length>0&&auth.reads.length<=4);
  for(const status of [403,429,404,503]){
    const s=await read({inner:status,failure:true});
    A.equal(s.reads.length,0);A.equal(s.batches.length,1);
  }
  for(const status of [403,429]){
    const s=await read({outer:status,failure:true});
    A.equal(s.reads.length,0);A.equal(s.batches.length,1);
  }
  console.log('PASS P100 AGENDA • 33 séries em um lote, paginação, participantes, exceções, cancelamentos, repetição segura e falhas sem agenda parcial.');
})().catch(e=>{console.error(e);process.exitCode=1;});
