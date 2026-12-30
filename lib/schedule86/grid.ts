import {checkSeries862,needsCheck862} from './check862';
import type {Student} from '@/types/models';
import {MaintenanceError,maintenanceHash,type MaintenanceApi} from '@/lib/calendar/personal-maintenance';
import {currentPause} from '@/lib/students/lifecycle';
import {buildPlan86,revision86,type Plan86} from './plan';
import {days86,readSlots86,type Slot86,type Command86} from './shared';
import {verifyProgress86,type Journal86} from './execute';

const label=(s:Slot86)=>days86[s.day]+' '+s.start;
const key=(s:Slot86)=>s.day+'@'+s.start;
const shape=(v:Slot86[])=>v.map(key).sort().join(',');
const changed=():never=>{throw new MaintenanceError('A operação salva ou a grade original mudou. Preserve a operação para conferência.');};

// Match only the approved weekly patterns in the original January batch.
// No names, Google IDs or student IDs shipped in the application. This is a
// one-time conversion, never a rounding rule for future individual lessons.
const approved=new Map<string,[string,string]>([
  ['2@07:00,4@07:00',['07:00','07:30']],
  ['2@07:00,5@07:30',['07:00','07:30']],
  ['1@08:00,3@08:00,5@08:00',['08:00','08:30']],
  ['1@07:30,2@06:30,3@07:30,4@10:00',['10:00','10:30']]
]);
export function needsReview86(j:Journal86){
  return !j.done&&!j.plan.gridVersion&&j.plan.command.kind==='all';
}
export function binding86(j:Journal86){
  return {id:j.operationId,digest:j.digest,progress:maintenanceHash([j.completed,j.attempted,j.done])};
}

function migration(j:Journal86,command:Command86,students:Student[]){
  if(!needsReview86(j)||command.kind!=='all'||command.from!=='2027-01-04'||
    maintenanceHash(command)!==maintenanceHash(j.plan.command)||j.plan.revision!==revision86(students)||
    maintenanceHash(j.plan)!==j.digest||j.plan.updates.length!==25||j.plan.view.visits!==53||
    j.completed.length!==4||j.attempted!==4||j.plan.steps.length!==38)changed();
  const initial=new Map<string,Slot86[]>(), moves:string[]=[],used=new Set<string>();
  for(const u of j.plan.updates){
    const student=students.find(s=>s.id===u.id&&s.status==='ACTIVE'&&!currentPause(s));
    const slots=student&&readSlots86(student);
    if(!student||!slots||initial.has(u.id)||shape(slots)!==shape(u.schedule86.slots))return changed();
    const profile=shape(slots),rule=approved.get(profile);
    if(rule){
      if(used.has(profile))changed();
      used.add(profile);
      moves.push(student.name+' · '+slots.filter(s=>s.start===rule[0]).map(s=>days86[s.day]).join(', ')+' · '+rule[0]+' → '+rule[1]);
    }
    initial.set(u.id,u.schedule86.slots.map(s=>{
      if(s.start>='12:00')return {...s};
      const start=rule&&s.start===rule[0]?rule[1]:s.start;
      const end=String(Number(start.slice(0,2))+1).padStart(2,'0')+start.slice(2);
      return {day:s.day,start,end};
    }));
  }
  if(used.size!==approved.size||initial.size!==25)changed();
  return {initial,moves:moves.sort((a,b)=>a.localeCompare(b,'pt-BR'))};
}

function overlap(a:Slot86,b:Slot86){
  if(a.day!==b.day||a.end<=b.start||a.start>=b.end)return;
  if(a.start===b.start&&a.end===b.end)return;
  throw new MaintenanceError(label(a)+'–'+a.end+' coincide com '+b.start+'–'+b.end+
    '. Use o mesmo bloco para agrupar os alunos ou escolha um horário livre.');
}
export function validateGrid86(plan:Plan86,students:Student[]){
  const rows=plan.view.rows.filter(r=>r.action!=='close'&&r.after.length);
  for(const [i,row] of rows.entries()){
    for(const other of rows.slice(i+1))overlap(row,other);
  }
  const command=plan.command;
  if(command.kind==='student'){
    // A peer may have a fixed reservation even if this week's lesson was removed.
    const requested=plan.updates.find(u=>u.id===command.studentId)?.schedule86.slots||command.slots;
    for(const peer of students){
      if(peer.id===command.studentId||peer.status!=='ACTIVE'||currentPause(peer))continue;
      for(const other of readSlots86(peer)||[])for(const slot of requested)overlap(slot,other);
    }
  }
  const full=rows.filter(r=>r.after.length===3),extra=rows.filter(r=>r.after.length>3);
  if(full.length)plan.view.warnings.push('Horários com 3 alunos · '+full.map(label).join(', ')+'.');
  for(const row of extra)plan.view.warnings.push(label(row)+' já tem pelo menos 3 alunos. Confira a previsão de '+row.after.length+' participantes.');
  return rows;
}
export async function gridPlan86(command:Command86,students:Student[],api:MaintenanceApi,prior?:Journal86,now=new Date().toISOString(),inspectOnly=false){
  const replacement=prior?migration(prior,command,students):undefined;
  const isolated=prior&&needsCheck862(prior);
  // Validate the four saved writes independently. The attempted fifth is
  // covered by a stricter, read-only check, never waived or auto-replayed.
  if(prior)await verifyProgress86(isolated?{...prior,attempted:undefined}:prior,api);
  const series=isolated?await checkSeries862(prior,api):undefined;
  if(series?.state==='open'&&!inspectOnly)
    throw new MaintenanceError('A série de segunda às 9h ainda está ativa. Atualize a página e use Conferir aula das 9h.');
  if(inspectOnly&&!series)changed();
  const plan=await buildPlan86(command,students,api,now,{initial:replacement?.initial});
  plan.gridVersion=1;
  const rows=validateGrid86(plan,students);
  if(prior&&replacement){
    if(plan.view.students!==25||plan.view.visits!==53||rows.length!==30||rows.some(r=>r.after.length>3)||
       rows.reduce((n,r)=>n+r.after.length,0)!==53||plan.updates.length!==25||
       prior.plan.view.exceptions.some(item=>!plan.view.exceptions.includes(item)))changed();
    for(const row of rows){
      const target=plan.updates.filter(u=>u.schedule86.slots.some(s=>key(s)===key(row)&&s.end===row.end));
      const expected=target.map(u=>students.find(s=>s.id===u.id)!.name).sort();
      if(maintenanceHash(expected)!==maintenanceHash([...row.after].sort()))changed();
    }
    plan.replaced=binding86(prior);
    if(series){
      const id=prior.plan.steps[4].id;
      const row=rows.find(r=>r.day===1&&r.start==='09:30');
      if(!row||row.end!=='10:30'||rows.some(r=>r.day===1&&r.start==='09:00'))changed();
      plan.series862=series;
      if(series.state==='closed'){
        if(plan.steps.some(s=>s.id===id)||plan.view.rows.some(r=>r.day===1&&r.start==='09:00'))changed();
        plan.view.warnings.unshift('4 etapas anteriores e encerramento das 9h conferidos. A nova grade tem 30 blocos sem sobreposição.',...replacement.moves);
        return plan;
      }
    }
    // Resolve the rejected closure before any other writes. All source versions
    // and the four confirmed results were checked before deriving the new steps.
    const blocked=prior.plan.steps[prior.attempted!];
    const pos=plan.steps.findIndex(step=>step.kind==='patch'&&step.id===blocked.id&&step.body.recurrence&&
      step.before?.etag===blocked.before?.etag&&maintenanceHash(step.body.recurrence)===maintenanceHash(blocked.body.recurrence));
    if(pos<0)changed();
    plan.steps.unshift(...plan.steps.splice(pos,1));
    plan.view.warnings.unshift('4 etapas anteriores conferidas. A nova grade tem 30 blocos sem sobreposição. As aulas da manhã terão 1 hora.',
      ...replacement.moves);
  }
  return plan;
}
