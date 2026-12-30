import {MaintenanceError,maintenanceHash,personalCalendarApi,type MaintenanceApi} from '@/lib/calendar/personal-maintenance';
import {closing86,InvalidCalendarChange86,scheduleRequest86} from './recovery';
import type {Step86} from './plan';

type EventFields = Record<string,any>;
export type GoogleApi862 = MaintenanceApi & {
  finish862:(current:EventFields,step:Step86)=>Promise<void>;
  instances862:(id:string,params:Record<string,string>)=>Promise<EventFields[]>;
};

// Only thrown before entering fetch(PUT). A response failure or timeout, even
// one that looks local, must never be mistaken for an unattempted operation.
export class BeforeWrite862 extends MaintenanceError {}

const events='https://www.googleapis.com/calendar/v3/calendars/primary/events/';
const validId=(id:string)=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,1024}$/.test(id);
const same=(a:unknown,b:unknown)=>maintenanceHash(a)===maintenanceHash(b);
const conflict=()=>new BeforeWrite862('A série de segunda às 9h mudou desde a conferência. A gravação foi bloqueada.');
const unsupported=()=>new MaintenanceError('A série de segunda às 9h tem dados que não podem ser preservados com segurança. A gravação foi bloqueada.');

// Events.update replaces the whole resource. Only omit server-owned fields.
// Reject special or unfamiliar resources rather than discarding their data.
const writable=new Set([
  'start','end','summary','status','description','location','sequence','transparency','visibility',
  'reminders','extendedProperties','source','colorId','eventLabelId','guestsCanInviteOthers',
  'guestsCanModify','guestsCanSeeOtherGuests','anyoneCanAddSelf'
]);
const metadata=new Set([
  'kind','etag','id','htmlLink','iCalUID','created','updated','creator','organizer','recurrence',
  'eventType','locked','privateCopy','attendeesOmitted','attendees','endTimeUnspecified'
]);

function prepare(current:EventFields,fresh:EventFields,step:Step86) {
  const prior=step.before;
  if(!prior||!fresh||!current||!validId(step.id)||fresh.id!==step.id||prior.id!==step.id||
    fresh.etag!==prior.etag||typeof fresh.etag!=='string'||!/^"[^"\r\n]+"$/.test(fresh.etag)||
    !same(current,fresh)||!same(prior.start,fresh.start)||!same(prior.end,fresh.end)||
    !same(prior.recurrence,fresh.recurrence)||!same(prior.extendedProperties||{},fresh.extendedProperties||{})||
    (prior.summary||'')!==(fresh.summary||''))throw conflict();
  if((fresh.kind&&fresh.kind!=='calendar#event')||fresh.eventType!=='default'||fresh.organizer?.self!==true||
    fresh.locked||fresh.privateCopy||fresh.attendeesOmitted||fresh.endTimeUnspecified||
    !['tentative','confirmed'].includes(fresh.status)||
    (fresh.attendees!==undefined&&(!Array.isArray(fresh.attendees)||fresh.attendees.length))||
    Object.keys(fresh).some(k=>!metadata.has(k)&&!writable.has(k)))throw unsupported();

  // This one-off operation is limited to the first rejected weekly series.
  // End at 23:59:59 on Sunday in São Paulo. COUNT or a replacement RRULE
  // would unnecessarily rewrite the original week start, interval and day.
  const closing=closing86(step);
  if(!closing||!closing.stillOriginal(fresh)||Object.keys(step.body).length!==1||
    Date.parse(fresh.start.dateTime)!==Date.parse('2026-10-19T09:00:00-03:00')||
    Date.parse(fresh.end.dateTime)!==Date.parse('2026-10-19T10:00:00-03:00')||
    step.body.recurrence[0]!==fresh.recurrence[0]+';UNTIL=20270104T115959Z')throw unsupported();
  const recurrence=[fresh.recurrence[0]+';UNTIL=20270104T025959Z'];
  if(!closing.equivalent({...fresh,recurrence}))throw unsupported();
  const payload=Object.fromEntries(Object.entries(fresh).filter(([k])=>writable.has(k)));
  return {...payload,recurrence};
}

const reasons=new Set(['invalid','badRequest','invalidParameter','invalidValue','invalidArgument','required',
  'timeRangeEmpty','invalidTimeRange','invalidTimeZone','invalidRecurrence','invalidEventType',
  'forbiddenForNonOrganizer','conditionNotMet','invalidOrganizer','invalidAttendee','invalidSequence',
  'authError','forbidden','notFound','deleted','quotaExceeded','rateLimitExceeded','userRateLimitExceeded']);
const locations=new Set(['recurrence','recurrence[0]','start','start.dateTime','start.timeZone','end','end.dateTime',
  'end.timeZone','status','sequence','summary','eventType','timeZone','eventId','organizer','attendees','colorId',
  'eventLabelId','reminders','extendedProperties','sendUpdates','supportsAttachments','conferenceDataVersion',
  'eventLabelVersion','If-Match','body','resource']);
function allowed(value:unknown,known:Set<string>){
  return typeof value==='string'&&known.has(value)?value:'não informado';
}
// A generic badRequest sometimes has no field but mentions one in the
// provider's text. A hint is not a confirmed diagnosis; discard all text.
const hints:[RegExp,string][]=[
  [/recurr|rrule|exdate|\buntil\b|repetiç/i,'regra de repetição'],
  [/time\s?zone|fuso horário/i,'fuso horário'],
  [/\bsequence\b|sequência/i,'sequência'],
  [/\bstatus\b|tentative/i,'status da série'],
  [/attendee|organizer|convidad|organizador/i,'organizador ou convidados'],
  [/\bstart\b|\bend\b|dateTime|time range|início|término/i,'início ou término'],
  [/extendedProperties|properties|propriedade/i,'propriedades da série'],
  [/invalid event|evento inválido/i,'dados do evento']
];
async function failure(r:Response) {
  if(r.status===412)return new MaintenanceError('A série foi alterada no Google durante a conferência (HTTP 412). A versão mais recente foi preservada.');
  const detail=await r.json().catch(()=>null);
  const issue=detail?.error?.errors?.[0];
  // Never relay an arbitrary value or message from Google. These fixed
  // labels are safe to retain with the journal even for unknown responses.
  const field=allowed(issue?.location,locations);
  const message=issue?.message??detail?.error?.message;
  const hint=field==='não informado'&&typeof message==='string'?hints.find(([re])=>re.test(message))?.[1]:undefined;
  const diagnostic='PUT • motivo '+allowed(issue?.reason,reasons)+' • campo '+field+(hint?' • indicação de '+hint:'');
  if(r.status===400)return new InvalidCalendarChange86(diagnostic,false);
  return new MaintenanceError('O Google não confirmou o encerramento (HTTP '+r.status+') • '+diagnostic,502);
}

export function googleApi862(token:string):GoogleApi862 {
  const api=personalCalendarApi(token,scheduleRequest86);
  return {...api,
    async instances862(id,params){
      if(!validId(id))throw unsupported();
      const {originalStart,originalTime,timeMin,timeMax,showDeleted,timeZone,...other}=params;
      const original=originalStart||originalTime;
      if(Object.keys(other).length||originalStart&&originalTime&&originalStart!==originalTime||
        (original?!!(timeMin||timeMax):!(timeMin&&timeMax&&Date.parse(timeMin)<Date.parse(timeMax)))||
        original&&!Number.isFinite(Date.parse(original))||
        showDeleted!==undefined&&!['true','false'].includes(showDeleted))throw unsupported();
      const query:Record<string,string>=original?{originalStart:original}:{timeMin,timeMax};
      if(showDeleted!==undefined)query.showDeleted=showDeleted;
      if(timeZone)query.timeZone=timeZone;
      return api.list(query,'/'+encodeURIComponent(id)+'/instances');
    },
    async finish862(current,step){
      if(!validId(step.id)||step.id!==current?.id||step.kind!=='patch')throw conflict();
      // Read again with no partial fields and no guest truncation, after the
      // journal reservation. If-Match protects the interval after this GET.
      let fresh:EventFields,body:string;
      try{
        fresh=await api.read(step.id);
      }catch{
        throw new BeforeWrite862('Não foi possível reler a série no Google. A gravação foi bloqueada.',502);
      }
      try{
        body=JSON.stringify(prepare(current,fresh,step));
      }catch(e){
        if(e instanceof BeforeWrite862)throw e;
        throw new BeforeWrite862(unsupported().message);
      }
      const url=events+encodeURIComponent(step.id)+'?sendUpdates=none&supportsAttachments=true&conferenceDataVersion=1'+
        (fresh.eventLabelId?'&eventLabelVersion=1':'');
      let response:Response;
      try {
        response=await fetch(url,{
          method:'PUT',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000),
          headers:{authorization:'Bearer '+token,'Content-Type':'application/json','If-Match':fresh.etag},
          body
        });
      }catch{
        throw new MaintenanceError('Resultado incerto ao encerrar a série no Google. Confira a série antes de repetir a operação.',502);
      }
      if(!response.ok)throw await failure(response);
      // The caller verifies the series and its exceptions by independent GETs.
      await response.body?.cancel().catch(()=>{});
    }
  };
}
