import type {PoolClient} from 'pg';
import type {Student} from '@/types/models';
import {validRoster} from '@/lib/students/validate.cjs';
import {MaintenanceError, maintenanceHash} from '@/lib/calendar/personal-maintenance';
import {binding86,gridPlan86,needsReview86} from './grid';
import {publicPlan86, revision86, command86, type Plan86} from './plan';
import {execute86, Refused86, type Journal86} from './execute';
import type {MaintenanceApi} from '@/lib/calendar/personal-maintenance';

type Reader = Pick<PoolClient,'query'>;
type Approval = {operationId:string;digest:string;command:unknown;replaceId?:string};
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
  return {needsReview:needsReview86(j),operationId:id,digest:j.digest,command:j.plan.command,preview:publicPlan86(j.plan),completed:j.completed.length};
}

async function replaceable(db:Reader,id?:string,lock=false):Promise<Journal86|undefined>{
  if((await active(db))!==id)throw busy();
  if(!id)return;
  const prior:Journal86=await read(db,key(id),lock);
  if(!prior?.plan||prior.operationId!==id||!needsReview86(prior)||maintenanceHash(prior.plan)!==prior.digest)throw conflict();
  return prior;
}

export async function preview86(db:Reader, input:unknown, api:MaintenanceApi,replaceId?:string) {
  const command = command86(input);
  const prior=await replaceable(db,replaceId);
  const students = await roster(db);
  verify(students);
  return publicPlan86(await gridPlan86(command,students,api,prior));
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
  const plan = previous?.plan || await gridPlan86(command,students,api,prior);
  if(maintenanceHash(plan) !== digest) throw conflict();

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
    await store(db,journalKey,{...journal,done:true});
    if(reserved) await store(db,activeKey,{});
    return result;
  });
}
