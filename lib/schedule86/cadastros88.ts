import type {Student} from '@/types/models';
import {currentPause,saoPauloDate} from '@/lib/students/lifecycle';
import {maintenanceHash as hash,MaintenanceError,type MaintenanceApi} from '@/lib/calendar/personal-maintenance';
import {calendarRoster} from '@/lib/calendar/roster';
import {execute86,matches88,type Journal86} from './execute';
import {buildPlan86,revision86,type Plan86,type Step86} from './plan';
import {days86,describe86,readSlots86,type Command86} from './shared';
import {savedManual863} from './manual863';

type Link=NonNullable<Plan86['links87']>[number];
type Row=Plan86['view']['rows'][number];
type Progress=Pick<Journal86,'completed'|'attempted'|'childHashes'>;
type Event=Record<string,any>;
const same=(a:unknown,b:unknown)=>hash(a)===hash(b);
const key=(r:Pick<Row,'day'|'start'>)=>r.day+'@'+r.start;
const label=(r:Row)=>days86[r.day]+' '+r.start;
const stop=():never=>{throw new MaintenanceError('Os horários ou os vínculos da grade mudaram. A sincronização foi protegida.');};
const sorted=(items:string[])=>[...items].sort();
export const current88='dmp_schedule88_open';
export const key88=(id:string)=>'dmp_schedule88:'+id;
export type State88={
  operationId:string;digest:string;createdAt:string;before:Journal86['before'];linksBefore:Link[];
  manualBefore?:Plan86['manual863'];progress:Record<string,Progress>;pending:number[];issues:string[];
  anchors:Record<string,string>;published:string[];done?:boolean;
};

// Only replace an interrupted first, metadata-only write for an unchanged
// group. A different partial operation must follow its own recovery path.
export function eligible88(j:Journal86){
  const p=j.plan,s=p.steps[0];
  return !j.done&&p.gridVersion===1&&p.command.kind==='all'&&!!p.replaced&&!!p.manual863&&
    !!p.links87?.length&&j.completed.length===0&&j.attempted===0&&!!j.childHashes?.[0]&&
    s?.kind==='patch'&&Object.keys(s.body).length===1&&!!s.body.extendedProperties&&
    removable(s,p);
}
function removable(s:Step86,p:Plan86){
  const l=p.links87?.find(x=>x.id===s.id);
  const row=l&&p.view.rows.find(r=>key(r)===key(l));
  if(!l||!row||row.action!=='update'||!same(row.before,row.after)||s.kind!=='patch'||
     !s.body.extendedProperties||Object.keys(s.body).length!==1)return false;
  const rule=calendarRoster(s.body.extendedProperties.private).rules.at(-1);
  return !!rule&&rule.op.startsWith('p86-')&&rule.eventId===s.id&&!rule.add.length&&!rule.remove.length&&
    !rule.absent86?.length&&!rule.skip86?.length&&same(sorted(rule.ids),sorted(l.ids));
}
function at(e:Event){
  const ms=Date.parse(e.start?.dateTime);
  if(!Number.isFinite(ms))return stop();
  const d=new Date(ms-10800000);
  return {day:d.getUTCDay()||7,start:d.toISOString().slice(11,16)};
}
function rowFor(p:Plan86,s:Step86){
  const k=key(at(s.before||s.body));
  return p.view.rows.find(r=>key(r)===k)||stop();
}

// The approval server owns the operation, students, old series and exclusions.
// Requests can never supply a student list, a rule, or an event to retire.
export function derive88(j:Journal86){
  const p=j.plan;
  if(hash(p)!==j.digest||!eligible88(j))return stop();
  const hold=savedManual863(p.manual863)!;
  const links=p.links87!;
  if(links.some(l=>l.ids.includes(hold.studentId)||hold.seriesIds.includes(l.id))||
    p.steps.some(s=>hold.seriesIds.includes(s.id))||p.updates.some(u=>u.id===hold.studentId)||
    new Set(links.map(l=>l.id)).size!==links.length||new Set(links.map(key)).size!==links.length||
    new Set(p.steps.map(s=>s.id)).size!==p.steps.length)return stop();
  const pruned=new Set(p.steps.filter(s=>removable(s,p)).map(s=>s.id));
  const keep=new Set(links.filter(l=>pruned.has(l.id)).map(key));
  const rows=p.view.rows.map(r=>keep.has(key(r))?{...r,action:'keep' as const}:r);
  const steps=p.steps.filter(s=>!pruned.has(s.id));
  const view={...p.view,rows,changes:steps.length,warnings:p.view.warnings.filter(t=>!t.startsWith('4 etapas anteriores'))};
  const plan={...p,view,steps,links87:links};
  if(!pruned.has(p.steps[0].id)||new Set(steps.map(s=>key(rowFor(p,s)))).size!==steps.length||
     rows.filter(r=>r.action!=='keep').length!==steps.length)return stop();
  for(const s of steps){
    const r=rowFor(p,s);
    if(s.kind==='insert'?r.action!=='create':s.body.recurrence?r.action!=='close':r.action!=='update')return stop();
  }
  return {plan,digest:hash(['cadastros88',j.operationId,j.digest,plan])};
}
export function display88(j:Journal86,state?:State88){
  const {plan,digest}=derive88(j);
  if(state&&(state.digest!==digest||state.operationId!==j.operationId))return stop();
  return {cadastros88:true,operationId:j.operationId,command:plan.command,
    preview:{...plan.view,digest},partial88:!!state,issues88:state?.issues||[]};
}

// Use every day/start from the actual roster. Preserve existing Google ends
// that differ from the default. Never reconstruct a registration by name.
export function registrations88(students:Student[],p:Plan86){
  if(revision86(students)!==p.revision||students.some(s=>s.lifecycle?.pending))return stop();
  const byId=new Map(p.updates.map(u=>[u.id,u])),links=p.links87!;
  const slots=new Map<string,string[]>();
  if(byId.size!==p.updates.length||byId.size!==p.view.students||
     new Set(students.map(s=>s.id)).size!==students.length)return stop();
  const next=students.map(s=>{
    const u=byId.get(s.id);
    if(s.status!=='ACTIVE'||currentPause(s)||s.id===p.manual863?.studentId)return u?stop():s;
    const saved=readSlots86(s);
    if(!saved)return stop();
    if(!saved.length)return u?stop():s;
    if(!u||u.schedule86.from!==p.command.from||!same(saved.map(key),u.schedule86.slots.map(key)))return stop();
    const fixed=saved.map((slot,i)=>{
      const k=key(slot),row=p.view.rows.find(r=>key(r)===k);
      if(!row||row.end!==u.schedule86.slots[i].end||!row.after.includes(s.name))return stop();
      slots.set(k,[...slots.get(k)||[],s.id]);
      return {...slot,end:row.end};
    });
    const fields={id:s.id,...describe86(fixed),schedule86:{from:p.command.from,slots:fixed}};
    if(!same(fields,u))return stop();
    byId.delete(s.id);
    return {...s,...fields};
  });
  if(byId.size||slots.size!==links.length||links.flatMap(l=>l.ids).length!==p.view.visits||
    links.some(l=>!same(sorted(l.ids),sorted(slots.get(key(l))||[]))))return stop();
  return next;
}
export function anchor88(e:Event){
  // These two transport markers are changed by a deliberate DMP series
  // split. The title and all roster rules must remain identical.
  const {dmpPrevious87,dmpTimeOperationV1,...fields}=e.extendedProperties?.private||{};
  return hash([e.summary||'',fields]);
}

// Use a fresh read for the original calendar approval. Rebuilding from the
// roster must produce the same students, future exceptions and actual writes.
// Volatile history of untouched groups is not a reason to PATCH them.
export async function preflight88(j:Journal86,p:Plan86,students:Student[],api:MaintenanceApi){
  const events:Event[]=await api.list({singleEvents:'false',showDeleted:'true'});
  const masters=new Map(events.filter(e=>!e.recurringEventId&&!e.originalStartTime).map(e=>[e.id,e]));
  const first=j.plan.steps[0],event=masters.get(first.id);
  if(!event||event.etag!==first.before?.etag&&!matches88(event,first))return stop();
  const fresh=await buildPlan86(p.command,students,{...api,list:async()=>events},new Date().toISOString(),{manual:p.manual863});
  const real=fresh.steps.filter(s=>!removable(s,fresh));
  if(!same(fresh.links87,p.links87)||!same(fresh.updates,p.updates)||
     !same(fresh.view.exceptions,p.view.exceptions)||!same(real,p.steps))return stop();
  const anchors:Record<string,string>={};
  for(const l of p.links87!){
    if(p.steps.some(s=>s.id===l.id))continue;
    const master=masters.get(l.id);
    if(!master||master.status==='cancelled'||master.locked||master.organizer?.self!==true||
      master.attendees?.some((a:any)=>!a.self)||key(at(master))!==key(l))return stop();
    if(!master.extendedProperties?.private?.dmpFixed86)anchors[l.id]=anchor88(master);
  }
  return anchors;
}

// A failed destination must not cause the old class of the same student to
// disappear. Group only related moves, not an entire day or calendar.
function involved(p:Plan86,i:number){
  const r=rowFor(p,p.steps[i]);
  return new Set([...r.before,...r.after]);
}
function groups(p:Plan86){
  const pending=new Set(p.steps.map((_,i)=>i)),result:number[][]=[];
  while(pending.size){
    const first=[...pending][0],group=[first];
    pending.delete(first);
    for(const i of group)for(const k of pending){
      const ids=involved(p,i);
      if(rowFor(p,p.steps[k]).day===rowFor(p,p.steps[i]).day&&[...involved(p,k)].some(n=>ids.has(n))){
        group.push(k);pending.delete(k);
      }
    }
    const rank=(i:number)=>p.steps[i].kind==='insert'?0:p.steps[i].body.recurrence?2:1;
    result.push(group.sort((a,b)=>rank(a)-rank(b)));
  }
  return result;
}
export function released88(p:Plan86,state:State88):Link[]{
  const blocked=new Set(state.pending.map(i=>p.steps[i].id));
  return p.links87!.filter(l=>!blocked.has(l.id)).map(l=>state.anchors[l.id]?{...l,anchor88:state.anchors[l.id]}:l);
}
export function reserved88(p:Plan86,state:State88,students:Student[]){
  const active=new Set(state.pending);
  p.steps.forEach((step,i)=>{
    if(p.links87?.some(l=>l.id===step.id)&&!state.published.includes(step.id))active.add(i);
  });
  const names=new Set([...active].flatMap(i=>[...involved(p,i)]));
  const ids=new Set(students.filter(s=>names.has(s.name)).map(s=>s.id));
  const times=new Set([...active].map(i=>key(rowFor(p,p.steps[i]))));
  for(const l of p.links87!)if(times.has(key(l)))for(const id of l.ids)ids.add(id);
  return (link:Link)=>times.has(key(link))||link.ids.some(id=>ids.has(id));
}
export function guard88(p:Plan86,state:State88,command:Command86,students:Student[]){
  const student=command.kind==='student'&&students.find(s=>s.id===command.studentId);
  const reserved=reserved88(p,state,students);
  if(command.kind==='all'||!student||reserved({day:0,start:'',ids:[student.id],id:''})||
    command.slots.some(s=>reserved({...s,ids:[student.id],id:''})))
    throw new MaintenanceError('Esse horário ainda está pendente. Abra Alunos e conclua os horários pendentes.');
}

function stillValid(p:Plan86,students:Student[],group:number[]){
  const names=new Set(group.flatMap(i=>[...involved(p,i)]));
  for(const name of names){
    const found=students.filter(s=>s.name===name);
    if(found.length!==1||found[0].status!=='ACTIVE'||currentPause(found[0])||found[0].lifecycle?.pending)return false;
    const s=found[0],u=p.updates.find(a=>a.id===s.id);
    if(!u||!same(s.schedule86,u.schedule86)||!same(readSlots86(s),u.schedule86.slots))return false;
  }
  return true;
}
function occupied(e:Event,s:Step86){
  if(e.id===s.id||e.recurringEventId===s.id||e.status==='cancelled'||!e.start?.dateTime)return false;
  const start=Date.parse(s.body.start.dateTime),ms=Date.parse(e.start.dateTime);
  const actual=at(e),target=at(s.body);
  if(actual.start!==target.start)return false;
  const excluded=(s.body.recurrence as string[]).filter(r=>r.startsWith('EXDATE:'))
    .flatMap(r=>r.slice(7).split(','));
  if(!e.recurrence?.length)return ms>=start&&(ms-start)%604800000===0&&
    !excluded.includes(new Date(ms).toISOString().replace(/[-:]/g,'').slice(0,15)+'Z');
  const day=['','MO','TU','WE','TH','FR','SA','SU'][target.day];
  for(const r of e.recurrence as string[]){
    if(!r.startsWith('RRULE:'))continue;
    const fields=Object.fromEntries(r.slice(6).split(';').map(k=>k.split('=')));
    const days=fields.BYDAY?.split(',');
    if(days&&!days.includes(day))continue;
    if(!days&&fields.FREQ==='WEEKLY'&&target.day!==actual.day)continue;
    if(fields.UNTIL){
      const end=Date.parse(fields.UNTIL.replace(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/,'$1-$2-$3T$4:$5:$6Z'));
      if(end<start)continue;
    }
    if(fields.COUNT&&['WEEKLY','DAILY'].includes(fields.FREQ)){
      const step=(fields.FREQ==='WEEKLY'?7:1)*86400000*Number(fields.INTERVAL||1);
      // Last possible occurrence, conservative for multi-day recurrences.
      if(ms+(Number(fields.COUNT)-1)*step<start)continue;
    }
    return true;
  }
  return false;
}
export async function run88(j:Journal86,state:State88,students:Student[],api:MaintenanceApi,
    save:(state:State88)=>Promise<void>){
  const {plan:p,digest}=derive88(j);
  if(state.operationId!==j.operationId||digest!==state.digest||state.done)return stop();
  const remaining=new Set(state.pending);
  const issues:string[]=[];
  for(const group of groups(p)){
    if(!group.some(i=>remaining.has(i)))continue;
    let atIndex=group[0];
    try{
      if(!stillValid(p,students,group))throw new MaintenanceError('O cadastro mudou. O horário atual foi mantido.');
      for(const i of group){
        atIndex=i;
        const step=p.steps[i];
        const plan={...p,steps:[step]},progress=state.progress[i]||{completed:[]};
        const local:Journal86={...progress,operationId:j.operationId,createdAt:state.createdAt,
          before:[],digest:hash(plan),plan};
        if(!progress.completed.length&&step.kind==='insert'){
          const events:Event[]=await api.list({singleEvents:'false',showDeleted:'true'});
          if(events.some(e=>occupied(e,step)))throw new MaintenanceError('Outro evento ocupa o início da aula. Nenhuma duplicata foi criada.');
        }
        if(!progress.completed.length&&saoPauloDate()>p.command.from&&!matches88(await api.read(step.id),step))
          throw new MaintenanceError('A data inicial já passou. A aula anterior foi protegida.');
        await execute86(local,api,async v=>{
          state.progress[i]={completed:[...v.completed],attempted:v.attempted,childHashes:v.childHashes};
          await save(state);
        });
      }
      for(const i of group)remaining.delete(i);
    }catch(error){
      const reason=error instanceof MaintenanceError?error.message:'Não foi possível confirmar esse horário no Google.';
      issues.push(label(rowFor(p,p.steps[atIndex]))+' · '+reason);
    }
    state.pending=[...remaining];state.issues=issues;
    await save(state);
  }
  return state;
}
