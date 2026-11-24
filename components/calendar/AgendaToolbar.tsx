"use client";
import {useEffect,useRef,useState} from "react";
import type {AgendaView} from "@/lib/widget/agenda-navigation";
import styles from "./AgendaToolbar.module.css";

const views:Record<AgendaView,string>={day:"Dia",week:"Semana",month:"Mês",year:"Ano",list:"Lista"};
type Props={range:AgendaView;anchor:string;period:string;count:number;connected:boolean;optionsOpen:boolean;onRange:(value:AgendaView)=>void;onAnchor:(value:string)=>void;onNavigate:(direction:-1|1)=>void;onNew:()=>void;onFixed:()=>void;onEncaixe:()=>void;onOptions:()=>void};
function mobilePeriod(p:Props){
 const date=new Date(`${p.anchor}T12:00:00`);
 if(p.range==='year')return p.anchor.slice(0,4);
 if(p.range==='month')return date.toLocaleDateString('pt-BR',{month:'short',year:'numeric'});
 if(p.range==='week'){const m=p.period.match(/(\d{2})\/(\d{2})\/\d{4} a (\d{2})\/(\d{2})\/\d{4}/);if(m)return m[2]===m[4]?`${m[1]}–${m[3]}/${m[4]}`:`${m[1]}/${m[2]}–${m[3]}/${m[4]}`;}
 return (p.range==='list'?'Desde ':'')+date.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'});
}
export default function AgendaToolbar(p:Props){
 const [menu,setMenu]=useState(false),[dateOpen,setDateOpen]=useState(false);
 const mobile=useRef<HTMLElement>(null),newButton=useRef<HTMLButtonElement>(null),dateButton=useRef<HTMLButtonElement>(null),dateInput=useRef<HTMLInputElement>(null);
 useEffect(()=>{if(dateOpen)dateInput.current?.focus();},[dateOpen]);
 useEffect(()=>{
  if(!menu&&!dateOpen)return;
  const outside=(e:PointerEvent)=>{if(!mobile.current?.contains(e.target as Node)){setMenu(false);setDateOpen(false);}};
  const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){if(menu)newButton.current?.focus();else dateButton.current?.focus();setMenu(false);setDateOpen(false);}};
  document.addEventListener('pointerdown',outside);document.addEventListener('keydown',key);
  return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',key);};
 },[menu,dateOpen]);
 const choose=(action:()=>void)=>{setMenu(false);newButton.current?.focus();action();};
 return <>
  <section className={`agenda-view-toolbar ${styles.desktop}`} aria-label="Controles da Agenda">
   <div>{(Object.keys(views) as AgendaView[]).map(value=><button key={value} className={p.range===value?"filter-active":"secondary"} onClick={()=>p.onRange(value)}>{views[value]}</button>)}</div>
   <div className="agenda-period-nav"><button className="secondary" onClick={()=>p.onNavigate(-1)} aria-label="Período anterior">‹</button><strong>{p.period}</strong><button className="secondary" onClick={()=>p.onNavigate(1)} aria-label="Próximo período">›</button></div>
   <input aria-label="Data da agenda" className="agenda-date-picker" type="date" value={p.anchor} onChange={e=>{if(e.target.value)p.onAnchor(e.target.value);}}/>
   <button className="primary" onClick={p.onNew}>+ Novo compromisso</button>
   <button type="button" className="secondary" onClick={p.onFixed}>+ Compromisso fixo</button>
  </section>
  <section ref={mobile} className={styles.mobile} aria-label="Controles da Agenda no celular">
   <div className={styles.firstRow}>
    <select aria-label="Visualização da agenda" value={p.range} onChange={e=>p.onRange(e.target.value as AgendaView)}>{(Object.keys(views) as AgendaView[]).map(value=><option key={value} value={value}>{views[value]}</option>)}</select>
    <button type="button" className={styles.icon} aria-label="Período anterior" onClick={()=>p.onNavigate(-1)}>‹</button>
    <strong className={styles.period} aria-label={p.period} title={p.period} aria-live="polite">{mobilePeriod(p)}</strong>
    <button type="button" className={styles.icon} aria-label="Próximo período" onClick={()=>p.onNavigate(1)}>›</button>
    <button ref={dateButton} type="button" className={styles.icon} aria-label="Escolher data" aria-expanded={dateOpen} aria-controls="agenda-mobile-date" onClick={()=>{setDateOpen(v=>!v);setMenu(false);}}><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 2v6m10-6v6M3 11h18"/></svg></button>
   </div>
   <div className={styles.secondRow}>
    <span className={styles.count}>{p.count} evento{p.count===1?"":"s"}</span>
    <div className={styles.actions}>
     <button ref={newButton} type="button" className={styles.newButton} aria-expanded={menu} aria-controls="agenda-mobile-new" onClick={()=>{setMenu(v=>!v);setDateOpen(false);}}>+ Novo</button>
     {p.connected?<button type="button" className={styles.icon} aria-label="Mais opções da agenda" aria-expanded={p.optionsOpen} aria-controls="agenda-maintenance-options" onClick={p.onOptions}>⋯</button>:null}
    </div>
   </div>
   {dateOpen?<div id="agenda-mobile-date" className={styles.datePopover}><label>Escolher data<input ref={dateInput} type="date" value={p.anchor} onChange={e=>{if(e.target.value){p.onAnchor(e.target.value);setDateOpen(false);dateButton.current?.focus();}}}/></label></div>:null}
   {menu?<div id="agenda-mobile-new" className={styles.menu} aria-label="Novo item da agenda"><button type="button" onClick={()=>choose(p.onNew)}>Compromisso</button><button type="button" onClick={()=>choose(p.onFixed)}>Compromisso fixo</button>{p.connected?<button type="button" onClick={()=>choose(p.onEncaixe)}>Encaixe</button>:null}</div>:null}
  </section>
 </>;
}
