import {MaintenanceError} from '@/lib/calendar/personal-maintenance';
import type {Step86} from './plan';

type Wire = Record<string,any>;
const week=7*86400000, zone='America/Sao_Paulo';
const dayNames=['SU','MO','TU','WE','TH','FR','SA'];
const stamp=(ms:number)=>new Date(ms).toISOString().replace(/[-:]/g,'').replace('.000Z','Z');
const parse=(s:string)=>{
  if(!/^\d{8}T\d{6}Z$/.test(s))return NaN;
  const t=Date.parse(s.slice(0,4)+'-'+s.slice(4,6)+'-'+s.slice(6,8)+'T'+s.slice(9,11)+':'+s.slice(11,13)+':'+s.slice(13,15)+'Z');
  return Number.isFinite(t)&&stamp(t)===s?t:NaN;
};
// Only recognize a single, simple weekly rule. Do not broaden the accepted
// semantics for holidays, multi-day series, EXDATEs or other calendar tools.
function rule(input:unknown,day:string):Record<string,string>|undefined {
  if(!Array.isArray(input)||input.length!==1||typeof input[0]!=='string'||!input[0].startsWith('RRULE:'))return;
  const terms=input[0].slice(6).split(';').map((pair:string)=>pair.split('='));
  const values=Object.fromEntries(terms);
  if(terms.length!==Object.keys(values).length||terms.some((p:string[])=>p.length!==2||!p[1]||
     !['FREQ','INTERVAL','WKST','BYDAY','COUNT','UNTIL'].includes(p[0])))return;
  if(values.FREQ!=='WEEKLY'||(values.INTERVAL||'1')!=='1'||(values.BYDAY||day)!==day||
    (values.WKST&&!dayNames.includes(values.WKST))||values.COUNT&&values.UNTIL)return;
  return values;
}

export function closing86(step:Step86){
  const old=step.before;
  if(step.kind!=='patch'||!old||!step.body.recurrence||step.body.start||step.body.end||old.start?.date||old.end?.date||
     old.start?.timeZone!==zone||old.end?.timeZone!==zone)return;
  const a=Date.parse(old.start.dateTime),b=Date.parse(old.end.dateTime);
  if(!Number.isFinite(a)||!Number.isFinite(b)||a<Date.UTC(2020,0,1)||a>=b||b-a>=86400000||a%60000||b%60000)return;
  const day=dayNames[new Date(a-3*3600000).getUTCDay()];
  const before=rule(old.recurrence,day),after=rule(step.body.recurrence,day);
  if(!before||before.UNTIL||before.COUNT||!after?.UNTIL)return;
  const max=parse(after.UNTIL);
  if(!Number.isFinite(max)||max<a)return;
  const count=Math.floor((max-a)/week)+1;
  if(count<1||count>10000)return;
  const last=a+(count-1)*week;
  // Materialize only the approved bound. COUNT counts original slots, even
  // those skipped by individual cancellations. Never count visible children.
  const make=(bound:string)=>({...step.body,start:{dateTime:old.start.dateTime,timeZone:zone},
    end:{dateTime:old.end.dateTime,timeZone:zone},recurrence:['RRULE:FREQ=WEEKLY;'+bound+';BYDAY='+day]});
  const sameTime=(v:Wire,t:number)=>v?.timeZone===zone&&!v.date&&Date.parse(v.dateTime)===t;
  const stillOriginal=(event:Wire)=>sameTime(event.start,a)&&sameTime(event.end,b);
  function equivalent(event:Wire){
    const r=rule(event.recurrence,day);
    if(!r||!stillOriginal(event))return false;
    if(r.COUNT)return r.COUNT===String(count);
    if(!r.UNTIL)return false;
    const through=parse(r.UNTIL);
    return through>=last&&through<last+week;
  }
  return {body:make('COUNT='+count),alternative:make('UNTIL='+stamp(last)),equivalent,stillOriginal};
}

// Only expose fixed categories. Never relay provider messages, event contents,
// participant IDs, calendar IDs, headers or tokens to the browser or server log.
export class InvalidCalendarChange86 extends MaintenanceError {
  constructor(public category:string,public canReformat:boolean){
    super('Google Agenda recusou a alteração (HTTP 400) • '+category,502);
  }
}
export async function scheduleRequest86(input:Parameters<typeof fetch>[0],init?:Parameters<typeof fetch>[1]){
  const r=await fetch(input,init);
  if(r.status!==400||init?.method!=='PATCH')return r;
  const detail=await r.json().catch(()=>null);
  const issue=detail?.error?.errors?.[0];
  const reason=String(issue?.reason||'');
  const text=String(issue?.location||'')+' '+String(issue?.message||detail?.error?.message||'');
  const category=/timeZone|time zone/i.test(text)?'fuso horário':
    /recurrence|recurring|rrule|until/i.test(text)?'regra de repetição':
    /time range|start\b|end\b|dateTime/i.test(text)?'datas de início e término':
    /organizer|attendee|participant/i.test(text)?'organizador ou convidados':
    /extendedProperties|property|properties/i.test(text)?'propriedades da aula':
    /sequence|version/i.test(text)?'versão da aula':'pedido inválido';
  throw new InvalidCalendarChange86(category,['badRequest','invalid','invalidParameter','invalidValue'].includes(reason)&&
    (category==='regra de repetição'||category==='pedido inválido'));
}
