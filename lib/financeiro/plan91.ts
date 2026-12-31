import type {FinanceData,FinanceExpense} from "@/types/financeiro";
import {applyFinanceCommand, isValidExpenseCompetence, type FinanceCommand} from "./operacoes";
import {editExpenseSeries} from "./expense-series";
import {setIcon90} from "./expense-icons90";
import {validMoney90} from "./rates90";

const series=(row:FinanceExpense)=>row.seriesId||row.id;
const reject=(text="Confira a conta e o mês antes de salvar."):never=>{throw new Error(text);};
const protectedBill=(base:FinanceData,r:FinanceExpense)=>!!r.payments.length||
  !!base.priorPlanning?.some(x=>x.active&&x.kind==="EXPENSE"&&x.sourceId===r.id)||
  !!base.extraExpenses?.some(x=>x.expenseCharge?.expenseId===r.id);

export function canPlan91(base:FinanceData,row:FinanceExpense){
  return base.competences[row.competence]?.status!=="CLOSED"&&!protectedBill(base,row);
}

// The view can contain projected income, sessions and temporary IDs. Only
// materialize the selected expense. Virtual month flags never go to storage.
export function planExpense91(base:FinanceData,view:FinanceData,command:FinanceCommand,month:string,today:string):FinanceData{
  if(!isValidExpenseCompetence(month)||month<=today||view.currentCompetence!==month||
     !view.competences[month]||view.competences[month].status==="CLOSED"||base.competences[month]?.status==="CLOSED")
    return reject("Selecione um mês futuro disponível para planejamento.");
  if(command.type!=="EXPENSE_CREATE"&&command.type!=="EXPENSE_UPDATE"&&command.type!=="EXPENSE_DELETE"&&command.type!=="EXPENSE_ICON")
    return reject("Neste mês você pode planejar as contas. Os pagamentos continuam bloqueados.");
  if(command.type==="EXPENSE_CREATE"||command.type==="EXPENSE_UPDATE"){
    if(!validMoney90(command.expectedAmount)||!command.name.trim()||!Number.isInteger(command.dueDay)||
      command.dueDay<1||command.dueDay>31||!["VARIABLE","RECURRING","INSTALLMENT","CARD"].includes(command.kind))
      return reject("Confira o nome, o dia do vencimento e o valor em reais.");
  }

  let expenses=base.expenses;
  const competences={...base.competences};
  competences[month]??={status:"OPEN"};
  if(command.type==="EXPENSE_CREATE"){
    if(command.competence!==month||command.startCompetence&&command.startCompetence!==month)return reject();
  }else{
    const id=command.type==="EXPENSE_ICON"?command.expenseId:command.id;
    const row=view.expenses.find(x=>x.id===id&&x.competence===month);
    if(!row||!canPlan91(base,row))return reject("Essa conta está protegida e foi mantida como estava.");
    const matches=expenses.filter(x=>series(x)===series(row)&&x.competence===month);
    const existing=matches[0];
    if(matches.length>1||existing&&(existing.id!==row.id||!canPlan91(base,existing)))return reject();
    if(!existing&&(!row.seriesId||base.competences[month]||expenses.some(x=>x.id===id)||
        !expenses.some(x=>series(x)===series(row)&&x.competence<month)&&
        !base.expenseContinuations?.some(x=>series(x)===series(row)&&x.competence<month)))return reject();
    if(command.type==="EXPENSE_ICON")return setIcon90(base,existing||row,command.choice);
    const scope=command.scope||"CURRENT";
    if(scope!=="CURRENT"&&scope!=="CURRENT_AND_FUTURE")return reject();
    if(scope==="CURRENT_AND_FUTURE"&&row.kind==="VARIABLE")return reject();
    if(!existing)expenses=[...expenses,row];
    if(scope==="CURRENT_AND_FUTURE"){
      for(const other of expenses){
        if(other.competence<=month||series(other)!==series(row))continue;
        if(!other.payments.length&&protectedBill(base,other))return reject("Há uma conta vinculada a outro lançamento. Altere somente este mês.");
        competences[other.competence]??={status:"OPEN"};
      }
    }
  }
  const working={...base,competences,expenses,currentCompetence:month};
  if(command.type==="EXPENSE_UPDATE"){
    const check=editExpenseSeries(working,command.id,command,command.scope);
    if(!check.ok)return reject(check.error);
  }
  const next=applyFinanceCommand(working,command);
  if(next===working||next.history?.length!==(base.history?.length||0)+1)return reject();
  const result:FinanceData={...base,expenses:next.expenses,history:next.history};
  // Already open months will not run rollover again. Seed only the new
  // series there, leaving unopened months to the usual generation path.
  if(command.type==="EXPENSE_CREATE"&&command.kind!=="VARIABLE"){
    const first=next.expenses.at(-1);
    if(!first||first.competence!==month||expenses.some(row=>series(row)===series(first)))return reject();
    for(const [target,state] of Object.entries(base.competences)){
      if(target<=month||state.status!=="OPEN"||!isValidExpenseCompetence(target))continue;
      const delta=(Number(target.slice(0,4))-Number(month.slice(0,4)))*12+Number(target.slice(5))-Number(month.slice(5));
      const part=first.kind==="INSTALLMENT"?Number(first.installmentCurrent)+delta:first.installmentCurrent;
      if(first.kind==="INSTALLMENT"&&Number(part)>Number(first.installmentTotal))continue;
      result.expenses.push({...first,id:first.id+"-"+target,competence:target,installmentCurrent:part,
        expectedAmount:first.kind==="CARD"?0:first.expectedAmount,payments:[]});
    }
  }
  for(const key of ["expenseSeriesChanges","expenseContinuations","expenseSeriesStops","expenseIcons90"] as const){
    if(next[key]!==base[key])Object.assign(result,{[key]:next[key]});
  }
  return result;
}
