"use client";
import {useState} from "react";
import type {KidsEvent} from "@/types/kids";
import {matches68} from "@/lib/kids/directory68";
import s from "./Events69.module.css";

const monthNames = ["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];
const types = {CLINIC:"Clínica",TMC_ADULT:"TMC Adulto",TMC_KIDS:"TMC Kids",RANKING:"Ranking",INTERNAL:"Evento interno",OTHER:"Outro"};
const states = {
  upcoming:{label:"Programado",symbol:"◷"},
  running:{label:"Em andamento",symbol:"●"},
  done:{label:"Realizado",symbol:"✓"},
  cancelled:{label:"Cancelado",symbol:"×"}
};
const dateBR = (date:string) => date.split("-").reverse().join("/");
const countLabel = (n:number) => n===1?"1 evento":n+" eventos";
function phase(e:KidsEvent,today:string) {
  if(e.status==="CANCELLED")return "cancelled";
  if(e.status==="COMPLETED"||(e.endDate||e.startDate)<today)return "done";
  return e.startDate<=today?"running":"upcoming";
}
type Filters = {year:string;month:string;query:string;type:string;status:string};
export function calendar69(events:KidsEvent[],today:string,{year,month,query,type,status}:Filters) {
  const years=new Set([today.slice(0,4)]);
  const occupied=new Set<string>();
  const groups=new Map<string,KidsEvent[]>();
  const byDate=[...events].sort((a,b)=>a.startDate.localeCompare(b.startDate));
  let count=0;
  let next:KidsEvent|undefined;
  for(const e of byDate){
    const start=e.startDate.slice(0,7),end=(e.endDate||e.startDate).slice(0,7);
    years.add(start.slice(0,4));
    years.add(end.slice(0,4));
    const key=e.type||"OTHER";
    if((type&&key!==type)||(status&&phase(e,today)!==status))continue;
    if(query&&!matches68([e.name,e.description,e.notes,types[key],dateBR(e.startDate)].join(" "),query))continue;
    if(!next&&phase(e,today)==="upcoming")next=e;
    // A range crossing a month or a year is listed only once in each view.
    const first=year==="ALL"?start.slice(0,4):year;
    let group="";
    for(let i=1;i<=12;i++){
      const m=String(i).padStart(2,"0");
      let ym=first+"-"+m;
      if(year==="ALL"&&ym<start)ym=String(Number(first)+1)+"-"+m;
      if(ym<start||ym>end)continue;
      occupied.add(m);
      if(m===month||(month==="ALL"&&(!group||ym<group)))group=ym;
    }
    if(!group)continue;
    if(!groups.has(group))groups.set(group,[]);
    groups.get(group)!.push(e);
    count++;
  }
  return {years:[...years].sort(),occupied,count,next,months:[...groups].sort(([a],[b])=>a.localeCompare(b))};
}
type Props = {
  events:KidsEvent[];today:string;year:string;month:string;
  choose:(year:string,month:string)=>void;edit:(e:KidsEvent)=>void;
  duplicate:(e:KidsEvent)=>void;remove:(id:string)=>void;goAgenda?:(date:string)=>void;
  create:()=>void;showExport:()=>void;
};
export function Events69({events,today,year,month,choose,edit,duplicate,remove,goAgenda,create,showExport}:Props){
  const [query,search]=useState("");
  const [type,selectType]=useState("");
  const [status,selectStatus]=useState("");
  const {years,months,count,occupied,next}=calendar69(events,today,{year,month,query,type,status});
  const showNext=next&&!months.some(([,items])=>items.includes(next));
  const reset=()=>{search("");selectType("");selectStatus("");choose(year,"ALL")};
  return <div className={s.events}>
    <div className={s.head}>
      <h2>Eventos DS Tennis <small aria-live="polite">{countLabel(count)}</small></h2>
      <div><button onClick={showExport}>Exportar</button><button className={s.newEvent} onClick={create}>+ Novo evento</button></div>
    </div>
    <div className={s.filters}>
      <input aria-label="Buscar evento" type="search" value={query} placeholder="Buscar evento..." onChange={e=>{
        if(!query&&e.target.value)choose(year,"ALL");
        search(e.target.value)
      }}/>
      <select aria-label="Ano" value={year} onChange={e=>choose(e.target.value,"ALL")}>
        <option value="ALL">Todos os anos</option>{years.map(y=><option key={y}>{y}</option>)}
      </select>
      <select aria-label="Tipo" value={type} onChange={e=>selectType(e.target.value)}>
        <option value="">Todos os tipos</option>{Object.entries(types).map(([k,v])=><option key={k} value={k}>{v}</option>)}
      </select>
      <select aria-label="Situação" value={status} onChange={e=>selectStatus(e.target.value)}>
        <option value="">Todas as situações</option>{Object.entries(states).map(([k,v])=><option key={k} value={k}>{v.label}</option>)}
      </select>
    </div>
    <div className={s.months} role="group" aria-label="Meses">
      <button aria-label="Todos os meses" aria-pressed={month==="ALL"} onClick={()=>choose(year,"ALL")}>Todos</button>
      {monthNames.map((label,i)=>{
        const m=String(i+1).padStart(2,"0"),has=occupied.has(m);
        return <button key={m} aria-pressed={month===m} aria-label={label+(has?", com eventos":"")} data-marked={has} onClick={()=>choose(year,m)}>{label.slice(0,3)}</button>
      })}
    </div>
    {next&&showNext&&<button className={s.jump} onClick={()=>choose(next.startDate.slice(0,4),next.startDate.slice(5,7))}>
      Próximo evento · {dateBR(next.startDate)} · {next.name} →
    </button>}
    {months.map(([ym,items])=><div key={ym} className={s.group}>
      <h3>{monthNames[Number(ym.slice(5))-1]} de {ym.slice(0,4)} <small>{countLabel(items.length)}</small></h3>
      {items.map(e=>{
        const state=phase(e,today),isNext=next===e;
        const multi=e.endDate&&e.endDate!==e.startDate;
        const weekday=new Date(e.startDate+"T12:00:00Z").toLocaleDateString("pt-BR",{timeZone:"UTC",weekday:"short"}).replace(".","");
        return <details className={s.item} key={e.id} data-next={isNext}>
          <summary>
            <time dateTime={e.startDate} aria-label={dateBR(e.startDate)}><b>{e.startDate.slice(-2)}</b>{weekday}</time>
            <strong>{isNext&&<span className={s.upNext}>Próximo evento</span>}{e.name}
              {multi&&<small>{dateBR(e.startDate)} a {dateBR(e.endDate!)}</small>}
            </strong>
            <span className={s.kind}>{types[e.type||"OTHER"]}</span>
            <span className={s.status} data-state={state}><span aria-hidden="true">{states[state].symbol}</span>{states[state].label}</span>
            <span aria-hidden="true" className={s.arrow}/>
          </summary>
          <div className={s.body}>
            {e.status==="CONFIRMED"&&<b>Confirmado</b>}
            {e.description&&<p>{e.description}</p>}
            {e.notes&&<p>Observações · {e.notes}</p>}
            <div className={s.actions}>
              <button onClick={()=>edit(e)}>Editar</button>
              <button onClick={()=>duplicate(e)}>Duplicar</button>
              {e.driveUrl&&/^https?:\/\//i.test(e.driveUrl.trim())&&<a href={e.driveUrl} target="_blank" rel="noreferrer">Pasta no Drive ↗</a>}
              {goAgenda&&<button onClick={()=>goAgenda(e.startDate)}>Ver na agenda do DMP</button>}
              <button className={s.remove} onClick={()=>{if(confirm("Excluir este evento da agenda?"))remove(e.id)}}>Excluir</button>
            </div>
          </div>
        </details>
      })}
    </div>)}
    {!count&&<div className={s.empty}><p>Nenhum evento encontrado.</p>
      {(month!=="ALL"||query||status||type)&&<button onClick={reset}>Ver todos do período</button>}
    </div>}
  </div>
}
