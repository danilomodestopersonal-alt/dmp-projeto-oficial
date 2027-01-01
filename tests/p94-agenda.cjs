'use strict';
const A = require('node:assert/strict');
const { loader } = require('./p15-harness.cjs');
const file = 'lib/notifications94/agenda.ts';
const day = '2027-01-04';
const time = t => day + 'T' + t + ':00-03:00';
const at = t => Date.parse(time(t));
const lesson = (id, name, start, end) => ({id, summary:'Aula ' + name, start:time(start), end:time(end)});
const students = ['Alice Exemplo','Bento Teste','Clara Modelo','Denis Simulado','Ester Ficticia'].map((name,n) => ({
  id: 's' + n, name, status:'ACTIVE', sessions:[], assessments:[], workouts:[]
}));
const [a,b,c,d,e] = students;
const closed = (s,event,source = 'ATTENDANCE') => ({
  ...s, sessions:[{ id:'r'+s.id, date:day, source, calendarEvent:{id:event.id} }]
});
const early = lesson('early',a.name,'05:30','06:30');
const group = lesson('group',[a,b,c,d].map(s=>s.name).join(' e '),'07:30','08:30');
const late = lesson('late',e.name,'08:00','08:20');
const nil = {first:null,last:null,pending:0};
const load = loader({'@/lib/db':{}});
const project = load(file).projectAgenda94;
const {reviewDay} = load('lib/widget/review59.ts');

function projections() {
  const other = [
    {...early, cancelled:true}, {...early, id:'all', allDay:true},
    {...early, id:'other', summary:'Consulta', description:a.name},
    {...early, id:'kids', summary:'Tênis Kids Laranja'},
    {...early, id:'yesterday', start: '2027-01-04T02:30:00Z', end:'2027-01-04T03:30:00Z'}
  ];
  A.deepEqual(project(day,students,other),nil);
  A.deepEqual(project(day,[closed(a,early,'ABSENCE')],[early]),nil);
  A.deepEqual(project(day,[{...a,status:'ARCHIVED'}],[early]),nil);
  A.deepEqual(project(day,students,[]),nil);
  const roster = [closed(a,group), closed(b,group,'ABSENCE'), c,d,closed(e,late,'FREE')];
  const events = [...other, late, group];
  const intact = structuredClone([events,roster]);
  const state = project(day,roster,events);
  A.deepEqual(state, {first:at('07:30'),last:at('08:30'),pending:2});
  A.equal(state.pending, reviewDay(roster,events,day).lists.remaining.length);
  A.deepEqual([events,roster],intact);
  A.deepEqual(project(day,[...roster.slice(0,2),closed(c,group),closed(d,group,'ABSENCE'),roster[4]],events).pending,0);
  A.deepEqual(project(day,students,[group,early]),{first:at('05:30'),last:at('08:30'),pending:4});
  const moved = {...early, id:'move', start:'2027-01-05T00:00:00Z', end:'2027-01-05T01:00:00Z',
    originalStartTime:early.start};
  A.deepEqual(project(day,students,[moved]),{first:at('21:00'),last:at('22:00'),pending:1});
  // Moving an occurrence and exempting someone for just this day must supersede the old title.
  const rule = {scope:'following',op:'p86-group',at:10,from:time('07:30'),ids:[b.id,c.id],add:[],remove:[],
    absent86:[[at('07:30'),c.id]],eventId:'series'};
  const planned = {...moved,calendarRoster:{rules:[rule]}};
  A.equal(project(day,students,[planned]).pending,1);
  A.equal(project(day,[a,closed(b,moved),c,d,e],[planned]).pending,0);
  const single = {...rule,scope:'single',op:'one-off',at:1,ids:[d.id],eventId:'move'};
  const override = {...planned,calendarRoster:{rules:[rule],single}};
  A.equal(project(day,students,[override]).pending,1);
  A.equal(project(day,[a,b,c,closed(d,moved),e],[override]).pending,0);
  const archived = {...b,status:'ARCHIVED'};
  A.deepEqual(project(day,[a,archived,c],[planned]),nil);
  A.throws(()=>project(day,students,[early,early]));
  A.throws(()=>project(day,students,[{...early,end:'invalid'}]));
  A.throws(()=>project(day,students,[{...early,end:early.start}]));
  A.throws(()=>project(day,[...students,a],[early]));
  A.throws(()=>project(day,[{...a,status:'INVALID'}],[early]));
  A.throws(()=>project('2027-02-30',students,[]));
}

async function feed() {
  const asGoogle = e => ({id:e.id,summary:e.summary,start:{dateTime:e.start},end:{dateTime:e.end}});
  let saved=false, broken=false, absent=false;
  const calls=[];
  const load = loader({
    '@/lib/widget/devices':{decryptGoogle:v=>{A.equal(v,'test-cipher');return 'test-token';}},
    '@/lib/db':{pool:{query:async(sql,values)=>{
      A.match(sql,/^SELECT /); A.doesNotMatch(sql,/UPDATE|INSERT|DELETE|assessments|payments|workouts|phones|photos/i);
      A.deepEqual(values,[day]); calls.push('students');
      return {rows:absent?[]:[{payload:[a,saved?closed(b,group):b]}]};
    }}}
  },async (url,init) => {
    if(url==='https://oauth2.googleapis.com/token'){
      A.equal(init.method,'POST'); A.equal(init.body.get('refresh_token'),'test-token');
      calls.push('access');return Response.json({access_token:'mock',expires_in:3600});
    }
    A.equal(init.method||'GET','GET');A.equal(init.cache,'no-store');A.ok(init.signal);
    const u=new URL(url);
    if(u.pathname.endsWith('/series')){
      calls.push('parent');
      const rule={scope:'following',op:'p86-example',at:10,from:time('07:30'),ids:[b.id],add:[],remove:[],eventId:'series'};
      return Response.json({id:'series',extendedProperties:{private:{dmpRosterRuleP94:JSON.stringify(rule)}}});
    }
    A.equal(u.searchParams.get('timeZone'),'America/Sao_Paulo');
    A.equal(u.searchParams.get('timeMin'),'2027-01-04T03:00:00.000Z');
    if(u.searchParams.get('pageToken')){
      calls.push('second-page');
      if(broken)return new Response('',{status:503});
      return Response.json({items:[{...asGoogle(group),summary:early.summary,recurringEventId:'series'}]});
    }
    calls.push('first-page');
    return Response.json({items:[{...asGoogle(early),status:'cancelled'}],nextPageToken:'next'});
  });
  const {agenda94}=load(file);
  A.deepEqual(await agenda94(day,'test-cipher'),{first:at('07:30'),last:at('08:30'),pending:1});
  A.deepEqual(calls,['access','first-page','second-page','parent','students']);
  saved=true; A.deepEqual((await agenda94(day,'test-cipher')).pending,0);
  absent=true; await A.rejects(agenda94(day,'test-cipher'));
  absent=false;broken=true; await A.rejects(agenda94(day,'test-cipher'));
  A.equal(calls.at(-1),'second-page');
  await A.rejects(agenda94(day,''));await A.rejects(agenda94('invalid','test-cipher'));
  A.equal(calls.at(-1),'second-page');
}

projections();
feed().then(()=>console.log('PASS P94 AGENDA • Personal, sobreposições, cancelamentos, registros, recorrências e falha parcial'))
  .catch(error=>{console.error(error);process.exitCode=1;});
