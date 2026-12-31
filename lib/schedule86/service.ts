import {prepare90,match90,read90,reserveFee90,storedFee90,finishFee90,type Change90} from '@/lib/financeiro/monthly90';
import type {Fee90} from '@/lib/financeiro/rates90';
import {finalCheck891,confirmedEmpty891} from './empty891';
import {retired89} from '@/lib/calendar/retired89';
import {cleanDates89} from './duplicates89';
import {pinned89,rebuild89,destinations89,validJob89,newJob89,jobKey89,type Job89} from './agenda89';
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
import {matches88,execute86, Refused86, type Journal86} from './execute';
import type {MaintenanceApi} from '@/lib/calendar/personal-maintenance';

type Reader = Pick<PoolClient,'query'>;
type Approval = {operationId:string;digest:string;command:unknown;replaceId?:string};
import {current88,key88,eligible88,display88,derive88,guard88,reserved88,registrations88,preflight88,run88,released88,type State88} from './cadastros88';
import {scope881,target881,repairCalendar881,links881,display881,type Receipt881} from './quinta881';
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
  if(!id){
    const pending=await open88(db);
    if(pending&&target881(pending.j,pending.state)){
      if(await pinned89(pending,await read(db,'dmp_schedule881:'+pending.j.operationId)))return {automatic89:true};
      return display881(pending.j,pending.state);
    }
    return pending?display88(pending.j,pending.state):null;
  }
  const j:Journal86 = await read(db,key(id));
  if(!j || j.operationId !== id || maintenanceHash(j.plan) !== j.digest)
    throw new MaintenanceError('A operação pendente precisa de revisão. Os horários continuam protegidos.',503);
  if(j.done) return null;
  if(eligible88(j)){
    const info=display88(j);
    registrations88(await roster(db),j.plan);
    return info;
  }
  const special=needsCheck862(j);
  const manual=special?manualFromRefusal863(j,await read(db,checkKey(j)),await roster(db)):undefined;
  const manualName=manual?j.plan.view.rows.find(r=>r.day===1&&r.start==='09:00')!.before[0]:j.plan.view.manualName;
  return {needsReview:needsReview86(j),check862:special&&!manual,...(manualName?{manualName}:{}),
    ...(j.plan.feeRef90?{hasFee90:true}:{}),operationId:id,digest:j.digest,command:j.plan.command,preview:publicPlan86(j.plan),completed:j.completed.length};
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
  const open=await open88(db);
  if(open)guard88(derive88(open.j).plan,open.state,command,students);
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
    !path&&params.singleEvents==='false'&&params.showDeleted==='true'?events:api.list(params,path)},prior,new Date().toISOString(),false,manual,links);
  if(incoming.issues.some(relevant)){
    plan.view.warnings.unshift(incoming.warning+' Ao confirmar, os horários da prévia serão usados na agenda.');
  }
  return plan;
}

export async function preview86(db:Reader, input:unknown, api:MaintenanceApi,replaceId?:string,fee?:Change90) {
  const command = command86(input);
  const prior=await replaceable(db,replaceId);
  const students = await roster(db);
  verify(students);
  const plan=await makePlan(db,command,students,api,prior);
  if(plan.series862&&prior)await verifyReceipt(db,prior,plan.series862);
  if(fee){
    if(command.kind!=='student'||command.studentId!==fee.fee.studentId||replaceId)throw conflict();
    plan.feeRef90=maintenanceHash(fee);
  }
  return publicPlan86(plan);
}

// Caller holds the same session advisory lock as the other Google writers.
// Never hold the student row lock across a network call.
export async function synchronize86(db:PoolClient, approval:Approval, getApi:()=>Promise<MaintenanceApi>, verifyOnly=false,feeInput?:Fee90) {
  const {operationId,digest} = approval, journalKey = key(operationId);
  const previous:Journal86|{refused:true}|undefined = await read(db,journalKey);
  if(previous && 'refused' in previous) throw conflict();
  if(verifyOnly&&!finalCheck891(previous))throw conflict();
  if(previous && eligible88(previous))
    throw new MaintenanceError('Abra Alunos e aplique a grade dos cadastros. O envio anterior foi substituído.');
  if(previous) {
    const requested = command86(approval.command,previous.plan.command.from);
    if(previous.operationId !== operationId || previous.digest !== digest ||
      maintenanceHash(previous.plan) !== digest || maintenanceHash(previous.plan.command) !== maintenanceHash(requested))
      throw new MaintenanceError('Esta confirmação pertence a outra operação. Confira a prévia.');
    if(feeInput){
      const receipt=await read(db,'dmp_monthly90:'+operationId);
      if(!previous.plan.feeRef90||!receipt?.combined||receipt.digest!==digest||
        maintenanceHash(receipt.change?.fee)!==maintenanceHash(feeInput))throw conflict();
    }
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
  let fee:Change90|undefined;
  if(previous?.plan.feeRef90)fee=await storedFee90(db,operationId,digest,previous.plan.feeRef90);
  else if(feeInput)fee=prepare90(students,await read90(db,'finance_v1'),feeInput);
  if(fee&&(command.kind!=='student'||command.studentId!==fee.fee.studentId||approval.replaceId))throw conflict();
  const api = await getApi();
  const plan = previous?.plan || await makePlan(db,command,students,api,prior);
  if(fee&&!previous)plan.feeRef90=maintenanceHash(fee);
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
      const f=fee?await read90(db,'finance_v1',true):null;
      const locked=await roster(db,true);
      verify(locked,plan);
      if(fee){
        match90(locked,f,fee);
        await reserveFee90(db,operationId,digest,fee,true);
      }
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
    await execute86(journal,api,save,verifyOnly);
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
    const f=fee?await read90(db,'finance_v1',true):null;
    let fresh = await roster(db,true);
    verify(fresh,plan);
    if(fee){
      if(!reserved){
        match90(fresh,f,fee);
        await reserveFee90(db,operationId,digest,fee,true);
      }
      fresh=await finishFee90(db,fresh,f,operationId,digest,fee,true);
    }
    if(await active(db) !== (reserved ? operationId : approval.replaceId)) throw busy();
    if(plan.links87){
      const stored=await read(db,linksKey,true)||[];
      const next=mergeLinks87(stored,plan);
      if(maintenanceHash(next)!==maintenanceHash(stored))await store(db,linksKey,next);
    }
    if(!reserved && !updates.size && !fee) return fresh;
    // An update with no Google steps still gets a backup in this transaction.
    if(!reserved) await store(db,journalKey,journal);
    let result = fresh;
    if(updates.size || fee) {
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
  const queued=await active(db);
  if(queued)return finalCheck891(await read(db,key(queued)))?{count:0,continue89:true}:{pending:true};
  const links:NonNullable<Plan86['links87']>=await read(db,linksKey)||[];
  if(!links.length)return {count:0};
  const students=await roster(db);
  verify(students);
  const hold=savedManual863(await read(db,manualKey));
  const open=await open88(db);
  if(open&&target881(open.j,open.state)&&await pinned89(open,await read(db,'dmp_schedule881:'+open.j.operationId)))
    return {count:0,continue89:true};
  const api=await getApi();
  const events=await api.list({singleEvents:'false',showDeleted:'false',
    fields:'nextPageToken,items(id,summary,etag,recurringEventId,originalStartTime,status,organizer(self),attendees(self),locked,eventType,recurrence,start,end,extendedProperties(private))'});
  const reserved=open?reserved88(derive88(open.j).plan,open.state,students):undefined;
  const result=incoming87(links,events,students,hold?.studentId,undefined,reserved);
  const response={count:result.updates.length,warning:result.warning};
  const timetable=students.filter(s=>s.schedule86).map(s=>[s.id,s.trainingSchedule||'']);
  if(!result.accepted.length){
    // A pull only reports work. The separate, authenticated action owns the
    // frozen scope of the release and rechecks it under the same advisory lock.
    const job:Job89|undefined=await read(db,jobKey89);
    const ongoing=!open&&job&&!job.done&&!job.blocked&&(job.pauseUntil||0)<=Date.now()&&
      !result.issues.some(l=>l.day===4&&l.start==='07:00')&&validJob89(job,links,students);
    return {...response,timetable,...(ongoing?{continue89:true}:{}),
      ...(job?.blocked&&!response.warning?{warning:'Grade do DMP ativa. A limpeza no Google Agenda ficou incompleta.'}:{})};
  }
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

// A separate checkpoint allows unrelated individual edits while one group
// needs attention. The original approved Calendar journal remains immutable.
async function open88(db:Reader){
  const id=(await read(db,current88))?.operationId;
  if(!id)return;
  const state:State88=await read(db,key88(id));
  const j:Journal86=await read(db,key(id));
  if(!state||!j||state.done||state.operationId!==id||j.operationId!==id||state.digest!==derive88(j).digest)
    throw conflict();
  return {state,j};
}

export async function apply88(db:PoolClient,request:Pick<Approval,'operationId'|'digest'>,getApi:()=>Promise<MaintenanceApi>){
  const {operationId:id,digest}=request;
  const j:Journal86=await read(db,key(id));
  if(!j||j.operationId!==id||!eligible88(j))throw conflict();
  const derived=derive88(j),p=derived.plan;
  if(derived.digest!==digest)throw conflict();
  let state:State88=await read(db,key88(id));
  if(state&&(state.digest!==digest||state.operationId!==id))throw conflict();
  if(state?.done)return {done:true,data:await roster(db)};
  if(state&&target881(j,state))throw new MaintenanceError('Reabra Sincronizar horários e use Corrigir quinta-feira.');
  if(state?await active(db)||(await open88(db))?.j.operationId!==id:
      (await active(db))!==id||await open88(db))throw busy();
  const api=await getApi();
  if(!state){
    const prior:Journal86=await read(db,key(p.replaced!.id));
    const students=await roster(db);
    if(!prior||maintenanceHash(binding86(prior))!==maintenanceHash(p.replaced)||
      maintenanceHash(manualFromRefusal863(prior,await read(db,checkKey(prior)),students))!==maintenanceHash(p.manual863))
      throw conflict();
    registrations88(students,p);
    const anchors=await preflight88(j,p,students,api);
    // Atomically record the rollback data and normalize only the schedule
    // fields. A failed readback rolls back BEFORE any Google mutation.
    state=await transaction(db,async()=>{
      const fresh=await roster(db,true);
      const locked=await read(db,key(id),true);
      const links=await read(db,linksKey,true)||[];
      const manual=savedManual863(await read(db,manualKey,true));
      if((await active(db))!==id||await read(db,key88(id),true)||await open88(db)||
         maintenanceHash(j)!==maintenanceHash(locked)||links.length||manual||
         maintenanceHash(fresh)!==maintenanceHash(students))throw conflict();
      const normalized=registrations88(fresh,p);
      if(!validRoster(normalized))throw conflict();
      const changed=new Set(p.updates.map(u=>u.id));
      const before=fresh.filter(s=>changed.has(s.id)).map(({id,weeklyFrequency,trainingSchedule,schedule86})=>
        ({id,weeklyFrequency,trainingSchedule,schedule86}));
      const next:State88={operationId:id,digest,createdAt:new Date().toISOString(),before,
        linksBefore:links,manualBefore:manual,anchors,published:[],progress:{},issues:[],pending:p.steps.map((_,i)=>i)};
      const imported=released88(p,next);
      next.published=imported.map(l=>l.id);
      await store(db,key88(id),next);
      await store(db,current88,{operationId:id});
      await store(db,manualKey,p.manual863);
      await store(db,linksKey,imported);
      await store(db,activeKey,{});
      await db.query('UPDATE dmp_data SET payload=$2,updated_at=clock_timestamp() WHERE id=$1',['students',JSON.stringify(normalized)]);
      if(maintenanceHash(await roster(db))!==maintenanceHash(normalized)||
         maintenanceHash(await read(db,key88(id)))!==maintenanceHash(next))throw conflict();
      return next;
    });
  }
  const students=await roster(db);
  verify(students);
  await run88(j,state,students,api,async v=>store(db,key88(id),v));
  return transaction(db,async()=>{
    const fresh=await roster(db,true);
    const open=await open88(db);
    if(!open||open.j.operationId!==id||await active(db)||
       maintenanceHash(open.state)!==maintenanceHash(state))throw conflict();
    const existing:NonNullable<Plan86['links87']>=await read(db,linksKey,true)||[];
    // A user may have moved or retired an already released class between
    // attempts. Never put its original link back into the current roster.
    const newLinks=released88(p,state).filter(l=>!state.published.includes(l.id));
    const links=existing.concat(newLinks).sort((a,b)=>a.id.localeCompare(b.id));
    if(new Set(links.map(l=>l.id)).size!==links.length||new Set(links.map(l=>l.day+'@'+l.start)).size!==links.length)
      throw conflict();
    await store(db,linksKey,links);
    state.published.push(...newLinks.map(l=>l.id));
    if(state.pending.length){
      await store(db,key88(id),state);
      return {done:false,data:fresh,pending:display88(j,state)};
    }
    await store(db,key88(id),{...state,done:true});
    await store(db,current88,{});
    return {done:true,data:fresh};
  });
}

// Only a confirmed P88.1 request can reopen these two groups. The original
// journal, timetable backup, registrations and already released links survive.
export async function fix881(db:PoolClient,request:Pick<Approval,'operationId'|'digest'>,getApi:()=>Promise<MaintenanceApi>){
  const id=request.operationId,backupKey='dmp_schedule881:'+id;
  const receipt:Receipt881|undefined=await read(db,backupKey);
  if(receipt?.done&&receipt.digest===request.digest)return {done:true,data:await roster(db)};
  const pending=await open88(db);
  if(!pending||pending.j.operationId!==id||await active(db))throw conflict();
  const {j,state}=pending;
  if(await pinned89(pending,receipt))throw new MaintenanceError('O DMP já usa a nova grade. Feche a janela e atualize a página.');
  const a=scope881(j,state);
  if(a.digest!==request.digest)throw conflict();
  const students=await roster(db);
  verify(students);
  const links=await read(db,linksKey)||[];
  links881(a,students,links);
  const api=await getApi();
  const save=async (r:Receipt881)=>{
    if(r.digest!==a.digest||r.checksum!==maintenanceHash(r.backup))throw conflict();
    const earlier=await read(db,backupKey);
    if(earlier&&(earlier.done||earlier.checksum!==r.checksum||earlier.digest!==r.digest))throw conflict();
    await store(db,backupKey,r);
    if(maintenanceHash(await read(db,backupKey))!==maintenanceHash(r))throw conflict();
  };
  const check=await repairCalendar881(a,state,api,receipt,save);
  if(maintenanceHash(check.verified)!==maintenanceHash([6,8]))throw conflict();
  return transaction(db,async()=>{
    const fresh=await roster(db,true);
    verify(fresh);
    const still=await open88(db);
    const existing=await read(db,linksKey,true)||[];
    const proof:Receipt881=await read(db,backupKey,true);
    if(!still||still.j.operationId!==id||await active(db)||maintenanceHash(still.state)!==maintenanceHash(state)||
      !proof||proof.done||proof.digest!==a.digest||proof.checksum!==maintenanceHash(proof.backup)||
      maintenanceHash(proof.verified)!==maintenanceHash([6,8])||maintenanceHash(existing)!==maintenanceHash(links))throw conflict();
    const result=links881(a,fresh,existing);
    await store(db,linksKey,result);
    await store(db,key88(id),{...state,pending:[],issues:[],done:true,
      published:[...state.published,a.new7.id,a.new10.id],repair881:{verified:check.verified,backupKey}});
    await store(db,backupKey,{...proof,done:true});
    await store(db,current88,{});
    if(maintenanceHash(await read(db,linksKey))!==maintenanceHash(result)||await open88(db))throw conflict();
    return {done:true,data:fresh};
  });
}

// Recovery is restricted to the already approved job and the original receipt.
// The normal Google pull owns the calendar advisory lock. Finish the DMP agenda
// first. No external write occurs in this transaction, nor can a remote error
// undo registration links or reopen the obsolete batch.
async function activate89(db:PoolClient,open:{j:Journal86;state:State88},r:Receipt881,api:MaintenanceApi){
  await destinations89(open,api);
  return transaction(db,async()=>{
    const fresh=await roster(db,true);
    verify(fresh);
    const before=await read(db,linksKey,true)||[];
    const op=open.j.operationId;
    const still=await open88(db),prior:Receipt881=await read(db,'dmp_schedule881:'+op,true);
    if(!still||still.j.operationId!==op||await active(db)||maintenanceHash(still.state)!==maintenanceHash(open.state)||
       !await pinned89(still,prior)||prior.checksum!==r.checksum||await read(db,jobKey89,true))throw conflict();
    const links=rebuild89(still,fresh,before);
    const job=newJob89(still,prior,links,before);
    if(!validJob89(job,links,fresh))throw conflict();
    await store(db,jobKey89,job);
    await store(db,linksKey,links);
    await store(db,key88(op),{...still.state,pending:[],issues:[],done:true,published:links.map(l=>l.id),
      agenda89:{from:open.j.plan.command.from,prior:jobKey89,calendarSeparate:true}});
    await store(db,'dmp_schedule881:'+op,{...prior,done:true,closedBy:'agenda89'});
    await store(db,current88,{});
    if(maintenanceHash(await read(db,linksKey))!==maintenanceHash(links)||await open88(db)||
       maintenanceHash(await read(db,jobKey89))!==maintenanceHash(job))throw conflict();
    return {count:0,agenda89:true,continue89:true,warning:'Grade dos cadastros ativa. O DMP está conferindo os horários duplicados no Google.'};
  });
}

async function continue89(db:PoolClient,api:MaintenanceApi,links:NonNullable<Plan86['links87']>,students:Student[]){
  const job:Job89|undefined=await read(db,jobKey89);
  const now=Date.now();
  if(!job||job.done)return {};
  const delayed={warning:'Grade do DMP ativa. Ainda há horários no Google sem confirmação.'};
  if(job.blocked||!validJob89(job,links,students)||(job.pauseUntil||0)>now)return delayed;
  const receipt:Receipt881=await read(db,'dmp_schedule881:'+job.operation);
  const parent=receipt?.backup?.a?.parent;
  if(!receipt?.done||receipt.checksum!==maintenanceHash(receipt.backup)||job.oldId!==parent?.id||
     !await retired89(parent))return delayed;
  // A new assessment, reschedule, or a manual intervention always takes
  // precedence over cleanup. Re-read the agenda on every batch.
  let outcome;
  try{
    const j:Journal86=await read(db,key(job.operation));
    const step=derive88(j).plan.steps.find(s=>s.id===job.replacementId&&s.kind==='insert');
    if(!step||!matches88(await api.read(step.id),step))throw conflict();
    outcome=await cleanDates89(api,job.oldId,job.replacementId,job,now,3,
      (old,next)=>matches88(next,step)&&retired89(old));
  }
  catch{outcome={checked:false,removed:0,remaining:job.remaining,skipped:job.skipped};}
  const {checked,removed,remaining,skipped}=outcome;
  const attempts=checked?0:(job.attempts||0)+1;
  const done=checked&&remaining===0&&!skipped;
  const blocked=attempts>=3||!!(checked&&!removed&&(remaining||skipped));
  await store(db,jobKey89,{...job,checkedAt:now,done,blocked,remaining,skipped,removed:(job.removed||0)+removed,
    attempts,pauseUntil:checked?0:now+300000});
  if(done)return {warning:'Grade dos cadastros ativa. Quinta-feira conferida no Google Agenda.'};
  if(blocked||!checked)return delayed;
  return {continue89:true,warning:'Grade do DMP ativa. Conferindo as quintas no Google Agenda…'};
}

// No calendar identifiers or student names are accepted from the client.
export async function agenda89(db:PoolClient,getApi:()=>Promise<MaintenanceApi>){
  const id=await active(db);
  if(id){
    const j:Journal86=await read(db,key(id));
    if(!finalCheck891(j)||j.operationId!==id)return {pending:true};
    const api=await getApi();
    const last=j.plan.steps[j.plan.steps.length-1];
    if(!confirmedEmpty891(await api.read(last.id),last))return {pending:true};
    // No calendar writes, even on a race or a reloaded page. The ordinary
    // journal still checks revisions, prior ETags and detached occurrences.
    const refuse=async()=>{throw conflict();};
    const readOnly:MaintenanceApi={read:api.read,list:api.list,insert:refuse,patch:refuse,remove:refuse};
    const data=await synchronize86(db,{operationId:id,digest:j.digest,command:j.plan.command},async()=>readOnly,true);
    return {count:1,data,warning:'Horários do aluno atualizados. O Google Agenda confirmou o encerramento da aula anterior.'};
  }
  const pending=await open88(db);
  if(pending){
    if(!target881(pending.j,pending.state))return {pending:true};
    const r:Receipt881=await read(db,'dmp_schedule881:'+pending.j.operationId);
    if(!await pinned89(pending,r))return {pending:true};
    return activate89(db,pending,r,await getApi());
  }
  const job:Job89|undefined=await read(db,jobKey89);
  if(!job||job.done)return {count:0};
  const people=await roster(db);
  verify(people);
  const links=await read(db,linksKey)||[];
  return {count:0,...await continue89(db,await getApi(),links,people)};
}
