import type {Student} from '@/types/models';
import {maintenanceHash,MaintenanceError} from '@/lib/calendar/personal-maintenance';
import {needsCheck862} from './check862';
import type {Journal86} from './execute';
import {revision86} from './plan';

// The hold belongs to a registration, not to a name or time slot. Only the
// server can derive it, from a confirmed refusal in the original batch.
export type Manual863={studentId:string;seriesIds:string[]};
const stop=():never=>{throw new MaintenanceError('Não foi possível identificar com segurança o cadastro para ajuste manual. Nenhuma aula foi alterada.');};
export function manualFromRefusal863(j:Journal86,receipt:any,students:Student[]):Manual863|undefined {
  if(!needsCheck862(j)||receipt?.outcome!=='refused')return;
  if(receipt.code!==400||receipt.closed||receipt.prior!==j.digest||!receipt.protectedHash||
    maintenanceHash(j.plan)!==j.digest||j.plan.revision!==revision86(students))return stop();
  const {rows}=j.plan.view;
  const at=(day:number,start:string)=>rows.filter(r=>r.day===day&&r.start===start);
  const originals=at(1,'09:00'),second=at(3,'09:30');
  const name=originals[0]?.before[0];
  if(originals.length!==1||originals[0].action!=='close'||originals[0].before.length!==1||!name||
     second.length!==1||second[0].before.length!==1||second[0].before[0]!==name||
     ![1,3].every(day=>at(day,'09:30').length===1&&at(day,'09:30')[0].after.includes(name)))return stop();
  const matches=students.filter(s=>s.name===name);
  if(matches.length!==1||matches[0].status!=='ACTIVE')return stop();
  const studentId=matches[0].id;
  const targets=j.plan.updates.filter(u=>u.id===studentId);
  const slots=targets[0]?.schedule86.slots;
  if(targets.length!==1||slots?.length!==2||![1,3].every(day=>slots.some(s=>s.day===day&&s.start==='09:30')))return stop();
  const wed=j.plan.steps.filter(s=>{
    if(s.kind!=='patch'||!s.before?.start?.dateTime)return false;
    const local=new Date(Date.parse(s.before.start.dateTime)-10800000);
    return local.getUTCDay()===3&&local.getUTCHours()===9&&local.getUTCMinutes()===30;
  });
  if(wed.length!==1||!wed[0].id||wed[0].id===j.plan.steps[4].id)return stop();
  return {studentId,seriesIds:[j.plan.steps[4].id,wed[0].id]};
}

export function savedManual863(value:any):Manual863|undefined {
  if(value==null||Object.keys(value).length===0)return;
  if(typeof value.studentId!=='string'||!value.studentId||!Array.isArray(value.seriesIds)||
     value.seriesIds.length!==2||new Set(value.seriesIds).size!==2||
     value.seriesIds.some((id:unknown)=>typeof id!=='string'||!id))return stop();
  return {studentId:value.studentId,seriesIds:value.seriesIds};
}
