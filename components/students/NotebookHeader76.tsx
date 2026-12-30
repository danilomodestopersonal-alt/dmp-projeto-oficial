"use client";

import {useEffect, useRef, type ReactNode} from "react";
import {schedule76, weekdays76} from "./schedule76";
import styles from "./NotebookHeader76.module.css";
import profile from "./Profile82.module.css";

const titles = {
  summary: "Visão geral",
  timeline: "Linha do tempo",
  workouts: "Treinos",
  history: "Histórico",
  assessments: "Avaliações",
  finance: "Financeiro",
  files: "Arquivos"
};
type Area = keyof typeof titles;

const icons = {
  clock: <><circle cx="12" cy="12" r="9.2"/><path d="M12 6v6l4 2"/></>,
  next: <path d="m9 5 7 7-7 7"/>,
  check: <path d="m5 12 4 4 10-10"/>,
  cross: <path d="m6 6 12 12M6 18 18 6"/>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18M8 14h1m3 0h1m3 0h.5M8 17h1m3 0h1"/></>,
  care: <path d="M12 2.1c3 2.1 6 2.9 8 3.3v6.4c0 5.2-4.6 8.3-8 10.1-3.4-1.8-8-4.9-8-10.1V5.4c2-.4 5-1.2 8-3.3zM8.5 12l2.4 2.5 4.8-5.1"/>,
  note: <path d="M13 3H5a2 2 0 0 0-2 2v14q0 2 2 2h14a2 2 0 0 0 2-2v-8m-11 0 8-8q1.3-1.3 2.7.2t.2 2.7l-8 8L9 15l1-4Zm6.5-6.5 3 3"/>,
  back: <path d="M21 12H3m8-8-8 8 8 8"/>,
  presence: <><circle cx="12" cy="12" r="9.4"/><path d="m7.7 12 3 3 5.7-6"/></>,
  plus: <path d="M12 4v16M4 12h16"/>,
  more: <path strokeWidth="4" d="M4 12h.01M12 12h.01M20 12h.01"/>,
  whatsapp: <>
    <path d="M3.8 16.3A9.5 9.5 0 1 1 7.6 20L2 21.8Z"/>
    <path fill="currentColor" stroke="none" d="M8 6.7c.5-.1 1.1 0 1.3.5l1 2.3c.2.5-.7 1.3-1 1.8a8 8 0 0 0 3.9 3.4l1.3-1.6c.3-.2 2.7.9 3 1.3.3.4-.1 1.8-.9 2.4-1.6 1.1-5.2-.1-7.8-2.8C6.7 11.8 5.3 8.1 8 6.7Z"/>
  </>,
  summary: <><rect x="3" y="3" width="7" height="7" rx="1.7"/><rect x="14" y="3" width="7" height="7" rx="1.7"/><rect x="3" y="14" width="7" height="7" rx="1.7"/><rect x="14" y="14" width="7" height="7" rx="1.7"/></>,
  timeline: <><circle cx="5" cy="5" r="2.3"/><circle cx="19" cy="19" r="2.3"/><path d="M7.5 5H17a3.5 3.5 0 0 1 0 7H7a3.5 3.5 0 0 0 0 7h9.5"/></>,
  workouts: <g transform="rotate(-40 12 12)"><rect x="4" y="5" width="4" height="14" rx="1.3"/><rect x="16" y="5" width="4" height="14" rx="1.3"/><path d="M8 12h8M1 9v6m22-6v6"/></g>,
  history: <path d="M3 4v6h6M3 10a9.2 9.2 0 1 1 .6 6M12 7v5l3.5 2.3"/>,
  assessments: <path d="M3 3v16a2 2 0 0 0 2 2h16M6 14l4-5 4 3 7-9m-6 1 6-1v6"/>,
  finance: <path d="M17 7V2L5 4a2 2 0 0 0 0 4h14a2 2 0 0 1 2 2v1M3 6v13a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-1m1-6h-4a3 3 0 0 0 0 6h4Z"/>,
  files: <path d="M2 9V5a2 2 0 0 1 2-2h5l3 4h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9Zm0 1h20"/>
};
export function Icon({name}: {name: keyof typeof icons}) {
  return <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{icons[name]}</svg>;
}

function OtherActions({children,areas,selected}: {children: ReactNode;areas?:boolean;selected?:boolean}) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    function closeOutside(event: Event) {
      const el = ref.current;
      if (el?.open && event.target instanceof Node && !el.contains(event.target)) el.open = false;
    }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
    };
  }, []);
  const label=areas?"Mais áreas":"Mais ações do aluno";
  return <details ref={ref} className={styles.more} data-more83={areas?"":undefined} data-selected={selected} onKeyDown={event => {
    if (event.key === "Escape" && event.currentTarget.open) {
      event.currentTarget.open = false;
      event.currentTarget.querySelector("summary")?.focus();
    }
  }}>
    <summary className={styles.control} aria-label={label} title={label}><Icon name="more"/>{areas && <strong>Mais</strong>}</summary>
    <div className={styles.menu} onClick={event => {
      if (ref.current && event.target instanceof Element && event.target.closest("button")) ref.current.open = false;
    }}>{children}</div>
  </details>;
}

type Props = {
  mobile?: boolean;
  backLabel?: string;
  name: string;
  status: string;
  active: boolean;
  age: number | null;
  date: string;
  duration: string;
  schedule?: string;
  frequency?: string;
  whatsapp: string | null;
  area: Area;
  onArea: (area: Area) => void;
  onBack?: () => void;
  onRegisterAttendance: () => void;
  onRegisterWorkout: () => void;
  onEdit: () => void;
  reports: ReactNode;
  avatar?: ReactNode;
  fixedSchedule?: ReactNode;
  side?: ReactNode;
  children?: ReactNode;
};

export default function NotebookHeader76(props: Props) {
  const {time, frequency, details, days, raw} = schedule76(props.schedule, props.frequency);
  const age = props.age !== null && Number.isFinite(props.age) && props.age >= 0
    ? props.age + (props.age === 1 ? " ano" : " anos") : "Idade não informada";
  const tab = (item:Area) => <button key={item} type="button"
        className={props.area === item ? "active" : ""}
        aria-current={props.area === item ? "page" : undefined} onClick={() => props.onArea(item)}>
        <Icon name={item}/><strong>{titles[item]}</strong>
      </button>;
  const all=Object.keys(titles) as Area[];
  const main:Area[]=["summary","workouts","history"];
  const tabs = <nav id={props.mobile?profile.tabs83:styles.tabs} className="student-profile-primary-tabs" aria-label="Áreas do aluno">
    {(props.mobile?main:all).map(tab)}
    {props.mobile && <OtherActions areas selected={!main.includes(props.area)}>
      {all.filter(item=>!main.includes(item)).map(tab)}
    </OtherActions>}
  </nav>;
  const dayList=days.length>1 ? days.slice(0,-1).join(", ")+" e "+days[days.length-1] : days[0];
  const schedule=props.mobile
    ? [details||dayList,time,!raw&&"Horário não informado",(!days.length||props.frequency?.trim())&&frequency]
    : [time || details || (!raw && "Horário não informado"),frequency];
  if(props.side || props.mobile) return <section id={profile.layout} data-profile82={props.mobile?undefined:""} data-profile83={props.mobile?"":undefined} data-notebook-head="" aria-label="Caderno do aluno">
    <div className={profile.rail}>
      <div className={profile.identity}>
        <div className={profile.tools}>
          <button type="button" onClick={props.onBack} title="Voltar" data-back83={props.mobile?"":undefined}><Icon name="back"/>{props.mobile&&props.backLabel||"Alunos"}</button>
          <OtherActions>
            <button type="button" onClick={props.onEdit}>Editar cadastro</button>
            {props.reports}
          </OtherActions>
        </div>
        <div className={profile.portrait}>{props.avatar}</div>
        <div className={profile.nameLine}>
          <h1>{props.name}</h1>
          <span className={profile.status} data-active={props.active}>{props.status}</span>
        </div>
        <div className={profile.bio} title={props.duration || undefined}>
          {age} · {props.date ? "Desde " + props.date : "Início não informado"}
        </div>
        {props.fixedSchedule || <>
        <div className={profile.schedule} data-schedule83={props.mobile?"":undefined} title={raw || undefined}>
          <Icon name="clock"/>
          <span>{schedule.filter(Boolean).join(" · ")}</span>
        </div>
        {!props.mobile && !!days.length && <div className={profile.week} role="group" aria-label="Dias de treino">
          {weekdays76.map(day => <span key={day} data-notebook-day={day} data-active={days.includes(day)}>
            {day}{days.includes(day) && <span className={styles.sr}> com treino</span>}
          </span>)}
        </div>}
        </>}
        <div className={profile.actions}>
          {props.whatsapp && <a href={props.whatsapp} target="_blank" rel="noreferrer" aria-label="WhatsApp"><Icon name="whatsapp"/>{!props.mobile&&"WhatsApp"}</a>}
          <button type="button" onClick={props.onRegisterAttendance} aria-label="Registrar presença">
            <Icon name="presence"/>Presença
          </button>
          <button type="button" onClick={props.onRegisterWorkout}>
            <Icon name="plus"/>Registrar treino
          </button>
        </div>
      </div>
      {props.side}
    </div>
    {tabs}
    {props.children}
  </section>;
  return <section id={styles.frame} className="student-profile-command" data-notebook-head="" aria-label="Caderno do aluno">
    <div className={styles.row}>
      <div className={styles.identity}>
        {props.onBack && <button className={styles.back} type="button" onClick={props.onBack} title="Voltar">
          <Icon name="back"/><span className={styles.sr}>Voltar</span>
        </button>}
        {props.avatar}
        <div>
          <div className={styles.name}>
            <h1>{props.name}</h1>
            <span className={styles.status} data-active={props.active}>{props.status}</span>
          </div>
          <div className={styles.meta}>
            <span>{age}</span>
            <span>{props.date ? "Desde " + props.date + (props.duration ? " (" + props.duration + ")" : "") : "Data de início não cadastrada"}</span>
          </div>
        </div>
      </div>
      <div className={styles.agenda} data-expanded={!!details || !time || frequency.length > 15} title={raw || undefined}>
        <div className={styles.when}>
          {time && <strong>{time}</strong>}
          {details && <span className={styles.detail}>{details}</span>}
          {!raw && <span>Horário não informado</span>}
          {frequency && <span>{frequency}</span>}
        </div>
        <div className={styles.week} role="group" aria-label="Dias de treino">
          {weekdays76.map(day => <span key={day} data-notebook-day={day} data-active={days.includes(day)}>
            {day}{days.includes(day) && <span className={styles.sr}> com treino</span>}
          </span>)}
        </div>
      </div>
      <div id={styles.actions} className="student-profile-command-contact">
        {props.whatsapp && <a className={`${styles.control} ${styles.chat}`} href={props.whatsapp}
          target="_blank" rel="noreferrer" title="WhatsApp" aria-label="WhatsApp"><Icon name="whatsapp"/></a>}
        <button type="button" className={styles.attendance} onClick={props.onRegisterAttendance} aria-label="Registrar presença">
          <Icon name="presence"/>Presença
        </button>
        <button type="button" className={styles.register} onClick={props.onRegisterWorkout}>
          <Icon name="plus"/>Registrar treino
        </button>
        <OtherActions>
          <button type="button" onClick={props.onEdit}>Editar cadastro</button>
          {props.reports}
        </OtherActions>
      </div>
    </div>
    {tabs}
  </section>;
}
