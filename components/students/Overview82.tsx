"use client";
import {useState,type ReactNode} from "react";
import type {Student} from "@/types/models";
import {isRealizedSession} from "@/lib/calendar/session-history";
import {operationalSession} from "@/lib/calendar/absence-policy";
import {Icon} from "./NotebookHeader76";
import css from "./Profile82.module.css";

export function SideNotes82({student,onSave}:{student:Student;onSave:(next:Student)=>void}) {
  const [draft,setDraft]=useState<string|null>(null);
  const alerts=[student.restrictions,student.injuries].filter(value=>value?.trim());
  return <div className={css.notes}>
    <section data-warning={!!alerts.length}>
      <h3><Icon name="care"/>{alerts.length?"Cuidados importantes":"Cuidados"}</h3>
      {alerts.length?alerts.map((a,i)=><p key={i}>{a}</p>):<p>Sem restrições ou dores registradas</p>}
    </section>
    <section>
      <h3><Icon name="note"/>Observações rápidas</h3>
      {draft===null ? <>
        {student.notes && <p>{student.notes}</p>}
        {student.notesUpdatedAt && <small>Atualizado em {new Date(student.notesUpdatedAt).toLocaleString("pt-BR")}</small>}
        <button type="button" onClick={()=>setDraft(student.notes || "")}><Icon name={student.notes?"note":"plus"}/>{student.notes?"Editar":"Adicionar observação"}</button>
      </> : <>
        <textarea aria-label="Observações rápidas" autoFocus rows={4} value={draft} onChange={e=>setDraft(e.target.value)}/>
        <div>
          <button type="button" onClick={()=>setDraft(null)}>Cancelar</button>
          <button type="button" onClick={()=>{
            onSave({...student,notes:draft.trim(),notesUpdatedAt:new Date().toISOString()});
            setDraft(null);
          }}>Salvar</button>
        </div>
      </>}
    </section>
  </div>
}

type Link = "finance"|"assessments"|"workouts"|"history";
export type Entry82={area:Exclude<Link,"history">;title:string;value:string;detail:ReactNode};

export default function Overview82({student,months,today,entries,onOpen,mobile}:{
  mobile?: boolean;
  student:Student;months:string[];today:string;entries:Entry82[];onOpen:(tab:Link)=>void;
}) {
  const [period,setPeriod]=useState(6);
  const data=months.slice(-period).map(month=>{
    const inMonth=student.sessions.filter(s=>s.date.slice(0,7)===month && s.date<=today && operationalSession(s));
    const total=inMonth.filter(s=>isRealizedSession(s,today)).length;
    const missed=inMonth.filter(s=>s.source==="ABSENCE").length;
    const label=new Date(month+"-01T12:00:00").toLocaleDateString("pt-BR",{month:"short"}).replace(".","");
    return {month,label,total,missed};
  });
  const {month,total,missed}=data[data.length-1];
  const count=total+missed;
  const rate=count?Math.round(total*100/count):null;
  const step=Math.max(1,Math.ceil(Math.max(...data.map(d=>d.total))/3));
  const current=new Date(month+"-01T12:00:00").toLocaleDateString("pt-BR",{month:"long",year:"numeric"});
  return <>
    <section className={css.chart} data-trend82="" aria-label="Frequência e treinos realizados">
      <h2><Icon name="assessments"/>Treinos realizados
        <select aria-label="Período do gráfico" value={period} onChange={e=>setPeriod(Number(e.target.value))}>
          {[3,6,12].map(n=><option key={n} value={n}>{mobile?"":"Últimos "}{n} meses</option>)}
        </select>
      </h2>
      <div className={css.chartBody}>
        <button type="button" className={css.summary} onClick={()=>onOpen("history")} title="Ver histórico de treinos">
          <span>{current}</span>
          <strong><b>{total}</b> treino{total===1?"":"s"}</strong>
          <span className={css.meter}><i style={{width:(rate ?? 0)+"%"}}/></span>
          <b>{rate===null?"Sem registros no mês":rate+"% de presença"}</b>
          {count>0 && <small>{missed} ausência{missed===1?"":"s"} em {count} aula{count===1?"":"s"}</small>}
        </button>
        <div className={css.plot} data-period={period}>
          {[0,1,2,3].map(n=><div aria-hidden="true" className={css.guide} key={n} style={{bottom:(n/3*100)+"%"}}><span>{n*step}</span></div>)}
          {data.map(d=><div key={d.month} className={css.column} title={d.month+" • "+d.total+" treino(s) • "+d.missed+" ausência(s)"}>
            <div style={{height:(d.total/(3*step)*100)+"%"}}><b>{d.total}</b></div>
            <small>{d.label}</small>
          </div>)}
        </div>
      </div>
    </section>
    <div className={css.metrics}>
      {entries.map(({area,title,value,detail})=><button type="button" key={area} data-card82={area} onClick={()=>onOpen(area)}>
        <span><Icon name={area}/>{mobile?null:title}<Icon name="next"/></span>
        {mobile && <span>{title}</span>}
        <strong>{value}</strong>
        {!mobile && <small>{detail}</small>}
      </button>)}
    </div>
    {mobile && <details className={css.moreInfo}>
      <summary>Detalhes do mês</summary>
      {entries.map(entry=><button type="button" key={entry.area} onClick={()=>onOpen(entry.area)}><b>{entry.title}</b><span>{entry.detail||entry.value}</span></button>)}
    </details>}
  </>;
}
