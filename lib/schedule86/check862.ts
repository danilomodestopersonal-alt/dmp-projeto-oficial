import {MaintenanceError,maintenanceHash,type MaintenanceApi} from '@/lib/calendar/personal-maintenance';
import {closing86} from './recovery';
import type {Journal86} from './execute';
import type {GoogleApi862} from './google862';

type Event=Record<string,any>;
export type Check862={state:'open'|'closed';label:string;from:string;digest:string;protectedHash:string};
const zone='America/Sao_Paulo', hour=3600000, week=7*24*hour;
const first=Date.parse('2026-10-19T09:00:00-03:00'), kept=first+8*week, boundary=first+11*week;
const fail=(reason:string):never=>{throw new MaintenanceError(reason+' Não repita a gravação.');};
const time=(v:any)=>Date.parse(v?.dateTime);
const same=(a:any,b:any)=>maintenanceHash(a)===maintenanceHash(b);
export function needsCheck862(j:Journal86){
  const s=j.plan.steps[4];
  return !j.done&&!j.plan.gridVersion&&j.plan.command.kind==='all'&&j.plan.command.from==='2027-01-04'&&
    j.attempted===4&&j.completed.length===4&&j.plan.steps.length===38&&s?.kind==='patch'&&
    time(s.before?.start)===first&&time(s.before?.end)===first+hour&&s.exceptions?.length===10;
}
export function google862(api:MaintenanceApi):GoogleApi862{
  if(typeof (api as GoogleApi862).instances862!=='function'||typeof (api as GoogleApi862).finish862!=='function')
    return fail('A conferência individual do Google está indisponível.');
  return api as GoogleApi862;
}

// Fields independent of Google's revision/timestamp formatting. Keep the old
// master and its full history. Never accept a deletion or a different series.
export function protected862(e:Event){
  return maintenanceHash({id:e.id,status:e.status,summary:e.summary||'',start:time(e.start),end:time(e.end),
    startZone:e.start?.timeZone,endZone:e.end?.timeZone,properties:e.extendedProperties||{},
    description:e.description||'',location:e.location||'',reminders:e.reminders,transparency:e.transparency||'opaque',
    visibility:e.visibility||'default',colorId:e.colorId,organizer:e.organizer?.email,iCalUID:e.iCalUID});
}
export async function checkSeries862(j:Journal86,api:MaintenanceApi):Promise<Check862>{
  if(!needsCheck862(j)||maintenanceHash(j.plan)!==j.digest)return fail('A conferência divergiu da operação original.');
  const step=j.plan.steps[4], prior=step.before!, bounds=closing86(step);
  if(!bounds||!bounds.body.recurrence[0].includes(';COUNT=11;')||Object.keys(step.body).length!==1)
    return fail('O limite da série antiga mudou.');
  const source=google862(api);
  const event=await source.read(step.id);
  if(!event||event.id!==step.id||!event.etag||event.status!=='tentative'||event.recurringEventId||
      !bounds.stillOriginal(event)||!event.organizer?.self||event.locked||event.attendees?.length||
      (event.eventType&&event.eventType!=='default')||event.summary!==prior.summary||
      !same(event.extendedProperties||{},prior.extendedProperties||{}))
    return fail('A série original de segunda às 9h foi removida ou mudou.');
  const closed=bounds.equivalent(event);
  if(!closed&&(event.etag!==prior.etag||!same(event.recurrence,prior.recurrence)))
    return fail('O término da série de segunda às 9h não corresponde à data aprovada.');
  const records=await api.list({singleEvents:'false',showDeleted:'true'});
  const parents=records.filter(e=>e.id===step.id);
  if(parents.length!==1||parents[0].etag!==event.etag||!same(parents[0].recurrence,event.recurrence))
    return fail('A lista do Google e a série ainda não estão na mesma versão.');
  const children=records.filter(e=>e.recurringEventId===step.id);
  const expected=step.exceptions!;
  const removed=new Set(Array.from({length:11},(_,i)=>first+i*week).filter(t=>t!==kept));
  const byId=new Map(expected.map(x=>[x.id,x]));
  if(byId.size!==10||children.length!==10||new Set(children.map(c=>c.id)).size!==10)
    return fail('O Google não confirmou os dez cancelamentos anteriores.');
  for(const c of children){
    const old=byId.get(c.id),original=time(c.originalStartTime);
    if(!old||old.status!=='cancelled'||c.status!=='cancelled'||old.original!==original||
      !removed.delete(original)||(!closed&&(c.etag||'')!==old.etag))
      return fail('Uma das dez exceções da série antiga mudou.');
  }
  // Compare the materialized calendar as well as the recurrence rule. Always
  // use a bounded time range. A missing series is not proof of a successful cut.
  const from=new Date(first).toISOString(),until=new Date(boundary).toISOString();
  const range={timeMin:from,timeMax:new Date(boundary+52*week).toISOString(),showDeleted:'false',timeZone:zone};
  const visible=(await source.instances862(step.id,range)).filter(e=>e.status!=='cancelled');
  const correct=(e:Event,t:number)=>e.recurringEventId===step.id&&time(e.originalStartTime)===t&&
    time(e.start)===t&&time(e.end)===t+hour;
  const history=visible.filter(e=>time(e.start)<boundary),future=visible.filter(e=>time(e.start)>=boundary);
  if(visible.length!==history.length+future.length||history.length!==1||!correct(history[0],kept))
    return fail('A aula de 14/12/2026 ou o histórico da série não confere.');
  if(closed?future.length!==0:future.length!==52||future.some(e=>!correct(e,time(e.start))||
    (time(e.start)-boundary)%week!==0)||new Set(future.map(e=>time(e.start))).size!==52)
    return fail('As próximas segundas às 9h não conferem com a repetição da série.');
  // Catch a duplicate, including a new child master split from the old one.
  const window=await api.list({singleEvents:'true',showDeleted:'false',timeMin:until,
    timeMax:new Date(boundary+4*week).toISOString(),timeZone:zone});
  const sameHour=window.filter(e=>e.status!=='cancelled'&&(time(e.start)-boundary)%week===0);
  if(sameHour.length!==(closed?0:4)||sameHour.some(e=>e.recurringEventId!==step.id)||
    new Set(sameHour.map(e=>time(e.start))).size!==sameHour.length)
    return fail('Há divergência nos horários das 9h de janeiro. Confira se surgiu outra série.');
  const protectedHash=protected862(event);
  return {state:closed?'closed':'open',from:j.plan.command.from,label:event.summary,protectedHash,
    digest:maintenanceHash(['P86.2',j.operationId,j.digest,j.completed,step.id,event.etag,protectedHash,closed])};
}
