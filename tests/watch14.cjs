'use strict';
const assert=require('node:assert/strict'),{loader}=require('./p15-harness.cjs'),{NextRequest}=require('next/server');
const test=require('node:test');
const id="aaaaaaaa-1111-4222-8333-bbbbbbbbbbbb",nonce='d'.repeat(64);
const day="2026-12-17",clock=h=>day+'T'+h+':00-03:00',now=Date.parse(clock('05:45'));
const origin='https://example.invalid';
process.env.GOOGLE_CLIENT_SECRET='synthetic-only-never-a-real-credential';
process.env.APP_URL=origin;
const names=['Ana Modelo','Bruno Gomes','Carla Rocha'];
const data=(n=2)=>({
  students:names.map((name,i)=>({id:'secret-key-'+i,name,status:'ACTIVE',sessions:[],assessments:[]})),
  google:[{id:'class-abc',summary:'Aula '+names.slice(0,n).join(' e '),start:clock('05:30'),end:clock('06:30'),etag:'v1'},
    {id:'K',summary:'Kids Laranja',start:clock('05:30'),end:clock('06:30')},
    {id:'camp',summary:'Reunião',start:clock('08:00'),end:clock('08:30')}],kids:null,notes:[]});
const core=loader()('lib/watch14.ts');
const view=(s,stamp=now,enabled=true)=>core.snapshot(s,day,id,enabled,stamp);
const pick=(s,i=0)=>view(s).rows.find(e=>e.title==='Personal').people[i].ref;
const mark=(s,i=0,action='presence')=>({op:'mark',day,stamp:now,ref:pick(s,i),action});
for(let n=1;n<=3;n++) test('Personal '+n+' por horário, chamada por pessoa',()=>{
 const d=data(n),v=view(d),refs=Array.from({length:n},(_,i)=>pick(d,i));
 assert.equal(new Set(refs).size,n);assert.equal(v.lists[0].length,n);
 for(let i=0;i<n;i++){
  const target={...mark(d,i,i%2?'absence':'presence'),ref:refs[i]};
  d.students=core.record(d,id,target,now+1100);
  assert.equal(d.students[i].sessions.length,1);assert.equal(d.students[i].sessions[0].source,i%2?'ABSENCE':'ATTENDANCE');
  if(i%2)assert.equal(d.students[i].sessions[0].absenceMode,'KEEP_OCCURRENCE');
  assert.equal(d.students[i].sessions[0].completedExercises.length,0);
  assert.throws(()=>core.record(d,id,target,now+1300));
  assert.equal(view(d).lists[3].length,n-i-1);
 }
 assert.deepEqual(view(d).lists.map(l=>l.length),[n,Math.ceil(n/2),Math.floor(n/2),0]);
});
test('privacidade, horários e bloqueio de Kids, compromisso e dados sem autorização',()=>{
 const d=data(),s=view(d);
 assert(!/secret-key-|class-abc|Ana Modelo|Bruno Gomes|etag/.test(JSON.stringify(s)));
 assert.equal(s.rows.filter(x=>x.active).length,1);
 assert.equal(s.rows.flatMap(x=>x.people).length,2);
 for(const v of [view(d,now,false),view(d,Date.parse(clock('05:29'))),view(d,Date.parse(clock('06:30')))])
  assert(!JSON.stringify(v).includes('"ref"'));
 assert.deepEqual(s.lists[0].map(x=>x.time),['05:30','05:30']);
 assert.deepEqual(s.lists[0].map(x=>x.name),['Ana M.','Bruno G.']);
});
for(const ended of [false,true]) for(const [what,change] of Object.entries({
 'horário alterado':d=>d.google[0].start=clock('05:35'),
 'cancelamento':d=>d.google[0].cancelled=true,
 'outro ID':d=>d.google[0].id='other',
 'colega trocado':d=>d.google[0].summary='Aula Ana Modelo e Carla Rocha',
 'outro dispositivo já registrou':d=>d.students[0].sessions.push({id:'concurrent',date:day,source:'ABSENCE',calendarEvent:{...d.google[0]}}),
 'registro sem vínculo':d=>d.students[0].sessions.push({date:day,source:'ATTENDANCE'}),
 'aluno inativado':d=>d.students[0].status='INACTIVE',
 'evento duplicado':d=>d.google.push(d.google[0]),
 'mudou para Kids':d=>d.google[0].summary='Kids Laranja',
 'outra revisão':d=>d.google[0].etag='new'
}))test((ended?'encerrada • ':'bloqueio • ')+what,()=>{
 const d=data(),stamp=ended?Date.parse(clock('07:00')):now;
 const ref=core.snapshot(d,day,id,true,stamp,ended).rows.find(r=>r.people.length).people[0].ref;
 assert.match(ref,/^[0-9a-f]{64}$/);const t={day,stamp,ref,action:'presence',afterClass:ended};
 change(d);const before=JSON.stringify(d);
 assert.throws(()=>core.record(d,id,t,stamp+100));assert.equal(JSON.stringify(d),before);
});
test('homônimos e nomes abreviados iguais',()=>{
 const d=data();d.students[1].name='Ana Martins';d.google[0].summary='Aula Ana Modelo e Ana Martins';assert(!JSON.stringify(view(d)).includes('"ref"'));
});
test('ataques de repetição, validade, tipo de ação, relógio trocado',()=>{
 const d=data(),t=mark(d);
 for(const patch of [{stamp:now-1},{ref:'1'.repeat(64)},{action:'register'},{day:'2026-12-16'}])assert.throws(()=>core.record(d,id,{...t,...patch},now));
 assert.throws(()=>core.record(d,id,t,now+120000));assert.throws(()=>core.record(d,id+'x',t,now));
 const d2={...d,students:core.record(d,id,t,now)};assert.throws(()=>core.record(d2,id,{...t,action:'absence'},now));
});
test('validade da ativação, revínculo e calendário civil',()=>{
 const ticket=core.challenge(id,nonce,now),code=core.approval(ticket),g=core.issue(id,ticket,code,now+9);
 assert(core.granted(id,g,now+10));assert(!core.granted(id,g,now+90*86400000));assert(!core.granted(id+'x',g,now+10));
 assert.throws(()=>core.issue(id,ticket,code,now+600000));assert.throws(()=>core.issue(id,ticket,'',now));
 assert.throws(()=>core.issue(id,ticket+'0',code,now));
 assert(core.validDay('2028-02-29'));assert(!core.validDay('2026-02-29'));assert(!core.validDay('2026-12-32'));
});
test('API simulada • ativação, sessão, cache, confirmação após commit, rollback e revogação',async()=>{
 let serverTime=now,delayUpdate=0; const old=global.Date;global.Date=class extends old{constructor(...args){super(...(args.length?args:[serverTime]));}static now(){return serverTime;}};
 try{
 const d=data(),log=[];let user=false,device=true,revoked=false,down=false,dbFail=false,staged,network=false;
 const db={connect:async()=>db,release(){},async query(sql,params){
   log.push(sql.split(" ")[0]);
   if(sql.includes("dmp_widget_devices"))return {rows:revoked?[]:[{id}]};
   if(sql.startsWith("SELECT id,payload"))return {rows:[{id:'students',payload:d.students}]};
   if(sql.startsWith("UPDATE")){assert.equal(params[0],"students");staged=JSON.parse(params[1]);serverTime+=delayUpdate;return {rowCount:1};}
   if(sql==="COMMIT"){if(dbFail)throw Error();d.students=staged;}
   if(sql==="ROLLBACK")staged=undefined;
   return {rows:[]};
 }};
 const {POST,GET}=loader({'@/lib/db':{pool:db},'@/lib/auth':{isAuthorized:()=>user},
 '@/lib/widget/devices':{authorize:()=>device?{id,google_cipher:'fake'}:null,decryptGoogle:()=>'fake',sameOrigin:r=>r.headers.get('origin')===origin},
 '@/lib/widget/google-source':{dailyGoogle:async()=>{if(network)throw Error();return d.google;}},
 '@/lib/widget/notes-source':{widgetNotes:async()=>({items:[{id:'note',title:'Reunião extra',dueDate:'2026-12-18',dueTime:'12:00'}],status:down?'unavailable':'ok'})}
 })('app/api/dmp-watch/route.ts');
 async function post(payload,expected=200,o=origin){const body=JSON.stringify(payload),r=await POST(new NextRequest(origin+'/api/dmp-watch',{method:'POST',headers:{'content-length':String(Buffer.byteLength(body)),'content-type':'application/json',origin:o},body}));assert.equal(r.status,expected,JSON.stringify({op:payload.op,code:r.status}));assert.match(r.headers.get("cache-control"),/no-store/);return r.json();}
 const page=await GET(new NextRequest(origin+'/api/dmp-watch?ativar'));const html=await page.text();new Function(html.split('<script nonce=')[1].split('>\n').slice(1).join('>\n').split('</script>')[0]);
 device=false;await post({op:'day',day},401);device=true;
 const {ticket}=await post({op:'begin',nonce});await post({op:'approve',ticket},401);
 user=true;await post({op:'approve',ticket},401,"https://foreign.invalid");
 const {code}=await post({op:'approve',ticket});const {grant}=await post({op:'claim',ticket,code});
 const t=mark(d);await post(t,403);
 const result=await post({op:'day',day,grant});assert.equal(result.canWrite,true);
 assert.deepEqual((await post({op:'month',month:'2026-12'})).dates,['2026-12-17','2026-12-18']);
 down=true;assert.equal((await post({op:'day',day})).partial,true);
 await post({op:'day',day:'2026-13-12'},400);await post({op:'other'},400);
 network=true;await post({...t,grant},503);network=false;
 dbFail=true;assert.equal((await post({...t,grant},503)).saved,false);assert.equal(log.at(-1),"ROLLBACK");assert.equal(d.students[0].sessions.length,0);dbFail=false;
 const ok=await post({...t,grant});assert.equal(log.at(-1),"COMMIT");assert.equal(ok.saved,true);assert.equal(ok.ref,t.ref);
 await post({...t,grant},409);assert.equal(d.students[0].sessions.length,1);
 serverTime=Date.parse(clock('07:00'));
 const legacy=await post({op:'day',day,grant,afterClass:true});
 assert(legacy.canWrite&&!legacy.canWriteFinished);
 assert(legacy.rows.some(x=>x.finished));assert(!legacy.rows.some(x=>x.people.some(p=>p.ref)));
 const ticket2=(await post({op:'begin',nonce,afterClass:true})).ticket;
 await post({op:'approve',ticket:ticket2},403);
 const permit=await post({op:'approve',ticket:ticket2,afterClass:true});
 const newGrant=(await post({op:'claim',ticket:ticket2,code:permit.code})).grant;
 assert(core.granted(id,newGrant,serverTime));assert(core.granted(id,newGrant,serverTime,true));
 assert(!core.granted(id,grant,serverTime,true));
 await post({op:'day',day,afterClass:'true',grant:newGrant},400);
 const renewed=await post({op:'day',day,grant:newGrant,afterClass:true});
 assert(renewed.canWriteFinished);
 const prior=renewed.rows.find(x=>x.finished);assert(!prior.active);assert.equal(prior.people[0].state,'present');
 const finish={op:'mark',day,action:'absence',ref:prior.people[1].ref,stamp:renewed.stamp,afterClass:true,grant:newGrant};
 await post({...finish,grant},403);await post({...finish,afterClass:false},409);
 await post(finish);assert.equal(d.students[1].sessions[0].source,'ABSENCE');assert.equal(d.students[1].sessions[0].absenceMode,'KEEP_OCCURRENCE');
 await post(finish,409);assert.equal(d.students[1].sessions.length,1);
 d.google.push({...d.google[0],id:"second-slot",summary:"Aula Carla Rocha",start:clock("11:00"),end:clock("12:00")});
 serverTime=Date.parse(clock('23:59'))+59000; delayUpdate=1500;
 const endDay=await post({op:'day',day,grant:newGrant,afterClass:true});
 const last=endDay.rows.find(x=>x.time==='11:00');assert(last.finished&&last.people[0].ref);
 await post({...finish,ref:last.people[0].ref,stamp:endDay.stamp},409);
 assert.equal(log.at(-1),'ROLLBACK');assert.equal(d.students[2].sessions.length,0);
 delayUpdate=0;serverTime=now;d.students[1].sessions=[];
 revoked=true;await post({...mark(d,1,'absence'),grant},403);assert.equal(d.students[1].sessions.length,0);
 }finally{global.Date=old;}
});

test('calendário • compromissos discretos só no mês pedido e sem marcar dias apenas com aulas',()=>{
  const d=data(),from='2026-12-01',to='2026-12-31';
  const get=()=>core.commitmentDates(d,from,to);
  const appointment=d.google.pop();
  assert.deepEqual(get(),[]);
  d.google.push({...appointment,cancelled:true});assert.deepEqual(get(),[]);
  d.google.push({...appointment,id:"c2"});
  d.notes=[{dueDate:day},{dueDate:'2026-12-21'},{dueDate:'2027-01-01'}];
  assert.deepEqual(get(),[day,'2026-12-21']);
});

const time=h=>Date.parse(clock(h)), readLate=(d,stamp,canWrite=true)=>core.snapshot(d,day,id,canWrite,stamp,true);
test('1.5 • fim da aula exige nova leitura, tela Agora mantém só as aulas atuais',()=>{
 const d=data(3),stamp=time('06:30');
 d.google.push({...d.google[0],id:'next',start:clock('06:30'),end:clock('07:30')});
 const old=readLate(d,stamp-1000).rows.find(x=>x.active);
 assert.throws(()=>core.record(d,id,{day,stamp:stamp-1000,action:'presence',ref:old.people[0].ref,afterClass:true},stamp));
 const snapshot=readLate(d,stamp),first=snapshot.rows.find(x=>x.finished);
 assert.equal(snapshot.rows.filter(x=>x.active).length,1);
 assert.equal(snapshot.rows.find(x=>x.active).time,'06:30');
 assert.equal(first.time,'05:30');assert(!first.active);assert(first.people.every(x=>x.ref));
 assert.equal(snapshot.rows.filter(x=>x.finished).length,1);
 assert(!JSON.stringify(readLate(d,stamp,false)).includes('"ref"'));
 assert(!JSON.stringify(readLate(d,time('05:29'))).includes('"ref"'));
 for(let i=0;i<3;i++){
   const t={day,stamp,action:i===1?'absence':'presence',ref:first.people[i].ref,afterClass:true};
   d.students=core.record(d,id,t,stamp+5000);
   assert.equal(d.students[i].sessions.length,1);
   assert.equal(d.students[i].sessions[0].calendarEvent.id,'class-abc');
   assert.throws(()=>core.record(d,id,t,stamp+6000));
 }
 const after=readLate(d,stamp+8000).rows.find(x=>x.finished);
 assert.deepEqual(after.people.map(p=>p.state),['present','absent','present']);
 assert(!after.people.some(p=>p.ref));
});
test('1.5 • virada de data de São Paulo e expiração exata',()=>{
 const d=data(),stamp=time('23:59'),midnight=stamp+60000;
 const r=readLate(d,stamp).rows.find(x=>x.finished);
 const t={day,stamp,action:'presence',ref:r.people[0].ref,afterClass:true};
 assert(core.record(d,id,t,midnight-1)[0].sessions.length);
 assert.throws(()=>core.record(d,id,t,midnight));
 assert(!JSON.stringify(readLate(d,midnight)).includes('"ref"'));
 assert(!JSON.stringify(readLate(d,time('00:00')-1)).includes('"ref"'));
 const start=time('21:00'),ref=readLate(d,start).rows.find(x=>x.finished).people[0].ref;
 assert.throws(()=>core.record(d,id,{...t,stamp:start,ref},start+120000));
 assert.throws(()=>core.record(d,id+'x',{...t,stamp:start,ref},start+500));
});
test('1.5 • nenhuma escrita sem turma elegível e nenhuma presença automática',()=>{
 const d=data(3);
 d.students.push({...d.students[0],id:'fourth',name:'David Simulado'});
 d.google[0].summary+=' e David Simulado';
 const before=JSON.stringify(d),late=readLate(d,time('09:00'));
 assert(!JSON.stringify(late).includes('"ref"'));
 assert.equal(JSON.stringify(d),before);
 const canceled=data(2);
 canceled.students[0].sessions.push({date:day,id:'x',source:'ABSENCE',absenceMode:'ADVANCE_CANCELLATION'});
 assert(!readLate(canceled,time('19:30')).rows.some(r=>r.people.some(p=>p.name==='Ana M.'&&p.ref)));
});
