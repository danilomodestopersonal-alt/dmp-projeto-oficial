"use client";
import {useState} from "react";
import {Icon78} from "./Icon78";
import s from "./Desktop78.module.css";

export function offset78(competence:string, shift:number){
  const [year,month]=competence.split("-").map(Number);
  const index=year*12+month-1+shift;
  if(index<12 || index>=120000)return competence;
  return String(Math.floor(index/12)).padStart(4,"0")+"-"+String(index%12+1).padStart(2,"0");
}

type HeaderProps={
  month:string; options:string[]; status:string; cloud:string;
  label:(value:string)=>string; onMonth:(month:string)=>void;
};
export function Header78({month,options,status,cloud,label,onMonth}:HeaderProps){
  const [custom,setCustom]=useState(false);
  function select(value:string){
    if(value==="other"){setCustom(true);return;}
    if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(value)||value.startsWith("0000"))return;
    setCustom(false);
    if(value!==month)onMonth(value);
  }
  return <header className={s.heading} data-header78="">
    <h1>Financeiro</h1>
    <span className={s.state} data-open={status==="Aberta"||status==="Reaberta"}>{status}</span>
    <span className={s.cloud} role="status"><Icon78 name={cloud==="Nuvem ativa"?"CloudCheck":cloud==="Backup local"?"CloudOff":"Info"}/>{cloud}</span>
    <span className={s.caption}>Competência</span>
    <div className={s.picker}>
      <button type="button" aria-label="Mês anterior" onClick={()=>select(offset78(month,-1))}><Icon78 name="ChevronLeft"/></button>
      {custom ? <input type="month" autoFocus aria-label="Consultar outro mês" defaultValue={month}
        onChange={e=>select(e.target.value)} onBlur={()=>setCustom(false)}
        onKeyDown={e=>{if(e.key==="Escape")setCustom(false);}}/> :
      <label><Icon78 name="CalendarDays"/><select aria-label="Competência" value={month} onChange={e=>select(e.target.value)}>
        {options.map(key=><option key={key} value={key}>{label(key)}</option>)}
        <option value="other">Consultar outro mês…</option>
      </select></label>}
      <button type="button" aria-label="Próximo mês" onClick={()=>select(offset78(month,1))}><Icon78 name="ChevronRight"/></button>
    </div>
  </header>;
}

const destinations=[
  ["summary","Resumo","LayoutGrid"],["mercado-pago","Mercado Pago","Landmark"],["personal","Personal","Dumbbell"],
  ["ds","DS Tênis","Trophy"],["expenses","Despesas","ReceiptText"],["extras","Gastos extras","Wallet"],
  ["closing","Conferência","ClipboardCheck"],["reports","Relatórios","ChartColumnIncreasing"]
] as const;
type Tab78=typeof destinations[number][0];
export function Navigation78({tab,onTab}:{tab:Tab78;onTab:(t:Tab78)=>void}){
  return <nav className={s.tabs+" FinanceiroPage_tabs78"} aria-label="Seções do Financeiro" data-nav78="">
    {destinations.map(([id,label,icon])=><button type="button" key={id} aria-current={tab===id?"page":undefined} onClick={()=>onTab(id)}>
      {tab===id?<Icon78 name={icon} size={16}/>:null}<span>{label}</span>
    </button>)}
  </nav>;
}
