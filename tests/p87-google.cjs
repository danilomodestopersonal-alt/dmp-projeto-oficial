'use strict';
const A=require('node:assert/strict'),load=require('./p15-harness.cjs').loader();
const {pull87,preview86,synchronize86}=load('lib/schedule86/service.ts');
const {incoming87}=load('lib/schedule86/fromGoogle87.ts');
const {describe86,hourLater87}=load('lib/schedule86/shared.ts');
const copy=structuredClone,from='2099-01-05',linkKey='dmp_schedule87_links',pending='dmp_schedule86_pending';
const data=['07:30','07:30','07:30','08:00','08:30','09:00'].map((start,i)=>({
  id:'id'+i,name:'Cadastro '+i,status:'ACTIVE',sessions:[],workouts:[],assessments:[],notes:'preservar',
  ...describe86([{day:1,start,end:hourLater87(start)}])}));
let db=new Map([['students',data]]),tx,fail=false,writes=0,reads=0;
const client={async query(sql,[k,v]=[]){
  if(sql==='BEGIN'){A.ok(!tx);tx=copy(db);}
  else if(sql==='ROLLBACK'){db=tx;tx=undefined;}
  else if(sql==='COMMIT')tx=undefined;
  else if(sql.startsWith('SELECT payload'))return {rows:db.has(k)?[{payload:copy(db.get(k))}]:[]};
  else if(sql.startsWith('UPDATE')||sql.startsWith('INSERT')){
    if(fail&&k==='students')throw Error('rollback');
    db.set(k,JSON.parse(v));
  }else A.fail(sql);
  return {rows:[]};
}};
const events=new Map(),all={kind:'all',from},roster=()=>db.get('students'),links=()=>db.get(linkKey);
const save=(id,patch)=>events.set(id,{...events.get(id),...copy(patch),etag:'v'+(++writes),organizer:{self:true}});
const api={
  async list(params){A.ok(!tx);reads++;A.equal(params.singleEvents,'false');return copy([...events.values()]);},
  async read(id){return copy(events.get(id)||null);},
  async patch(id,body,etag){A.equal(etag,events.get(id).etag);save(id,body);},
  async insert(body){A.ok(!events.has(body.id));save(body.id,body);}
};
const pull=()=>pull87(client,async()=>api);
const sync=async(command,n)=>{
  const {digest}=await preview86(client,command,api);
  return synchronize86(client,{digest,operationId:'example-p87-command-'+n,command},async()=>api);
};
const point=(t,d=from)=>({dateTime:d+'T'+t+':00-03:00',timeZone:'America/Sao_Paulo'});
const move=(e,t,d=from)=>Object.assign(e,{start:point(t,d),end:point(hourLater87(t),d),etag:e.etag+'m'});
async function main(){
  await pull();A.equal(reads,0);
  await sync(all,1);
  A.equal(links().length,4);
  await sync({kind:'student',studentId:'id3',from,slots:[{day:1,start:'07:30'}]},2);
  const group=links().find(l=>l.start==='07:30');
  A.deepEqual(group.ids,['id0','id1','id2','id3']);A.equal(links().length,3);
  const master=events.get(group.id),baseline=writes;
  events.set('one',{id:'one',recurringEventId:group.id,originalStartTime:point('07:30'),start:point('11:00'),end:point('12:00')});
  events.set('two',{id:'two',recurringEventId:group.id,status:'cancelled',originalStartTime:point('07:30','2099-01-12')});
  events.set('unrelated',{id:'unrelated',summary:master.summary,start:point('08:00')});
  const before=copy(db);
  A.equal((await pull()).count,0);A.deepEqual(db,before);
  move(master,'08:00');
  db.set(pending,{operationId:'busy'});A.equal((await pull()).pending,true);db.set(pending,{});
  await A.rejects(preview86(client,all,api),/mudou no Google/);
  fail=true;await A.rejects(pull(),/rollback/);A.deepEqual(db,before);fail=false;
  const r=await pull();A.equal(r.count,4);A.equal(r.warning,'');
  A.equal(links().length,3);A.equal(writes,baseline);
  A.deepEqual(roster().map(s=>s.trainingSchedule),['Seg 08:00','Seg 08:00','Seg 08:00','Seg 08:00','Seg 08:30','Seg 09:00']);
  A.ok(roster().every(s=>s.notes==='preservar'&&!s.sessions.length));
  A.equal([...db.keys()].filter(k=>k.startsWith('dmp_schedule87_pull:')).length,1);
  A.equal((await pull()).count,0);A.equal(writes,baseline);
  A.equal((await preview86(client,all,api)).changes,0);
  const after=copy(db);
  for(const t of ['08:30','09:00','08:15']){
    move(master,t);const test=await pull();A.ok(test.warning);A.deepEqual(db,after);
  }
  move(master,'08:00');
  const split=copy(master);
  split.id='dmptime-new';split.extendedProperties.private.dmpPrevious87=master.id;
  move(split,'07:00','2099-01-12');events.set(split.id,split);
  A.ok((await pull()).warning);A.deepEqual(db,after);
  master.recurrence[0]+=';UNTIL=20990111T235959Z';
  A.equal((await pull()).count,4);A.equal(writes,baseline);
  A.equal(links().find(l=>l.start==='07:00').id,split.id);A.equal(roster()[1].schedule86.from,'2099-01-12');
  const tue=move(copy(split),'06:30','2099-01-13');tue.recurrence=['RRULE:FREQ=WEEKLY;BYDAY=TU'];
  const check=(event,s=roster(),hold)=>incoming87(links(),[...events.values()].map(e=>e.id===event.id?event:e),s,hold);
  A.equal(check(tue).updates[0].trainingSchedule,'Ter 06:30');
  A.equal(check(tue,roster(),'id1').updates.length,0);
  for(const override of [{status:'cancelled'},{locked:true},{organizer:{self:false}},{recurrence:['RRULE:FREQ=DAILY']},{extendedProperties:{}}]){
    A.equal(check({...tue,...override}).updates.length,0);
  }
  const changed=copy(roster());changed[0].trainingSchedule='Seg 05:30';
  A.equal(check(tue,changed).updates.length,0);
  const fresh=copy(db);
  await A.rejects(pull87(client,async()=>({...api,async list(p){const all=await api.list(p);roster()[0].status='ARCHIVED';return all.map(e=>e.id===tue.id?tue:e);}})),/mudou/);
  A.equal(roster()[0].status,'ARCHIVED');A.deepEqual(links(),fresh.get(linkKey));
  console.log('PASS P87 • cadastro → grupo de quatro → Google → cadastro, série dividida, dia da semana, avulsas, colisão, recusa, concorrência e rollback.');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
