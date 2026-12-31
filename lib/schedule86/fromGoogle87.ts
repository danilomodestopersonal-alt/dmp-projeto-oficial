import type {Student} from '@/types/models';
import {currentPause,saoPauloDate} from '@/lib/students/lifecycle';
import {maintenanceHash} from '@/lib/calendar/personal-maintenance';
import {anchor88} from './cadastros88';
import {calendarRoster} from '@/lib/calendar/roster';
import type {Plan86} from './plan';
import {days86,describe86,hourLater87,readSlots86,starts87,validSlots86} from './shared';

type Link=NonNullable<Plan86['links87']>[number];
type Event=Record<string,any>;
type Move={old:Link;next:Link;from:string};
const same=(a:string[],b:string[])=>maintenanceHash([...a].sort())===maintenanceHash([...b].sort());
const key=(l:Link)=>l.day+'-'+l.start;
const label=(l:Link)=>days86[l.day]+' '+l.start;
const weekdays=['','MO','TU','WE','TH','FR','SA','SU'];
const root=(id:string)=>id.replace(/_R\d{8}T\d{6}Z?$/,'');
const ended=(e:Event)=>e.status==='cancelled'||!!e.extendedProperties?.private?.dmpRetired86||
  e.recurrence?.some((x:string)=>/^RRULE:.*(;|:)(COUNT|UNTIL)=/.test(x));

export function mergeLinks87(previous:Link[],plan:Plan86):Link[]{
  const changed=new Set([...plan.steps,...plan.links87||[]].map(x=>x.id));
  const other=plan.command.kind==='all'?[]:previous.filter(l=>!changed.has(l.id));
  return [...other,...plan.links87||[]].filter(l=>l.ids.length&&!l.ids.includes(plan.manual863?.studentId||''))
    .sort((a,b)=>a.id.localeCompare(b.id));
}

// Do not infer a link from a name or from one instance of a series. A split
// from Calendar or the DMP must have a unique live descendant and the same
// fixed roster. An old, bounded parent is never a second candidate.
function inspect(old:Link,masters:Event[],known:Set<string>):Move|null|false{
  const possible=new Set([old.id]);
  let more=true;
  while(more){
    more=false;
    for(const e of masters){
      if(possible.has(e.id)||known.has(e.id))continue;
      const p=e.extendedProperties?.private;
      if(!p?.dmpFixed86){
        if(old.anchor88&&(root(e.id)===root(old.id)||possible.has(p?.dmpPrevious87))&&anchor88(e)===old.anchor88){
          possible.add(e.id);more=true;
        }
        continue;
      }
      if(root(e.id)===root(old.id)||possible.has(p.dmpPrevious87)||
         calendarRoster(p).rules.some(r=>r.op.startsWith('p86-')&&possible.has(r.eventId))){
        possible.add(e.id);more=true;
      }
    }
  }
  const open=masters.filter(e=>possible.has(e.id)&&!ended(e));
  if(open.length!==1)return false;
  const e=open[0],t=Date.parse(e.start?.dateTime),end=Date.parse(e.end?.dateTime);
  if(!Number.isFinite(t)||t%60000||!(end>t)||!/(Z|[+-]\d\d:\d\d)$/.test(e.start.dateTime)||
    e.start.timeZone&&e.start.timeZone!=='America/Sao_Paulo'||e.locked||e.organizer?.self!==true||
    e.eventType&&e.eventType!=='default'||e.attendees?.some((a:any)=>!a.self))return false;
  const local=new Date(t-10800000),day=local.getUTCDay()||7,start=local.toISOString().slice(11,16);
  const lines:string[]=e.recurrence||[],rr=lines.filter(x=>x.startsWith('RRULE:'));
  const parts=rr[0]?.slice(6).split(';').map(x=>x.split('='))||[],f=Object.fromEntries(parts);
  if(rr.length!==1||lines.some(x=>!/^RRULE:|^EXDATE[:;]/.test(x))||parts.length!==Object.keys(f).length||
    Object.keys(f).some(k=>!['FREQ','INTERVAL','BYDAY','WKST'].includes(k))||f.FREQ!=='WEEKLY'||
    f.INTERVAL&&f.INTERVAL!=='1'||f.BYDAY&&f.BYDAY!==weekdays[day])return false;
  // An imported series retains its own ID, title and roster signature. A
  // title match alone never imports an unrelated calendar event.
  if(old.anchor88&&anchor88(e)!==old.anchor88)return false;
  if(old.day===day&&old.start===start&&e.id===old.id)return null;
  if(old.anchor88)return starts87.includes(start)?{old,next:{...old,id:e.id,day,start},from:local.toISOString().slice(0,10)}:false;
  const privateFields=e.extendedProperties?.private;
  const rule=calendarRoster(privateFields).rules.at(-1);
  if(!starts87.includes(start)||!privateFields?.dmpFixed86||!rule?.op.startsWith('p86-')||!same(old.ids,rule.ids))return false;
  return {old,next:{...old,id:e.id,day,start},from:local.toISOString().slice(0,10)};
}

export function incoming87(links:Link[],events:Event[],students:Student[],manual?:string,today=saoPauloDate(),reserved?:(l:Link)=>boolean){
  const masters=events.filter(e=>e.id&&!e.recurringEventId&&!e.originalStartTime);
  const index=new Map(students.map(s=>[s.id,s])),known=new Set(links.map(l=>l.id));
  const issues:Link[]=[],moves:Move[]=[];
  for(const link of links){
    if(link.ids.includes(manual||''))continue;
    let change:ReturnType<typeof inspect>=false;
    try{change=inspect(link,masters,known);}catch{/* Invalid private metadata is not evidence of a move. */}
    if(change===false||change&&(reserved?.(change.old)||reserved?.(change.next)))issues.push(link);
    else if(change)moves.push(change);
  }
  // Conflicts are isolated. No partial group changes, duplicate series or
  // overwrites of an independently edited schedule. Allow true slot swaps.
  const blocked=new Set<string>();
  const byStudent=new Map<string,Move[]>();
  for(const move of moves)for(const id of move.old.ids){
    const list=byStudent.get(id)||[];list.push(move);byStudent.set(id,list);
  }
  const updates:Plan86['updates']=[];
  const invalid=(m:Move)=>blocked.has(m.old.id);
  let changed=true;
  while(changed){
    const before=blocked.size;
    updates.length=0;
    const targets=new Map(moves.filter(m=>!invalid(m)).map(m=>[m.old.id,m.next]));
    const slots=new Map<string,string>();
    for(const link of links){
      const dest=targets.get(link.id)||link;
      for(const tag of ['id:'+dest.id,'time:'+key(dest)]){
        const prior=slots.get(tag);
        if(prior){if(targets.has(prior))blocked.add(prior);if(targets.has(link.id))blocked.add(link.id);}
        slots.set(tag,link.id);
      }
    }
    for(const [id,list] of byStudent){
      const changes=list.filter(m=>!invalid(m));
      if(!changes.length)continue;
      const s=index.get(id),existing=s&&readSlots86(s);
      if(!s||s.status!=='ACTIVE'||currentPause(s)||s.lifecycle?.pending||!s.schedule86||!existing||
        maintenanceHash(existing)!==maintenanceHash(s.schedule86.slots)||
        changes.some(m=>!existing.some(v=>v.day===m.old.day&&v.start===m.old.start))){
        changes.forEach(m=>blocked.add(m.old.id));continue;
      }
      const next=existing.map(slot=>{
        const m=changes.find(x=>x.old.day===slot.day&&x.old.start===slot.start);
        return !m?slot:{day:m.next.day,start:m.next.start,end:hourLater87(m.next.start)};
      }).sort((a,b)=>a.day-b.day);
      if(!validSlots86(next)){changes.forEach(m=>blocked.add(m.old.id));continue;}
      if(maintenanceHash(next)!==maintenanceHash(existing)){
        const from=[s.schedule86.from,today,...changes.map(m=>m.from)].sort().at(-1)!;
        updates.push({id,...describe86(next),schedule86:{slots:next,from}});
      }
    }
    changed=before!==blocked.size;
  }
  issues.push(...moves.filter(invalid).map(m=>m.old));
  const accepted=moves.filter(m=>!invalid(m));
  const next=links.map(l=>accepted.find(m=>m.old.id===l.id)?.next||l);
  const warning=issues.length?'Confira no Google Agenda a série de '+label(issues[0])+
    (issues.length>1?' e mais '+(issues.length-1)+' horário(s)':'')+'. O DMP manteve os cadastros em dúvida.':'';
  return {updates,links:next,issues,accepted,warning};
}
