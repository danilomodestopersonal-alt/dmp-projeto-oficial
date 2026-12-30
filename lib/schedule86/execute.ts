import {maintenanceHash, MaintenanceError, type MaintenanceApi} from '@/lib/calendar/personal-maintenance';
import {TimeChangeError} from '@/lib/calendar/time-change';
import type {Student} from '@/types/models';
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
    !event.locked && !event.start?.date && event.organizer?.self === true &&
    (!event.eventType || event.eventType === 'default') &&
    !(event.attendees || []).some((a:any) => !a.self));
}

async function checkExceptions(step:Step86, api:MaintenanceApi, after=false) {
  if(step.kind !== 'patch' || !step.exceptions && !step.body.recurrence) return;
  const children = (await api.list({singleEvents:'false',showDeleted:'true'}))
    .filter(e => e.recurringEventId === step.id);
  const expected = new Map((step.exceptions || []).map(e => [e.id,e]));
  const active = new Set(children.map(e=>e.id));
  const end = after && step.body.recurrence?.find((r:string) => r.startsWith('RRULE:'))
    ?.match(/;UNTIL=(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z(?:;|$)/);
  const until = end ? Date.parse(end[1]+'-'+end[2]+'-'+end[3]+'T'+end[4]+':'+end[5]+':'+end[6]+'Z') : Infinity;
  // Google may prune cancellation tombstones beyond a newly shortened rule.
  // A missing live occurrence or any exception inside the rule is a conflict.
  if([...expected.values()].some(e => !active.has(e.id) &&
    !(e.status === 'cancelled' && typeof e.original === 'number' && e.original > until)) ||
    children.some(e => {
      const prior = expected.get(e.id);
      return !prior || (!e.etag && e.status !== 'cancelled') ||
        prior.etag !== (e.etag || '') || (prior.status === 'cancelled') !== (e.status === 'cancelled');
    }))
    throw new MaintenanceError('Uma exceção da série mudou. Confira os horários antes de continuar.');
}

export async function execute86(j:Journal86, api:MaintenanceApi, save:(value:Journal86)=>Promise<void>) {
  if(j.done) return;
  const {steps} = j.plan;
  if(maintenanceHash(j.plan) !== j.digest || j.completed.length > steps.length ||
    new Set(steps.map(s => s.id)).size !== steps.length ||
    steps.some(s => !s.id || (s.kind === 'insert' ? s.body.id !== s.id :
      s.kind !== 'patch' || s.before?.id !== s.id || !s.before?.etag)))
    throw new MaintenanceError('A operação salva precisa de revisão. A agenda foi preservada.');

  for(const [i,step] of steps.entries()) {
    const current = await api.read(step.id);
    const matches = writable(current,step) && contains(current,step.body);
    if(i < j.completed.length) {
      if(!matches || current?.etag !== j.completed[i])
        throw new MaintenanceError('Uma aula já confirmada mudou no Google. Confira a agenda antes de continuar.');
      await checkExceptions(step,api,true);
      continue;
    }
    // A response or database checkpoint may have been lost after a successful
    // write. Adopt only the exact mutation that this journal attempted.
    if(j.attempted === i && matches) {
      await checkExceptions(step,api,true);
      j.completed.push(current!.etag);
      delete j.attempted;
      await save(j);
      continue;
    }
    if(step.kind === 'insert') {
      if(current) throw new MaintenanceError('Já existe outro compromisso com esse identificador. Confira a agenda.');
    } else {
      if(!writable(current,step) || current.etag !== step.before!.etag)
        throw new MaintenanceError('A aula mudou depois da prévia. Confira a agenda antes de continuar.');
      await checkExceptions(step,api);
    }

    const first = i === 0 && j.attempted === undefined;
    j.attempted = i;
    await save(j);
    let error:unknown;
    try {
      if(step.kind === 'insert') await api.insert(step.body);
      else await api.patch(step.id,step.body,step.before!.etag);
    } catch(e) {
      // A timeout can occur after Google committed. Verify independently.
      error = e;
    }
    const confirmed = await api.read(step.id);
    if(!writable(confirmed,step) || !contains(confirmed,step.body)) {
      if(first && refused(error) && (!confirmed || !contains(confirmed,step.body)))
        throw new Refused86('O Google recusou a alteração inicial. Confira a agenda e gere outra prévia.');
      if(error) throw error;
      throw new MaintenanceError('O Google ainda não confirmou a aula. Retome a sincronização.',502);
    }
    await checkExceptions(step,api,true);
    j.completed.push(confirmed.etag);
    delete j.attempted;
    await save(j);
  }
}
