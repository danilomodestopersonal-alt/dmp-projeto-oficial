import {MaintenanceError, maintenanceHash as hash, type MaintenanceApi} from '@/lib/calendar/personal-maintenance';
import {currentPause} from '@/lib/students/lifecycle';
import type {Student} from '@/types/models';
import {closing86,InvalidCalendarChange86} from './recovery';
import {matches88,type Journal86} from './execute';
import {derive88,display88,type State88} from './cadastros88';
import {readSlots86} from './shared';
import type {Step86,Plan86} from './plan';

// This is a repair of the two failed closures in an existing, approved batch.
// No event identifier, student, recurrence or date can be supplied by the client.
type E=Record<string,any>;
type Link=NonNullable<Plan86['links87']>[number];
const week=604800000, zone='America/Sao_Paulo';
const first=Date.parse('2026-07-30T07:30:00-03:00'), second=Date.parse('2026-08-20T11:30:00-03:00');
const jan=Date.parse('2027-01-07T07:30:00-03:00');
const ms=(v:any):number=>Date.parse(v?.dateTime);
const iso=(n:number)=>new Date(n).toISOString();
const stamp=(n:number)=>iso(n).replace(/[-:]/g,'').replace('.000Z','Z');
const same=(a:any,b:any)=>hash(a)===hash(b);
const ary=(items:number[])=>[...items].sort((a,b)=>a-b);
const times=(start:number,n:number)=>Array.from({length:n},(_,i)=>start+i*week);
const dates=(s:Step86)=>ary((s.exceptions||[]).filter(x=>x.status==='cancelled').map(x=>Number(x.original)));
function expect(ok:any,msg:string):asserts ok {
  if(!ok)throw new MaintenanceError(msg);
}
const mismatch='A grade de quinta mudou. A correção foi pausada para proteger as aulas.';
const blocked='A confirmação do Google ficou incompleta. Os cadastros foram mantidos.';
const early='Confira a série antiga das 7h30. O histórico anterior precisa coincidir com o backup.';
const late='A série histórica das 11h30 divergiu da cópia verificada. A correção foi pausada.';
const safe=(e:E)=>e&&e.id&&e.etag&&!e.locked&&!e.privateCopy&&!e.attendeesOmitted&&!e.attendees?.length&&
  e.organizer?.self===true&&(!e.eventType||e.eventType==='default')&&e.status==='confirmed'&&!e.start?.date&&!e.end?.date;
export type Scope881={p:Plan86; digest:string; old7:Step86; old11:Step86; new7:Step86; new10:Step86};
export function target881(j:Journal86,state:State88){
  if(state.done||j.plan.command.from!=='2027-01-04'||j.plan.command.kind!=='all')return false;
  const {plan:p}=derive88(j);
  return p.steps.length===12&&[6,8].some(i=>state.pending.includes(i)&&p.steps[i].kind==='patch'&&
    ms(p.steps[i].before?.start)===(i===6?first:second));
}
export function scope881(j:Journal86,s:State88):Scope881{
  const {plan:p,digest}=derive88(j);
  const [new7,old7,new10,old11]=p.steps.slice(5,9);
  expect(target881(j,s)&&s.digest===digest&&j.operationId===s.operationId&&s.before.length===24&&
    same(ary(s.pending),[5,6,7,8])&&s.published.length===31&&new Set(s.published).size===31&&
    p.links87?.length===33&&p.view.visits===51&&p.view.students===24&&p.view.exceptions.length===3,mismatch);
  for(const [i,step] of p.steps.entries()){
    const progress=s.progress[i],close=i===6||i===8;
    expect(close?progress?.attempted===0&&progress.completed.length===0:
      progress?.completed.length===1&&!!progress.completed[0]&&progress.attempted===undefined,mismatch);
    if(close)expect(step.kind==='patch'&&!!closing86(step)&&Object.keys(step.body).length===1&&
      step.exceptions?.every(x=>progress.childHashes?.[0]?.[x.id]),mismatch);
  }
  expect(new7.kind==='insert'&&new10.kind==='insert'&&ms(new7.body.start)===jan-1800000&&
    ms(new10.body.start)===jan+9000000&&ms(old7.before?.start)===first&&ms(old11.before?.start)===second&&
    [old7,old11].every(x=>ms(x.before?.end)-ms(x.before?.start)===1800000)&&
    old7.exceptions?.length===15&&old11.exceptions?.length===14&&
    same(dates(old7),[0,1,2,5,6,7,9,10,14,15,16,21,22].map(i=>first+i*week))&&
    same(dates(old11),[1,2,3,5,6,7,8,9,10,11,12,13,18,19].map(i=>second+i*week))&&
    closing86(old7)?.body.recurrence[0].includes('COUNT=23;')&&closing86(old11)?.body.recurrence[0].includes('COUNT=20;'),mismatch);
  return {p,old7,old11,new7,new10,digest:hash(['quinta-881',s.operationId,digest,s.progress,s.pending,s.published])};
}
export function display881(j:Journal86,s:State88,issues:string[]=[]){
  const a=scope881(j,s),base=display88(j,s);
  return {...base,repair881:true,issues88:issues,cancelled881:dates(a.old11).map(t=>iso(t).slice(0,10)),
    preview:{...base.preview,digest:a.digest}};
}
export function links881(a:Scope881,students:Student[],links:Link[]){
  const cancellations=new Set(a.old11.exceptions!.map(e=>e.id));
  expect(!students.some(st=>st.sessions?.some(x=>x.calendarEvent?.id&&cancellations.has(x.calendarEvent.id)&&x.source!=='ABSENCE')),late);
  const add=[a.new7,a.new10].map((step,n)=>{
    const l=a.p.links87!.find(l=>l.id===step.id);
    expect(l&&l.ids.length===1&&l.day===4&&l.start===(n?'10:00':'07:00'),mismatch);
    const st=students.find(x=>x.id===l.ids[0]),u=a.p.updates.find(x=>x.id===l.ids[0]);
    const row=a.p.view.rows.find(r=>r.day===4&&r.start===(n?'11:30':'07:30'));
    expect(st&&u&&st.status==='ACTIVE'&&!currentPause(st)&&!st.lifecycle?.pending&&st.id!==a.p.manual863?.studentId&&
      row?.action==='close'&&same(row.before,[st.name])&&!row.after.length&&
      same(st.schedule86,u.schedule86)&&same(readSlots86(st),u.schedule86.slots)&&
      u.schedule86.slots.some(slot=>slot.day===4&&slot.start===l.start)&&
      !links.some(x=>x.day===4&&x.ids.includes(st.id)),mismatch);
    return l;
  });
  const result=[...links,...add].sort((x,y)=>x.id.localeCompare(y.id));
  expect(result.length===new Set(result.map(l=>l.id)).size&&result.length===new Set(result.map(l=>l.day+'@'+l.start)).size&&
    !result.some(l=>[a.old7.id,a.old11.id].includes(l.id)||l.day===4&&['07:30','11:30'].includes(l.start)),mismatch);
  return result;
}

// The old 11:30 resource became a deleted singleton. Its replacement was
// independently identified on Calendar, with the same creation timestamp.
// Pin both immutable IDs + creation instant without distributing account data.
const replacementSignature='eca5dff0a93e17844d382b68ed741e3014bd0a2bbfeddde727d989be71b5f1ff';
const startOf=(step:Step86)=>ms(step.before!.start);
function bounded(master:E,step:Step86){
  const ex:string[]=master.recurrence?.filter((r:string)=>r.startsWith('EXDATE:'))||[];
  if(ex.some(x=>x.slice(7).split(',').some(t=>!dates(step).map(stamp).includes(t))))return false;
  return !!closing86(step)?.equivalent({...master,recurrence:master.recurrence?.filter((r:string)=>!ex.includes(r))});
}
const range=(from:number,to:number)=>({timeMin:iso(from),timeMax:iso(to),showDeleted:'false',timeZone:zone});
async function instances(api:MaintenanceApi,parent:E,start:number){
  const data:E[]=await api.list(range(start,jan+8*week),'/'+encodeURIComponent(parent.id)+'/instances');
  const visible=data.filter(e=>e.status!=='cancelled');
  expect(visible.every(e=>e.recurringEventId===parent.id&&e.id&&Number.isFinite(ms(e.originalStartTime)))&&
    new Set(visible.map(e=>ms(e.originalStartTime))).size===visible.length,blocked);
  return visible;
}
function owned(e:E,step:Step86){
  return safe(e)&&!e.recurringEventId&&!e.originalStartTime&&e.summary===step.before!.summary&&
     closing86(step)?.stillOriginal(e);
}
async function calendar(api:MaintenanceApi){
  return (await api.list({singleEvents:'false',showDeleted:'true'})) as E[];
}
function visibleAt(events:E[],instant:number){return events.find(e=>ms(e.originalStartTime)===instant);}
const unaltered=(e:E,m:E,t:number)=>safe(e)&&e.id!==m.id&&e.recurringEventId===m.id&&ms(e.originalStartTime)===t&&
  ms(e.start)===t&&ms(e.end)===t+1800000&&e.summary===m.summary&&
  (e.description||'')===(m.description||'')&&(e.location||'')===(m.location||'')&&
  !e.conferenceData&&!e.attachments?.length&&!e.recurrence?.length;
const fields=['summary','description','location','colorId','transparency','visibility','reminders','extendedProperties'];
const content=(e:E)=>Object.fromEntries(fields.filter(k=>e[k]!==undefined).map(k=>[k,e[k]]));
const essential=(e:E)=>({start:ms(e.start),end:ms(e.end),summary:e.summary,description:e.description||'',location:e.location||''});
type Snap={parent:E;history:E[];exceptions:E[]};
type Backup={a:Snap;b:Snap;from:string;time:string};
export type Receipt881={digest:string;backup:Backup;checksum:string;intent?:number;done?:boolean;issues?:string[];verified?:number[]};
function master11(a:Scope881,all:E[],signature:string){
  const match=all.filter(e=>e.id&&!e.recurringEventId&&e.status!=='cancelled'&&ms(e.start)===second&&
    hash([a.old11.id,e.id,Date.parse(e.created)])===signature);
  expect(match.length===1&&owned(match[0],a.old11)&&bounded(match[0],a.old11),late);
  const old=all.find(e=>e.id===a.old11.id);
  expect(!old||old.status==='cancelled',late);
  return match[0];
}
function historyCheck(step:Step86,master:E,events:E[],count:number,strict:boolean,prior?:Snap){
  const cancelled=dates(step),slots=times(startOf(step),count),msg=count===23?early:late;
  const before=events.filter(e=>ms(e.originalStartTime)<jan);
  expect(before.every(e=>slots.includes(ms(e.originalStartTime))),msg);
  for(const t of slots){
    const e=visibleAt(before,t);
    if(cancelled.includes(t)){
      expect(!e||!strict&&unaltered(e,master,t),msg);
      continue;
    }
    expect(e&&safe(e)&&ms(e.start)===t&&ms(e.end)===t+1800000,msg);
    if(prior){
      const old=visibleAt(prior.history,t);
      expect(old&&same(essential(old),essential(e))&&same(content(old),content(e)),msg);
    }
  }
}
async function snapshot(a:Scope881,s:State88,api:MaintenanceApi,all:E[],signature:string):Promise<Backup>{
  const m=all.find(x=>x.id===a.old7.id),n=master11(a,all,signature);
  expect(m&&owned(m,a.old7)&&m.etag===a.old7.before!.etag&&same(m.recurrence,a.old7.before!.recurrence)&&
    same(m.extendedProperties||{},a.old7.before!.extendedProperties||{}),early);
  const old=await api.read(a.old11.id);
  expect(!old||old.status==='cancelled',late);
  const changed=Date.parse(n.updated);
  expect(Date.now()<jan,'O primeiro horário de janeiro já passou. Confira a agenda antes de alterar o histórico.');
  expect(Number.isFinite(changed)&&changed>=Date.parse(s.createdAt)&&changed<=Date.parse(s.createdAt)+3600000,late);
  const exceptions=all.filter(x=>x.recurringEventId===m.id);
  expect(exceptions.length===15&&a.old7.exceptions!.every(x=>{
    const e=exceptions.find(c=>c.id===x.id);
    if(!e||(e.etag||'')!==x.etag)return false;
    const {etag,updated,sequence,...body}=e;
    return hash(body)===s.progress[6].childHashes?.[0][x.id];
  }),early);
  const [seven,eleven]=await Promise.all([instances(api,m,first),instances(api,n,second)]);
  historyCheck(a.old7,m,seven,23,true);
  historyCheck(a.old11,n,eleven,20,false);
  expect(!eleven.some(x=>ms(x.originalStartTime)>=jan)&&eleven.every(x=>
     !dates(a.old11).includes(ms(x.originalStartTime))||Date.parse(x.updated)===changed&&
     !all.some(c=>c.id===x.id&&c.recurringEventId===n.id&&c.status!=='cancelled')),late);
  expect(times(jan,8).every(t=>{const e=visibleAt(seven,t);return e&&unaltered(e,m,t);})&&
    exceptions.filter(e=>e.status!=='cancelled').every(e=>{
      const item=visibleAt(seven,ms(e.originalStartTime));
      return !!item&&item.id===e.id&&same(essential(item),essential(e));
    }),early);
  return {a:{parent:m,history:seven.filter(x=>ms(x.originalStartTime)<jan),exceptions},
    b:{parent:n,history:eleven,exceptions:all.filter(x=>x.recurringEventId===n.id)},
    from:a.digest,time:new Date().toISOString()};
}

async function destinations(a:Scope881,s:State88,api:MaintenanceApi){
  const newLessons=await Promise.all([a.new7,a.new10].map(step=>api.read(step.id)));
  for(const [i,e] of newLessons.entries()){
    const st=i?a.new10:a.new7;
    expect(e&&safe(e)&&e.etag===s.progress[i?7:5].completed[0]&&matches88(e,st),mismatch);
  }
}
async function january(a:Scope881,api:MaintenanceApi,after:boolean){
  const rows:E[]=await api.list({...range(jan-1800000,jan+4*week-1800000),singleEvents:'true'});
  for(const t of times(jan,4)){
    for(const [delta,id] of [[-1800000,a.new7.id],[9000000,a.new10.id],[14400000,'']] as const){
      const found=rows.filter(e=>e.status!=='cancelled'&&ms(e.start)===t+delta);
      expect(id?found.length===1&&found[0].recurringEventId===id:!found.length,mismatch);
    }
    const at7=rows.filter(e=>e.status!=='cancelled'&&ms(e.start)===t);
    expect(after?!at7.length:at7.length===1&&at7[0].recurringEventId===a.old7.id,early);
  }
}

// An interruption after any PATCH is resolved by re-reading the actual
// instances. Only regenerated, unchanged slots qualify. Never cancel a master.
async function recoverHistory(step:Step86,backup:Snap,m:E,api:MaintenanceApi,
  all:E[],strict=false) {
  const msg=startOf(step)===first?early:late;
  const expected=dates(step),current=await instances(api,m,startOf(step));
  const slots=times(startOf(step),msg===early?23:20);
  expect(!current.some(e=>ms(e.originalStartTime)>=jan||!slots.includes(ms(e.originalStartTime))),msg);
  const changes:{e:E;body:E}[]=[];
  for(const t of slots){
    const e=visibleAt(current,t),before=visibleAt(backup.history,t);
    if(!e){
      expect(expected.includes(t),msg);
      continue;
    }
    const cancel=expected.includes(t);
    if(!cancel){
      expect(before&&safe(e)&&ms(e.start)===t&&ms(e.end)===t+1800000,msg);
      if(same(essential(before),essential(e))&&same(content(before),content(e)))continue;
      // A split may regenerate a formerly edited occurrence from the master.
      // Restore only an authenticated old exception in that exact slot.
      expect(msg===early&&backup.exceptions.some(x=>x.id===before.id)&&
        !before.attachments?.length&&!before.conferenceData&&!before.attendees?.length&&
        ms(before.start)===t&&ms(before.end)===t+1800000,msg);
    }
    expect(!strict&&unaltered(e,m,t)&&!all.some(x=>x.id===e.id&&x.recurringEventId===m.id&&x.status!=='cancelled'),msg);
    if(m.id===backup.parent.id&&msg===late){
      // The source ID, exact occurrence and its saved revision must still agree.
      expect(before&&before.id===e.id&&before.etag===e.etag&&same(content(e),content(before)),msg);
    }else{
      expect(msg===early&&Date.parse(e.updated)===Date.parse(m.updated)&&same(content(e),content(m)),msg);
      if(cancel)expect(backup.exceptions.some(x=>x.status==='cancelled'&&ms(x.originalStartTime)===t),early);
    }
    changes.push({e,body:cancel?{status:'cancelled'}:content(before!)});
  }
  if(!changes.length){
    historyCheck(step,m,current,slots.length,true,backup);
    return;
  }
  // If-Match on each child makes a concurrent user edit a conflict. In
  // particular, a timeout after a write is never a reason for a blind retry.
  for(const {e,body} of changes){
    try{await api.patch(e.id,body,e.etag);}
    catch{
      const rows=await instances(api,m,startOf(step));
      const saved=visibleAt(rows,ms(e.originalStartTime));
      expect(body.status==='cancelled'?!saved:saved&&same(content(saved),body),msg);
    }
  }
  const saved=await instances(api,m,startOf(step));
  expect(!saved.some(e=>ms(e.originalStartTime)>=jan),msg);
  historyCheck(step,m,saved,slots.length,true,backup);
}

async function master7(a:Scope881,all:E[],r:Receipt881,api:MaintenanceApi){
  const initial=r.backup.a.parent;
  let old=all.find(e=>e.id===a.old7.id);
  if(!old||old.status==='cancelled'&&(!old.updated||!old.etag))old=await api.read(a.old7.id)||old;
  if(old&&old.status!=='cancelled'){
    expect(owned(old,a.old7)&&same(old.extendedProperties||{},initial.extendedProperties||{}),early);
    return old;
  }
  // Google may retire a split parent and assign a new ID to its finite
  // history. Only accept an unambiguous pair physically tied to our write.
  expect(!!r.intent&&old?.status==='cancelled'&&Date.parse(old.updated)>=r.intent!-30000&&Date.parse(old.updated)<r.intent!+300000,early);
  const found=all.filter(e=>!e.recurringEventId&&owned(e,a.old7)&&bounded(e,a.old7)&&
    Date.parse(e.created)===Date.parse(initial.created)&&Date.parse(e.updated)===Date.parse(old!.updated)&&
    e.etag===old!.etag&&same(essential(e),essential(initial)));
  expect(found.length===1,early);
  return found[0];
}
async function stop7(a:Scope881,api:MaintenanceApi,r:Receipt881,save:(r:Receipt881)=>Promise<void>){
  const step=a.old7;
  let all=await calendar(api),m=await master7(a,all,r,api);
  if(!bounded(m,step)){
    expect(!r.verified?.includes(6)&&m.id===step.id&&m.etag===step.before!.etag&&
      same(m.recurrence,step.before!.recurrence)&&Date.now()<jan,early);
    const rows=all.filter(x=>x.recurringEventId===step.id);
    expect(rows.length===r.backup.a.exceptions.length&&rows.every(e=>r.backup.a.exceptions.some(o=>o.id===e.id&&same(o,e))),early);
    await january(a,api,false);
    const previous=await instances(api,m,first);
    historyCheck(step,m,previous,23,true,r.backup.a);
    expect(times(jan,8).every(t=>{const e=visibleAt(previous,t);return e&&unaltered(e,m,t);}),early);
    r.intent=Date.now();await save(r);
    // Do not send DTSTART or DTEND again for this old split series. Keep
    // exactly the approved Thursdays before 04 Jan, even if 31 Dec was off.
    const rule=step.before!.recurrence[0]+';UNTIL=20270104T025959Z';
    const alternatives=[[rule],[rule,'EXDATE:'+dates(step).map(stamp).join(',')]];
    for(const [n,recurrence] of alternatives.entries()){
      const fresh=await api.read(step.id);
      expect(fresh&&owned(fresh,step)&&fresh.etag===step.before!.etag&&same(fresh.recurrence,step.before!.recurrence),early);
      let problem:unknown;
      try{await api.patch(step.id,{recurrence},fresh.etag);}catch(e){problem=e;}
      all=await calendar(api);m=await master7(a,all,r,api);
      if(bounded(m,step))break;
      if(n||!(problem instanceof InvalidCalendarChange86&&problem.canReformat)||m.etag!==fresh.etag)
        throw new MaintenanceError('O Google ainda exibe a aula antiga das 7h30. As aulas novas estão salvas.');
    }
  }
  expect(bounded(m,step),early);
  await recoverHistory(step,r.backup.a,m,api,all);
  return m;
}
function validateReceipt(r:Receipt881,a:Scope881){
  expect(r.digest===a.digest&&r.backup.from===a.digest&&hash(r.backup)===r.checksum&&r.backup.a.parent.id===a.old7.id,mismatch);
}
export async function repairCalendar881(a:Scope881,s:State88,api:MaintenanceApi,prior:Receipt881|undefined,
  save:(r:Receipt881)=>Promise<void>,signature=replacementSignature){
  await destinations(a,s,api);
  let all=await calendar(api);
  let r=prior;
  if(!r){
    await january(a,api,false);
    const backup=await snapshot(a,s,api,all,signature);
    r={digest:a.digest,backup,checksum:hash(backup),verified:[]};
    await save(r);
  }
  validateReceipt(r,a);
  const eleven=master11(a,all,signature);
  expect(eleven.id===r.backup.b.parent.id&&same(essential(eleven),essential(r.backup.b.parent)),late);
  await recoverHistory(a.old11,r.backup.b,eleven,api,all,!!r.verified?.includes(8));
  r.verified=Array.from(new Set([...(r.verified||[]),8]));await save(r);
  await destinations(a,s,api);
  await stop7(a,api,r,save);
  r.verified=[6,8];await save(r);
  all=await calendar(api);
  const m=await master7(a,all,r,api);
  expect(bounded(m,a.old7),early);
  await Promise.all([
    destinations(a,s,api),january(a,api,true),
    recoverHistory(a.old7,r.backup.a,m,api,all,true),
    recoverHistory(a.old11,r.backup.b,master11(a,all,signature),api,all,true)
  ]);
  return {verified:[6,8]};
}
