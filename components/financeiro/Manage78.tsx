"use client";

import {canPlan91} from "@/lib/financeiro/plan91";
import {cvcInvoice80} from "../../lib/mercado-pago/cvc80";
import {CvcAction80,useCvc80} from "./CvcSuggestions80";

import {useEffect, useRef, useState, type ComponentProps, type ReactNode} from "react";
import type {FinanceData, FinanceExpense, PersonalInvoice} from "@/types/financeiro";
import {localDateISO, sum, type financeSummary} from "@/lib/financeiro/calculos";
import type {PersonalFinanceAudit} from "@/lib/financeiro/personal-sync";
import type {Action} from "./FinanceiroPage";
import {InvoiceCancelButton, InvoiceCancellationHistory} from "./InvoiceCancellation";
import {PersonalManageButton} from "./PersonalReceipts";
import {Icon78} from "./Icon78";
import {billIcon90,iconChoice90} from "@/lib/financeiro/expense-icons90";
import {
  dueLabel78, filter78, outstanding78, periods78, rows78,
  type Deadline78, type Filter78, type Row78,
} from "./ManageRows78";
import s from "./Manage78.module.css";

type Icon = ComponentProps<typeof Icon78>["name"];
type Props = {
  summary: ReturnType<typeof financeSummary>;
  editable: boolean;
  openAction: (action: NonNullable<Action>) => void;
};
type ListProps = Props & {filter: Filter78; onFilter: (value: Filter78) => void};
type PersonalProps = ListProps & {
  data: FinanceData; audit: PersonalFinanceAudit | null;
  cancellationDisabled: boolean; cancellationMessage: string;
  onCancel: (invoice: PersonalInvoice, action?: "CANCEL" | "RESTORE") => void;
};
type DSProps = Props & {
  competence: string; percent: number; canEditOpening: boolean;
  notice: ReactNode; kids: ReactNode; carry: ReactNode; history: ReactNode;
};
type Tone = "sky"|"mint"|"peach"|"gold"|"lilac"|"fog";
const brl = new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"}).format;
const tones: Tone[] = ["sky","lilac","mint","gold","peach"];
const cx = (...classes: (string|false)[]) => classes.filter(Boolean).join(" ");

function Badge({name, tone="mint"}: {name:Icon; tone?:Tone}) {
  return <span className={cx(s.badge,s[tone])}><Icon78 name={name} size={21}/></span>;
}

function Stat({name,tone,label,value,onClick,current,even}:{
  name:Icon; tone:Tone; label:string; value:number; onClick?:()=>void; current?:boolean; even?:boolean;
}) {
  const body = <>
    <Badge name={name} tone={tone}/>
    <span className={s.statText}><span>{label}</span><strong>{brl(value)}</strong></span>
    {onClick ? <Icon78 name="ChevronRight" size={19}/> : null}
    {even ? <span className={s.even}><Icon78 name="CheckCheck" size={18}/> Em dia</span> : null}
  </>;
  const className = cx(s.stat,s[tone]);
  return onClick ? <button type="button" className={className} aria-pressed={current} onClick={onClick}>{body}</button>
    : <div className={className}>{body}</div>;
}

function useList78<T extends FinanceExpense|PersonalInvoice>(items:T[], filter:Filter78, onFilter:ListProps["onFilter"]) {
  const [query,setQuery] = useState("");
  const [descending,setDescending] = useState(false);
  const [deadline,setDeadline] = useState<Deadline78|null>(null);
  const [,setDate] = useState(() => localDateISO());
  useEffect(() => {
    const refresh = () => setDate(localDateISO());
    const timer = window.setInterval(refresh, 60000);
    window.addEventListener("focus",refresh);
    return () => {window.clearInterval(timer);window.removeEventListener("focus",refresh);};
  },[]);
  const rows = rows78(items);
  const detail = filter === "OPEN" ? deadline : null;
  const visible = filter78(rows,filter,query,descending,detail);
  function select(value:Filter78, when:Deadline78|null = null) {
    setDeadline(when);
    onFilter(value);
  }
  return {rows,visible,select,filter,query,setQuery,descending,setDescending,detail};
}

type Controls = Pick<ReturnType<typeof useList78>,"filter"|"select"|"query"|"setQuery"|"detail">;
function Tools({list,personal=false}:{list:Controls;personal?:boolean}) {
  const labels = personal ? ["Todos","Em aberto","Vencidos","Pagos"] : ["Todas","Em aberto","Vencidas","Pagas"];
  const search = personal ? "Buscar aluno" : "Buscar conta";
  return <div className={s.tools}>
    <div className={s.tabs} role="group" aria-label="Filtrar por situação">
      {(["ALL","OPEN","OVERDUE","PAID"] as const).map((item,i)=>
        <button key={item} type="button" aria-pressed={item===list.filter} onClick={()=>list.select(item)}>{labels[i]}</button>
      )}
    </div>
    {list.detail ? <button type="button" className={s.chip} onClick={()=>list.select("OPEN")} aria-label="Remover filtro de prazo">
      {periods78.find(period=>period.id===list.detail)?.label}<Icon78 name="X" size={16}/>
    </button> : null}
    <label className={s.search}><Icon78 name="Search" size={18}/><input type="search" placeholder={search} aria-label={search} value={list.query} onChange={e=>list.setQuery(e.target.value)}/></label>
  </div>;
}

function DueHeader({list}:{list:Pick<ReturnType<typeof useList78>,"descending"|"setDescending">}) {
  return <th scope="col" aria-sort={list.descending?"descending":"ascending"}>
    <button type="button" className={s.sort} onClick={()=>list.setDescending(value=>!value)}>Vencimento
      <Icon78 name={list.descending?"ArrowUp":"ArrowDown"} size={15}/>
    </button>
  </th>;
}

function Status({row,personal=false}:{row:Row78<FinanceExpense|PersonalInvoice>;personal?:boolean}) {
  let name:Icon="Clock3", label="Em aberto", color=s.open;
  if(row.status==="PAID"){name="CircleCheck";label=personal?"Recebida":"Paga";color=s.done;}
  else if(row.status.includes("OVERDUE")){name="CircleAlert";label=row.status==="PARTIAL_OVERDUE"?"Parcial vencida":"Vencida";color=s.late;}
  else if(row.status==="PARTIAL"){name="CircleDashed";label="Parcial";color=s.partial;}
  else if(row.deadline==="TODAY"){name="CalendarClock";label="Vence hoje";color=s.partial;}
  else if(!row.left){label="Sem valor";}
  return <span className={cx(s.status,color)}><Icon78 name={name} size={16}/>{label}</span>;
}

function More({name,children}:{name:string;children:ReactNode}) {
  const [open,setOpen] = useState(false);
  const host=useRef<HTMLDivElement>(null), trigger=useRef<HTMLButtonElement>(null);
  useEffect(()=>{
    if(!open)return;
    const hide=(event:PointerEvent)=>{if(!host.current?.contains(event.target as Node))setOpen(false);};
    document.addEventListener("pointerdown",hide);
    return ()=>document.removeEventListener("pointerdown",hide);
  },[open]);
  return <div ref={host} className={s.more} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setOpen(false);}}
    onKeyDown={e=>{if(e.key==="Escape"){setOpen(false);trigger.current?.focus();}}}>
    <button type="button" aria-expanded={open} aria-label={"Mais ações de "+name} ref={trigger} onClick={()=>setOpen(!open)}>
      <Icon78 name="Ellipsis" size={21}/>
    </button>
    {open ? <div className={s.menu} onClick={()=>setOpen(false)}>{children}</div> : null}
  </div>;
}

function initials(name:string) {
  const words=name.trim().split(/\s+/);
  return (words[0].slice(0,1)+(words.length>1?words[words.length-1].slice(0,1):"")).toLocaleUpperCase("pt-BR");
}

export function Personal78({summary:m,editable,openAction,data,filter,onFilter,audit,cancellationDisabled,cancellationMessage,onCancel}: PersonalProps) {
  const list=useList78(m.personal,filter,onFilter);
  const history=useRef<HTMLDivElement>(null);
  function showHistory() {
    const details=history.current?.querySelector("details");
    if(details){details.open=true;details.querySelector("summary")?.focus();details.scrollIntoView({block:"nearest"});}
  }
  const showBasis = m.personalReceived!==sum(list.rows.map(row=>row.received)) || list.rows.some(row=>row.received>0 && row.left>0);
  return <div className={s.manage} data-manage="personal">
    <div className={s.stats}>
      <Stat name="CalendarDays" tone="sky" label="Previsto no mês" value={m.personalExpected} onClick={()=>list.select("ALL")} current={filter==="ALL"}/>
      <Stat name="CircleCheck" tone="mint" label="Recebido" value={m.personalReceived} onClick={()=>list.select("PAID")} current={filter==="PAID"}/>
      <Stat name="Clock3" tone="gold" label="A receber" value={m.personalOpen} onClick={()=>list.select("OPEN")} current={filter==="OPEN"}/>
    </div>
    <section className={s.card}>
      <div className={s.head}>
        <h2><Badge name="UsersRound"/>Mensalidades</h2>
        <button type="button" className={s.history} onClick={showHistory}><Icon78 name="History" size={18}/>Canceladas</button>
        <button type="button" className={s.primary} disabled={!editable} onClick={()=>openAction({type:"personal-create"})}><Icon78 name="Plus" size={18}/>Mensalidade manual</button>
      </div>
      {cancellationMessage ? <p role="status" className={s.notice}>{cancellationMessage}</p> : null}
      <Tools list={list} personal/>
      <table className={cx(s.table,s.personal)} aria-label="Mensalidades do Personal">
        <thead><tr><th scope="col">Aluno</th><DueHeader list={list}/>
          <th scope="col" className={s.number}>Mensalidade</th><th scope="col" className={s.number}>Recebido</th>
          <th scope="col" className={s.number}>A receber</th><th scope="col">Situação</th><th scope="col">Ações</th>
        </tr></thead>
        <tbody>{list.visible.map(row=>{
          const invoice=row.item, settled=row.status==="PAID";
          const receive=()=>openAction({type:"personal-payment",invoice});
          const manage=()=>openAction({type:invoice.profileManaged?"personal-receipts":"personal-edit",invoice});
          const historyDisabled=!editable&&!invoice.profileManaged;
          const tint=tones[Array.from(row.name).reduce((n,c)=>n+c.charCodeAt(0),0)%tones.length];
          return <tr key={invoice.id}>
            <td><div className={s.identity}>
              <span className={cx(s.avatar,s[tint])} aria-hidden="true">{initials(row.name)}</span>
              <button type="button" onClick={settled?manage:receive} disabled={settled?historyDisabled:!editable}>
                {row.name}{invoice.payments.length>1?<small>{invoice.payments.length} recebimentos</small>:null}
              </button>
            </div></td>
            <td><time dateTime={row.due}>{dueLabel78(row.due)}</time></td>
            <td className={s.number}>{brl(invoice.expectedAmount)}</td>
            <td className={cx(s.number,row.received?s.green:s.muted)}>{brl(row.received)}</td>
            <td className={cx(s.number,row.deadline==="OVERDUE"?s.red:row.left?s.ink:s.muted)}><strong>{brl(row.left)}</strong></td>
            <td><Status row={row} personal/></td>
            <td><div className={s.actions}>
              {settled ? <button type="button" className={s.link} onClick={manage} disabled={historyDisabled}>Histórico</button>
                : <button type="button" className={s.receive} disabled={!editable} onClick={receive}><Icon78 name="ArrowDownLeft" size={16}/>Receber</button>}
              <More name={row.name}>
                <PersonalManageButton editable={editable} invoice={invoice} className={s.link} onManage={manage}/>
                {settled?<button type="button" disabled={!editable} onClick={receive}>Registrar recebimento</button>:null}
                <InvoiceCancelButton invoice={invoice} disabled={cancellationDisabled} onCancel={()=>onCancel(invoice)}/>
              </More>
            </div></td>
          </tr>;
        })}</tbody>
      </table>
      {!list.visible.length ? <p className={s.empty} role="status">Nenhuma mensalidade neste filtro.</p> : null}
      {showBasis ? <p className={s.note}>O cartão Recebido soma as entradas do mês. A tabela mostra os pagamentos de cada mensalidade, inclusive em outras datas. O filtro Pagos mostra as mensalidades quitadas.</p>:null}
      {audit?<p className={s.note}>{audit.linked} vinculados ao cadastro{audit.ambiguous?" · "+audit.ambiguous+" pendência(s) para conferência":""}{audit.unmatchedInvoices?" · "+audit.unmatchedInvoices+" lançamento(s) sem aluno correspondente":""}</p>:null}
      <div ref={history}><InvoiceCancellationHistory data={data} disabled={cancellationDisabled} onRestore={invoice=>onCancel(invoice,"RESTORE")}/></div>
    </section>
  </div>;
}

function billType(item:FinanceExpense) {
  if(item.installmentCurrent&&item.installmentTotal)return "Parcela "+item.installmentCurrent+" de "+item.installmentTotal;
  return ({CARD:"Cartão",VARIABLE:"Variável",INSTALLMENT:"Parcelamento",RECURRING:"Recorrente"})[item.kind];
}

export function Expenses78({summary:m,editable,openAction,filter,onFilter,onExtras,icons,plan91}: ListProps & {plan91?:FinanceData;onExtras:()=>void; icons?:FinanceData["expenseIcons90"]}) {
  const list=useList78(m.expenses,filter,onFilter);
  const cvc=useCvc80(plan91?"":cvcInvoice80(m.expenses));
  const {groups,undated}=outstanding78(list.rows,m.payable);
  return <div className={s.manage} data-manage="expenses">
    <div className={s.stats}>
      <Stat name="ReceiptText" tone="sky" label="Despesas previstas" value={m.expensesExpected} onClick={()=>list.select("ALL")} current={filter==="ALL"}/>
      <Stat name="CircleCheck" tone="mint" label="Pagas" value={m.plannedExpensesPaid} onClick={()=>list.select("PAID")} current={filter==="PAID"}/>
      <Stat name="Clock3" tone="peach" label="A pagar" value={m.payable} onClick={()=>list.select("OPEN")} current={filter==="OPEN"}/>
    </div>
    <div className={s.expenseGrid}>
      <section className={cx(s.card,s.bills)}>
        <div className={s.head}>
          <h2><Badge name="ReceiptText"/>Contas do mês</h2>
          <button type="button" className={s.primary} disabled={!editable} onClick={()=>openAction({type:"expense-create"})}><Icon78 name="Plus" size={18}/>Nova conta</button>
        </div>
        <Tools list={list}/>
        {cvc.message ? <p role="status" data-cvc-notice>{cvc.message}</p> : null}
        <table className={cx(s.table,s.expenses)} aria-label="Contas do mês">
          <thead><tr><th scope="col">Conta</th><DueHeader list={list}/><th scope="col" className={s.number}>Valor</th><th scope="col">Situação</th><th scope="col">Ações</th></tr></thead>
          <tbody>{list.visible.map(row=>{
            const expense=row.item, settled=row.status==="PAID";
            const protectedRow=!!plan91&&!canPlan91(plan91,expense);
            const allowed=editable&&!protectedRow;
            const edit=()=>openAction({type:"expense-edit",expense});
            const {icon,tone,label}=billIcon90(expense,iconChoice90(expense,icons));
            const chooseIcon=()=>openAction({type:"expense-icon",expense});
            const pay=()=>openAction({type:"expense-payment",expense});
            const details=()=>openAction({type:"expense-detail",expense});
            return <tr key={expense.id}>
              <td><div className={s.identity}>
                <button type="button" className={cx(s.badge,s[tone],s.iconButton90)} disabled={!allowed}
                  data-expense-icon90={icon} title={"Escolher ícone · "+label}
                  aria-label={"Escolher ícone de "+row.name+" · "+label} onClick={chooseIcon}>
                  <Icon78 name={icon} size={21}/>
                </button>
                <button type="button" onClick={plan91?edit:details} disabled={!allowed}>{row.name}<small>{billType(expense)}</small></button>
              </div></td>
              <td><time dateTime={row.due}>{dueLabel78(row.due)}</time></td>
              <td className={s.number}><strong>{brl(expense.expectedAmount)}</strong>
                {row.received>0 && row.left>0 ? <small>Falta {brl(row.left)}</small> : null}
              </td>
              <td><Status row={row}/></td>
              <td><div className={s.actions}>
                {plan91 ? (protectedRow ? <small>Protegida</small> :
                    <button type="button" className={s.pay} disabled={!allowed} onClick={edit}>Editar</button>)
                  : settled ? <button type="button" className={s.link} disabled={!allowed} onClick={details}>Detalhes</button>
                  : <button type="button" className={s.pay} disabled={!allowed} onClick={pay}><Icon78 name="ArrowUpRight" size={16}/>Pagar</button>}
                <More name={row.name}>
                  {cvc.id && cvc.id===expense.id ? <CvcAction80 control={cvc}/> : null}
                  <button type="button" disabled={!allowed} onClick={()=>openAction({type:"expense-edit",expense})}>Editar conta</button>
                  <button type="button" disabled={!allowed} onClick={chooseIcon}>Escolher ícone</button>
                  {!plan91&&(settled?<button type="button" disabled={!allowed} onClick={pay}>Registrar pagamento</button>:<button type="button" disabled={!allowed} onClick={details}>Detalhes</button>)}
                </More>
              </div></td>
            </tr>;
          })}</tbody>
        </table>
        {!list.visible.length ? <p role="status" className={s.empty}>Nenhuma conta neste filtro.</p> : null}
      </section>
      <aside className={s.side}>
        <section className={s.card}>
          <h2><Badge name="CalendarClock" tone="peach"/>O que falta pagar</h2>
          <div className={s.bar} aria-hidden="true">
            {groups.filter(group=>group.value>0).map(group=><span key={group.id} style={{flexGrow:group.value,backgroundColor:group.color}}/>)}
            {undated>0?<span style={{flexGrow:undated,backgroundColor:"#829790"}}/>:null}
          </div>
          {groups.map(group=><button type="button" key={group.id} className={s.bucket}
            aria-pressed={group.id==="OVERDUE"?filter==="OVERDUE":list.detail===group.id}
            onClick={()=>group.id==="OVERDUE"?list.select("OVERDUE"):list.select("OPEN",group.id)}>
            <i style={{backgroundColor:group.color}}/>{group.label}<strong style={{color:group.text}}>{brl(group.value)}</strong><Icon78 name="ChevronRight" size={16}/>
          </button>)}
          {undated!==0 ? <div className={s.bucket}><i style={{backgroundColor:"#829790"}}/>Saldos sem vencimento<strong>{brl(undated)}</strong></div> : null}
          <button type="button" className={s.total} onClick={()=>list.select("OPEN")}>Total a pagar<strong>{brl(m.payable)}</strong></button>
        </section>
        <button type="button" className={s.extras} onClick={onExtras}><Badge name="WalletCards" tone="lilac"/>Gastos extras do mês<strong>{brl(m.extrasTotal)}</strong><Icon78 name="ArrowUpRight" size={23}/></button>
      </aside>
    </div>
  </div>;
}

function Breakdown({m,percent,editable,openAction}:{m:Props["summary"];percent:number;editable:boolean;openAction:Props["openAction"]}) {
  const [active,setActive]=useState<number|null>(null);
  const pick=(index:number)=>setActive(value=>value===index?null:index);
  const entries = [
    {label:"Kids líquido",value:m.kidsNet,icon:"UsersRound",tone:"mint",color:"#10997b",edit:null},
    {label:"Ranking",value:m.ranking,icon:"Trophy",tone:"sky",color:"#4689dd",edit:"ranking"},
    {label:"Eventos",value:m.events,icon:"CalendarDays",tone:"lilac",color:"#8b6ad7",edit:"events"},
  ] as const;
  const selected=active===null?null:entries[active];
  const total=m.dsSettlement;
  const canGraph=total>0 && entries.every(item=>item.value>=0);
  const multi=entries.filter(item=>item.value>0).length>1;
  const caption=(entry:typeof entries[number])=>entry.label+" · "+brl(entry.value)+(canGraph?" · "+(entry.value/total).toLocaleString("pt-BR",{style:"percent",maximumFractionDigits:1}):"");
  return <section className={cx(s.card,s.composition)}>
    <div className={s.divider}><h2><Badge name="ChartPie"/>Composição do acerto</h2></div>
    <div className={s.compositionBody}>
      <div className={s.chart}>
        <svg viewBox="0 0 256 256" role="group" aria-label="Participação no acerto mensal" fill="none">
          <circle cx="128" cy="128" r="105" stroke="#eef3f0" strokeWidth="29"/>
          {canGraph && entries.map((item,i)=>{
            if(item.value<=0)return null;
            const arc=item.value/total*100;
            const gap=multi?Math.min(.57,arc*.12):0;
            const offset=entries.slice(0,i).reduce((acc,b)=>acc+b.value,0)/total*100;
            return <circle key={item.label} role="button" tabIndex={0} aria-label={caption(item)}
              aria-pressed={active===i} transform="rotate(-90 128 128)" cx="128" cy="128" r="105"
              pathLength="100" stroke={item.color} strokeWidth={active===i?36:29}
              strokeDasharray={String(arc-gap)+" "+String(100-arc+gap)} strokeDashoffset={-offset-gap/2}
              opacity={active===null||active===i?1:.3}
              onClick={()=>pick(i)}
              onKeyDown={event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();pick(i);}}}>
              <title>{caption(item)}</title>
            </circle>;
          })}
        </svg>
        <button type="button" className={s.chartCenter} onClick={()=>setActive(null)} aria-label="Voltar ao total do mês">
          <span aria-live="polite">{selected?.label??"Total do mês"}<strong>{brl(selected?.value??total)}</strong></span>
        </button>
      </div>
      <div className={s.legend}>
        {entries.map((item,index)=><div key={item.label} className={s.legendItem}>
          <Badge name={item.icon} tone={item.tone}/>
          <button type="button" className={s.entry} onClick={()=>pick(index)} aria-pressed={active===index} title={caption(item)}>
            {item.label}<strong>{brl(item.value)}</strong>
          </button>
          {item.edit ? <button type="button" className={s.edit} disabled={!editable} onClick={()=>openAction({type:item.edit})}><Icon78 name="PencilLine" size={14}/>Editar {item.label.toLocaleLowerCase("pt-BR")}</button>
            : <span>{percent.toLocaleString("pt-BR",{style:"percent",maximumFractionDigits:2})} de {brl(m.kidsGross)}</span>}
        </div>)}
      </div>
    </div>
    {m.kidsCarryoverTotal>0?<p className={s.note}>Kids bruto inclui {brl(m.kidsCarryoverTotal)} de pendências anteriores.</p>:null}
  </section>;
}

export function DS78({summary:m,editable,openAction,competence,percent,canEditOpening,notice,kids,carry,history}: DSProps) {
  const [panel,setPanel]=useState<number|null>(null);
  const region=useRef<HTMLElement>(null);
  const [year,month]=competence.split("-").map(Number);
  const monthName=new Date(year,month-1,1).toLocaleDateString("pt-BR",{month:"long"});
  const shortcuts=[
    {title:"Alunos Kids",subtitle:"Mensalidades e parcelas",icon:"UsersRound",tone:"sky",content:kids},
    {title:"Pendências anteriores",subtitle:"Escolher o que trazer para "+monthName,icon:"ClipboardList",tone:"gold",content:carry},
    {title:"Histórico do acerto",subtitle:"Recebimentos e devoluções",icon:"History",tone:"lilac",content:history},
  ] as const;
  useEffect(()=>{
    if(panel!==null)region.current?.scrollIntoView({block:"nearest"});
  },[panel]);
  const owes=m.dsBalance<0, even=m.dsBalance===0;
  const balanceRows = [
    [m.dsOpeningBalance<0 ? "Saldo anterior a devolver" : m.dsOpeningBalance>0 ? "Saldo anterior a receber" : "Saldo anterior",m.dsOpeningBalance],
    ["Acerto do mês",m.dsSettlement],["Recebido da DS",-m.dsReceived],["Devolvido à DS",m.dsReturned],
  ] as const;
  return <div className={s.manage} data-manage="ds">
    <div className={s.stats}>
      <Stat name="ChartPie" tone="sky" label="Acerto do mês" value={m.dsSettlement}/>
      <Stat name="BanknoteArrowDown" tone="mint" label="Recebido da DS" value={m.dsReceived}/>
      <Stat name={even?"CircleCheckBig":"Clock3"} tone={even?"fog":owes?"peach":"gold"} label={owes?"A devolver para DS":"A receber da DS"} value={Math.abs(m.dsBalance)} even={even}/>
    </div>
    {notice}
    <div className={s.dsGrid}>
      <Breakdown m={m} editable={editable} percent={percent} openAction={openAction}/>
      <section className={s.card}>
        <div className={s.divider}><h2><Badge name="ArrowLeftRight" tone="sky"/>Acerto com a DS</h2>
          <button type="button" className={s.secondary} disabled={!editable||!canEditOpening} onClick={()=>openAction({type:"ds-opening-balance"})}><Icon78 name="PencilLine" size={17}/>Editar saldo anterior</button>
        </div>
        <div className={s.balanceRows}>
          {balanceRows.map(([label,value],index)=><div key={label}>{label}<strong>{value<0?"− ":index>0&&value>0?"+ ":""}{brl(Math.abs(value))}</strong></div>)}
        </div>
        <div className={cx(s.balance,owes&&s.debit)}><Icon78 name={even?"CircleCheckBig":owes?"ArrowUpRight":"ArrowDownLeft"} size={20}/>
          {owes?"Saldo a devolver":"Saldo a receber"}<strong>{brl(Math.abs(m.dsBalance))}</strong>
        </div>
        <div className={s.register}>
          <button type="button" className={s.primary} disabled={!editable} onClick={()=>openAction({type:"ds-receipt"})}><Icon78 name="Plus" size={17}/>Registrar recebimento</button>
          <button type="button" className={s.secondary} disabled={!editable||!owes} onClick={()=>openAction({type:"ds-return"})}><Icon78 name="RotateCcw" size={17}/>Registrar devolução</button>
        </div>
      </section>
    </div>
    <div className={s.shortcuts}>
      {shortcuts.map((item,i)=><button type="button" key={item.title} aria-expanded={panel===i} aria-controls={"ds78-"+i} onClick={()=>setPanel(panel===i?null:i)}>
        <Badge name={item.icon} tone={item.tone}/><span><strong>{item.title}</strong><small>{item.subtitle}</small></span><Icon78 name="ChevronRight" size={18}/>
      </button>)}
    </div>
    <section ref={region} hidden={panel===null} className={cx(s.card,s.moreDS)}>
      {shortcuts.map((item,i)=><div key={item.title} id={"ds78-"+i} hidden={panel!==i}>
        {i===2 ? <h2>{item.title}</h2> : null}
        {item.content}
      </div>)}
    </section>
  </div>;
}
