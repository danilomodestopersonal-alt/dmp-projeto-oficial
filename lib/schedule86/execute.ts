import {confirmedEmpty891} from './empty891';
import {maintenanceHash, MaintenanceError, type MaintenanceApi} from '@/lib/calendar/personal-maintenance';
import {TimeChangeError} from '@/lib/calendar/time-change';
import type {Student} from '@/types/models';
import {closing86, InvalidCalendarChange86} from './recovery';
import type {Plan86, Step86} from './plan';

export type Journal86 = {
  operationId: string;
  digest: string;
  plan: Plan86;
  createdAt: string;
  before: Pick<Student,'id'|'weeklyFrequency'|'trainingSchedule'|'schedule86'>[];
  // Steps are immutable and sequential. Persist intent *before* sending a request.
  attempted?: number;
  completed: string[];
  // Read-only fingerprints stored beside the plan, never in its approval digest.
  childHashes?: Record<string,Record<string,string>>;
  done?: boolean;
};

type Event86 = Record<string,any>;
const rules = (v:unknown[]) => v.flatMap(x => {
  if(typeof x === 'string' && x.startsWith('RRULE:')) return ['RRULE:' + x.slice(6).split(';').sort().join(';')];
  if(typeof x === 'string' && x.startsWith('EXDATE:')) return x.slice(7).split(',').map(t => 'EXDATE:'+t);
  return [x];
}).sort();

// A verified HTTP refusal on the first request is distinct from a timeout.
// Only the former may release a reservation without a manual reconciliation.
export class Refused86 extends MaintenanceError {}
function refused(error:unknown) {
  return (error instanceof MaintenanceError || error instanceof TimeChangeError) &&
    (error.status === 409 || /\bHTTP 4\d\d\b/.test(error.message));
}

// Google can reorder RRULE fields, return a different UTC offset for the same
// instant and omit a key removed by a patch. Check every field we requested.
function contains(current:Event86, body:Event86):boolean {
  return Object.keys(body).every(key => {
    const expected = body[key], value = current?.[key];
    if(expected === null) return value == null;
    if(key === 'dateTime') return Date.parse(value) === Date.parse(expected);
    if(key === 'recurrence' && Array.isArray(expected) && Array.isArray(value))
      return maintenanceHash(rules(value)) === maintenanceHash(rules(expected));
    if(expected && typeof expected === 'object' && !Array.isArray(expected)) return contains(value, expected);
    return maintenanceHash(value) === maintenanceHash(expected);
  });
}

function writable(event:Event86|null, step:Step86):event is Event86 {
  return Boolean(event && event.id === step.id && event.etag && event.status !== 'cancelled' &&
    !event.locked && !event.start?.date && !event.recurringEventId && !event.originalStartTime &&
    event.organizer?.self === true &&
    (!event.eventType || event.eventType === 'default') &&
    !(event.attendees || []).some((a:any) => !a.self));
}

// Recurrences can be normalized to UNTIL or COUNT. Besides the series length,
// check both original timestamps and every other approved field independently.
function applied(event:Event86|null,step:Step86):event is Event86 {
  if(!writable(event,step))return confirmedEmpty891(event,step);
  if(step.kind==='patch'){
    const old=step.before;
    // Matching a private rule alone is insufficient if the series was moved
    // or its participants edited independently while the response was lost.
    if(!old||old.id!==event.id)return false;
    for(const key of ['start','end','recurrence']){
      if(old[key]!==undefined&&step.body[key]===undefined&&!contains(event,{[key]:old[key]}))return false;
    }
    if(typeof old.summary==='string'&&step.body.summary===undefined&&(event.summary||'')!==old.summary)return false;
    const prior=old.extendedProperties||{},patch=step.body.extendedProperties;
    const next=patch?{...prior,...patch,private:{...prior.private,...patch.private}}:prior;
    if(maintenanceHash(event.extendedProperties||{})!==maintenanceHash(next))return false;
  }
  const closing=closing86(step);
  if(!closing)return contains(event,step.body);
  const {recurrence,...other}=step.body;
  return closing.equivalent(event)&&contains(event,other);
}
export {applied as matches88};

function fingerprint(child:Event86){
  const {etag,updated,sequence,...contents}=child;
  return maintenanceHash(contents);
}

// On a detached occurrence Calendar can materialize private keys added to
// its master. Do not discard extendedProperties wholesale. Only a *new* DMP
// key whose exact approved value is present may be inherited. All other data
// must still match the immutable pre-write snapshot, including custom keys,
// past roster rules, guests, times, originalStartTime and cancellations.
function inherited88(step:Step86,child:Event86,saved:string):boolean{
  const ext=child.extendedProperties,fields=ext?.private,patch=step.body.extendedProperties?.private;
  if(!fields||!patch||!saved||Object.keys(step.body).some(k=>k!=='extendedProperties'))return false;
  const prior=step.before?.extendedProperties?.private||{};
  const keys=Object.keys(patch).filter(k=>!(k in prior)&&fields[k]===patch[k]&&(
    (k==='dmpFixed86'&&patch[k]==='1')||
    (/^dmpRosterRule[a-f0-9]{20}$/.test(k)&&typeof patch[k]==='string')
  ));
  // One fixed marker and one roster rule at most. A detached event can
  // already have one of them, so compare each possible inherited subset.
  if(!keys.length||keys.length>2)return false;
  for(let mask=1;mask<(1<<keys.length);mask++){
    const kept={...fields};
    keys.forEach((k,i)=>{if(mask&(1<<i))delete kept[k];});
    const copy={...child,extendedProperties:{...ext,private:kept}};
    if(fingerprint(copy)===saved)return true;
    if(Object.keys(kept).length)continue;
    // Calendar omits empty containers. Keep any shared properties intact.
    delete copy.extendedProperties.private;
    if(fingerprint(copy)===saved)return true;
    if(Object.keys(copy.extendedProperties).length)continue;
    const {extendedProperties,...bare}=copy;
    if(fingerprint(bare)===saved)return true;
  }
  return false;
}
type Hashes=Record<string,string>;
async function checkExceptions(step:Step86,api:MaintenanceApi,after:boolean,hashes?:Hashes):Promise<Hashes|undefined> {
  if(step.kind !== 'patch')return;
  const children = (await api.list({singleEvents:'false',showDeleted:'true'}))
    .filter(e => e.recurringEventId === step.id);
  const expected = new Map((step.exceptions || []).map(e => [e.id,e]));
  const active = new Set(children.map(e=>e.id));
  const end = after && step.body.recurrence?.find((r:string) => r.startsWith('RRULE:'))
    ?.match(/;UNTIL=(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z(?:;|$)/);
  const until = end ? Date.parse(end[1]+'-'+end[2]+'-'+end[3]+'T'+end[4]+':'+end[5]+':'+end[6]+'Z') : Infinity;
  // Google may prune cancellation tombstones beyond a newly shortened rule.
  // All other children must remain present. Prior to the write, also require
  // original etags. Afterwards require the prior content or the exact
  // inherited private metadata of the independently verified parent.
  const snapshots:Hashes=Object.create(null);
  if(expected.size!==(step.exceptions||[]).length||active.size!==children.length||
    [...expected.values()].some(e => !active.has(e.id) &&
    !(e.status === 'cancelled' && typeof e.original === 'number' && e.original > until)) ||
    children.some(e => {
      const prior=expected.get(e.id);
      if(!prior||(!e.etag&&e.status!=='cancelled')||(prior.status==='cancelled')!==(e.status==='cancelled'))return true;
      if(typeof prior.original==='number'&&Date.parse(e.originalStartTime?.dateTime)!==prior.original)return true;
      const hash=snapshots[e.id]=fingerprint(e);
      if(hashes&&hashes[e.id]!==hash&&!(after&&inherited88(step,e,hashes[e.id])))return true;
      return (!after||!hashes)&&prior.etag!==(e.etag||'');
    }))
    throw new MaintenanceError('Uma exceção da série mudou. Confira os horários antes de continuar.');
  return snapshots;
}

function validate(j:Journal86){
  const {steps}=j.plan;
  if(maintenanceHash(j.plan)!==j.digest||!Array.isArray(j.completed)||j.completed.length>steps.length||
    j.completed.some(etag=>typeof etag!=='string'||!etag)||
    (j.attempted!==undefined&&(j.attempted!==j.completed.length||j.attempted>=steps.length))||
    new Set(steps.map(s => s.id)).size !== steps.length ||
    steps.some(s => !s.id || (s.kind === 'insert' ? s.body.id !== s.id :
      s.kind !== 'patch' || s.before?.id !== s.id || !s.before?.etag)))
    throw new MaintenanceError('A operação salva precisa de revisão. A agenda foi preservada.');
}

async function unchanged(step:Step86,event:Event86|null,api:MaintenanceApi,hashes?:Hashes){
  if(step.kind==='insert'){
    if(event)throw new MaintenanceError('Já existe outro compromisso com esse identificador. Confira a agenda.');
    return;
  }
  const closing=closing86(step);
  if(!writable(event,step)||event.etag!==step.before!.etag||
    closing&&(!closing.stillOriginal(event)||!contains(event,{recurrence:step.before!.recurrence})))
    throw new MaintenanceError('A aula mudou depois da prévia. Confira a agenda antes de continuar.');
  return checkExceptions(step,api,false,hashes);
}

// Previewing a replacement queue must never adopt, discard or replay an earlier
// request, even if an interrupted write now appears to have succeeded.
export async function verifyProgress86(j:Journal86,api:MaintenanceApi):Promise<void>{
  validate(j);
  for(const [i,etag] of j.completed.entries()){
    const step=j.plan.steps[i],event=await api.read(step.id);
    if(!applied(event,step)||event.etag!==etag)
      throw new MaintenanceError('Uma aula já confirmada mudou no Google. Confira a agenda antes de continuar.');
    await checkExceptions(step,api,true,j.childHashes?.[i]);
  }
  if(j.attempted!==undefined){
    const step=j.plan.steps[j.attempted],event=await api.read(step.id);
    if(applied(event,step))throw new MaintenanceError('O Google já registrou outra alteração. Confira a aula antes de substituir a operação.');
    await unchanged(step,event,api,j.childHashes?.[j.attempted]);
  }
}

export async function execute86(j:Journal86, api:MaintenanceApi, save:(value:Journal86)=>Promise<void>, verifyOnly=false) {
  if(j.done) return;
  validate(j);
  const {steps}=j.plan;
  for(const [i,step] of steps.entries()) {
    const current = await api.read(step.id);
    const matches = applied(current,step);
    if(i < j.completed.length) {
      if(!matches || current?.etag !== j.completed[i])
        throw new MaintenanceError('Uma aula já confirmada mudou no Google. Confira a agenda antes de continuar.');
      await checkExceptions(step,api,true,j.childHashes?.[i]);
      continue;
    }
    if(j.attempted === i && matches) {
      await checkExceptions(step,api,true,j.childHashes?.[i]);
      j.completed.push(current!.etag);
      delete j.attempted;
      await save(j);
      continue;
    }
    if(verifyOnly)throw new MaintenanceError('A série anterior ainda não teve o encerramento confirmado.');
    const hashes=await unchanged(step,current,api,j.childHashes?.[i]);
    if(hashes)(j.childHashes??={})[i]=hashes;
    const first = i === 0 && j.attempted === undefined;
    j.attempted = i;
    await save(j);
    const closing=closing86(step);
    let error:unknown;
    try {
      if(step.kind === 'insert') await api.insert(step.body);
      else await api.patch(step.id,closing?.body||step.body,step.before!.etag);
    } catch(e) {
      // A timeout can occur after Google committed. Verify independently.
      error = e;
    }
    let confirmed=await api.read(step.id);
    // Retry exactly once, only for an explicit provider refusal of the rule.
    // Never try another format on timeout, ETag conflict or unknown response.
    if(!applied(confirmed,step)&&closing&&error instanceof InvalidCalendarChange86&&error.canReformat){
      await unchanged(step,confirmed,api,hashes);
      error=undefined;
      try{await api.patch(step.id,closing.alternative,step.before!.etag);}
      catch(e){error=e;}
      confirmed=await api.read(step.id);
    }
    if(!applied(confirmed,step)){
      if(first && refused(error) && (!confirmed||!contains(confirmed,step.body)))
        throw new Refused86((error instanceof InvalidCalendarChange86 ? error.message :
          'O Google recusou a alteração inicial')+'. Confira a agenda e gere outra prévia.');
      if(error instanceof InvalidCalendarChange86)
        throw new MaintenanceError('Etapa '+(i+1)+' de '+steps.length+' • '+error.message+'. A operação está guardada.',502);
      if(error)throw error;
      throw new MaintenanceError('O Google ainda não confirmou a aula. Retome a sincronização.',502);
    }
    await checkExceptions(step,api,true,hashes);
    j.completed.push(confirmed.etag);
    delete j.attempted;
    await save(j);
  }
}
