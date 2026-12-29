"use client";
import {useState,type ComponentProps} from "react";
import type Summary from "../assessments/StudentConsultationSummary";
import {absenceLocalDate,operationalSession} from "@/lib/calendar/absence-policy";
import {isRealizedSession} from "@/lib/calendar/session-history";
import {Icon} from "../students/NotebookHeader76";
import css from "../students/Profile82.module.css";

type Props = ComponentProps<typeof Summary>;
const displayDate=(iso:string)=>iso.split("-").reverse().join("/");
const zone="America/Sao_Paulo";
const timeFmt=new Intl.DateTimeFormat("pt-BR",{timeZone:zone,hour:"2-digit",minute:"2-digit"});
function dateLabel(date:string,format:"month"|"day"){
  const d=new Date(date+"T12:00:00");
  return Number.isFinite(d.getTime()) ? d.toLocaleDateString("pt-BR",format==="month"?{month:"short"}:{weekday:"long"}).replace(".","") : "";
}
export default function Consultation({student,events,onOpen,onAgenda,onOpenSession,mobile}:Props & {mobile?:boolean}){
  const [expanded,setExpanded]=useState<string|null>(null);
  const now = Date.now();
  const today = absenceLocalDate(new Date(now));
  const missingToday = new Set(student.sessions
    .filter(s=>s.source==="ABSENCE" && operationalSession(s) && s.date===today && s.calendarEvent?.id)
    .map(s=>s.calendarEvent?.id));
  const absent = (e:Props["events"][number])=>!!e.id && missingToday.has(e.id)
    && Number.isFinite(Date.parse(e.start)) && absenceLocalDate(e.start)===today;
  const upcoming = events.filter(e=>Number.isFinite(Date.parse(e.start))&&(mobile
    ? !absent(e) && Date.parse(e.end)>now
    : Date.parse(e.end)>now || absent(e)))
    .sort((a,b)=>Date.parse(a.start)-Date.parse(b.start)).slice(0,3);
  const recent = student.sessions.filter(s=>s.source==="ABSENCE"?s.date<=today:isRealizedSession(s,today))
    .sort((a,b)=>b.date.localeCompare(a.date)||(b.finishedAt||b.startedAt||"").localeCompare(a.finishedAt||a.startedAt||"")).slice(0,3);
  const next=upcoming[0];
  const nextDate=next?(/^\d{4}-\d\d-\d\d$/.test(next.start)?next.start:absenceLocalDate(next.start)):today;
  return <section className={css.pair} data-consultation82="" aria-label="Síntese de consultas do aluno">
    <div>
      <h2><Icon name="history"/>Sessões recentes
        <button type="button" onClick={()=>onOpen("history")}>{mobile?"Ver todas":"Ver histórico"}<Icon name="next"/></button>
      </h2>
      {recent.length?recent.map(s=>{
        const missing=s.source==="ABSENCE";
        const label=missing?(operationalSession(s)?"Ausência":"Cancelamento"):(s.workoutName||"Treino realizado");
        const row=<button key={s.id} type="button" className={css.row} data-missing={missing}
          aria-expanded={mobile&&missing ? expanded===s.id : undefined}
          title={displayDate(s.date)+" · "+label} onClick={()=>{
            if(mobile&&missing)setExpanded(expanded===s.id?null:s.id);
            else onOpenSession(s);
          }}>
          <span className={css.mark}><Icon name={missing?"cross":"check"}/></span>
          <strong>{label}</strong>
          <time dateTime={s.date}>{s.date.slice(8)} {dateLabel(s.date,"month")}{s.date.slice(0,4)!==today.slice(0,4) && " "+s.date.slice(0,4)}</time>
          <Icon name="next"/>
        </button>;
        // Ausência não é uma sessão realizada e por isso fica fora do Histórico.
        if(!mobile||!missing)return row;
        return <div key={s.id}>{row}
          {expanded===s.id && <div className={css.absence}>
            <strong>{displayDate(s.date)} · {label}</strong>
            <p>{s.notes||"Sem observações adicionais."}</p>
            <button type="button" onClick={()=>onAgenda(s.date)}>Ver na agenda<Icon name="next"/></button>
          </div>}
        </div>;
      }):<p>Nenhuma sessão registrada.</p>}
    </div>
    {mobile?<div>
      <button type="button" className={css.upcoming} onClick={()=>onAgenda(nextDate)}
        data-next83="" title={next?.summary || "Ver agenda"}>
        <Icon name="calendar"/><strong>Próximo compromisso</strong>
        {next?<time dateTime={next.start}>{nextDate.slice(8)} {dateLabel(nextDate,"month")} · {nextDate===next.start?"Dia todo":timeFmt.format(new Date(next.start))}</time>:<span>Ver agenda</span>}
        <Icon name="next"/>
      </button>
      {!next && <p>Nenhum compromisso futuro na agenda carregada.</p>}
    </div>:<div>
      <h2><Icon name="calendar"/>Próximos compromissos
        <button type="button" onClick={()=>onAgenda(today)}>Ver agenda<Icon name="next"/></button>
      </h2>
      {upcoming.map(e=>{
        const date=/^\d{4}-\d\d-\d\d$/.test(e.start)?e.start:absenceLocalDate(e.start);
        const title=e.summary+(absent(e)?" · Ausente":"");
        return <button key={e.id} type="button" className={css.row} data-missing={absent(e)}
          title={displayDate(date)+" · "+title} onClick={()=>onAgenda(date)}>
          <span className={css.when}><b>{date.slice(8)}</b>{dateLabel(date,"month")}</span>
          <span><strong>{title}</strong><small>{dateLabel(date,"day")}</small></span>
          <time dateTime={e.start}>{date===e.start?"Dia todo":<><Icon name="clock"/>{timeFmt.format(new Date(e.start))}</>}</time>
          <Icon name="next"/>
        </button>;
      })}
      {!upcoming.length?<p>Nenhum compromisso futuro vinculado na agenda carregada.</p>:null}
    </div>}
  </section>;
}
