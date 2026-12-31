'use strict';
// In-process route and executor. Only a synthetic roster, a transactional map
// and simulated Calendar events. p15-harness forbids outbound traffic.
const A = require('node:assert/strict'), H = require('./p15-harness.cjs');
const actual = H.loader()('lib/calendar/personal-maintenance.ts');
const plan = H.loader()('lib/schedule86/plan.ts');
const {canonicalRoster} = H.loader()('lib/students/revision.ts');
const sha = require('node:crypto').createHash;
const from='2099-01-05', operationId='trial-86-operation-00001';
const slots=[{day:1,start:'07:00',end:'08:00'}];
const command={kind:'student',studentId:'demo',slots,from};
const initial=[{id:'demo',name:'Pessoa Simulada',status:'ACTIVE',sessions:[],workouts:[],assessments:[],
  weeklyFrequency:'1x por semana',trainingSchedule:'Seg 06:30',notes:'preservar'}];
const at=t=>({timeZone:'America/Sao_Paulo',dateTime:from+'T'+t+':00-03:00'});
const parent={id:'master',etag:'v1',organizer:{self:true},start:at('06:30'),end:at('07:30'),recurrence:['RRULE:FREQ=WEEKLY;BYDAY=MO']};
const exception={id:'master_1',etag:'x1',recurringEventId:'master',status:'cancelled',originalStartTime:at('06:30')};
const closed={kind:'patch',id:'master',before:parent,body:{recurrence:['RRULE:FREQ=WEEKLY;BYDAY=MO;UNTIL=20990105T092959Z']},
  exceptions:[{id:exception.id,etag:exception.etag,status:'cancelled',original:Date.parse(at('06:30').dateTime)}]};
const added={kind:'insert',id:'demo86',body:{id:'demo86',start:at('07:00'),end:at('08:00'),
  recurrence:['RRULE:FREQ=WEEKLY;BYDAY=MO'],extendedProperties:{private:{dmpFixed86:'test'}}}};
const fixturePlan=async(c,students)=>({
  command:c,revision:plan.revision86(students),updates:[{id:'demo',trainingSchedule:'Seg 07:00',
    weeklyFrequency:'1x por semana',schedule86:{from,slots}}],
  steps:structuredClone([closed,added]),view:{rows:[],exceptions:[],warnings:[],students:1,visits:1,changes:2}
});
const result=(row)=>({rows:row?[row]:[]});
function harness(opts={}) {
  let db=new Map([['students',structuredClone(initial)]]), backup, writes=0, queries=0, creates=0, patches=0, unlocks=0;
  const events=new Map((opts.empty?[]:[parent,exception]).map(e=>[e.id,structuredClone(e)]));
  const journal=()=>db.get('dmp_schedule86:'+operationId);
  const client={release(){},async query(raw,[key,payload]=[]) {
    queries++;
    const sql=raw.trim();
    if(sql==='BEGIN'){A.equal(backup,undefined);backup=structuredClone(db);return result();}
    if(sql==='ROLLBACK'){db=backup;backup=undefined;return result();}
    if(sql==='COMMIT'){backup=undefined;return result();}
    if(sql.includes('pg_try_advisory_lock'))return result({locked:!opts.busy});
    if(sql.includes('pg_advisory_unlock')){unlocks++;return result();}
    if(sql.includes('pg_advisory_xact_lock') || sql.startsWith('LOCK'))return result();
    if(sql.startsWith('SELECT payload FROM'))return db.has(key)?result({payload:structuredClone(db.get(key))}):result();
    if(sql.startsWith('INSERT')||sql.startsWith('UPDATE')){
      A.ok(['students','dmp_schedule86_pending','dmp_schedule86:'+operationId,'dmp_schedule87_links'].includes(key),key);
      if(key==='dmp_schedule87_links') A.ok(backup,'Links must be saved inside the roster transaction');
      if(opts.failFinal && key==='students'){opts.failFinal=false;throw Error('simulated database error');}
      writes++;db.set(key,JSON.parse(payload));return result({updated_at:new Date()});
    }
    throw Error(sql);
  }};
  const beforeWrite=()=>{
    A.equal(backup,undefined,'Calendar called inside database transaction');
    A.equal(db.get('dmp_schedule86_pending')?.operationId,operationId);
    A.equal(journal().before[0].trainingSchedule,initial[0].trainingSchedule);
    A.equal(journal().before[0].notes,undefined);
    A.equal(typeof journal().attempted,'number');
  };
  const api={
    list:async()=>structuredClone([...events.values()]),
    read:async id=>{
      if(opts.readLost && events.has(id) && events.get(id).etag==='v2'){
        opts.readLost=false;throw Error('lost read');
      }
      return structuredClone(events.get(id) || null);
    },
    patch:async(id,body,etag)=>{
      beforeWrite();A.equal(etag,events.get(id).etag);
      if(opts.refused){events.get(id).etag='external';throw new actual.MaintenanceError('Google HTTP 412');}
      if(opts.prune)events.delete(exception.id);
      const current={...events.get(id),...structuredClone(body),etag:'v2'};
      if(body.recurrence) current.recurrence=body.recurrence.map(r=>r.replace('FREQ=WEEKLY;BYDAY=MO','BYDAY=MO;FREQ=WEEKLY'));
      events.set(id,current);patches++;
      if(opts.lost){opts.lost=false;throw Error('lost response');}
      return current;
    },
    insert:async body=>{
      beforeWrite();
      if(opts.partial){opts.partial=false;throw Error('Google offline');}
      A.equal(events.has(body.id),false,'duplicate insert');
      const current={...structuredClone(body),organizer:{self:true},etag:'i1'};
      current.start.dateTime=new Date(current.start.dateTime).toISOString();
      creates++;events.set(current.id,current);
      if(opts.lostInsert){opts.lostInsert=false;throw Error('lost insert response');}
      return current;
    }
  };
  const load=H.loader({
    '@/lib/db':{pool:{query:client.query,connect:async()=>client}},
    '@/lib/auth':{isAuthorized:async()=>!opts.unauthorized},
    '@/lib/widget/devices':{sameOrigin:()=>!opts.wrongOrigin},
    '@/lib/google-calendar':{getGoogleAccessToken:async()=>({accessToken:opts.disconnected?null:'test'}),setGoogleCookies:()=>A.fail()},
    '@/lib/calendar/personal-maintenance':{...actual,personalCalendarApi:()=>api},
    ...(!opts.real?{'./plan':{...plan,buildPlan86:fixturePlan}}:{})
  });
  const route=load('app/api/students/schedule/route.ts'), general=load('app/api/data/route.ts');
  const post=body=>route.POST({json:async()=>body});
  const preview=async(c=command)=>{
    const response=await post({action:'preview',command:c}), data=await response.json();
    A.equal(response.status,200,JSON.stringify(data));
    A.ok(response.headers.get('cache-control').includes('no-store'));
    return {action:'execute',command:c,digest:data.preview.digest,confirmed:true,operationId};
  };
  return {post,preview,events,journal,get:()=>route.GET({}),pending:async()=>(await(await route.GET({})).json()).pending,
    get students(){return db.get('students');},
    get links(){return db.get('dmp_schedule87_links');},
    get counters(){return {creates,patches,queries,writes,unlocks};},
    put:body=>general.PUT({headers:new Headers({'x-dmp-roster-revision':sha('sha256').update(canonicalRoster(db.get('students'))).digest('hex')}),json:async()=>body})};
}
(async()=>{
  for(const opts of [{unauthorized:true},{wrongOrigin:true}]){
    const h=harness(opts);
    if(opts.unauthorized) A.equal((await h.get()).status,401);
    A.equal((await h.post({action:'preview',command})).status,opts.unauthorized?401:403);
    A.equal(h.counters.queries,0);
  }
  A.equal((await harness({disconnected:true}).post({action:'preview',command})).status,401);
  const h=harness({lost:true,lostInsert:true}), req=await h.preview();
  A.equal(h.counters.writes,0);A.equal(h.counters.patches,0);
  A.equal((await h.post({...req,confirmed:false})).status,400);
  A.equal((await h.post({...req,digest:'0'.repeat(64)})).status,409);
  A.equal((await h.post({...req,command:{...command,slots:[]}})).status,409);
  A.equal(h.counters.writes,0);
  const busy=harness({busy:true});
  A.equal((await busy.post(req)).status,409);A.equal(busy.counters.writes,0);
  console.log('PASS P86 sessão, origem, conexão, prévia sem escrita, confirmação vinculada e exclusão mútua');
  for(const change of [b=>b.students[0].name='Outra Pessoa',b=>b.events.get('master').etag='new',b=>b.events.get('master_1').etag='new']){
    const b=harness(), request=await b.preview();change(b);
    A.equal((await b.post(request)).status,409);
    A.equal(b.counters.patches,0);A.equal(b.counters.writes,0);
  }
  const refused=harness({refused:true});
  A.equal((await refused.post(await refused.preview())).status,409);
  A.equal(await refused.pending(),null);A.deepEqual(refused.students,initial);
  const prune=harness({prune:true});
  A.equal((await prune.post(await prune.preview())).status,200);
  const first=await h.post(req), saved=await first.json();
  A.equal(first.status,200,JSON.stringify(saved));A.equal(saved.done,true);
  A.deepEqual(saved.data,h.students);A.deepEqual(h.students[0].schedule86,{from,slots});
  A.equal(h.students[0].notes,initial[0].notes);A.deepEqual(h.events.get(exception.id),exception);
  A.equal(h.journal().done,true);A.equal(await h.pending(),null);
  const count=h.counters.writes;
  A.equal((await h.post(req)).status,200);A.equal(h.counters.writes,count);
  A.equal((await h.post({...req,command:{...command,slots:[]}})).status,409);
  A.equal(h.counters.creates,1);A.equal(h.counters.patches,1);
  const changed=structuredClone(h.students);changed[0].trainingSchedule='Seg 10:00';
  A.equal((await h.put(changed)).status,409);
  delete changed[0].schedule86;A.equal((await h.put(changed)).status,409);
  console.log('PASS P86 versões de aluno, evento e exceções, resposta perdida, leitura de retorno e proteção do cadastro');
  for(const opts of [{partial:true},{lost:true,readLost:true},{failFinal:true}]) {
    const f=harness(opts), request=await f.preview();
    const failure=await f.post(request);A.equal(failure.status,502,JSON.stringify(await failure.json()));
    A.deepEqual(f.students,initial);A.equal(f.counters.patches,1);
    const pending=await f.pending();A.equal(pending.operationId,operationId);
    A.equal(pending.digest,request.digest);A.deepEqual(pending.command,request.command);
    A.equal(pending.completed,f.journal().completed.length);
    A.equal((await f.post({...request,operationId:operationId+'-other'})).status,409);
    A.equal((await f.post({action:'preview',command})).status,409);
    A.equal((await f.put([{...f.students[0],trainingSchedule:'Seg 11:30'}])).status,409);
    A.equal((await f.put([{...f.students[0],notes:'atualizada'}])).status,200);
    A.equal((await f.post(request)).status,200);
    A.equal(f.counters.creates,1);A.equal(f.counters.patches,1);
    A.equal(f.students[0].notes,'atualizada');A.equal(await f.pending(),null);
    A.deepEqual(f.events.get(exception.id),exception);
  }
  const partial=harness({partial:true}), retry=await partial.preview();
  A.equal((await partial.post(retry)).status,502);partial.events.get('master').etag='external';
  A.equal((await partial.post(retry)).status,409);
  A.equal(partial.counters.creates,0);A.deepEqual(partial.students,initial);
  console.log('PASS P86 retomada após falha Google, leitura perdida ou rollback local, sem duplicação nem perda de edição paralela');
  for(const scope of [command,{kind:'all',from}]){
    const real=harness({empty:true,real:true});
    const request=await real.preview(scope), response=await real.post(request);
    A.equal(response.status,200,JSON.stringify(await response.json()));
    A.equal(real.counters.creates,1);A.equal(real.students[0].schedule86.from,from);
    A.deepEqual(real.links,[{id:[...real.events.keys()][0],day:1,start:scope.kind==='student'?'07:00':'06:30',ids:['demo']}]);
    const again=await real.preview(scope), writes=real.counters.writes;
    const same=await real.post({...again,operationId:operationId+'-2'});
    A.equal(same.status,200,JSON.stringify(await same.json()));
    A.equal(real.counters.writes,writes);A.equal(real.counters.creates,1);
  }
  console.log('PASS P86 planejador real integrado à rota individual e em lote. Nova conferência sem alterações não grava.');
})().catch(error=>{console.error(error);process.exitCode=1;});
