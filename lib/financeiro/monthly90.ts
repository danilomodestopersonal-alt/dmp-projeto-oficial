import type {PoolClient} from 'pg';
import type {Student} from '@/types/models';
import type {FinanceData,PersonalInvoice} from '@/types/financeiro';
import {MaintenanceError,maintenanceHash as hash} from '@/lib/calendar/personal-maintenance';
import {billingAllowed,invoiceFrozen,saoPauloDate} from '@/lib/students/lifecycle';
import {validRoster} from '@/lib/students/validate.cjs';
import {rateAt90,withRate90,validMoney90,protected90,money90,labelMonth90,type Fee90,type FeeView90} from './rates90';

type Reader=Pick<PoolClient,'query'>;
const invalid=(message:string,status=409):never=>{throw new MaintenanceError(message,status);};
const conflict=():never=>invalid('A mensalidade ou a cobrança mudou. Reabra a edição para conferir os valores.');
const key=(id:string)=>'dmp_monthly90:'+id;
const normalize=(name:string)=>name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase().replace(/\s+/g,' ');
const month=(v:unknown):v is string=>typeof v==='string'&&/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(v);
export type Change90={fee:Fee90;view:FeeView90;source:string;today:string};
type Receipt90={change:Change90;digest:string;combined:boolean;done?:boolean;before?:unknown};
export async function read90(db:Reader,id:string,lock=false){
  const row=(await db.query('SELECT payload FROM dmp_data WHERE id=$1'+(lock?' FOR UPDATE':''),[id])).rows[0];
  return typeof row?.payload==='string'?JSON.parse(row.payload):row?.payload;
}
async function write(db:Reader,id:string,value:unknown){
  await db.query('INSERT INTO dmp_data(id,payload,updated_at) VALUES($1,$2,clock_timestamp()) '+
    'ON CONFLICT(id) DO UPDATE SET payload=EXCLUDED.payload,updated_at=clock_timestamp()',[id,JSON.stringify(value)]);
}
function validateFinance(f:FinanceData){
  if(f?.version!==1||!Array.isArray(f.personalInvoices)||!f.competences||!Array.isArray(f.history||[]))
    invalid('Não foi possível ler o Financeiro. Nenhuma mensalidade foi alterada.',503);
}
function target(people:Student[],fee:Fee90){
  if(!validRoster(people)||!fee||typeof fee.studentId!=='string'||!month(fee.from)||!validMoney90(fee.amount))
    return invalid('Confira o aluno, o mês e o valor com até duas casas decimais.',400);
  const s=people.find(x=>x.id===fee.studentId);
  if(!s||s.status!=='ACTIVE'||s.lifecycle?.pending||!s.financialActive||!validMoney90(s.monthlyAmount)||
    !s.financeDueDay||!Number.isInteger(s.financeDueDay)||s.financeDueDay<1||s.financeDueDay>31||
    !billingAllowed(s,fee.from)||s.startDate&&s.startDate.slice(0,7)>fee.from)
    return invalid('Confira a ativação financeira e o vencimento no cadastro deste aluno.');
  if(s.monthlyAmount!==fee.previous||s.financeDueDay!==fee.dueDay||hash(s.monthlyRates90)!==hash(fee.rates))return conflict();
  return s;
}
// Only the student's own invoice IDs can be affected. The preview is bound to
// the amounts and statuses that were reviewed, not to unrelated account edits.
export function prepare90(people:Student[],f:FinanceData,input:Fee90,today=saoPauloDate().slice(0,7)){
  validateFinance(f);
  const s=target(people,input);
  const {from,amount}=input;
  if(from<today)return invalid('Escolha o mês atual ou um mês futuro.',400);
  const old=rateAt90(s,from)!;
  if(old===amount)return invalid('O valor já está previsto para esse mês. Deixe o novo valor em branco para alterar apenas os horários.',400);
  const fee:Fee90={studentId:s.id,from,amount,previous:s.monthlyAmount!,dueDay:s.financeDueDay!,rates:s.monthlyRates90};
  const until=s.monthlyRates90?.changes.find(c=>c.from>from)?.from;
  const inRange=(m:string)=>m>=from&&(!until||m<until);
  const rows=f.personalInvoices.filter(i=>inRange(i.competence)&&i.studentId===s.id);
  if(f.personalInvoices.some(i=>inRange(i.competence)&&!i.studentId&&!i.excludedFromTotals&&normalize(i.studentName)===normalize(s.name)))
    return invalid('Há uma mensalidade ainda sem vínculo com o cadastro. Confira o Financeiro antes de alterar o valor.');
  const view:FeeView90={amount,old,from,until,updated:[],protected:[]};
  const months=Array.from(new Set([...Object.keys(f.competences).filter(inRange),...rows.map(i=>i.competence)])).sort();
  for(const m of months){
    const matches=rows.filter(i=>i.competence===m);
    if(matches.filter(i=>!i.excludedFromTotals).length>1)return invalid('Há mais de uma cobrança do aluno em '+labelMonth90(m)+'. Confira o Financeiro.');
    const i=matches.find(i=>!i.excludedFromTotals);
    if(!month(m)||!billingAllowed(s,m)||!['OPEN','REOPENED'].includes(f.competences[m]?.status)||
      (matches.length&&!i)||matches.some(r=>r.cancellation?.active)||i&&(protected90(f,i)||invoiceFrozen(s,i))){
      view.protected.push(m);
    }else if(!i||i.expectedAmount!==amount)view.updated.push(m);
  }
  const source=hash({name:s.name,rows:rows.map(i=>[i.id,i.competence,i.expectedAmount,i.dueDay,!!i.excludedFromTotals]).sort()});
  return {fee,view,source,today};
}
export async function prepareFee90(db:Reader,fee:Fee90):Promise<Change90>{
  return prepare90(await read90(db,'students'),await read90(db,'finance_v1'),fee);
}
export function match90(people:Student[],finance:FinanceData,change:Change90){
  if(hash(prepare90(people,finance,change.fee))!==hash(change))conflict();
}
export async function reserveFee90(db:Reader,id:string,digest:string,change:Change90,combined:boolean){
  if(await read90(db,key(id),true))conflict();
  await write(db,key(id),{change,digest,combined});
}
export async function storedFee90(db:Reader,id:string,digest:string,feeHash:string){
  const receipt:Receipt90|undefined=await read90(db,key(id));
  if(!receipt?.combined||receipt.digest!==digest||receipt.done||hash(receipt.change)!==feeHash)return conflict();
  return receipt.change;
}
// Caller has locked finance_v1 before students. The price and the schedule
// are committed with the same roster update. Never hold locks across Google.
export async function finishFee90(db:Reader,people:Student[],f:FinanceData,id:string,digest:string,change:Change90,combined:boolean){
  const {fee,view}=change,s=target(people,fee);
  const next=withRate90(s,fee);
  const now=new Date().toISOString(),today=saoPauloDate().slice(0,7);
  const before:PersonalInvoice[]=[];
  const created:string[]=[];
  const rows=[...f.personalInvoices];
  for(const m of view.updated){
    // A payment or closure can arrive while Google is processing. It takes
    // priority even when it arrived after confirmation. Never reopen a month.
    if(m<today||!billingAllowed(s,m)||!['OPEN','REOPENED'].includes(f.competences[m]?.status))continue;
    const linked=rows.filter(i=>i.studentId===s.id&&i.competence===m);
    const active=linked.filter(i=>!i.excludedFromTotals);
    if(!linked.length){
      if(rows.some(i=>i.competence===m&&!i.studentId&&normalize(i.studentName)===normalize(s.name)))continue;
      const newId='personal90-'+id+'-'+m;
      created.push(newId);
      rows.push({id:newId,studentId:s.id,studentName:s.name.trim(),competence:m,expectedAmount:fee.amount,
        dueDay:s.financeDueDay!,payments:[],profileManaged:true,autoRenew:true,excludedFromTotals:false});
    }else if(active.length===1&&!linked.some(i=>i.cancellation?.active)){
      const i=active[0];
      if(protected90(f,i)||invoiceFrozen(s,i))continue;
      before.push(i);
      rows[rows.indexOf(i)]={...i,expectedAmount:fee.amount};
    }
  }
  const historyId='fee90-'+id;
  if(f.history?.some(i=>i.id===historyId))conflict();
  const history=[...(f.history||[]),{id:historyId,occurredAt:now,competence:fee.from,kind:'PERSONAL_UPDATED' as const,
    amount:fee.amount,entityId:s.id,description:'Mensalidade de '+s.name+' de '+money90(view.old)+' para '+money90(fee.amount)+' a partir de '+labelMonth90(fee.from)+'.'}];
  await write(db,key(id),{change,digest,combined,done:true,before,created,at:now});
  await write(db,'finance_v1',{...f,personalInvoices:rows,history});
  return people.map(p=>p.id===s.id?next:p);
}
export async function feeOnly90(db:PoolClient,id:string,digest:string,fee:Fee90){
  await db.query('BEGIN');
  try{
    const f=await read90(db,'finance_v1',true);
    const people:Student[]=await read90(db,'students',true);
    const prior:Receipt90|undefined=await read90(db,key(id),true);
    if(prior){
      if(!prior.done||prior.combined||prior.digest!==digest||hash(prior.change.fee)!==hash(fee))conflict();
      await db.query('COMMIT');
      return people;
    }
    if((await read90(db,'dmp_schedule86_pending'))?.operationId||await read90(db,'dmp_schedule86:'+id))
      invalid('Conclua a alteração de horários pendente antes de mudar a mensalidade.');
    const change=prepare90(people,f,fee);
    if(hash(change)!==digest)conflict();
    const next=await finishFee90(db,people,f,id,digest,change,false);
    await write(db,'students',next);
    await db.query('COMMIT');
    return next;
  }catch(error){await db.query('ROLLBACK').catch(()=>{});throw error;}
}
