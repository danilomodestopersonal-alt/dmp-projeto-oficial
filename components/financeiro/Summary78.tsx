"use client";
import type {financeSummary} from "@/lib/financeiro/calculos";
import type {ReceiptEditing} from "./OtherReceiptEditor";
import {PixPayerEditButton} from "./PixPayerEditor";
import OtherReceiptsSummary from "./OtherReceiptsSummary";
import {Icon78} from "./Icon78";
import css from "./Summary78.module.css";

const currency=new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"});
const cash=(amount:number)=>currency.format(amount);
const day=new Intl.DateTimeFormat("pt-BR",{dateStyle:"full",timeZone:"UTC"});
function dayName(date:string){
  const value=new Date(date+"T12:00:00Z");
  if(!Number.isFinite(value.getTime()))return date || "Sem data";
  const label=day.format(value);
  return label.charAt(0).toLocaleUpperCase("pt-BR")+label.slice(1);
}
type Movement={id:string;label:string;date:string;amount:number;direction:"IN"|"OUT"};
type Props={
  summary:ReturnType<typeof financeSummary>; mercadoPagoBalance:number|null;
  recent:Movement[];receiptEditing:ReceiptEditing;future:boolean;
  onOpen:(tab:"personal"|"ds"|"expenses"|"extras"|"closing",filter?:"ALL"|"OPEN"|"PAID")=>void;
};
function movementIcon(item:Movement){
  if(item.direction==="IN")return ["ArrowDownLeft","mint"];
  const name=item.label.toLocaleLowerCase("pt-BR");
  if(name.includes("reserva"))return ["PiggyBank","blue"];
  if(name.includes("pizza"))return ["Pizza","coral"];
  if(/padaria|panificadora/.test(name))return ["Croissant","orange"];
  if(/lanche|refeiç|restaurante/.test(name))return ["Utensils","orange"];
  if(/mercado|compras/.test(name))return ["ShoppingBasket","purple"];
  return ["ArrowUpRight","coral"];
}
export function Summary78({summary:s,mercadoPagoBalance:mp,recent,onOpen,receiptEditing,future}:Props){
  const balance=mp===null?null:s.projectedResult+mp;
  const split=balance!==null&&balance>0&&mp!==null&&mp>=0&&s.projectedResult>=0;
  const dueDS=s.dsBalance>0;
  const common=s.manualPlanning.receivable>0 || (dueDS && s.personalOpen>0);
  function incoming(){
    if(common&&!future)onOpen("closing");
    else if(dueDS)onOpen("ds");
    else onOpen("personal","OPEN");
  }
  function outgoing(){
    if(!future&&(s.manualPlanning.payable>0||(s.manualPlanning.ds<0&&s.dsBalance<0)))onOpen("closing");
    else onOpen("expenses","OPEN");
  }
  const costs=[
    ["Previstas",s.expensesExpected,"ReceiptText","rose",()=>onOpen("expenses","ALL")],
    ["Pagas",s.plannedExpensesPaid,"CircleCheck","mint",()=>onOpen("expenses","PAID")],
    ["A pagar",s.payable,"Clock3","coral",outgoing],
    ["Gastos extras do mês",s.extrasTotal,"Wallet","purple",()=>onOpen("extras")]
  ] as const;
  return <div className={css.page} data-summary78="">
    <div className={css.top}>
      <section className={css.balance}>
        <h2><Icon78 name="ChartColumnIncreasing"/>Saldo projetado consolidado</h2>
        {balance===null?<strong className={css.wait} role="status">Aguardando saldo MP</strong>:
          <strong className={css.big} data-negative={balance<0}>{cash(balance)}</strong>}
        {split?<div className={css.split} aria-hidden="true"><span style={{flexGrow:s.projectedResult}}/><span style={{flexGrow:mp}}/></div>:<div className={css.rule}/>}
        <div className={css.composition}>
          <div><span>Projeção das contas</span><b data-negative={s.projectedResult<0}>{cash(s.projectedResult)}</b></div>
          <div><span>Mercado Pago</span><b data-negative={mp!==null&&mp<0}>{mp===null?"Aguardando saldo":cash(mp)}</b></div>
        </div>
      </section>
      <button type="button" className={css.focus} data-tone="mint" onClick={incoming}>
        <span><i><Icon78 name="ArrowDownLeft" size={22}/></i>A receber</span>
        <strong className={css.big}>{cash(s.receivable)}</strong>
        <span>Ver valores a receber<Icon78 name="ArrowRight"/></span>
      </button>
      <button type="button" className={css.focus} data-tone="coral" onClick={outgoing}>
        <span><i><Icon78 name="ArrowUpRight" size={22}/></i>A pagar</span>
        <strong className={css.big}>{cash(s.payable)}</strong>
        <span>Ver contas a pagar<Icon78 name="ArrowRight"/></span>
      </button>
    </div>
    <div className={css.grid}>
      <div className={css.left}>
        <section className={css.panel}>
          <h2><i data-tone="mint"><Icon78 name="ArrowDownLeft"/></i>Receitas</h2>
          <table aria-label="Receitas por origem" className={css.revenue}>
            <thead><tr><th>Origem</th><th>Previsto</th><th>Recebido</th><th>A receber</th></tr></thead>
            <tbody>
              <tr><th scope="row"><button type="button" onClick={()=>onOpen("personal")}>Personal <Icon78 name="ChevronRight" size={14}/></button></th>
                <td>{cash(s.personalExpected)}</td><td>{cash(s.personalReceived)}</td><td>{cash(s.personalOpen)}</td></tr>
              <tr><th scope="row"><button type="button" onClick={()=>onOpen("ds")}>DS Tênis <Icon78 name="ChevronRight" size={14}/></button></th>
                <td>{cash(s.dsSettlement)}</td><td>{cash(s.dsReceived)}</td>
                <td data-negative={s.dsBalance<0}>{s.dsBalance<0?<small>A devolver </small>:null}{cash(Math.abs(s.dsBalance))}</td></tr>
            </tbody>
            <tfoot><tr><th scope="row">Total</th>
              {(["ALL","PAID","OPEN"] as const).map((f,i)=><td key={f}><button type="button" onClick={()=>onOpen("personal",f)}>{cash([s.projectedRevenue,s.realizedRevenue,s.receivable][i])}</button></td>)}
            </tr></tfoot>
          </table>
          <details className={css.details}><summary>Composição DS Tênis</summary>
            <p>Kids líquido <b>{cash(s.kidsNet)}</b> · Ranking <b>{cash(s.ranking)}</b> · Eventos <b>{cash(s.events)}</b></p>
          </details>
          {s.otherReceived||s.dsCashReceived!==s.dsReceived||s.manualPlanning.receivable?
            <p className={css.note}>O total recebido considera as entradas da DS no mês ({cash(s.dsCashReceived)}) e outros recebimentos ({cash(s.otherReceived)}). {s.manualPlanning.receivable?<>O total a receber inclui {cash(s.manualPlanning.receivable)} em pendências manuais.</>:null}</p>:null}
        </section>
        <section className={css.panel}>
          <h2><i data-tone="rose"><Icon78 name="ArrowUpRight"/></i>Despesas
            <button type="button" className={css.link} onClick={()=>onOpen("expenses")}>Ver contas <Icon78 name="ChevronRight" size={15}/></button>
          </h2>
          <div className={css.costs}>{costs.map(([label,amount,icon,tone,open])=>
            <button key={label} type="button" data-tone={tone} onClick={open}>
              <span><Icon78 name={icon} size={16}/>{label}<Icon78 name="ChevronRight" size={13}/></span><strong>{cash(amount)}</strong>
            </button>)}</div>
        </section>
        <OtherReceiptsSummary receipts={s.otherReceipts} total={s.otherReceived} editing={receiptEditing}/>
      </div>
      <section className={css.panel}>
        <h2><i data-tone="mint"><Icon78 name="History"/></i>Movimentações recentes</h2>
        <div data-recent="" className={css.recent} tabIndex={0} role="region" aria-label="Movimentações agrupadas por dia">
          {recent.length?recent.map((item,index)=>{
            const [icon,tone]=movementIcon(item);
            return <div key={item.id+"-"+index}>
              {(!index||item.date!==recent[index-1].date)?<h3><Icon78 name="CalendarDays" size={16}/>{dayName(item.date)}</h3>:null}
              <div className={css.move}><i data-tone={tone}><Icon78 name={icon}/></i>
                <div>{item.label}<PixPayerEditButton recordId={item.id}/></div>
                <b data-negative={item.direction==="OUT"}>{item.direction==="IN"?"+ ":"− "}{cash(item.amount)}</b>
              </div>
            </div>;
          }):<p className={css.note}>Nenhuma movimentação registrada nesta competência.</p>}
        </div>
      </section>
    </div>
  </div>;
}
