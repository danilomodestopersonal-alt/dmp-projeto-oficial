"use client";
import type {ComponentProps} from "react";
import type Summary from "../assessments/StudentConsultationSummary";
import {absenceLocalDate,operationalSession} from "@/lib/calendar/absence-policy";
import styles from "../assessments/AssessmentInsights.module.css";

type Props = ComponentProps<typeof Summary>;
const displayDate=(iso:string)=>iso.split("-").reverse().join("/");
export default function DesktopConsultation({student,events,onOpen,onAgenda,onOpenSession}:Props){
  const now = Date.now();
  const today = absenceLocalDate(new Date(now));
  const missingToday = new Set(student.sessions
    .filter(s=>s.source==="ABSENCE" && operationalSession(s) && s.date===today && s.calendarEvent?.id)
    .map(s=>s.calendarEvent?.id));
  const absent = (e:Props["events"][number])=>!!e.id && missingToday.has(e.id)
    && Number.isFinite(Date.parse(e.start)) && absenceLocalDate(e.start)===today;
  const upcoming = events.filter(e=>Date.parse(e.end)>now || absent(e))
    .sort((a,b)=>a.start.localeCompare(b.start)).slice(0,3);
  const recent = [...student.sessions].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,3);
  const latest = [...student.assessments].sort((a,b)=>b.date.localeCompare(a.date))[0];
  const active = student.workouts.filter(w=>w.active).length;
  const count = student.assessments.length;
  return <section className={styles.insights} aria-label="Síntese de consultas do aluno">
    <header><div><h3>Últimos registros e próximos compromissos</h3></div></header>
    <div className={styles.selectors}>
      <div>
        <b>Sessões recentes</b>
        <div className={styles.pointLinks}>
          {recent.length?recent.map(s=><button key={s.id} type="button" onClick={()=>onOpenSession(s)}>
            {displayDate(s.date)} · {s.workoutName}{s.source==="ABSENCE" && s.workoutName!=="Ausência"?" · Ausência":""}
          </button>):<p>Nenhuma sessão registrada.</p>}
        </div>
        <button type="button" onClick={()=>onOpen("workouts")}>{active} {active===1?"ficha ativa":"fichas ativas"} · Ver fichas</button>
      </div>
      <div>
        <b>Avaliações e agenda</b>
        <div className={styles.pointLinks}>
          <button type="button" onClick={()=>onOpen("assessments")}>
            {count} {count===1?"avaliação":"avaliações"} · {latest?"Última: "+displayDate(latest.date):"Sem avaliação"}
          </button>
          {upcoming.map(event=><button type="button" key={event.id} onClick={()=>onAgenda(event.start.slice(0,10))}>
            {displayDate(event.start.slice(0,10))} · {event.summary}{absent(event)?" · Ausente":""}
          </button>)}
        </div>
        {!upcoming.length?<p>Nenhum compromisso futuro vinculado na agenda carregada.</p>:null}
      </div>
    </div>
  </section>;
}
