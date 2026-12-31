import {rateAt90} from "@/lib/financeiro/rates90";
import type {Student} from '@/types/models';
import type {FinanceData,PersonalInvoice} from '@/types/financeiro';

export type PausePeriod={id:string;from:string;effectiveAt?:string;expectedReturn?:string;resumedOn?:string;billingFrom?:string;issuedIds:string[]};
export type StudentLifecycle={revision:string;periods:PausePeriod[];billingStart?:string;issuedIds?:string[];pending?:{operationId:string;kind:'pause'|'resume';digest:string}};
export const saoPauloDate=(date=new Date())=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo'}).format(date);
export function validDate(value:unknown):value is string {return typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value+'T12:00:00Z'))&&new Date(value+'T12:00:00Z').toISOString().slice(0,10)===value;}
export function currentPause(student:Student){return student.lifecycle?.periods.find(p=>!p.resumedOn);}
export function pauseLabel(student:Student,date=saoPauloDate()){
 const p=currentPause(student);
 if(student.lifecycle?.pending)return student.lifecycle.pending.kind==='pause'?'Inativo · agenda pendente':'Inativo · reativação pendente';
 if(!p)return '';
 return 'Inativo · retirada das aulas a partir de '+p.from.split('-').reverse().join('/');
}
export function billingAllowed(student:Student,competence:string){
 if(student.lifecycle&&student.status!=='ACTIVE')return false;
 if(student.lifecycle?.billingStart&&competence<student.lifecycle.billingStart)return false;
 return !(student.lifecycle?.periods||[]).some(p=>competence>=p.from.slice(0,7)&&(!p.resumedOn||competence<(p.billingFrom||p.resumedOn.slice(0,7))));
}
export const invoiceFrozen=(student:Student,invoice:PersonalInvoice)=>Boolean(student.lifecycle?.issuedIds?.includes(invoice.id)||student.lifecycle?.periods.some(p=>p.issuedIds.includes(invoice.id)));
export function lifecyclePreserved(before:Student[],after:Student[]){
 const stable=(s:Student)=>JSON.stringify(s.lifecycle??null);
 return before.every(s=>{const next=after.find(n=>n.id===s.id);if(next&&s.status!==next.status)return false;return s.lifecycle?Boolean(next&&stable(s)===stable(next)&&s.status===next.status&&(!s.lifecycle.pending||['financialActive','monthlyAmount','financeDueDay','trainingSchedule'].every(k=>s[k as keyof Student]===next[k as keyof Student]))):!next||stable(next)==='null';})&&after.every(s=>before.some(n=>n.id===s.id)||!s.lifecycle);
}
// A stale browser may not create an automatic obligation for a suspended month.
export function pausedBillingPreserved(before:FinanceData,after:FinanceData,students:Student[]){
 const existing=new Set((before?.personalInvoices||[]).map(i=>i.id));
 return (after.personalInvoices||[]).every(i=>existing.has(i.id)||!i.studentId||!students.some(s=>s.id===i.studentId&&!billingAllowed(s,i.competence)));
}
export function filterPausedGeneration(before:FinanceData,after:FinanceData,students:Student[]){
 const existing=new Set(before.personalInvoices.map(i=>i.id));
 const personalInvoices=after.personalInvoices.filter(i=>existing.has(i.id)||!i.studentId||!students.some(s=>s.id===i.studentId&&!billingAllowed(s,i.competence)));
 // Only a newly generated competence may inherit a scheduled fee. Existing
 // invoices (including paid, paused and cancelled months) are never regenerated.
 for(const month of Object.keys(after.competences||{})){
   if(before.competences?.[month]||after.competences[month].status!=='OPEN')continue;
   for(const s of students){
     if(!s.monthlyRates90||s.status!=='ACTIVE'||!s.financialActive||!s.financeDueDay||
       !billingAllowed(s,month)||(s.startDate&&s.startDate.slice(0,7)>month))continue;
     const amount=rateAt90(s,month);
     if(amount===undefined)continue;
     const linked=personalInvoices.filter(i=>i.competence===month&&i.studentId===s.id);
     if(linked.length===1){
       const row=linked[0];
       if(!existing.has(row.id)&&!row.payments?.length&&!row.excludedFromTotals&&!row.cancellation?.active)
         personalInvoices[personalInvoices.indexOf(row)]={...row,expectedAmount:amount,dueDay:s.financeDueDay};
     }else if(!linked.length&&!personalInvoices.some(i=>i.competence===month&&!i.studentId&&
       i.studentName.trim().toLowerCase()===s.name.trim().toLowerCase())){
       personalInvoices.push({id:'monthly90-'+month+'-'+s.id,studentId:s.id,studentName:s.name.trim(),
         competence:month,expectedAmount:amount,dueDay:s.financeDueDay,payments:[],profileManaged:true,autoRenew:true,excludedFromTotals:false});
     }
   }
 }
 return personalInvoices.length===after.personalInvoices.length&&personalInvoices.every((v,i)=>v===after.personalInvoices[i])?after:{...after,personalInvoices};
}
