import {checkSeries862,needsCheck862} from './check862';
import type {Manual863} from './manual863';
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

// Identify the four profiles in the signed-off January plan. Their seven
// starts on the hour must survive the migration without any rounding.
const originals=new Set([
  '2@07:00,4@07:00','2@07:00,5@07:30','1@08:00,3@08:00,5@08:00',
  '1@07:30,2@06:30,3@07:30,4@10:00'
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
  const initial=new Map<string,Slot86[]>(),used=new Set<string>();
  for(const u of j.plan.updates){
    const student=students.find(s=>s.id===u.id&&s.status==='ACTIVE'&&!currentPause(s));
    const slots=student&&readSlots86(student);
    if(!student||!slots||initial.has(u.id)||shape(slots)!==shape(u.schedule86.slots))return changed();
    const profile=shape(slots);
    if(originals.has(profile)){
      if(used.has(profile))changed();
      used.add(profile);
    }
    initial.set(u.id,u.schedule86.slots.map(s=>({...s})));
  }
  if(used.size!==originals.size||initial.size!==25)changed();
  return {initial};
}

export function validateGrid86(plan:Plan86){
  const rows=plan.view.rows.filter(r=>r.action!=='close'&&r.after.length);
  // A 07:30 class and an 08:00 class can run concurrently. Only a second
  // series at the very same start would split a single card in two.
  const seen=new Set<string>();
  for(const row of rows){
    if(seen.has(key(row)))throw new MaintenanceError('Há duas aulas com o mesmo início em '+label(row)+'.');
    seen.add(key(row));
  }
  return rows;
}
export async function gridPlan86(command:Command86,students:Student[],api:MaintenanceApi,prior?:Journal86,now=new Date().toISOString(),inspectOnly=false,manual?:Manual863,known88?:Plan86['links87']){
  const replacement=prior?migration(prior,command,students):undefined;
  const isolated=prior&&needsCheck862(prior);
  if(prior&&manual&&(!isolated||inspectOnly||!replacement?.initial.has(manual.studentId)))changed();
  // Recheck the four committed writes. The refused fifth is either separately
  // verified (legacy flow) or entirely outside this newly approved plan.
  if(prior)await verifyProgress86(isolated?{...prior,attempted:undefined}:prior,api);
  const series=isolated&&!manual?await checkSeries862(prior,api):undefined;
  if(series?.state==='open'&&!inspectOnly)
    throw new MaintenanceError('A série de segunda às 9h ainda está ativa. Atualize a página e use Conferir aula das 9h.');
  if(inspectOnly&&!series)changed();
  const plan=await buildPlan86(command,students,api,now,{initial:replacement?.initial,manual,known88});
  plan.gridVersion=1;
  const rows=validateGrid86(plan);
  if(prior&&replacement){
    const expectedSlots=[...replacement.initial].filter(([id])=>id!==manual?.studentId);
    const visits=expectedSlots.reduce((n,[,slots])=>n+slots.length,0);
    const blocks=new Set(expectedSlots.flatMap(([,slots])=>slots.map(key)));
    if(plan.view.students!==expectedSlots.length||plan.view.visits!==visits||rows.length!==blocks.size||rows.length!==(manual?33:35)||
       rows.reduce((n,r)=>n+r.after.length,0)!==visits||plan.updates.length!==expectedSlots.length||
       expectedSlots.some(([id,slots])=>maintenanceHash(slots)!==maintenanceHash(plan.updates.find(u=>u.id===id)?.schedule86.slots))||
       prior.plan.view.exceptions.some(item=>!plan.view.exceptions.includes(item)))changed();
    for(const row of rows){
      const target=plan.updates.filter(u=>u.schedule86.slots.some(s=>key(s)===key(row)&&s.end===row.end));
      const expected=target.map(u=>students.find(s=>s.id===u.id)!.name).sort();
      if(maintenanceHash(expected)!==maintenanceHash([...row.after].sort()))changed();
    }
    plan.replaced=binding86(prior);
    if(manual){
      if(plan.view.students!==24||visits!==51||!plan.view.manualName||
         plan.view.rows.some(r=>r.before.includes(plan.view.manualName!)||r.after.includes(plan.view.manualName!))||
         plan.steps.some(s=>s.id===prior.plan.steps[4].id))changed();
      plan.view.warnings.unshift('4 etapas anteriores conferidas. A grade tem '+rows.length+' horários de início.');
      return plan;
    }
    if(series){
      const id=prior.plan.steps[4].id;
      const row=rows.find(r=>r.day===1&&r.start==='09:30');
      if(!row||row.end!=='10:30'||rows.some(r=>r.day===1&&r.start==='09:00'))changed();
      plan.series862=series;
      if(series.state==='closed'){
        if(plan.steps.some(s=>s.id===id)||plan.view.rows.some(r=>r.day===1&&r.start==='09:00'))changed();
        plan.view.warnings.unshift('4 etapas anteriores e encerramento das 9h conferidos. A grade tem '+rows.length+' horários de início.');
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
    plan.view.warnings.unshift('4 etapas anteriores conferidas. A grade tem '+rows.length+' horários de início.');
  }
  return plan;
}
