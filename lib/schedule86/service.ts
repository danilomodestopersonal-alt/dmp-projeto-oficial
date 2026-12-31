import type {PoolClient} from 'pg';
import type {Student} from '@/types/models';
import {validRoster} from '@/lib/students/validate.cjs';
import {MaintenanceError, maintenanceHash} from '@/lib/calendar/personal-maintenance';
import {checkSeries862,google862,needsCheck862,protected862,type Check862} from './check862';
import {BeforeWrite862} from './google862';
import {InvalidCalendarChange86} from './recovery';
import {manualFromRefusal863,savedManual863} from './manual863';
import {binding86,gridPlan86,needsReview86} from './grid';
import {publicPlan86, revision86, command86, type Plan86} from './plan';
import {execute86, Refused86, type Journal86} from './execute';
import type {MaintenanceApi} from '@/lib/calendar/personal-maintenance';

type Reader = Pick<PoolClient,'query'>;
type Approval = {operationId:string;digest:string;command:unknown;replaceId?:string};
import {incoming87,mergeLinks87} from './fromGoogle87';
const linksKey='dmp_schedule87_links';
const manualKey = 'dmp_schedule863_manual';
const activeKey = 'dmp_schedule86_pending';
const key = (id:string) => 'dmp_schedule86:' + id;
const conflict = () => new MaintenanceError('O cadastro ou a agenda mudou. Gere uma nova prévia.');
const busy = () => new MaintenanceError('Retome a sincronização de horários pendente antes de iniciar outra.');
const decode = (v:any) => typeof v === 'string' ? JSON.parse(v) : v;

async function read(db:Reader, id:string, lock=false) {
  const result = await db.query('SELECT payload FROM dmp_data WHERE id=$1'+(lock?' FOR UPDATE':''),[id]);
  return decode(result.rows[0]?.payload);
}
async function store(db:Reader, id:string, data:unknown) {
  await db.query('INSERT INTO dmp_data(id,payload,updated_at) VALUES($1,$2,clock_timestamp()) '+
    'ON CONFLICT(id) DO UPDATE SET payload=EXCLUDED.payload,updated_at=clock_timestamp()',[id,JSON.stringify(data)]);
}
async function roster(db:Reader, lock=false):Promise<Student[]> {
  const students = await read(db,'students',lock);
  if(!validRoster(students)) throw new MaintenanceError('Não foi possível validar o cadastro dos alunos.',503);
  return students;
}
async function active(db:Reader):Promise<string|undefined> {
  return (await read(db,activeKey))?.operationId;
}
async function transaction<T>(db:PoolClient, body:()=>Promise<T>) {
  await db.query('BEGIN');
  try {
    const value = await body();
    await db.query('COMMIT');
    return value;
  } catch(e) {
    await db.query('ROLLBACK').catch(()=>{});
    throw e;
  }
}
function verify(students:Student[], plan?:Plan86) {
  if(students.some(s => s.lifecycle?.pending))
    throw new MaintenanceError('Conclua a inativação ou reativação pendente antes de alterar horários.');
  if(plan && revision86(students) !== plan.revision) throw conflict();
}

export async function pending86(db:Reader) {
  const id = await active(db);
  if(!id) return null;
  const j:Journal86 = await read(db,key(id));
  if(!j || j.operationId !== id || maintenanceHash(j.plan) !== j.digest)
    throw new MaintenanceError('A operação pendente precisa de revisão. Os horários continuam protegidos.',503);
  if(j.done) return null;
  const special=needsCheck862(j);
  const manual=special?manualFromRefusal863(j,await read(db,checkKey(j)),await roster(db)):undefined;
  const manualName=manual?j.plan.view.rows.find(r=>r.day===1&&r.start==='09:00')!.before[0]:j.plan.view.manualName;
  return {needsReview:needsReview86(j),check862:special&&!manual,...(manualName?{manualName}:{}),
    operationId:id,digest:j.digest,command:j.plan.command,preview:publicPlan86(j.plan),completed:j.completed.length};
}

async function replaceable(db:Reader,id?:string,lock=false):Promise<Journal86|undefined>{
  if((await active(db))!==id)throw busy();
  if(!id)return;
  const prior:Journal86=await read(db,key(id),lock);
  if(!prior?.plan||prior.operationId!==id||!needsReview86(prior)||maintenanceHash(prior.plan)!==prior.digest)throw conflict();
  return prior;
}

// A caller cannot select a student to skip or clear the hold via bulk input.
// Only a separate, confirmed change to that student's own schedule releases it.
async function makePlan(db:Reader,command:ReturnType<typeof command86>,students:Student[],api:MaintenanceApi,prior?:Journal86){
  const hold=prior?manualFromRefusal863(prior,await read(db,checkKey(prior)),students):savedManual863(await read(db,manualKey));
  const manual=command.kind==='student'&&command.studentId===hold?.studentId?undefined:hold;
  const links:NonNullable<Plan86['links87']>=await read(db,linksKey)||[];
  if(!links.length||prior)return gridPlan86(command,students,api,prior,new Date().toISOString(),false,manual);
  const events=await api.list({singleEvents:'false',showDeleted:'true'});
  const incoming=incoming87(links,events,students,manual?.studentId);
  const relevant=(link:typeof links[number])=>command.kind==='all'||link.ids.includes(command.studentId)||
    command.slots.some(slot=>slot.day===link.day&&slot.start===link.start);
  if(incoming.accepted.some(m=>relevant(m.old)||relevant(m.next)))
    throw new MaintenanceError('O horário mudou no Google. Atualize a agenda do DMP e reabra o cadastro antes de salvar.');
  const plan=await gridPlan86(command,students,{...api,list:async(params,path)=>
    !path&&params.singleEvents==='false'&&params.showDeleted==='true'?events:api.list(params,path)},prior,new Date().toISOString(),false,manual);
  if(incoming.issues.some(relevant)){
    plan.view.warnings.unshift(incoming.warning+' Ao confirmar, os horários da prévia serão usados na agenda.');
  }
  return plan;
}

export async function preview86(db:Reader, input:unknown, api:MaintenanceApi,replaceId?:string) {
  const command = command86(input);
  const prior=await replaceable(db,replaceId);
  const students = await roster(db);
  verify(students);
  const plan=await makePlan(db,command,students,api,prior);
  if(plan.series862&&prior)await verifyReceipt(db,prior,plan.series862);
  return publicPlan86(plan);
}

// Caller holds the same session advisory lock as the other Google writers.
// Never hold the student row lock across a network call.
export async function synchronize86(db:PoolClient, approval:Approval, getApi:()=>Promise<MaintenanceApi>) {
  const {operationId,digest} = approval, journalKey = key(operationId);
  const previous:Journal86|{refused:true}|undefined = await read(db,journalKey);
  if(previous && 'refused' in previous) throw conflict();
  if(previous) {
    const requested = command86(approval.command,previous.plan.command.from);
    if(previous.operationId !== operationId || previous.digest !== digest ||
      maintenanceHash(previous.plan) !== digest || maintenanceHash(previous.plan.command) !== maintenanceHash(requested))
      throw new MaintenanceError('Esta confirmação pertence a outra operação. Confira a prévia.');
    if(previous.done) return roster(db);
    if(needsReview86(previous))throw new MaintenanceError('A grade mudou. Atualize o DMP e use Revisar nova grade antes de continuar.');
  }
  const pending = await active(db);
  if(pending !== (previous ? operationId : approval.replaceId)) throw busy();
  if(approval.replaceId&&(approval.replaceId===operationId||previous&&previous.plan.replaced?.id!==approval.replaceId))throw conflict();
  const prior=previous?undefined:await replaceable(db,approval.replaceId);

  const command = previous?.plan.command || command86(approval.command);
  const students = await roster(db);
  verify(students,previous?.plan);
  const api = await getApi();
  const plan = previous?.plan || await makePlan(db,command,students,api,prior);
  if(maintenanceHash(plan) !== digest) throw conflict();
  if(plan.manual863&&plan.replaced){
    const source:Journal86|undefined=prior||await read(db,key(plan.replaced.id));
    if(!source||maintenanceHash(binding86(source))!==maintenanceHash(plan.replaced)||
       maintenanceHash(manualFromRefusal863(source,await read(db,checkKey(source)),students))!==maintenanceHash(plan.manual863)||
       plan.steps.some(s=>plan.manual863!.seriesIds.includes(s.id))||
       plan.updates.some(u=>u.id===plan.manual863!.studentId))throw conflict();
  }
  if(plan.series862){
    const archived:Journal86|undefined=prior||await read(db,key(plan.replaced!.id));
    if(!archived||maintenanceHash(binding86(archived))!==maintenanceHash(plan.replaced)||
      plan.series862.state!=='closed')throw conflict();
    // On a resumed new batch, other verified slots may already have moved.
    // The special closure is independent and must still hold.
    if(previous&&(await checkSeries862(archived,api)).digest!==plan.series862.digest)throw conflict();
    await verifyReceipt(db,archived,plan.series862);
  }

  const updates = new Map(plan.updates.map(u => [u.id,u]));
  const before = students.filter(s=>updates.has(s.id)).map(({id,trainingSchedule,weeklyFrequency,schedule86}) =>
    ({id,trainingSchedule,weeklyFrequency,schedule86}));
  if(before.length !== updates.size || updates.size !== plan.updates.length) throw conflict();
  const journal:Journal86 = previous || {operationId,digest,plan,createdAt:new Date().toISOString(),before,completed:[]};
  let reserved = Boolean(previous);

  // Start the journal only after checking the first Google target. Persist
  // the backup and the first attempted step atomically before any mutation.
  const save = async (j:Journal86) => {
    if(reserved) return store(db,journalKey,j);
    await transaction(db,async()=>{
      verify(await roster(db,true),plan);
      const archived=await replaceable(db,approval.replaceId,true);
      if(archived&&maintenanceHash(binding86(archived))!==maintenanceHash(plan.replaced))throw conflict();
      // Archive the complete original journal in place. Switch the sole active
      // pointer only in the transaction that reserves the reviewed replacement.
      if(await read(db,journalKey,true))throw conflict();
      await store(db,journalKey,j);
      await store(db,activeKey,{operationId});
    });
    reserved = true;
  };
  try {
    await execute86(journal,api,save);
  } catch(error) {
    if(error instanceof Refused86 && reserved && !previous && !journal.completed.length) {
      await transaction(db,async()=>{
        if(await active(db) !== operationId) throw busy();
        await store(db,journalKey,{refused:true});
        await store(db,activeKey,prior?{operationId:prior.operationId}:{});
      });
    }
    throw error;
  }
  return transaction(db,async()=>{
    const fresh = await roster(db,true);
    verify(fresh,plan);
    if(await active(db) !== (reserved ? operationId : approval.replaceId)) throw busy();
    if(plan.links87){
      const stored=await read(db,linksKey,true)||[];
      const next=mergeLinks87(stored,plan);
      if(maintenanceHash(next)!==maintenanceHash(stored))await store(db,linksKey,next);
    }
    if(!reserved && !updates.size) return fresh;
    // An update with no Google steps still gets a backup in this transaction.
    if(!reserved) await store(db,journalKey,journal);
    let result = fresh;
    if(updates.size) {
      const data = fresh.map(s => {
        const update = updates.get(s.id);
        return update ? {...s,trainingSchedule:update.trainingSchedule,weeklyFrequency:update.weeklyFrequency,
          schedule86:update.schedule86} : s;
      });
      await db.query('UPDATE dmp_data SET payload=$2,updated_at=clock_timestamp() WHERE id=$1',['students',JSON.stringify(data)]);
      result = await roster(db);
      if(maintenanceHash(result) !== maintenanceHash(data)) throw conflict();
    }
    if(plan.manual863&&plan.replaced)await store(db,manualKey,plan.manual863);
    if(command.kind==='student'&&savedManual863(await read(db,manualKey,true))?.studentId===command.studentId)
      await store(db,manualKey,{});
    await store(db,journalKey,{...journal,done:true});
    if(reserved) await store(db,activeKey,{});
    return result;
  });
}

// The original P86 journal remains immutable, including its before-image.
// Reserve at most one separate Google write. Never put OAuth responses, raw
// request bodies or personal details in this receipt.
const checkKey=(j:Journal86)=>'dmp_schedule862_check:'+j.operationId;
async function verifyReceipt(db:Reader,j:Journal86,check:Check862){
  const receipt=await read(db,checkKey(j));
  if(receipt&&(receipt.prior!==j.digest||receipt.protectedHash!==check.protectedHash||
      receipt.closed&&receipt.closed!==check.digest))throw conflict();
  if(receipt&&receipt.outcome!=='unsent'&&check.state==='open'){
    const reason=receipt.outcome==='refused'?'O Google recusou o encerramento da série das 9h.':
      'A tentativa anterior de encerrar a série das 9h continua sem confirmação.';
    const detail=receipt.code===400&&typeof receipt.reason==='string'&&/^[a-zA-Z0-9Á-ž .•[\]-]{1,200}$/u.test(receipt.reason)?
      ' HTTP 400 • '+receipt.reason+'.':'';
    throw new MaintenanceError(reason+detail+' A gravação não foi repetida.');
  }
}
const visibleCheck=({digest,label,state,from}:Check862)=>({digest,label,state,from});
export async function inspectOrFinish862(db:PoolClient,id:string,api:MaintenanceApi,digest?:string){
  const prior=await replaceable(db,id);
  if(!prior||!needsCheck862(prior))throw conflict();
  const students=await roster(db);
  verify(students,prior.plan);
  if(manualFromRefusal863(prior,await read(db,checkKey(prior)),students))
    throw new MaintenanceError('Essa aula ficou para ajuste manual. Atualize o DMP e use Revisar nova grade.');
  const preview=await gridPlan86(prior.plan.command,students,api,prior,new Date().toISOString(),true);
  const check=preview.series862;
  if(!check)throw conflict();
  await verifyReceipt(db,prior,check);
  if(digest===undefined||check.state==='closed')return visibleCheck(check);
  if(digest!==check.digest)throw conflict();
  const step=prior.plan.steps[4],source=google862(api);
  const current=await api.read(step.id);
  if(!current||current.etag!==step.before?.etag||protected862(current)!==check.protectedHash)throw conflict();
  const pointer=checkKey(prior);
  const intent={prior:prior.digest,digest,protectedHash:check.protectedHash,attemptedAt:new Date().toISOString()};
  await transaction(db,async()=>{
    verify(await roster(db,true),prior.plan);
    const locked=await replaceable(db,id,true);
    const past=await read(db,pointer,true);
    if(!locked||maintenanceHash(binding86(locked))!==maintenanceHash(binding86(prior))||
        (past&&(past.outcome!=='unsent'||past.digest!==digest)))throw conflict();
    await store(db,pointer,{...intent,outcome:'reserved'});
  });

  let error:unknown;
  try{await source.finish862(current,step);}catch(e){error=e;}
  if(error instanceof BeforeWrite862){
    await store(db,pointer,{...intent,outcome:'unsent'});
    throw error;
  }
  const failure=error instanceof InvalidCalendarChange86?
    {outcome:'refused',code:400,reason:error.category}:{outcome:'unconfirmed'};
  // A lost response can follow a committed write. The receipt alone never
  // proves that the calendar changed. Re-read history and upcoming instances.
  let after:Check862;
  try{
    after=await checkSeries862(prior,api);
    if(after.protectedHash!==check.protectedHash)throw conflict();
  }catch(e){
    await store(db,pointer,{...intent,...failure});
    throw e;
  }
  if(after.state!=='closed'){
    await store(db,pointer,{...intent,...failure});
    if(error instanceof MaintenanceError)throw error;
    throw new MaintenanceError('O Google ainda mostra a série às 9h. A grade restante não foi enviada. Confira sem repetir a gravação.',502);
  }
  await transaction(db,async()=>{
    verify(await roster(db,true),prior.plan);
    const locked=await replaceable(db,id,true);
    if(!locked||maintenanceHash(binding86(locked))!==maintenanceHash(binding86(prior)))throw conflict();
    await store(db,pointer,{...intent,outcome:'verified',closed:after.digest,verifiedAt:new Date().toISOString()});
  });
  return visibleCheck(after);
}

// The caller shares the calendar advisory lock with all schedule writers.
// Pull never writes Google, closes a series, changes attendance or consumes
// a pending batch. Read the roster again under lock after the network call.
export async function pull87(db:PoolClient,getApi:()=>Promise<MaintenanceApi>){
  if(await active(db))return {pending:true};
  const links:NonNullable<Plan86['links87']>=await read(db,linksKey)||[];
  if(!links.length)return {count:0};
  const students=await roster(db);
  verify(students);
  const hold=savedManual863(await read(db,manualKey));
  const api=await getApi();
  const events=await api.list({singleEvents:'false',showDeleted:'false',
    fields:'nextPageToken,items(id,etag,recurringEventId,originalStartTime,status,organizer(self),attendees(self),locked,eventType,recurrence,start,end,extendedProperties(private))'});
  const result=incoming87(links,events,students,hold?.studentId);
  const response={count:result.updates.length,warning:result.warning};
  const timetable=students.filter(s=>s.schedule86).map(s=>[s.id,s.trainingSchedule||'']);
  if(!result.accepted.length)return {...response,timetable};
  const changes=new Map(result.updates.map(u=>[u.id,u]));
  return transaction(db,async()=>{
    const fresh=await roster(db,true);
    verify(fresh);
    if(await active(db)||revision86(fresh)!==revision86(students)||
      maintenanceHash(await read(db,linksKey,true))!==maintenanceHash(links))throw conflict();
    const next=fresh.map(s=>changes.has(s.id)?{...s,...changes.get(s.id)!}:s);
    if(!validRoster(next))throw conflict();
    const backup={at:new Date().toISOString(),links,before:fresh.filter(s=>changes.has(s.id))
      .map(({id,trainingSchedule,weeklyFrequency,schedule86})=>({id,trainingSchedule,weeklyFrequency,schedule86}))};
    await store(db,'dmp_schedule87_pull:'+maintenanceHash(backup),backup);
    await store(db,linksKey,result.links);
    if(!changes.size)return response;
    await db.query('UPDATE dmp_data SET payload=$2,updated_at=clock_timestamp() WHERE id=$1',['students',JSON.stringify(next)]);
    const saved=await roster(db);
    if(maintenanceHash(saved)!==maintenanceHash(next))throw conflict();
    return {...response,data:saved};
  });
}
