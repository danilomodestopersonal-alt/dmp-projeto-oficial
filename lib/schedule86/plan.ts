import type {Manual863} from './manual863';
import {retired89} from "@/lib/calendar/retired89";
import type {Student} from '@/types/models';
import {saoPauloDate,validDate,currentPause} from '@/lib/students/lifecycle';
import {maintenanceHash,MaintenanceError,type MaintenanceApi} from '@/lib/calendar/personal-maintenance';
import {calendarRoster,rosterApplies87,rosterIds,RULE_PREFIX,type RosterEdit} from '@/lib/calendar/roster';
import {kidsCalendarRequest,matchCalendarEvents,normalizeName} from '@/lib/widget/home-source';
import {readSlots86,describe86,days86,hourLater87,validSlots86,type Slot86,type Command86,type Preview86} from './shared';
type Event86=Record<string,any>;
export type Step86={kind:'patch'|'insert';id:string;before?:Event86;body:Event86;exceptions?:{id:string;etag:string;status?:string;original?:number}[]};
export type Plan86={
  command:Command86;revision:string; feeRef90?:string;
  // Server-only identity of each resulting series, including untouched groups
  // in scope. Never merge Google changes on a title or a person's name.
  links87?:{id:string;day:number;start:string;ids:string[];anchor88?:string}[];
  manual863?:Manual863;
  series862?:import('./check862').Check862;
  gridVersion?:1; replaced?:{id:string;digest:string;progress:string};
  updates:{id:string;weeklyFrequency:string;trainingSchedule:string;schedule86:{from:string;slots:Slot86[]}}[];
  steps:Step86[];view:Omit<Preview86,'digest'>;
};
export function publicPlan86(plan:Plan86):Preview86{return {...plan.view,digest:maintenanceHash(plan)}}
export function revision86(students:Student[]):string{
  return maintenanceHash(students.map(s=>({id:s.id,name:s.name,status:s.status,lifecycle:s.lifecycle,schedule86:s.schedule86,
    trainingSchedule:s.trainingSchedule,weeklyFrequency:s.weeklyFrequency})).sort((a,b)=>a.id.localeCompare(b.id)));
}
function fail(msg:string):never{throw new MaintenanceError(msg)}
export function command86(input:any,today=saoPauloDate()):Command86{
  if(!input||!validDate(input.from)||input.from<today)throw new MaintenanceError('Escolha uma data de início de hoje em diante.',400);
  const from=input.from;
  if(input.kind==='all')return {kind:'all',from};
  if(input.kind!=='student'||typeof input.studentId!=='string'||!input.studentId.trim()||input.studentId.length>256||
     !Array.isArray(input.slots)||input.slots.length>7)
    throw new MaintenanceError('Confira o aluno e os horários de início.',400);
  const slots=input.slots.map((s:Slot86)=>({day:s?.day,start:s?.start,end:s?.end===undefined?hourLater87(s?.start):s.end}));
  if(!validSlots86(slots))throw new MaintenanceError('Confira os dias sem repetição e os horários de início.',400);
  return {kind:'student',studentId:input.studentId,from,slots:slots.sort((a,b)=>a.day-b.day)};
}

const zone='America/Sao_Paulo', dayMs=86400000, wk=7*dayMs;
const dayCodes=['','MO','TU','WE','TH','FR','SA','SU'];
const at=(d:string,t:string)=>d+'T'+t+':00-03:00';
const dateAt=(n:number)=>new Date(n-3*3600000).toISOString().slice(0,10);
const timeAt=(n:number)=>new Date(n-3*3600000).toISOString().slice(11,16);
const weekday=(date:string)=>new Date(date+'T12:00:00Z').getUTCDay()||7;
const dateName=(date:string)=>date.split('-').reverse().join('/');
const keyOf=(day:number,start:string)=>day+'-'+start;
const nextStart=(from:string,day:number,start:string,now:number)=>{
  const first=Date.parse(at(from,start))+(day+7-weekday(from))%7*dayMs;
  return first<=now?first+wk:first;
};
const utcStamp=(ms:number)=>new Date(ms).toISOString().replace(/[-:]/g,'').replace('.000Z','Z');
const parseStamp=(x:string)=>Date.parse(x.replace(/^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z$/,'$1-$2-$3T$4:$5:$6Z'));
const same=(a:string[],b:string[])=>a.length===b.length&&a.every(id=>b.includes(id));
type Group86={
  day:number;start:string;end:string;ids:string[];boundary:number;
  parent:Event86;exceptions:Event86[];excluded:number[];rules:RosterEdit[];
};
type Target86=Slot86 & {ids:string[];boundary:number};
const order=(a:{day:number;start:string},b:{day:number;start:string})=>a.day-b.day||a.start.localeCompare(b.start);
const label=(s:{day:number;start:string})=>days86[s.day]+' '+s.start;
function weekly(e:Event86,from:string,now:number){
  const t=Date.parse(e.start.dateTime),u=Date.parse(e.end?.dateTime),day=weekday(dateAt(t)),start=timeAt(t);
  const boundary=nextStart(from,day,start,now);
  const entries:string[]=e.recurrence||[],rules=entries.filter(r=>r.startsWith('RRULE:'));
  const pairs=rules[0]?.slice(6).split(';').map(p=>p.split('='))||[],fields=Object.fromEntries(pairs);
  const excluded=entries.filter(r=>r.startsWith('EXDATE:')).flatMap(v=>v.slice(7).split(',')).map(parseStamp);
  const ends=fields.UNTIL?parseStamp(fields.UNTIL):fields.COUNT&&fields.FREQ==='WEEKLY'&&(!fields.BYDAY||fields.BYDAY===dayCodes[day])?
    t+(Number(fields.COUNT)-1)*Number(fields.INTERVAL||1)*wk:Infinity;
  // A shortened series can still contain a future, explicitly moved lesson.
  // It must never be considered a second active weekly series on a retry.
  const retired=e.extendedProperties?.private?.dmpRetired86;
  if(retired&&Number.isFinite(ends)&&Number(retired)<=boundary)return null;
  if(ends<boundary||ends===boundary&&excluded.includes(boundary))return null;
  const bad=rules.length!==1||entries.some(v=>!v.startsWith('RRULE:')&&!v.startsWith('EXDATE:'))||
    Object.keys(fields).some(k=>!['FREQ','BYDAY','WKST','INTERVAL'].includes(k))||pairs.length!==Object.keys(fields).length||
    fields.FREQ!=='WEEKLY'||Number(fields.INTERVAL||1)!==1||fields.BYDAY&&fields.BYDAY!==dayCodes[day]||
    excluded.some(ms=>!Number.isFinite(ms)||(ms-t)%wk!==0)||e.start.timeZone&&e.start.timeZone!==zone||
    t%60000||u%60000||!Number.isFinite(u)||u<=t||dateAt(t)!==dateAt(u)||t>boundary;
  return {day,start,end:Number.isFinite(u)?timeAt(u):'',boundary,excluded,bad};
}
const seriesKey=(id:string)=>id.replace(/_R\d{8}T\d{6}Z?$/,'');
const isLive=(e:Event86)=>e.status!=='cancelled'&&!!e.start?.dateTime&&!e.start.date;
const stampOf=(e:Event86)=>Date.parse(e.originalStartTime?.dateTime);
const sortedExceptions=(v:Event86[])=>v.map(e=>({id:e.id as string,etag:(e.etag||'') as string,...(e.status==='cancelled'?{status:'cancelled',original:stampOf(e)}:{})})).sort((a,b)=>a.id.localeCompare(b.id));
const managed=(e:Event86)=>Boolean(e.extendedProperties?.private?.dmpFixed86);
function protect(e:Event86,slot:string){
  if(!e.id||!e.etag||e.locked||e.organizer?.self!==true||e.eventType&&e.eventType!=='default'||(e.attendees||[]).some((a:any)=>!a.self))
    fail(slot+' possui convidados, proteção ou outro organizador. Revise essa aula no Google antes de sincronizar.');
}
function beforeFields(e:Event86){
  return {id:e.id,etag:e.etag,recurrence:e.recurrence,extendedProperties:e.extendedProperties||{},start:e.start,end:e.end,summary:e.summary||''};
}
// End an empty roster without deleting the master. Keep every occurrence before
// the change and any future one-off class in the original series, under its ID.
function closeStep(g:Group86):Step86{
  const e=g.parent,t=Date.parse(e.start.dateTime);
  const keep=new Set(g.exceptions.filter(isLive).map(stampOf).filter(n=>n>=g.boundary));
  const last=Math.max(t,g.boundary-1000,...keep);
  if((last-g.boundary)/wk>520)fail('Há exceções muito distantes em '+label(g)+'. Confira a série.');
  const ex=new Set(g.excluded.filter(ms=>ms<=last));
  for(let ms=g.boundary;ms<=last;ms+=wk)if(!keep.has(ms))ex.add(ms);
  const base=e.recurrence.find((x:string)=>x.startsWith('RRULE:'));
  const recurrence=[base+';UNTIL='+utcStamp(last),...(ex.size?['EXDATE:'+Array.from(ex).sort((a,b)=>a-b).map(utcStamp).join(',')]:[])];
  const body:Event86={recurrence};
  if(last>=g.boundary)body.extendedProperties={private:{...e.extendedProperties?.private,dmpRetired86:String(g.boundary)}};
  return {kind:'patch',id:e.id,before:beforeFields(e),body,exceptions:sortedExceptions(g.exceptions)};
}

function privateRule(parent:Event86,slot:Target86,before:string[],rules:RosterEdit[],skip86:number[],absent86:[number,string][]){
  const ids=slot.ids, from=at(dateAt(slot.boundary),slot.start);
  const suffix=maintenanceHash([parent.id,from,ids,parent.etag,skip86,absent86]).slice(0,20);
  const edit:RosterEdit={op:'p86-'+suffix,at:Math.max(1,...rules.map(r=>r.at+1)),from,scope:'following',
    eventId:parent.id,ids,add:ids.filter(id=>!before.includes(id)),remove:before.filter(id=>!ids.includes(id)),
    ...(skip86.length?{skip86}:{}),...(absent86.length?{absent86}:{})};
  const value=JSON.stringify(edit), prior=parent.extendedProperties?.private||{};
  const properties={...prior,dmpFixed86:'1',[RULE_PREFIX+suffix]:value};
  if(ids.length>80||Buffer.byteLength(value)>1024||Buffer.byteLength(JSON.stringify(properties))>28000)
    fail(label(slot)+' tem muitas exceções ou edições para alterar com segurança. Revise a série.');
  return {private:properties};
}

export async function buildPlan86(input:Command86,students:Student[],api:MaintenanceApi,now=new Date().toISOString(),config?:{initial?:Map<string,Slot86[]>;manual?:Manual863;known88?:Plan86['links87']}):Promise<Plan86>{
  const command=command86(input,saoPauloDate(new Date(now))),{from}=command, clock=Date.parse(now);
  const index=new Map(students.map(s=>[s.id,s])), all=command.kind==='all';
  if(index.size!==students.length)fail('Há cadastros com o mesmo identificador. Confira os alunos.');
  if(students.some(s=>s.lifecycle?.pending))fail('Conclua a mudança de situação pendente antes de sincronizar.');
  const manual=config?.manual;
  const candidates=students.filter(s=>s.id!==manual?.studentId&&s.status==='ACTIVE'&&!currentPause(s)&&(all||s.id===command.studentId))
    .sort((a,b)=>a.id.localeCompare(b.id));
  if(!candidates.length)fail('Escolha um aluno ativo para sincronizar.');
  const warnings=new Set<string>(), exceptions=new Set<string>();
  const desired=new Map<string,Target86>(), scope=new Map<string,Slot86[]>(), groups=new Map<string,Group86>();
  const absent=new Map<string,Set<string>>();
  const omit=(day:string,ids:string[])=>{
    const list=absent.get(day)||new Set<string>();
    ids.forEach(id=>list.add(id));absent.set(day,list);
  };
  const names=(ids:string[])=>ids.map(id=>index.get(id)!.name).sort((a,b)=>a.localeCompare(b,'pt-BR'));
  for(const s of candidates){
    const slots=(all?(config?.initial?.get(s.id)||readSlots86(s)):command.slots)?.map(slot=>({...slot}));
    if(!slots)fail('Confira os horários de '+s.name+' no cadastro. O texto atual não define uma semana completa.');
    if(s.schedule86?.from&&s.schedule86.from>from)fail(s.name+' já tem uma grade a partir de '+dateName(s.schedule86.from)+'. Confira o início.');
    if(!slots.length&&all&&!s.schedule86){warnings.add(s.name+' permanece sem horário fixo.');continue;}
    scope.set(s.id,slots);
    for(const slot of slots){
      const key=keyOf(slot.day,slot.start);
      const target=desired.get(key)||{...slot,ids:[],boundary:nextStart(from,slot.day,slot.start,clock)};
      // Existing registrations may disagree about the end of a shared class.
      // One start yields one group. Prefer the Google duration when available.
      if(target.end!==slot.end)target.end=hourLater87(slot.start)||target.end;
      target.ids.push(s.id);desired.set(key,target);
    }
  }
  if(!scope.size)fail('Nenhum horário fixo encontrado. Cadastre os dias e horários do aluno.');
  for(const s of students)for(const session of s.sessions||[]){
    if(session.source==='ABSENCE'&&validDate(session.date)&&session.date>=from)omit(session.date,[s.id]);
  }

  // Read the series AND detached/cancelled occurrences. A title on its own
  // never authorizes the conversion of a private Google appointment.
  const events:Event86[]=(await api.list({singleEvents:'false',showDeleted:'true'})).slice().sort((a,b)=>a.id.localeCompare(b.id));
  const children=new Map<string,Event86[]>(), single:Event86[]=[];
  const known=new Set(students.flatMap(s=>normalizeName(s.name).split(' ')));
  const history=new Map<string,Set<string>>();
  for(const s of students)for(const session of s.sessions||[]){
    const ref=session.calendarEvent?.id;
    if(!ref)continue;
    const key=seriesKey(ref.replace(/_\d{8}T\d{6}Z$/,''));
    const linked=history.get(key)||new Set<string>();linked.add(s.id);history.set(key,linked);
  }
  for(const e of events){
    if(e.recurringEventId){
      const list=children.get(e.recurringEventId)||[];list.push(e);children.set(e.recurringEventId,list);
    }else if(isLive(e)&&!e.recurrence?.length&&Date.parse(e.start.dateTime)>clock&&dateAt(Date.parse(e.start.dateTime))>=from)single.push(e);
  }
  for(const e of events){
    if(!isLive(e)||e.recurringEventId||!e.recurrence?.length)continue;
    if(await retired89(e))continue;
    const wh=weekly(e,from,clock);if(!wh)continue;
    const {day,start,end,boundary,excluded}=wh,key=keyOf(day,start);
    // A manual series can overlap a fixed block temporarily. Do not even
    // project the two protected masters as roster/recurrence edit candidates.
    if(manual?.seriesIds.includes(e.id)){
      if(desired.has(key))fail(label(wh)+' pertence a uma aula em ajuste manual. Confira esse horário no DMP.');
      continue;
    }
    const event={id:e.id,summary:e.summary||'',start:at(dateAt(boundary),start),end:at(dateAt(boundary),end),recurrence:e.recurrence};
    const roster=calendarRoster(e.extendedProperties?.private);
    const rules=roster.rules,links=history.get(seriesKey(e.id));
    const words=normalizeName(event.summary).split(' ').filter(Boolean);
    const recognized=words.some(w=>known.has(w)||w.length>=3&&[...known].some(n=>n.startsWith(w)))&&words.every(w=>['aula','personal','treino','e','de','do','da'].includes(w)||known.has(w)||w.length>=3&&[...known].some(n=>n.startsWith(w)));
    const isClass=!kidsCalendarRequest(event)&&(managed(e)||rules.length>0||recognized&&links?.size);
    if(!isClass){
      if(desired.has(key))fail(label(wh)+' já tem um compromisso sem vínculo confirmado com aulas do DMP. Confira esse horário no Google.');
      continue;
    }
    const regular={rules:rules.map(r=>({...r,skip86:undefined,absent86:undefined}))};
    const projected=matchCalendarEvents([{...event,calendarRoster:regular}],students)[0];
    const ids=projected.matchedStudentIds||[];
    if(manual&&ids.length===1&&ids[0]===manual.studentId&&!desired.has(key))continue;
    const affected=desired.has(key)||ids.some(id=>scope.has(id))||
      all&&!!links&&[...links].some(id=>scope.has(id))&&!ids.length;
    if(!affected)continue;
    if(wh.bad)fail(label(wh)+' tem uma recorrência especial ou com prazo. Revise essa série antes de sincronizar.');
    if(groups.has(key))fail('Existem duas aulas em '+label(wh)+'. Revise as séries para evitar duplicação.');
    if(rules.some(r=>!rosterApplies87(r,boundary)))fail('Já há uma alteração futura em '+label(wh)+'. Confira a data de início.');
    if(rosterIds({...event,calendarRoster:regular},[]).some(id=>!index.has(id)))fail('Há participantes sem cadastro reconhecido em '+label(wh)+'.');
    if(!ids.length&&!all&&!managed(e))fail('Confira os participantes da aula em '+label(wh)+' antes de alterar um único aluno.');
    const children86=children.get(e.id)||[];
    // A previous transfer may have carried a cancellation to this otherwise
    // active group. Adding a peer must not enroll that student on that date.
    const activeRule=[...rules].reverse().find(r=>r.op.startsWith('p86-'));
    for(const [when,id] of activeRule?.absent86||[]){
      const d=dateAt(when);
      if(ids.includes(id)&&d>=dateAt(boundary)&&weekday(d)===day)omit(d,[id]);
    }
    if(from===dateAt(clock)&&day===weekday(from)&&Date.parse(at(from,start))<=clock){
      // Do not assign someone a second class today if the old time has passed.
      omit(from,ids);
    }
    groups.set(key,{day,start,end,ids,boundary,excluded,parent:e,exceptions:children86,rules});
    if(!ids.length)warnings.add(label(wh)+' tem histórico de aula e um título antigo. Confira os participantes na prévia.');
    for(const n of excluded)if(n>=boundary){
      omit(dateAt(n),ids);exceptions.add(dateName(dateAt(n))+' · '+start+' · cancelamento mantido');
    }
    for(const child of children86){
      const n=stampOf(child);
      if(!Number.isFinite(n)){
        if(isLive(child))fail('Há uma exceção sem data de origem em '+label(wh)+'.');
        continue;
      }
      if(n<boundary)continue;
      const d=dateAt(n);
      omit(d,ids);
      exceptions.add(dateName(d)+' · '+start+' · '+(child.status==='cancelled'?'cancelamento mantido':'alteração pontual mantida'));
    }
  }
  // Preserve one-off replacements. A one-off at a new slot skips only that
  // occurrence, never a whole week and never another student's recurring slot.
  const occupied=new Set<number>();
  for(const e of single){
    const n=Date.parse(e.start.dateTime),date=dateAt(n),key=keyOf(weekday(date),timeAt(n));
    const slot=desired.get(key);
    if(slot&&!groups.has(key)&&n>=slot.boundary){
      occupied.add(n);exceptions.add(dateName(date)+' · '+timeAt(n)+' · compromisso avulso mantido no lugar da aula');
    }
    const one=calendarRoster(e.extendedProperties?.private).single;
    if(one)omit(date,one.ids);
    else if(managed(e)||history.has(e.id)){
      const mapping=matchCalendarEvents([{id:e.id,summary:e.summary||'',start:e.start.dateTime,end:e.end?.dateTime||e.start.dateTime}],students)[0];
      omit(date,mapping.matchedStudentIds||[]);
    }
  }
  for(const e of events)if(e.recurringEventId&&isLive(e)&&Date.parse(e.start.dateTime)!==stampOf(e)){
    const n=Date.parse(e.start.dateTime),d=dateAt(n),key=keyOf(weekday(d),timeAt(n));
    if(desired.has(key)&&!groups.has(key)&&n>=desired.get(key)!.boundary){
      occupied.add(n);exceptions.add(dateName(d)+' · '+timeAt(n)+' · aula remarcada mantida');
    }
  }

  const rows:Preview86['rows']=[], steps:Step86[]=[],updates:Plan86['updates']=[],links87:NonNullable<Plan86['links87']>=[];
  const keys=[...new Set([...groups.keys(),...desired.keys()])].sort();
  for(const key of keys){
    const g=groups.get(key),target=desired.get(key),before=g?.ids||[];
    const kept=before.filter(id=>!scope.has(id));
    const ids=[...new Set([...kept,...target?.ids||[]])].sort();
    const slot:Target86={day:(target||g!).day,start:(target||g!).start,end:(target||g!).end,boundary:(target||g!).boundary,ids};
    const show=(action:Preview86['rows'][number]['action'])=>rows.push({
      day:slot.day,start:slot.start,end:slot.end,before:names(before),after:names(ids),action});
    if(g&&!ids.length){
      protect(g.parent,label(g));steps.push(closeStep(g));show('close');continue;
    }
    const priorLink=g&&config?.known88?.find(l=>l.id===g.parent.id&&l.day===slot.day&&l.start===slot.start&&same(l.ids,ids));
    const link=(id:string)=>links87.push({id,day:slot.day,start:slot.start,ids:[...ids],
      ...(priorLink?.anchor88&&priorLink.id===id?{anchor88:priorLink.anchor88}:{})});
    let changeDuration=false;
    if(g&&target&&slot.end!==g.end){
      // Never split an existing Google series just to apply the one-hour
      // default. Its historical duration is independent of today's card.
      if(all||!before.includes(command.studentId)||slot.end===hourLater87(slot.start)){
        slot.end=g.end;
      }else if(ids.length>1){
        fail(label(g)+' é uma aula compartilhada. Mantenha o término às '+g.end+' para preservar os outros alunos.');
      }else changeDuration=true;
    }
    if(target)for(const id of target.ids)scope.get(id)!.find(x=>x.day===slot.day)!.end=slot.end;
    if(g&&!changeDuration&&same(before,ids)&&(!all||managed(g.parent)||priorLink?.anchor88)){
      link(g.parent.id);show('keep');continue;
    }
    const skip=new Set<number>(), exclude=new Set<number>();
    if(g){
      protect(g.parent,label(g));
      for(const child of g.exceptions){
        const n=stampOf(child);
        if(n>=slot.boundary){exclude.add(n);if(isLive(child))skip.add(n);}
      }
      for(const n of g.excluded)if(n>=slot.boundary)exclude.add(n);
      if(changeDuration)steps.push(closeStep(g));
    }
    const creating=!g||changeDuration;
    const absent86:[number,string][]=[];
    for(const date of [...absent.keys()].sort()){
      if(weekday(date)!==slot.day)continue;
      const n=Date.parse(at(date,slot.start));
      if(n<slot.boundary||exclude.has(n))continue;
      const removed=ids.filter(id=>absent.get(date)!.has(id));
      if(!removed.length)continue;
      if(creating&&removed.length===ids.length)exclude.add(n);
      else for(const id of removed)absent86.push([n,id]);
      exceptions.add(dateName(date)+' · '+slot.start+' · sem reincluir '+names(removed).join(', '));
    }
    if(g&&!changeDuration){
      const extendedProperties=privateRule(g.parent,slot,before,g.rules,[...skip].sort((a,b)=>a-b),absent86);
      // Only retitle a wholly future DMP-created series whose Google summary
      // is still exactly the one we generated. Never rename past occurrences,
      // custom titles, or series with one-off edits.
      const title=managed(g.parent)&&Date.parse(g.parent.start.dateTime)===slot.boundary&&
        !g.exceptions.length&&!g.excluded.length&&g.parent.summary===names(before).join(' · ')&&!same(before,ids)
        ?{summary:names(ids).join(' · ')}:{};
      steps.push({kind:'patch',id:g.parent.id,before:beforeFields(g.parent),body:{extendedProperties,...title},
        ...(g.exceptions.length?{exceptions:sortedExceptions(g.exceptions)}:{})});
      link(g.parent.id);show('update');
    }else{
      for(const n of occupied)if(n>=slot.boundary&&(n-slot.boundary)%wk===0)exclude.add(n);
      const id='dmp86'+maintenanceHash([slot.boundary,slot.end,ids,events.filter(e=>e.id.startsWith('dmp86')&&!e.recurringEventId).map(e=>e.id)]).slice(0,32);
      const when=(t:string)=>({dateTime:at(dateAt(slot.boundary),t),timeZone:zone});
      const recurrence=['RRULE:FREQ=WEEKLY;BYDAY='+dayCodes[slot.day]];
      if(exclude.size)recurrence.push('EXDATE:'+Array.from(exclude).sort((a,b)=>a-b).map(utcStamp).join(','));
      const body={id,summary:names(ids).join(' · '),start:when(slot.start),end:when(slot.end),recurrence,
        extendedProperties:privateRule({id},slot,[],[],[],absent86)};
      steps.push({kind:'insert',id,body});link(id);show(g?'update':'create');
    }
  }
  for(const [id,slots] of scope){
    const s=index.get(id)!,fields=describe86(slots);
    if(s.schedule86&&maintenanceHash(s.schedule86.slots)===maintenanceHash(slots)&&
      fields.weeklyFrequency===s.weeklyFrequency&&fields.trainingSchedule===s.trainingSchedule)continue;
    updates.push({id,...fields,schedule86:{from,slots}});
  }
  if(steps.some(step=>step.kind==='patch'&&!step.body.recurrence&&!step.body.summary))
    warnings.add('O DMP mostrará os novos participantes a partir da data escolhida. Nas séries reaproveitadas, o título original no Google é mantido para preservar o histórico.');
  if(manual&&(steps.some(s=>manual.seriesIds.includes(s.id))||updates.some(u=>u.id===manual.studentId)))
    fail('Uma aula em ajuste manual entrou na prévia. A sincronização foi interrompida.');
  const manualName=manual&&all?index.get(manual.studentId)?.name:undefined;
  return {command,revision:revision86(students),updates,steps,links87,...(manual?{manual863:manual}:{}),
    view:{...(manualName?{manualName}:{}),rows:rows.sort(order),warnings:[...warnings].sort(),
    exceptions:[...exceptions].sort((a,b)=>a.slice(0,10).split('/').reverse().join('').localeCompare(b.slice(0,10).split('/').reverse().join(''))||a.localeCompare(b)),
    students:[...scope.values()].filter(v=>v.length).length,visits:[...scope.values()].reduce((sum,v)=>sum+v.length,0),
    changes:rows.filter(r=>r.action!=='keep').length}};
}
