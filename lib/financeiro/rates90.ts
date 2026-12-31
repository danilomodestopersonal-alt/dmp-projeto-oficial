import type {Student} from "@/types/models";
import type {FinanceData,PersonalInvoice} from "@/types/financeiro";

export type Rate90={from:string;amount:number};
export type Rates90={base:number;changes:Rate90[]};
export type Fee90=Rate90 & {studentId:string;previous:number;dueDay:number;rates?:Rates90};
export type FeeView90=Rate90 & {old:number;updated:string[];protected:string[];until?:string};

export function parseMoney90(raw:string){
  const v=raw.trim().replace(/^R\$\s*/i,'');
  if(!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(v)&&!/^\d+\.\d{1,2}$/.test(v))return NaN;
  const n=Number((v.includes(',')||/\.\d{3}$/.test(v)?v.replace(/\./g,''):v).replace(',','.'));
  return validMoney90(n)?n:NaN;
}
export function validMoney90(n:unknown):n is number{
  return typeof n==='number'&&n>=0&&Number.isSafeInteger(Math.round(n*100))&&Math.abs(n*100-Math.round(n*100))<1e-6;
}
export const labelMonth90=(m:string)=>m.slice(5)+'/'+m.slice(0,4);
export const money90=(amount:number)=>amount.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
export function rateAt90(s:Student,month:string){
  const r=s.monthlyRates90;
  if(!r)return s.monthlyAmount;
  return r.changes.filter(c=>c.from<=month).at(-1)?.amount??r.base;
}
export function withRate90(s:Student,change:Rate90):Student{
  const base=s.monthlyRates90?.base??s.monthlyAmount!;
  const changes=[...(s.monthlyRates90?.changes||[]).filter(c=>c.from!==change.from),
    {from:change.from,amount:change.amount}].sort((a,b)=>a.from.localeCompare(b.from));
  return {...s,monthlyAmount:changes.at(-1)!.amount,monthlyRates90:{base,changes}};
}
export function protected90(data:FinanceData,i:PersonalInvoice){
  return !['OPEN','REOPENED'].includes(data.competences[i.competence]?.status)
    ||!!i.excludedFromTotals||!!i.cancellation?.active||!Array.isArray(i.payments)||i.payments.length>0
    ||!!data.carriedPendencies?.some(p=>p.sourceEntryId===i.id)
    ||!!data.priorPlanning?.some(p=>p.active&&p.sourceId===i.id);
}

// An old tab saving the entire Finance document may have read a new Finance
// revision and an older student roster. Never let that reset a managed rate.
export function ratesPreserved90(before:FinanceData,after:FinanceData,people:Student[]){
  const managed=new Map(people.filter(s=>s.monthlyRates90).map(s=>[s.id,s]));
  if(!managed.size)return true;
  const previous=new Map(before.personalInvoices.map(i=>[i.id,i]));
  for(const row of after.personalInvoices){
    const s=row.studentId&&managed.get(row.studentId);
    if(!s||!s.monthlyRates90||row.excludedFromTotals||row.cancellation?.active)continue;
    const orig=previous.get(row.id);
    if(orig&&orig.expectedAmount===row.expectedAmount)continue;
    if(orig&&(protected90(before,orig)||row.competence<s.monthlyRates90.changes[0].from))return false;
    if(row.expectedAmount!==rateAt90(s,row.competence))return false;
  }
  return true;
}

// While Google is responding, allow payments and closing/cancellation, but
// prevent replacing the agreed price or the identity of the same open bill.
export function feeEdits90(before:FinanceData,after:FinanceData){
  const existing=new Map((before.personalInvoices||[]).map(i=>[i.id,i]));
  const changes:PersonalInvoice[]=[];
  for(const row of after.personalInvoices||[]){
    const prior=existing.get(row.id);
    existing.delete(row.id);
    if(!prior)changes.push(row);
    else if(prior.studentId!==row.studentId||prior.competence!==row.competence||
      prior.expectedAmount!==row.expectedAmount||prior.dueDay!==row.dueDay)changes.push(prior,row);
  }
  return changes.concat([...existing.values()]);
}
