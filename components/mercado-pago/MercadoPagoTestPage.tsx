"use client";
import {DsReturnReconciliation} from "./DsReturnReconciliation";
import {pixTitle,type PixMetadata} from "../../lib/mercado-pago/pix-payer";
import {cvcInvoice80,suggestions80} from "../../lib/mercado-pago/cvc80";
import {CvcAction80,useCvc80} from "../financeiro/CvcSuggestions80";
import { expenseOptionsForPayment } from "../../lib/mercado-pago/expense-options";
import { outgoingIdentityHint, outgoingIdentityTitle, type OutgoingIdentity } from "../../lib/mercado-pago/outgoing-identity";
import { ExpenseAllocationEditor, allocationAmount, allocationError, type ExpenseOption, type ExpenseSplit, type RemainderChoice } from "./ExpenseAllocationEditor";
import type { ExpenseReconciliation } from "../../lib/mercado-pago/expense-reconciliation";

import {useEffect,useMemo,useRef,useState} from "react";
import styles from "./MercadoPagoTestPage.module.css";

type Status="AUTO_READY"|"REVIEW"|"PROCESSED"|"IGNORED"|"TECHNICAL"|"HISTORICAL";
type Filter="ALL"|"REVIEW"|"PROCESSED"|"IN_DAY"|"OUT_DAY"|"IN_MONTH"|"OUT_MONTH"|"TECHNICAL"|"HISTORICAL";
type Target="DS_RETURN"|"EXTRA"|"PERSONAL"|"DS"|"OTHER_RECEIPT"|"EXPENSE"|"TRANSFER"|"IGNORE";
type RuleChoice="ONCE"|"SUGGEST"|"AUTO";
type Move={
  outgoingIdentity?:OutgoingIdentity;
  pix?:PixMetadata;
  expenseReconciliation?:ExpenseReconciliation;
  id:string;fingerprint:string;sourceId?:string;date:string;dateKey:string;description:string;detail:string;operation?:string;kind:"IN"|"OUT";amount:number;
  category:string;expenseName?:string;confidence:number;reason:string;technical:boolean;status:Status;suggestedTarget:Target;suggestedTargetName?:string;ruleMode?:"SUGGEST"|"AUTO";
  processedAutomatic?:boolean;historical:boolean;canLearn:boolean;canAuto:boolean;learningLabel:string;
};
type LearnedRule={key:string;label:string;kind:"IN"|"OUT";target:Target;category?:string;targetName?:string;expenseName?:string;mode:"SUGGEST"|"AUTO";approvals:number;updatedAt:string};
type ReportState={id?:string|number|null;status?:string;generatedAt?:string|null;fileName?:string|null}|null;
type FinanceContext={
  competence:string|null;categories:string[];
  personal:Array<{id:string;competence:string;studentName:string;expectedAmount:number;paid:number;remaining:number}>;
  expenses:ExpenseOption[];
};
type ApiData={
  connected:boolean;needsSetup:boolean;configured:{settlement:boolean;release:boolean};configurationOptimized:boolean;pending:boolean;
  balance:number|null;balanceSource:string|null;lastSync:string|null;movements:Move[];classificationVersion?:string;cutoverDate:string;
  reconciliationHold?:{count:number;fingerprints:string[]};
  balanceReport?:ReportState;balanceFallback?:boolean;
  counts:{review:number;autoReady:number;processed:number;automatic:number;technical:number;historical:number};
  reports:{settlement:ReportState;release:ReportState};firstCollectionNotice:boolean;learnedRuleCount:number;learnedRules:LearnedRule[];
  financeContext:FinanceContext;financeConnected:boolean;
};
type PersonalSplit={targetId:string;targetName:string;amount:string};
type Choice={receiptDescription:string;payerName:string;splitExpenses:boolean;expenseSplits:ExpenseSplit[];remainder:RemainderChoice;remainderCategory:string;remainderDescription:string;target:Target;category:string;expenseName:string;targetId:string;targetName:string;ruleChoice:RuleChoice;splitPersonal:boolean;personalSplits:PersonalSplit[]};

type Props={financeData?:import("../../types/financeiro").FinanceData;financeBusy?:boolean;financeRefreshKey?:number;onFinanceChanged?:()=>void|Promise<void>;onBalanceChanged?:(value:number|null)=>void};

const money=new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"});
const REPORT_SEARCH_INTERVAL_MS=30*60*1000;
const REPORT_GENERATION_INTERVAL_MS=12*60*60*1000;
function date(v:string){
  if(!v)return "Data não informada";
  const d=new Date(v);
  if(Number.isNaN(d.getTime()))return v;
  return d.toLocaleDateString("pt-BR",{day:"2-digit",month:"2-digit"})+" · "+d.toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"});
}
function dateTime(v:string|null){
  if(!v)return "Ainda não sincronizado";
  const d=new Date(v);
  if(Number.isNaN(d.getTime()))return v;
  return d.toLocaleDateString("pt-BR",{day:"2-digit",month:"2-digit"})+" · "+d.toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"});
}
function reportRetryAt(payload:unknown){
  if(!payload||typeof payload!=="object")return "";
  const reports=(payload as {reports?:Array<{retryAt?:string}>}).reports;
  if(!Array.isArray(reports))return "";
  const times=reports.map(item=>item?.retryAt).filter((value):value is string=>Boolean(value)).map(value=>new Date(value).getTime()).filter(Number.isFinite);
  if(!times.length)return "";
  return new Date(Math.max(...times)).toISOString();
}
function localDateKey(value=new Date()){return `${value.getFullYear()}-${String(value.getMonth()+1).padStart(2,"0")}-${String(value.getDate()).padStart(2,"0")}`;}
function competenceLabel(value:string){
  const [year,month]=value.split("-").map(Number);
  if(!year||!month)return value;
  return new Intl.DateTimeFormat("pt-BR",{month:"long",year:"numeric"}).format(new Date(year,month-1,1));
}
function reportStatus(value?:string){
  const s=(value||"").toLowerCase();
  if(!s)return "Sem relatório";
  if(s==="available")return "Disponível";
  if(["processed","ready","done","completed","generated"].some(x=>s.includes(x)))return "Pronto";
  if(["pending","processing","in_process","in_progress","preparing"].some(x=>s.includes(x)))return "Em processamento";
  return value||"Desconhecido";
}
function statusLabel(move:Move){
  if(move.status==="PROCESSED")return move.processedAutomatic?"Automático":"Confirmado";
  if(move.status==="IGNORED")return "Resolvido";
  if(move.status==="TECHNICAL")return "Técnico";
  if(move.status==="HISTORICAL")return "Histórico";
  if(move.status==="AUTO_READY")return "Automatizável";
  return "Revisar";
}
function targetLabel(target:Target,kind:"IN"|"OUT"){
  const labels:Record<Target,string>={
    DS_RETURN:"Devolução para DS Tennis",OTHER_RECEIPT:"Outros recebimentos",EXTRA:"Gasto extra",PERSONAL:"Recebimento Personal",DS:"Recebimento DS",EXPENSE:"Conta do plano",
    TRANSFER:kind==="IN"?"Transferência própria":"Transferência / repasse",IGNORE:"Ignorar",
  };
  return labels[target];
}
function ruleTarget(rule:LearnedRule){
  const base=targetLabel(rule.target,rule.kind);
  if(rule.target==="EXTRA")return [base,rule.category,rule.expenseName].filter(Boolean).join(" · ");
  if((rule.target==="PERSONAL"||rule.target==="EXPENSE")&&rule.targetName)return `${base} · ${rule.targetName}`;
  return base;
}
function resolvedDestinationLabel(move:Move){
  if(move.kind==="OUT"&&move.suggestedTarget==="EXTRA"&&move.category)return `Categoria: ${move.category}`;
  if(move.kind==="IN"&&move.suggestedTarget==="PERSONAL"&&move.suggestedTargetName)return `${move.suggestedTargetName.includes(" + ")?"Alunos":"Aluno"}: ${move.suggestedTargetName}`;
  if(move.suggestedTarget==="OTHER_RECEIPT")return `Motivo: ${move.suggestedTargetName||""}`;
  if(move.kind==="IN"&&move.suggestedTargetName)return `Pessoa: ${move.suggestedTargetName}`;
  if(move.suggestedTarget==="EXPENSE"&&move.suggestedTargetName)return `Conta: ${move.suggestedTargetName}`;
  return "";
}

import {MobileExplanation} from "./MobileExplanation";

export default function MercadoPagoTestPage({wideWorkspace=false,financeData,financeBusy=false,financeRefreshKey=0,onFinanceChanged,onBalanceChanged}:Props&{wideWorkspace?:boolean}){
  const [data,setData]=useState<ApiData|null>(null);
  const [filter,setFilter]=useState<Filter>("ALL");
  const [q,setQ]=useState("");
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [autoChecking,setAutoChecking]=useState(false);
  const [error,setError]=useState("");
  const [savingId,setSavingId]=useState("");
  const [editingId,setEditingId]=useState("");
  const [reviewId,setReviewId]=useState("");
  const [message,setMessage]=useState("");
  const [choices,setChoices]=useState<Record<string,Choice>>({});
  const pollRef=useRef<number|null>(null);
  const searchRef=useRef<number|null>(null);
  const generationRef=useRef<number|null>(null);
  const mountedRef=useRef(true);
  const sequence=useRef(0);
  const applied=useRef(0);
  const financeRefreshRef=useRef(0);
  const financeDataRef=useRef(financeData);financeDataRef.current=financeData;
  const revisionRef=useRef(financeRefreshKey);revisionRef.current=financeRefreshKey;
  const loadedFinanceRef=useRef<typeof financeData>(undefined);
  const loadedRevisionRef=useRef(-1);

  async function load(silent=false){
    const ticket=++sequence.current;
    if(!silent)setLoading(true);
    try{
      const requestFinance=financeDataRef.current,requestRevision=revisionRef.current;
      const response=await fetch("/api/mercado-pago",{cache:"no-store"});
      const payload=await response.json();
      if(!response.ok||!payload?.ok)throw new Error(payload?.error||"Falha ao consultar Mercado Pago.");
      const next=payload as ApiData;
      if(!mountedRef.current)return null;
      if(ticket<applied.current)return null;
      applied.current=ticket;
      const hold=next.reconciliationHold;
      if(hold?.count){
        const active=new Set(next.movements.map(m=>m.id));
        setReviewId(id=>active.has(id)?id:"");
        setEditingId(id=>active.has(id)?id:"");
        setChoices(current=>{
          const cleaned={...current};
          for(const key of hold.fingerprints)delete cleaned[key];
          return cleaned;
        });
      }
      loadedFinanceRef.current=requestFinance;loadedRevisionRef.current=requestRevision;
      setData(next);setError("");onBalanceChanged?.(typeof next.balance==="number"?next.balance:null);
      return next;
    }catch(err){if(mountedRef.current&&ticket>=applied.current)setError(err instanceof Error?err.message:"Não foi possível consultar o Mercado Pago.");return null;}
    finally{if(!silent&&mountedRef.current)setLoading(false);}
  }

  async function processAuto(silent=false){
    if(!silent)setAutoChecking(true);
    try{
      const response=await fetch("/api/mercado-pago",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"process-auto"})});
      const payload=await response.json();
      if(!response.ok||!payload?.ok)throw new Error(payload?.error||"Não foi possível processar as regras automáticas.");
      if(Number(payload.processed||0)>0){
        await onFinanceChanged?.();
        setMessage(`${payload.processed} movimentação${Number(payload.processed)===1?"":"ões"} processada${Number(payload.processed)===1?"":"s"} automaticamente no Financeiro.`);
      }
      await load(true);
      return payload;
    }catch(err){if(!silent)setError(err instanceof Error?err.message:"Falha na automação Mercado Pago.");return null;}
    finally{if(!silent)setAutoChecking(false);}
  }

  function startPolling(){
    if(pollRef.current)window.clearInterval(pollRef.current);
    pollRef.current=window.setInterval(async()=>{
      if(document.visibilityState!=="visible")return;
      const next=await load(true);
      if(!next?.pending){
        if(pollRef.current)window.clearInterval(pollRef.current);
        pollRef.current=null;
        setBusy(false);
        if(next)await processAuto(true);
      }
    },15000);
  }

  async function searchReports(manual=false){
    if(manual)setAutoChecking(true);
    setError("");
    try{
      const next=await load(true);
      if(!next)return null;
      if(next.pending)startPolling();
      await processAuto(true);
      if(manual)setMessage("Busca concluída. O DMP consultou e importou os relatórios já disponíveis sem gerar um relatório novo.");
      return next;
    }catch(err){
      if(manual)setError(err instanceof Error?err.message:"Não foi possível buscar os relatórios disponíveis.");
      return null;
    }finally{
      if(manual)setAutoChecking(false);
    }
  }

  async function generateReports(manual=false){
    if(manual)setBusy(true);else setAutoChecking(true);
    setError("");
    try{
      const response=await fetch("/api/mercado-pago",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"sync",force:manual})});
      const payload=await response.json();
      if(!response.ok||!payload?.ok)throw new Error(payload?.error||"Não foi possível solicitar o relatório.");
      if(Number(payload?.auto?.processed||0)>0)await onFinanceChanged?.();
      if(manual){
        const retryAt=reportRetryAt(payload);
        const created=Array.isArray(payload?.reports)&&payload.reports.some((item:{created?:boolean})=>item?.created);
        const pending=Array.isArray(payload?.reports)&&payload.reports.some((item:{pending?:boolean})=>item?.pending);
        setMessage(created
          ?"Novo relatório solicitado ao Mercado Pago. O DMP vai acompanhar até ficar pronto."
          :retryAt
            ?`Ainda não é possível gerar outro relatório. Nova tentativa disponível a partir de ${dateTime(retryAt)}.`
            :pending
              ?"Já existe um relatório em processamento. O DMP vai acompanhar o relatório atual sem criar duplicidade."
              :(payload?.message||"A solicitação foi verificada sem criar relatório duplicado."));
      }
      const next=await load(true);
      if(next?.pending)startPolling();else{setBusy(false);await processAuto(true);}
      return payload;
    }catch(err){
      setBusy(false);
      if(manual)setError(err instanceof Error?err.message:"Não foi possível solicitar um novo relatório.");
      return null;
    }finally{
      if(!manual)setAutoChecking(false);
    }
  }

  useEffect(()=>{
    mountedRef.current=true;
    const canRun=()=>document.visibilityState==="visible";
    void (async()=>{
      const next=await load();
      if(next){
        await processAuto(true);
        if(next.pending)startPolling();
        else if(canRun())await generateReports(false);
      }
    })();
    searchRef.current=window.setInterval(()=>{if(canRun())void searchReports(false);},REPORT_SEARCH_INTERVAL_MS);
    generationRef.current=window.setInterval(()=>{if(canRun())void generateReports(false);},REPORT_GENERATION_INTERVAL_MS);
    const onVisibility=()=>{if(canRun())void searchReports(false);};
    document.addEventListener("visibilitychange",onVisibility);
    return()=>{
      mountedRef.current=false;
      document.removeEventListener("visibilitychange",onVisibility);
      if(pollRef.current)window.clearInterval(pollRef.current);
      if(searchRef.current)window.clearInterval(searchRef.current);
      if(generationRef.current)window.clearInterval(generationRef.current);
    };
  },[]);

  useEffect(()=>{
    if(financeRefreshKey<=financeRefreshRef.current)return;
    financeRefreshRef.current=financeRefreshKey;
    void load(true);
  },[financeRefreshKey]);

  function defaultChoice(move:Move,excludedId=""):Choice{
    const target=move.suggestedTarget||(move.kind==="IN"?"PERSONAL":"EXTRA");
    let targetId="";
    let targetName=move.suggestedTargetName||"";
    let ruleChoice:RuleChoice=move.ruleMode||"ONCE";
    if(target==="PERSONAL"&&targetName){
      const found=data?.financeContext.personal.find(item=>item.studentName.toLocaleLowerCase("pt-BR")===targetName.toLocaleLowerCase("pt-BR"));
      if(found)targetId=found.id;
    }
    if(target==="EXPENSE"&&targetName){
      const matches=expenseOptionsForPayment(currentExpenses,move.dateKey).filter(item=>item.name.toLocaleLowerCase("pt-BR")===targetName.toLocaleLowerCase("pt-BR"));
      const found=matches.length===1 && matches[0].id!==excludedId ? matches[0] : undefined;
      if(found){targetId=found.id;if(found.competence<move.dateKey.slice(0,7))ruleChoice="ONCE";}
    }
    return {receiptDescription:target==="OTHER_RECEIPT"?targetName:"",payerName:move.pix?.payerName||"",target,category:move.category||"Outros",expenseName:move.status==="REVIEW"?"":move.expenseName||move.description,targetId,targetName,ruleChoice,splitPersonal:false,personalSplits:[],splitExpenses:false,expenseSplits:target==="EXPENSE"&&targetId?[{targetId,amount:String(currentExpenses.find(e=>e.id===targetId)?.remaining||0).replace(".",",")}]:[],remainder:"",remainderCategory:"",remainderDescription:""};
  }
  function choiceFor(move:Move){return choices[move.fingerprint]||defaultChoice(move,hiddenId);}
  // An older open form may outlive the report used to build it.
  async function readDecision(response:Response){
    const result=await response.json();
    if(response.status===409&&result?.code==="report_period_mismatch")await load(true);
    return result;
  }
  function patchChoice(move:Move,patch:Partial<Choice>){setChoices(current=>({...current,[move.fingerprint]:{...choiceFor(move),...patch}}));}
  function changeTarget(move:Move,target:Target){patchChoice(move,{target,receiptDescription:"",targetId:"",targetName:"",expenseName:"",ruleChoice:"ONCE",splitPersonal:false,personalSplits:[],splitExpenses:false,expenseSplits:[],remainder:"",remainderCategory:"",remainderDescription:""});}
  function personalSplitTotal(choice:Choice){return choice.personalSplits.reduce((sum,item)=>sum+(Number(String(item.amount).replace(",","."))||0),0);}
  function startPersonalSplit(move:Move){
    const choice=choiceFor(move);
    const first=choice.targetId?{targetId:choice.targetId,targetName:choice.targetName,amount:""}:{targetId:"",targetName:"",amount:""};
    patchChoice(move,{splitPersonal:true,ruleChoice:"ONCE",personalSplits:[first,{targetId:"",targetName:"",amount:""}]});
  }
  function stopPersonalSplit(move:Move){patchChoice(move,{splitPersonal:false,personalSplits:[],splitExpenses:false,expenseSplits:[],remainder:"",remainderCategory:"",remainderDescription:"",ruleChoice:"ONCE"});}
  function patchPersonalSplit(move:Move,index:number,patch:Partial<PersonalSplit>){
    const choice=choiceFor(move);
    const personalSplits=choice.personalSplits.map((item,itemIndex)=>itemIndex===index?{...item,...patch}:item);
    patchChoice(move,{personalSplits,ruleChoice:"ONCE"});
  }

  const currentExpenses:ExpenseOption[]=financeData?financeData.expenses.map(e=>{const paid=e.payments.reduce((s,p)=>s+p.amount,0);return {id:e.id,name:e.name,competence:e.competence,dueDay:e.dueDay,expectedAmount:e.expectedAmount,paid,remaining:Math.max(0,e.expectedAmount-paid),closed:financeData.competences[e.competence]?.status==="CLOSED"};}):data?.financeContext.expenses||[];
  function expenseOptions(move:Move):ExpenseOption[]{
    return currentExpenses.map(item=>{
      const previous=editingId===move.id?move.expenseReconciliation?.allocations.find(a=>a.expenseId===item.id)?.payment.amount||0:0;
      const adjustment=editingId===move.id?move.expenseReconciliation?.allocations.find(a=>a.expenseId===item.id)?.adjustment:undefined;
      return {...item,expectedAmount:adjustment?.before??item.expectedAmount,paid:item.paid-previous,remaining:item.remaining+previous-(adjustment?adjustment.after-adjustment.before:0)};
    });
  }
  const cvc=useCvc80(cvcInvoice80(financeData?.expenses || currentExpenses));
  const hiddenId=cvc.phase==="loading" ? cvc.id : cvc.hiddenId;
  async function saveExpenseAllocation(move:Move,correct=false){
    const choice=choiceFor(move);
    if(financeBusy){setError("Aguarde a gravação do Financeiro antes de conciliar.");return;}
    const options=expenseOptions(move),issue=allocationError(move.amount,choice.expenseSplits,options,choice.remainder,choice.remainderCategory,choice.remainderDescription);
    if(issue){setError(issue);return;}
    const splits=choice.expenseSplits.map(s=>({targetId:s.targetId,amount:allocationAmount(s.amount),treatment:s.treatment||undefined,expectedRemaining:options.find(e=>e.id===s.targetId)?.remaining}));
    if(!splits.length||splits.some(s=>!Number.isFinite(s.amount)||s.amount<=0)){setError("Selecione as contas e informe valores positivos.");return;}
    const discounts=splits.filter(s=>s.treatment==="DISCOUNT").map(s=>`${options.find(e=>e.id===s.targetId)?.name}: desconto de ${money.format((options.find(e=>e.id===s.targetId)?.remaining||0)-s.amount)}`).join("; ");
    if(!window.confirm(`${discounts?`Ajuste explícito: ${discounts}. O valor real do PIX permanece ${money.format(move.amount)}.\n`:""}${correct?"Corrigir":"Confirmar"} a conciliação de ${money.format(move.amount)} com ${splits.length} conta(s)? A operação será registrada no histórico.`))return;
    setSavingId(move.id);setError("");setMessage("");
    try{
      const response=await fetch("/api/mercado-pago",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:correct?"correct-expense-split":"decision-expense-split",fingerprint:move.fingerprint,splits,expectedRevision:move.expenseReconciliation?.revision,remainder:choice.remainder?{target:choice.remainder,category:choice.remainderCategory,description:choice.remainderDescription}:undefined})});
      const payload=await readDecision(response);if(!response.ok||!payload.ok)throw new Error(payload.error||"Falha ao conciliar contas.");
      if(payload.financeChanged)await onFinanceChanged?.();
      setChoices(current=>{const next={...current};delete next[move.fingerprint];return next;});setEditingId("");setMessage(payload.already?"Esta movimentação já foi conciliada.":"Contas conciliadas sem duplicar a saída.");await load(true);
    }catch(error){setError(error instanceof Error?error.message:"Falha ao conciliar contas.");}finally{setSavingId("");}
  }
  function allocationEditor(move:Move){
    const choice=choiceFor(move);
    return <ExpenseAllocationEditor amount={move.amount} date={move.dateKey} expenses={suggestions80(expenseOptions(move),hiddenId,choice.expenseSplits.map(s=>s.targetId))} splits={choice.expenseSplits} remainder={choice.remainder} category={choice.remainderCategory} description={choice.remainderDescription} categories={categories} onChange={expenseSplits=>patchChoice(move,{expenseSplits,ruleChoice:"ONCE"})} onRemainder={(remainder,remainderCategory,remainderDescription)=>patchChoice(move,{remainder,remainderCategory,remainderDescription,ruleChoice:"ONCE"})}/>;
  }

  async function decide(move:Move){
    const choice=choiceFor(move);
    if(choice.target==="EXPENSE"&&financeBusy){setError("Aguarde a gravação do Financeiro.");return;}
    if(choice.target==="EXPENSE"&&(choice.splitExpenses||choice.ruleChoice==="ONCE"||choice.expenseSplits.length!==1||Math.round(allocationAmount(choice.expenseSplits[0]?.amount||"")*100)!==Math.round(move.amount*100)||choice.expenseSplits.some(s=>s.treatment))){await saveExpenseAllocation(move);return;}
    if(choice.target==="PERSONAL"&&choice.splitPersonal){
      const splits=choice.personalSplits.map(item=>({...item,amount:Number(String(item.amount).replace(",","."))||0})).filter(item=>item.targetId||item.amount>0);
      if(splits.length<2){setError("Escolha pelo menos dois alunos para dividir este recebimento.");return;}
      if(splits.some(item=>!item.targetId||item.amount<=0)){setError("Informe aluno e valor em todas as partes do recebimento.");return;}
      if(new Set(splits.map(item=>item.targetId)).size!==splits.length){setError("Cada aluno pode aparecer apenas uma vez na divisão.");return;}
      const total=splits.reduce((sum,item)=>sum+item.amount,0);
      if(Math.abs(total-move.amount)>0.005){setError(`A soma distribuída (${money.format(total)}) precisa ser igual ao PIX de ${money.format(move.amount)}.`);return;}
      setSavingId(move.id);setMessage("");setError("");
      try{
        const response=await fetch("/api/mercado-pago",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
          action:"decision-personal-split",fingerprint:move.fingerprint,payerName:move.pix?choice.payerName:undefined,splits:splits.map(item=>({targetId:item.targetId,amount:item.amount})),
        })});
        const payload=await readDecision(response);
        if(!response.ok||!payload?.ok)throw new Error(payload?.error||"Não foi possível dividir este recebimento.");
        if(payload.financeChanged)await onFinanceChanged?.();
        setMessage("Recebimento Personal dividido entre os alunos e lançado sem duplicar a receita.");
        setChoices(current=>{const next={...current};delete next[move.fingerprint];return next;});
        await load(true);
      }catch(err){setError(err instanceof Error?err.message:"Não foi possível dividir este recebimento.");}
      finally{setSavingId("");}
      return;
    }
    if(choice.target==="OTHER_RECEIPT"&&(!choice.receiptDescription.trim()||choice.receiptDescription.trim().length>300)){setError("Informe o motivo do recebimento, com até 300 caracteres.");return;}
    if(choice.target==="PERSONAL"&&!choice.targetId){setError("Escolha o aluno do Personal para este recebimento.");return;}
    if(choice.target==="EXPENSE"&&!choice.targetId){setError("Escolha a conta do plano para este pagamento.");return;}
    if(choice.target==="EXTRA"&&!choice.category){setError("Escolha a categoria do gasto extra.");return;}
    if(choice.target==="EXTRA"&&!choice.expenseName.trim()){setError("Informe a descrição do gasto antes de confirmar.");return;}
    if(choice.ruleChoice==="AUTO"){
      const detail=choice.target==="EXTRA"?` · ${choice.category} · ${choice.expenseName||move.description}`:choice.targetName?` · ${choice.targetName}`:"";
      if(!window.confirm(`Criar regra automática?\n\n${move.learningLabel||move.description} → ${targetLabel(choice.target,move.kind)}${detail}\n\nAs próximas movimentações com esta identificação poderão entrar automaticamente no Financeiro.`))return;
    }
    setSavingId(move.id);setMessage("");setError("");
    try{
      let targetName=choice.targetName;
      if(choice.target==="PERSONAL")targetName=data?.financeContext.personal.find(item=>item.id===choice.targetId)?.studentName||"";
      if(choice.target==="EXPENSE")targetName=currentExpenses.find(item=>item.id===choice.targetId)?.name||"";
      const response=await fetch("/api/mercado-pago",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
        action:"decision",fingerprint:move.fingerprint,payerName:move.pix?choice.payerName:undefined,target:choice.target,receiptDescription:choice.target==="OTHER_RECEIPT"?choice.receiptDescription:undefined,category:choice.category,expenseName:choice.expenseName,targetId:choice.targetId,targetName,ruleChoice:choice.target==="OTHER_RECEIPT"?"ONCE":choice.ruleChoice,expectedExpenseRemaining:choice.target==="EXPENSE"?expenseOptions(move).find(e=>e.id===choice.targetId)?.remaining:undefined,
      })});
      const payload=await readDecision(response);
      if(!response.ok||!payload?.ok)throw new Error(payload?.error||"Não foi possível conciliar esta movimentação.");
      if(payload.financeChanged)await onFinanceChanged?.();
      setMessage(choice.target==="TRANSFER"||choice.target==="IGNORE"
        ?"Movimentação resolvida sem gerar receita ou despesa."
        :choice.ruleChoice==="AUTO"?"Movimentação lançada e regra automática autorizada para as próximas ocorrências."
        :choice.ruleChoice==="SUGGEST"?"Movimentação lançada. O DMP vai sugerir este tratamento nas próximas ocorrências."
        :"Movimentação lançada no Financeiro. A decisão vale somente para esta ocorrência.");
      setChoices(current=>{const next={...current};delete next[move.fingerprint];return next;});
      await load(true);
    }catch(err){setError(err instanceof Error?err.message:"Não foi possível salvar sua decisão.");}
    finally{setSavingId("");}
  }

  async function saveExtraEdit(move:Move){
    const choice=choiceFor(move);
    if(!choice.category){setError("Escolha a categoria do gasto.");return;}
    if(!choice.expenseName.trim()){setError("Informe o nome do gasto.");return;}
    setSavingId(`edit:${move.id}`);setMessage("");setError("");
    try{
      const response=await fetch("/api/mercado-pago",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
        action:"edit-extra",fingerprint:move.fingerprint,category:choice.category,expenseName:choice.expenseName,
      })});
      const payload=await readDecision(response);
      if(!response.ok||!payload?.ok)throw new Error(payload?.error||"Não foi possível corrigir este gasto.");
      if(payload.financeChanged)await onFinanceChanged?.();
      setMessage("Gasto corrigido no Financeiro. A regra das próximas movimentações não foi alterada.");
      setEditingId("");
      setChoices(current=>{const next={...current};delete next[move.fingerprint];return next;});
      await load(true);
    }catch(err){setError(err instanceof Error?err.message:"Não foi possível corrigir este gasto.");}
    finally{setSavingId("");}
  }

  async function deleteRule(rule:LearnedRule){
    if(!window.confirm(`Apagar a regra “${rule.label} → ${ruleTarget(rule)}”?`))return;
    setSavingId(`rule:${rule.key}`);setMessage("");
    try{
      const response=await fetch("/api/mercado-pago",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"delete-rule",key:rule.key})});
      const payload=await response.json();
      if(!response.ok||!payload?.ok)throw new Error(payload?.error||"Não foi possível apagar a regra.");
      setMessage("Regra removida. As próximas movimentações deixam de usar essa associação.");await load(true);
    }catch(err){setError(err instanceof Error?err.message:"Não foi possível apagar a regra.");}
    finally{setSavingId("");}
  }

  const moves=data?.movements||[];
  const heldCount=data?.reconciliationHold?.count||0;
  const operational=moves.filter(x=>!x.historical&&!x.technical);
  const todayKey=localDateKey();
  const monthKey=todayKey.slice(0,7);
  const summary=useMemo(()=>({
    incomingDay:operational.filter(x=>x.kind==="IN"&&x.dateKey===todayKey).reduce((s,x)=>s+x.amount,0),
    outgoingDay:operational.filter(x=>x.kind==="OUT"&&x.dateKey===todayKey).reduce((s,x)=>s+x.amount,0),
    incomingMonth:operational.filter(x=>x.kind==="IN"&&x.dateKey.startsWith(monthKey)).reduce((s,x)=>s+x.amount,0),
    outgoingMonth:operational.filter(x=>x.kind==="OUT"&&x.dateKey.startsWith(monthKey)).reduce((s,x)=>s+x.amount,0),
    review:moves.filter(x=>x.status==="REVIEW"||x.status==="AUTO_READY").length,
    processed:operational.filter(x=>x.status==="PROCESSED"||x.status==="IGNORED").length,
    automatic:operational.filter(x=>x.status==="PROCESSED"&&x.processedAutomatic).length,
    technical:moves.filter(x=>x.technical).length,historical:moves.filter(x=>x.historical).length,
  }),[moves,todayKey,monthKey]);
  const visible=useMemo(()=>{
    const n=q.trim().toLocaleLowerCase("pt-BR");
    return moves.filter(x=>{
      if(filter==="ALL"&&(x.technical||x.historical))return false;
      if(filter==="REVIEW"&&x.status!=="REVIEW"&&x.status!=="AUTO_READY")return false;
      if(filter==="PROCESSED"&&!(["PROCESSED","IGNORED"] as Status[]).includes(x.status))return false;
      if(filter==="IN_DAY"&&(x.kind!=="IN"||x.technical||x.historical||x.dateKey!==todayKey))return false;
      if(filter==="OUT_DAY"&&(x.kind!=="OUT"||x.technical||x.historical||x.dateKey!==todayKey))return false;
      if(filter==="IN_MONTH"&&(x.kind!=="IN"||x.technical||x.historical||!x.dateKey.startsWith(monthKey)))return false;
      if(filter==="OUT_MONTH"&&(x.kind!=="OUT"||x.technical||x.historical||!x.dateKey.startsWith(monthKey)))return false;
      if(filter==="TECHNICAL"&&!x.technical)return false;
      if(filter==="HISTORICAL"&&!x.historical)return false;
      return !n||`${pixTitle(x.pix)||x.description} ${x.outgoingIdentity?.label||""} ${x.detail} ${x.category} ${x.reason}`.toLocaleLowerCase("pt-BR").includes(n);
    });
  },[moves,filter,q]);

  const connected=Boolean(data?.connected&&!error);
  const setupReady=Boolean(data&&!data.needsSetup);
  const categories=data?.financeContext.categories?.length?data.financeContext.categories:["Alimentação","Mercado","Transporte","Saúde","Lazer","Compras","Filho","Caixa de reserva","Taxas bancárias","Outros"];

  // Display only. Use the same predicate as the review filter, before the text search.
  const pendingReview=moves.filter(x=>x.status==="REVIEW"||x.status==="AUTO_READY").length;
  const synced=Date.parse(data?.lastSync||"");
  const reportStates=[data?.reports?.settlement?.status,data?.reports?.release?.status];
  const failed=reportStates.some(value=>/error|failed|cancel/i.test(value||""));
  const ready=reportStates.every(value=>value?.toLowerCase()==="available"||reportStatus(value)==="Pronto");
  const reportLabel=(value?:string)=>wideWorkspace&&value?.toLowerCase()==="available"?"Disponível":reportStatus(value);
  const syncNotice=error||failed?"Falha na consulta":loading||autoChecking||busy?"Buscando movimentações…":
    !connected||!setupReady?"Aguardando conexão":data?.pending?"Relatório em preparação":heldCount?"Conferindo períodos":
    !Number.isFinite(synced)||!ready||!Array.isArray(data?.movements)?"Aguardando sincronização":Date.now()-synced>REPORT_SEARCH_INTERVAL_MS||synced>Date.now()+60000||data?.balanceFallback?"Dados anteriores":"";
  return <section className={styles.page}>
    <section className={styles.moduleHead}>
      <div><div className={styles.kicker}><span>CONCILIAÇÃO FINANCEIRA</span><b>OFICIAL</b></div><h2>Mercado Pago</h2><p>O que é seguro entra sozinho. O que depende de contexto espera sua aprovação.</p></div>
      <div className={`${styles.connection} ${connected?styles.connected:""}`}><i/><span><strong>{connected?"Conta conectada":"Conexão indisponível"}</strong><small>{connected?"Busca a cada 30 min · relatório automático a cada 12 h.":"Confira a mensagem abaixo."}</small></span></div>
    </section>

    {error?<section className={styles.errorBox}><strong>⚠ Atenção</strong><span>{error}</span><button className="secondary" onClick={()=>void load()}>Tentar novamente</button></section>:null}
    {message?<div className={styles.learningMessage}>{message}</div>:null}

    <section className={styles.balanceHero}>
      <div className={styles.balanceIcon}>$</div>
      <div className={styles.balanceMain}><span>Saldo disponível Mercado Pago</span><strong>{loading?"Carregando...":typeof data?.balance==="number"?money.format(data.balance):"Aguardando Liberações"}</strong><small>{typeof data?.balance==="number"?"Este saldo também compõe o Saldo projetado do Resumo.":"O DMP continua acompanhando o relatório de Liberações até o saldo ficar disponível."}</small>{typeof data?.balance==="number"&&data.balanceReport?<small>Relatório de Liberações: {date(data.balanceReport.generatedAt||"")}.{data.balanceFallback?" Usando relatório anterior enquanto o mais recente não fornece saldo válido.":""}</small>:null}</div>
      <div className={styles.balanceSync}><span>Última sincronização</span><strong>{dateTime(data?.lastSync||null)}</strong><div className={styles.syncButtons}><button className="secondary" disabled={loading||autoChecking||!connected} onClick={()=>void searchReports(true)}>{autoChecking&&!busy?"Buscando...":"Buscar relatórios agora"}</button><button className="secondary" disabled={loading||busy||Boolean(data?.pending)||!connected} onClick={()=>void generateReports(true)}>{busy||data?.pending?"Relatório em andamento":"Gerar novo relatório agora"}</button></div><em>Busca a cada 30 min · relatório automático a cada 12 h · geração manual com intervalo de 1 h</em></div>
    </section>

    {wideWorkspace?<><section className="desk-sync" data-state={syncNotice||pendingReview?"attention":"ok"} aria-live="polite">
      <div><strong>{syncNotice||(pendingReview?"Revisão necessária":"Nenhuma pendência no momento")}</strong>
        <small>{data?`${pendingReview} para revisar · ${summary.automatic} automáticas · ${summary.processed} processadas · Histórico ${summary.historical}`:"Aguardando movimentações"}</small></div>
      <button className="primary" disabled={!data||!pendingReview} onClick={()=>setFilter("REVIEW")}>Revisar{data?` · ${pendingReview}`:""}</button>
    </section>
    <div className="desk-shortcuts">{([
      ["IN_DAY","Receitas do dia",summary.incomingDay],["OUT_DAY","Despesas do dia",summary.outgoingDay],
      ["IN_MONTH","Receitas do mês",summary.incomingMonth],["OUT_MONTH","Despesas do mês",summary.outgoingMonth]
    ] as const).map(([key,label,value])=><button key={key} aria-pressed={filter===key} onClick={()=>setFilter(key)}>{label}
      <strong className={key.startsWith("IN")?styles.green:styles.red}>{data?money.format(value):"—"}</strong></button>)}</div></>:<>
    <div className={styles.kpis}>
      <article><span>Receitas do dia</span><strong className={styles.green}>{money.format(summary.incomingDay)}</strong><small>Entradas operacionais de hoje</small></article>
      <article><span>Despesas do dia</span><strong className={styles.red}>{money.format(summary.outgoingDay)}</strong><small>Saídas operacionais de hoje</small></article>
      <article><span>Receitas do mês</span><strong className={styles.green}>{money.format(summary.incomingMonth)}</strong><small>Entradas operacionais do mês</small></article>
      <article><span>Despesas do mês</span><strong className={styles.red}>{money.format(summary.outgoingMonth)}</strong><small>Saídas operacionais do mês</small></article>
    </div>

    <section className={styles.attention}>
      <b>{summary.review?"!":heldCount?"…":"✓"}</b><span><small>PAINEL OPERACIONAL</small><strong>{summary.review?summary.review===1?"1 movimentação aguarda sua decisão":`${summary.review} movimentações aguardam sua decisão`:heldCount?"Conferindo períodos":"Nenhuma pendência no momento"}</strong><em>Processadas automaticamente: {summary.automatic} · Histórico: {summary.historical} · Última sincronização: {dateTime(data?.lastSync||null)}</em></span>
      <button className="primary" disabled={!summary.review} onClick={()=>setFilter("REVIEW")}>{summary.review?"Revisar agora":heldCount?"Aguarde":"Sem pendências"}</button>
    </section></>}

    <div className={styles.grid}>
      <section className={`panel ${styles.statement}`}>
        <div className={styles.statementHead}><span><small>MOVIMENTAÇÕES REAIS</small><h2>Conciliação Mercado Pago</h2><em>Escolha o destino financeiro apenas quando o DMP não tiver certeza suficiente.</em></span><span className={styles.sync}><small>Status Mercado Pago</small><strong>{wideWorkspace&&syncNotice?syncNotice:data?.pending?"Relatório em preparação":heldCount?"Conferindo períodos":setupReady?"Pronto para uso":"Aguardando ativação"}</strong><em>{data?.reports?.settlement?.status?`Dinheiro em conta: ${reportStatus(data.reports.settlement.status)}`:""}</em></span></div>
        {heldCount>0&&<div className={styles.periodHold} data-period-hold={heldCount} role="status">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
            <circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>
          </svg>
          <div><strong>{heldCount===1?"1 movimentação em conferência":`${heldCount} movimentações em conferência`}</strong>
            <span>Os relatórios cobrem períodos diferentes. Aguarde a atualização. Você já pode revisar os demais itens.</span>
          </div>
        </div>}
        <div className={styles.toolbar}><div>{([ ["ALL","Atuais"],["REVIEW",`Revisar · ${wideWorkspace?(data?pendingReview:"—"):summary.review}`],["PROCESSED",`Processadas · ${wideWorkspace&&!data?"—":summary.processed}`],["IN_DAY","Receitas do dia"],["OUT_DAY","Despesas do dia"],["IN_MONTH","Receitas do mês"],["OUT_MONTH","Despesas do mês"],["HISTORICAL",`Histórico · ${wideWorkspace&&!data?"—":summary.historical}`],["TECHNICAL",`Técnicos · ${wideWorkspace&&!data?"—":summary.technical}`] ] as [Filter,string][]).filter(([k])=>!wideWorkspace||!["IN_DAY","OUT_DAY","IN_MONTH","OUT_MONTH"].includes(k)).map(([k,l])=><button key={k} className={filter===k?styles.active:""} onClick={()=>setFilter(k)}>{l}</button>)}</div><input value={q} onChange={e=>setQ(e.target.value)} placeholder="Buscar movimentação..."/></div>
        <div>{visible.map(move=>{
          const choice=choiceFor(move);
          const resolved=move.status==="PROCESSED"||move.status==="IGNORED";
          return <article className={`${styles.move} ${move.status==="REVIEW"||move.status==="AUTO_READY"?styles.review:""} ${move.technical?styles.technicalMove:""} ${move.historical?styles.historicalMove:""} ${!resolved&&!move.technical&&!move.historical?styles.pendingMove:""} ${reviewId===move.id?styles.reviewOpen:""}`} key={move.id}>
            <div className={`${styles.icon} ${move.technical||move.historical?styles.iconTechnical:move.kind==="IN"?styles.iconIn:styles.iconOut}`}>{move.historical?"◷":move.technical?"⚙":move.kind==="IN"?"↓":"↑"}</div>
            <div className={styles.info}>
              <div><strong>{pixTitle(move.pix)||(move.kind==="OUT"&&!move.technical?outgoingIdentityTitle(move.outgoingIdentity):move.description)}</strong><span className={`${styles.badge} ${styles[move.status]}`}>{statusLabel(move)}</span></div>
              <small>{date(move.date)}{move.detail?` · ${move.detail}`:""}</small>
              {move.kind==="OUT"&&!move.technical?<small className={styles.identityHint}>{outgoingIdentityHint(move.outgoingIdentity)}</small>:null}
              {move.historical?<div className={styles.technicalReason}><b>Somente histórico</b><span>{move.reason}</span></div>:move.technical?<div className={styles.technicalReason}><b>Sem ação</b><span>{move.reason}</span></div>:resolved?<div className={styles.resolvedWrap}>
                {move.suggestedTarget==="DS_RETURN"&&financeData?.dsBankLinks?.some(l=>l.active&&l.fingerprint===move.fingerprint)? <DsReturnReconciliation link={financeData?.dsBankLinks?.find(l=>l.active&&l.fingerprint===move.fingerprint)} data={financeData} disabled={financeBusy} onSaved={async()=>{await onFinanceChanged?.();await load(true);}}/>:null}
                <div className={styles.resolvedLine}><b>{targetLabel(move.suggestedTarget,move.kind)}</b><span>{resolvedDestinationLabel(move)?` · ${resolvedDestinationLabel(move)}`:""} · {move.reason}</span>{move.suggestedTarget==="EXTRA"?<button type="button" onClick={()=>{setEditingId(current=>current===move.id?"":move.id);setError("");}}>✎ {editingId===move.id?"Fechar":"Editar"}</button>:null}</div>
                {move.expenseReconciliation?<div style={{display:"grid",gap:8,padding:10,border:"1px solid #dfe4d8",borderRadius:10}}>
                  <strong>Contas vinculadas ao PIX · {move.expenseReconciliation.date}</strong>
                  {move.expenseReconciliation.allocations.map(a=><span key={a.expenseId}>{a.name} · {a.competence} · {money.format(a.payment.amount)} · saldo após conciliação {money.format(a.remaining)}{a.adjustment?` · ${a.adjustment.treatment==="INTEREST"?"juros/encargos":"obrigação ajustada"}: ${money.format(a.adjustment.difference)}`:""}</span>)}
                  {move.expenseReconciliation.remainder?<span>Diferença: {money.format(move.expenseReconciliation.remainder.amount)} · {move.expenseReconciliation.remainder.target==="EXTRA"?move.expenseReconciliation.remainder.description:"Transferência / repasse"}</span>:null}
                  <button type="button" className="secondary" onClick={()=>{setEditingId(move.id);patchChoice(move,{target:"EXPENSE",splitExpenses:true,expenseSplits:move.expenseReconciliation!.allocations.map(a=>({targetId:a.expenseId,amount:String(a.payment.amount+(a.adjustment?.treatment==="INTEREST"?a.adjustment.difference:0)).replace(".",","),treatment:a.adjustment?.treatment})),remainder:move.expenseReconciliation!.remainder?.target||"",remainderCategory:move.expenseReconciliation!.remainder?.category||"",remainderDescription:move.expenseReconciliation!.remainder?.description||"",ruleChoice:"ONCE"});}}>Corrigir conciliação</button>
                  {editingId===move.id?<>{allocationEditor(move)}<small>Pagamentos alterados, removidos, posteriores ou meses fechados bloqueiam a correção.</small><div><button type="button" className="secondary" onClick={()=>setEditingId("")}>Cancelar</button><button type="button" className="primary" disabled={savingId===move.id||financeBusy||Boolean(allocationError(move.amount,choice.expenseSplits,expenseOptions(move),choice.remainder,choice.remainderCategory,choice.remainderDescription))} onClick={()=>void saveExpenseAllocation(move,true)}>Confirmar correção</button></div></>:null}
                </div>:null}
                {editingId===move.id&&move.suggestedTarget==="EXTRA"?<div className={styles.compactEdit}>
                  <label><span>Categoria</span><select value={choice.category} onChange={e=>patchChoice(move,{category:e.target.value})}>{categories.map(c=><option key={c} value={c}>{c}</option>)}</select></label>
                  <label><span>Nome do gasto</span><input value={choice.expenseName} onChange={e=>patchChoice(move,{expenseName:e.target.value})}/></label>
                  <small>Altera somente este lançamento; a regra automática continua igual.</small>
                  <span><button type="button" className="secondary" onClick={()=>{setEditingId("");setChoices(current=>{const next={...current};delete next[move.fingerprint];return next;});}}>Cancelar</button><button type="button" className="primary" disabled={savingId===`edit:${move.id}`} onClick={()=>void saveExtraEdit(move)}>{savingId===`edit:${move.id}`?"Salvando...":"Salvar correção"}</button></span>
                </div>:null}
              </div>:<div id={`review-${move.id}`} className={styles.reconcileBox}>
                <div className={styles.reconcileGrid}>
                  {move.pix?<label className={styles.fullField}><span>Pagador / identificação</span><input maxLength={200} value={choice.payerName} onChange={e=>patchChoice(move,{payerName:e.target.value})} placeholder="Pagador não identificado"/><small>{move.pix.payerOrigin==="mercado_pago"?"Identificação fornecida pelo Mercado Pago. Alterações serão registradas como manuais.":"Opcional. A identificação informada é manual e não cria uma regra automática."}</small></label>:null}
                  <label><span>Tratar como</span><select value={choice.target} onChange={e=>changeTarget(move,e.target.value as Target)}>{move.kind==="OUT"?<><option value="EXTRA">Gasto extra</option><option value="EXPENSE">Conta do plano</option><option value="DS_RETURN">Devolução para DS Tennis</option><option value="TRANSFER">Transferência / repasse</option><option value="IGNORE">Ignorar</option></>:<><option value="PERSONAL">Recebimento Personal</option><option value="DS">Recebimento DS</option><option value="OTHER_RECEIPT">Outros recebimentos</option><option value="TRANSFER">Transferência própria</option><option value="IGNORE">Ignorar</option></>}</select></label>
                  {choice.target==="EXTRA"?<label><span>Categoria</span><select value={choice.category} onChange={e=>patchChoice(move,{category:e.target.value})}>{categories.map(c=><option key={c} value={c}>{c}</option>)}</select></label>:null}
                  {choice.target==="EXTRA"?<label><span>Descrição do gasto</span><input autoComplete="off" value={choice.expenseName} onChange={e=>patchChoice(move,{expenseName:e.target.value})} placeholder="Ex.: Cachorro-quente"/></label>:null}
                  {choice.target==="PERSONAL"&&!choice.splitPersonal?<label><span>Aluno Personal</span><select value={choice.targetId} onChange={e=>{const item=data?.financeContext.personal.find(x=>x.id===e.target.value);patchChoice(move,{targetId:e.target.value,targetName:item?.studentName||""});}}><option value="">Selecione...</option>{data?.financeContext.personal.map(item=><option key={item.id} value={item.id}>{item.studentName} · {competenceLabel(item.competence)} · {money.format(item.remaining)} em aberto</option>)}</select><button type="button" className="secondary" onClick={()=>startPersonalSplit(move)}>Dividir entre alunos</button></label>:null}
                  {choice.target==="PERSONAL"&&choice.splitPersonal?<div className={styles.fullField} style={{display:"grid",gap:7,padding:"8px",border:"1px solid #dfe4d8",borderRadius:9,background:"#f8faf6"}}>
                    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,flexWrap:"wrap"}}><strong style={{fontSize:12}}>Dividir recebimento entre alunos</strong><button type="button" className="secondary" onClick={()=>stopPersonalSplit(move)}>Usar um aluno</button></div>
                    {choice.personalSplits.map((split,index)=><div key={index} style={{display:"grid",gridTemplateColumns:"minmax(0,1fr) 130px auto",gap:6,alignItems:"end"}}>
                      <label><span>Aluno {index+1}</span><select value={split.targetId} onChange={e=>{const item=data?.financeContext.personal.find(x=>x.id===e.target.value);patchPersonalSplit(move,index,{targetId:e.target.value,targetName:item?.studentName||""});}}><option value="">Selecione...</option>{data?.financeContext.personal.map(item=><option key={item.id} value={item.id}>{item.studentName} · {competenceLabel(item.competence)} · {money.format(item.remaining)} em aberto</option>)}</select></label>
                      <label><span>Valor</span><input inputMode="decimal" value={split.amount} onChange={e=>patchPersonalSplit(move,index,{amount:e.target.value})} placeholder="0,00"/></label>
                      {choice.personalSplits.length>2?<button type="button" className="secondary" onClick={()=>patchChoice(move,{personalSplits:choice.personalSplits.filter((_,itemIndex)=>itemIndex!==index),ruleChoice:"ONCE"})}>Remover</button>:<span/>}
                    </div>)}
                    <div style={{display:"flex",justifyContent:"space-between",gap:8,flexWrap:"wrap",fontSize:11}}><button type="button" className="secondary" onClick={()=>patchChoice(move,{personalSplits:[...choice.personalSplits,{targetId:"",targetName:"",amount:""}],ruleChoice:"ONCE"})}>+ Adicionar aluno</button><span><b>Total distribuído:</b> {money.format(personalSplitTotal(choice))} · <b>Restante:</b> {money.format(Math.max(0,move.amount-personalSplitTotal(choice)))}</span></div>
                    <small style={{color:"#71796d"}}>A soma precisa fechar exatamente o valor do PIX. Esta divisão vale somente para esta movimentação.</small>
                  </div>:null}
                  {choice.target==="EXPENSE"?<div className={styles.fullField}>
                    {!choice.splitExpenses?<><label><span>Conta do plano</span><select value={choice.targetId} onChange={e=>{const item=currentExpenses.find(x=>x.id===e.target.value);patchChoice(move,{targetId:e.target.value,targetName:item?.name||"",expenseSplits:item?[{targetId:item.id,amount:String(item.remaining).replace(".",",")}]:[],...(item&&item.competence<move.dateKey.slice(0,7)?{ruleChoice:"ONCE" as const}:{})});}}><option value="">Selecione...</option>{suggestions80(expenseOptionsForPayment(currentExpenses,move.dateKey),hiddenId,[choice.targetId]).map(item=><option key={item.id} value={item.id}>{item.name} · {item.competence} · {money.format(item.remaining)} em aberto</option>)}</select></label>
                    {cvc.id && !hiddenId && move.dateKey>"2026-08-31" && currentExpenses.some(x=>x.id===cvc.id && x.remaining>0.005) ?
                      <details>
                        <summary>Cartão CVC · agosto de 2026</summary>
                        <p>Esta opção só muda as sugestões. Para desfazer, abra Despesas de agosto e use o menu da conta.</p>
                        <CvcAction80 control={cvc}/>
                      </details> : null}
                    {cvc.message ? <small role="status">{cvc.message}</small> : null}
                    {choice.targetId?allocationEditor(move):null}</>:<>{allocationEditor(move)}<button type="button" className="secondary" onClick={()=>patchChoice(move,{splitExpenses:false,expenseSplits:[]})}>Voltar à seleção simples</button></>}
                  </div>:null}
                  {choice.target==="DS_RETURN"?<DsReturnReconciliation fingerprint={move.fingerprint} identity={outgoingIdentityTitle(move.outgoingIdentity)} data={financeData} disabled={financeBusy} onSaved={async()=>{await onFinanceChanged?.();await load(true);}}/>:null}
                  {choice.target==="OTHER_RECEIPT"?<label className={styles.fullField}><span>Motivo do recebimento</span><input required maxLength={300} value={choice.receiptDescription} onChange={e=>patchChoice(move,{receiptDescription:e.target.value,ruleChoice:"ONCE"})} placeholder="Ex.: Venda de equipamento"/></label>:null}
                  {choice.target==="DS"?<div className={styles.dsHint}><span>Recebimento DS</span><strong>{pixTitle(move.pix)||move.description} · {money.format(move.amount)}</strong><small>Registra pagador, valor e data. Não vincula a aluno Kids.</small></div>:null}
                  {(choice.target==="TRANSFER"||choice.target==="IGNORE")?<div className={styles.dsHint}><span>Sem efeito financeiro</span><strong>{choice.target==="TRANSFER"?"Transferência / repasse":"Ignorar esta movimentação"}</strong><small>Não cria receita, gasto extra ou baixa de conta.</small></div>:null}
                  {choice.target!=="OTHER_RECEIPT"&&choice.target!=="DS_RETURN"?<div className={styles.fullField}><MobileExplanation label="Regras para próximas movimentações"><div className={styles.learningChoice}><label><span>Nas próximas vezes com “{move.learningLabel||move.description}”</span><select value={choice.ruleChoice} disabled={!move.canLearn||choice.splitPersonal||choice.splitExpenses||(choice.target==="EXPENSE"&&(choice.expenseSplits.length!==1||Math.round(allocationAmount(choice.expenseSplits[0]?.amount||"")*100)!==Math.round(move.amount*100)||choice.expenseSplits.some(s=>s.treatment)))||(choice.target==="EXPENSE"&&Boolean(data?.financeContext.expenses.some(item=>item.id===choice.targetId&&item.competence<move.dateKey.slice(0,7))))} onChange={e=>patchChoice(move,{ruleChoice:e.target.value as RuleChoice})}><option value="ONCE">Só esta movimentação</option><option value="SUGGEST">Sugerir e pedir confirmação</option><option value="AUTO" disabled={!move.canAuto}>Automatizar sem perguntar{move.canAuto?"":" (exige identificação)"}</option></select></label><small>{choice.splitExpenses||(choice.target==="EXPENSE"&&Boolean(data?.financeContext.expenses.some(item=>item.id===choice.targetId&&item.competence<move.dateKey.slice(0,7))))?"A conciliação de contas atrasadas ou distribuídas vale somente para esta movimentação.":choice.splitPersonal?"Divisões entre vários alunos são sempre tratadas somente nesta movimentação.":move.canAuto?"Usa esta pessoa, estabelecimento ou conta.":move.canLearn?"Sem destino identificado: pode memorizar como sugestão, sempre pedindo sua confirmação.":"Sem identificação repetível; vale somente agora."}</small></div></MobileExplanation></div>:null}
                </div>
                <div className={styles.confirmReview}>{!move.technical&&!move.historical&&!resolved&&choice.target!=="DS_RETURN"?<button className="primary" disabled={savingId===move.id||(choice.target==="EXPENSE"&&(financeBusy||Boolean(allocationError(move.amount,choice.expenseSplits,expenseOptions(move),choice.remainder,choice.remainderCategory,choice.remainderDescription))))} onClick={()=>void decide(move)}>{savingId===move.id?"Salvando...":"Confirmar"}</button>:null}</div>
                <MobileExplanation label="Detalhes da sugestão"><div className={styles.suggestionNote}>{move.confidence}% · {move.reason}</div></MobileExplanation>
              </div>}
            </div>
            <div className={styles.value}>{!resolved&&!move.technical&&!move.historical?<button type="button" className={styles.mobileReviewToggle} aria-expanded={reviewId===move.id} aria-controls={`review-${move.id}`} onClick={()=>setReviewId(current=>current===move.id?"":move.id)}>{reviewId===move.id?"Recolher":"Revisar"}</button>:null}<strong className={move.kind==="IN"?styles.green:styles.red}>{move.kind==="IN"?"+ ":"− "}{money.format(move.amount)}</strong></div>
          </article>;
        })}{!loading&&!visible.length?<div className={styles.empty}><strong>{data?.pending?"O Mercado Pago está preparando a nova leitura.":"Nada encontrado neste filtro."}</strong><span>{filter==="ALL"&&summary.historical?"O histórico anterior ao corte fica separado para não poluir sua operação diária.":""}</span></div>:null}</div>
      </section>

      <ReportDetails compact={wideWorkspace}>
      <aside className={styles.side}>
        <section className="panel"><small className={styles.cap}>CONEXÃO REAL</small><h3>Status dos relatórios</h3><p className="muted">O saldo e as movimentações são lidos diretamente da sua conta.</p>
          <div className={styles.reportRow}><span><strong>Dinheiro em conta</strong><small>Movimentações</small></span><b className={data?.reports?.settlement?.status&&reportStatus(data.reports.settlement.status)==="Pronto"?styles.okTag:styles.waitTag}>{data?.reports?.settlement?.status?reportLabel(data.reports.settlement.status):data?.configured.settlement?"Configurado":"Pendente"}</b></div>
          <div className={styles.reportRow}><span><strong>Liberações</strong><small>Saldo disponível</small></span><b className={data?.reports?.release?.status&&reportStatus(data.reports.release.status)==="Pronto"?styles.okTag:styles.waitTag}>{data?.reports?.release?.status?reportLabel(data.reports.release.status):data?.configured.release?"Configurado":"Pendente"}</b></div>
          <div className={styles.reportRow}><span><strong>Busca de relatórios</strong><small>Consulta e importa os que já estiverem prontos</small></span><b className={styles.okTag}>30 min</b></div>
          <div className={styles.reportRow}><span><strong>Relatório automático</strong><small>Geração automática sem duplicidade</small></span><b className={styles.okTag}>12 h</b></div>
          <div className={styles.reportRow}><span><strong>Geração manual</strong><small>Novo relatório pelo botão quando necessário</small></span><b className={styles.okTag}>1 h</b></div>
        </section>
        <section className="panel"><small className={styles.cap}>REGRAS DE SEGURANÇA</small><h3>O que entra sozinho</h3>
          <div className={styles.smartRule}><span>🛒</span><div><strong>Estabelecimentos inequívocos</strong><small>Mercados como Infunger/Covabra, iFood/restaurantes, pedágios/postos e drogarias podem ir direto para a categoria segura.</small></div></div>
          <div className={styles.smartRule}><span>👤</span><div><strong>PIX para pessoa</strong><small>Nunca vira uma regra automática nova sem sua autorização explícita.</small></div></div>
          <div className={styles.smartRule}><span>↔</span><div><strong>Transferência / repasse</strong><small>Pode ser resolvida sem criar receita ou despesa, evitando duplicidade.</small></div></div>
          <div className={styles.smartRule}><span>🎾</span><div><strong>DS</strong><small>Registra nome do pagador, valor e data; não tenta conciliar com aluno Kids.</small></div></div>
        </section>
        <section className="panel"><small className={styles.cap}>MEMÓRIA DO DMP</small><h3>Regras aprendidas</h3><p className="muted">Sugestões e automatizações que você autorizou ficam salvas.</p>
          {data?.learnedRules?.length?<div className={styles.learnedRules}>{data.learnedRules.map(rule=><div className={styles.learnedRule} key={rule.key}><span><strong>{rule.label}</strong><small>{rule.mode==="AUTO"?"Automático":"Sugestão"} · {ruleTarget(rule)}</small></span><button disabled={savingId===`rule:${rule.key}`} onClick={()=>void deleteRule(rule)}>×</button></div>)}</div>:<div className={styles.ruleEmpty}>Nenhuma regra pessoal criada ainda. O DMP já começa com apenas algumas regras comerciais de alta segurança.</div>}
        </section>
        <section className={styles.future}><small>INTEGRAÇÃO OFICIAL</small><strong>Mercado Pago → Financeiro DMP</strong><span>Gasto extra, Personal, DS e conta do plano passam a atualizar o Financeiro após regra segura ou sua confirmação. Cada transação só pode afetar o Financeiro uma vez.</span></section>
      </aside>
      </ReportDetails>
    </div>
    <p className={styles.note}>Mercado Pago V6.12 · busca a cada 30 min · relatório automático a cada 12 h · proteção contra duplicidade.</p>
  </section>;
}


function ReportDetails({compact,children}:{compact:boolean;children:React.ReactNode}){
  return compact?<details className="desk-technical"><summary>Relatórios, regras e dados técnicos</summary>{children}</details>:<>{children}</>;
}
