"use client";

import {useEffect, useRef, useState} from "react";
import {createPortal} from "react-dom";
import type {Student} from "@/types/models";
import {saoPauloDate} from "@/lib/students/lifecycle";
import {days86, describe86, readSlots86, validSlots86, type Command86, type Preview86, type Slot86} from "@/lib/schedule86/shared";
import {schedule76, weekdays76} from "./schedule76";
import css from "./Schedule86.module.css";

type Props = {
  student?: Student;
  mobile: boolean;
  students: Student[];
  place: "directory" | "profile" | "registration";
  canSave: () => boolean;
  onSaved: (next: Student[]) => void;
};
type Review = {command: Command86; preview: Preview86; operationId: string; completed?: number; replaceId?: string};
type Pending = Review & {needsReview?: boolean; check862?: boolean};
type SeriesCheck = {state:"open"|"closed"; from:string; label:string; digest:string};
type Action = "inspect"|"finish"|"preview"|"execute";
const waiting:Record<Action,string> = {
  inspect:"Conferindo no Google…", finish:"Encerrando a série…", preview:"Preparando prévia…", execute:"Sincronizando…"
};
type EditorSlot = Slot86 & {special?: boolean};
const starts = ["05:30","06:30","07:30","08:30","09:30","10:30","11:30"];
const endpoint = "/api/students/schedule";
const labels = ["", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"];
const actions = {create:"Criar",update:"Alterar",close:"Encerrar",keep:"Manter"};
const dayBR = (value:string) => value.split("-").reverse().join("/");
const hourLater = (start:string) => start && Number(start.slice(0,2)) < 23
  ? String(Number(start.slice(0,2)) + 1).padStart(2,"0") + start.slice(2) : "";
const message = (e:unknown) => e instanceof Error ? e.message : "Não foi possível consultar os horários.";

async function request(body?:object, signal?:AbortSignal) {
  const result = await fetch(endpoint, {
    method:body ? "POST" : "GET", cache:"no-store", signal,
    ...(body && {headers:{"Content-Type":"application/json"},body:JSON.stringify(body)})
  });
  const data = await result.json().catch(()=>null);
  if (!result.ok || !data?.ok) throw Error(data?.message || "Não foi possível confirmar a operação. Confira a conexão e tente novamente.");
  return data;
}

function Symbol86({icon}:{icon:"edit"|"clock"|"delete"}) {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {icon==="edit" ? <path d="M4 16 17 3q1.5-1.5 3 0l1 1q1.5 1.5 0 3L8 20l-6 2 2-6Zm10-10 4 4"/>
      : icon==="clock" ? <><circle cx="12" cy="12" r="9.5"/><path d="M12 6v6l4 2"/></>
      : <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>}
  </svg>;
}

export default function Schedule86(props:Props) {
  const [open, setOpen] = useState(false);
  const {student, place} = props;
  const popup = open ? createPortal(<Editor {...props} close={()=>setOpen(false)}/>,document.body) : null;
  if (place==="directory") return <>
    <button type="button" aria-haspopup="dialog" data-sync86="" onClick={()=>setOpen(true)}>
      <Symbol86 icon="clock"/> Sincronizar horários
    </button>{popup}
  </>;
  if (!student) return null;
  const slots = readSlots86(student);
  const legacy = schedule76(student.trainingSchedule,student.weeklyFrequency);
  const {days,time,details,frequency} = legacy;
  const list = days.length>1 ? days.slice(0,-1).join(", ")+" e "+days.at(-1) : days[0];
  const raw = [details || list,time,frequency].filter(Boolean).join(" · ") || "Horário não informado";
  const edit = student.status==="ACTIVE" && <button type="button" className={css.edit} data-edit86={place}
    aria-label="Editar horários" aria-haspopup="dialog" onClick={()=>setOpen(true)}>
    <Symbol86 icon="edit"/>{place==="registration" ? "Editar horários" : "Editar"}
  </button>;
  if (place==="registration") return <fieldset className={"full "+css.registration}>
    <legend>Horários fixos</legend>
    <div><span>{raw}</span>{edit}</div>
    <small>{edit ? "Ao confirmar, só os horários serão gravados no cadastro e na agenda. Use Salvar aluno para os outros campos." : "Defina os horários ao reativar o aluno."}</small>
    {popup}
  </fieldset>;
  // A grade confirmada inclui o término. Nos registros antigos, não apresentar
  // uma hora de término estimada como se já estivesse confirmada na agenda.
  const current = student.schedule86 && slots && JSON.stringify(slots)===JSON.stringify(student.schedule86.slots);
  const showCards = !!slots?.length && (current || slots.length===1 || !time);
  return <div className={css.summary} data-schedule83="" data-schedule86="">
    <div className={css.summaryTop}>
      <Symbol86 icon="clock"/><span>{showCards && slots ? describe86(slots).weeklyFrequency : raw}</span>{edit}
    </div>
    {current && student.schedule86 && student.schedule86.from>saoPauloDate() &&
      <small>A partir de {dayBR(student.schedule86.from)}</small>}
    {showCards && slots ? <div className={css.cards} data-count={slots.length}>
      {[...slots].sort((a,b)=>a.day-b.day).map(slot=><div key={slot.day} data-slot86={slot.day}>
        <span>{days86[slot.day]}</span><b>{slot.start}</b>{current&&<small>até {slot.end}</small>}
      </div>)}
    </div> : !props.mobile && days.length>0 && <div className={css.week} role="group" aria-label="Dias de treino">
      {weekdays76.map(day=><span key={day} data-notebook-day={day} data-active={days.includes(day)}>{day}</span>)}
    </div>}
    {popup}
  </div>;
}

function Editor({student, students, canSave, onSaved, close}:Props & {close:()=>void}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const flight = useRef(false);
  const old = student ? readSlots86(student) : [];
  const earliest = ["2027-01-04", saoPauloDate(), student?.schedule86?.from || ""].sort().at(-1)!;
  const [slots,setSlots] = useState<EditorSlot[]>(() => old || []);
  const [previous,setPrevious] = useState<Pending | null>(null);
  const [check,setCheck] = useState<SeriesCheck | null>(null);
  const [armed,setArmed] = useState(false);
  const [from,setFrom] = useState(earliest);
  const [review,setReview] = useState<Review | null>(null);
  const [loaded,setLoaded] = useState(false);
  const [busy,setBusy] = useState<""|Action>("");
  const [error,setError] = useState("");
  const [done,setDone] = useState(false);
  const [attempt,setAttempt] = useState(0);
  const [clearUnreadable,setClearUnreadable] = useState(false);
  const resuming = review?.completed!==undefined;
  const target = review?.command.kind==="student" ? review.command.studentId : undefined;
  const name = target ? students.find(s=>s.id===target)?.name : student?.name;
  const separate = previous?.check862===true;
  const action:Action = review ? "execute" : !separate || check?.state==="closed" ? "preview" : check ? "finish" : "inspect";
  const protect = separate && (action==="finish" || action==="execute");
  const actionLabel = action==="inspect" ? "Conferir aula das 9h" : action==="finish" ? "Encerrar só a série das 9h" :
    resuming ? "Retomar sincronização" : review ? "Confirmar e sincronizar" : previous ? "Revisar nova grade" : "Revisar alterações";

  // Um segundo toque na conferência nunca deve virar uma confirmação.
  useEffect(()=>{
    setArmed(false);
    if(!protect)return;
    const timer = window.setTimeout(()=>setArmed(true),550);
    return ()=>window.clearTimeout(timer);
  },[protect,action,check,review]);

  useEffect(()=>{
    const el = dialog.current!;
    el.showModal();
    return ()=>el.close();
  },[]);
  useEffect(()=>{
    const controller = new AbortController();
    setError("");
    request(undefined,controller.signal).then(data=>{
      if (controller.signal.aborted) return;
      const pending:Pending|null = data.pending;
      if (pending && student && (pending.needsReview || pending.command.kind!=="student" || pending.command.studentId!==student.id)) {
        throw Error("Há outra sincronização em andamento. Abra Alunos e toque em Sincronizar horários para conferir a grade.");
      }
      // Uma sincronização antiga precisa de outra prévia e de uma nova confirmação.
      if (pending?.needsReview) setPrevious(pending);
      else if (pending) setReview(pending);
      setLoaded(true);
    }).catch(e=>{if (!controller.signal.aborted) setError(message(e));});
    return ()=>controller.abort();
  },[attempt,student?.id]);

  function change(index:number,patch:Partial<EditorSlot>) {
    setError("");
    setSlots(slots.map((slot,i)=>i===index ? {...slot,...patch} : slot));
  }
  function add() {
    const day = labels.findIndex((_,i)=>i>0 && !slots.some(slot=>slot.day===i));
    if (day<1) return;
    const start = slots.at(-1)?.start || "";
    setSlots([...slots,{day,start,end:hourLater(start)}]);
    setError("");
  }
  async function run() {
    if (flight.current || (protect && !armed)) return;
    if (!canSave()) return setError("Aguarde a confirmação das alterações no cadastro e tente novamente.");
    if (!review && !previous) {
      if (!from || from<earliest || !dialog.current?.querySelector<HTMLInputElement>("input[type=date]")?.reportValidity())
        return setError("Informe uma data a partir de "+dayBR(earliest)+".");
      if (!validSlots86(slots)) return setError("Preencha os horários. O término deve ser depois do início, no mesmo dia.");
      if (!old && !slots.length && !clearUnreadable) return setError("Cadastre os horários ou confirme que o aluno ficará sem horário fixo.");
    }
    flight.current = true;
    setError("");
    setBusy(action);
    try {
      if (previous && (action==="inspect" || action==="finish")) {
        const replaceId = previous.operationId;
        const data = await request(action==="inspect" ? {action,replaceId} :
          {action,replaceId,digest:check!.digest,confirmed:true});
        const next = data.check;
        if (!next || next.from!==previous.command.from || typeof next.label!=="string" ||
            (next.state!=="closed" && (action!=="inspect" || next.state!=="open" ||
              !next.label.trim() || typeof next.digest!=="string" || !/^[a-f0-9]{64}$/.test(next.digest)))) {
          throw Error("O Google ainda não confirmou a situação da série das 9h.");
        }
        setCheck(next);
      } else if (!review) {
        const command:Command86 = previous ? previous.command : student
          ? {kind:"student",studentId:student.id,from,slots:slots.map(({day,start,end})=>({day,start,end})).sort((a,b)=>a.day-b.day)}
          : {kind:"all",from};
        const replaceId=previous?.operationId;
        const data = await request({action:"preview",command,replaceId});
        if (!data.preview?.digest) throw Error("Prévia indisponível. Tente novamente.");
        setReview({command,preview:data.preview,operationId:crypto.randomUUID(),replaceId});
      } else {
        const {command,preview,operationId,replaceId} = review;
        const data = await request({action:"execute",command,digest:preview.digest,confirmed:true,operationId,replaceId});
        if (!data.done || !Array.isArray(data.data)) throw Error("Sincronização ainda não confirmada.");
        onSaved(data.data);
        setDone(true);
      }
      dialog.current?.scrollTo(0,0);
    } catch (e) {
      if (!review && separate) {
        // Mesmo após perda da resposta, a próxima ação só consulta a série.
        setCheck(null);
        setError(message(e)+" Envie uma captura desta tela para conferência.");
        dialog.current?.scrollTo(0,0);
        return;
      }
      if (review) {
        // Resposta perdida ou execução parcial. Reusar a operação, sem recriar séries.
        try {
          const {pending} = await request();
          if (pending?.needsReview) {
            // O novo lote não foi reservado. Nunca reenviar a fila antiga.
            setPrevious(pending);
            setCheck(null);
            setReview(null);
          } else if (pending?.operationId===review.operationId) {
            setPrevious(null);
            setReview(pending);
          }
        } catch { /* Manter a prévia e a mesma chave para repetir a confirmação. */ }
      }
      setError(message(e));
    } finally {
      flight.current = false;
      setBusy("");
    }
  }
  return <dialog ref={dialog} id={css.dialog} data-editor86="" aria-labelledby="title86"
    onCancel={event=>{event.preventDefault();if(!busy)close();}}>
    <header>
      <div><small>{student || target ? name || "Cadastro do aluno" : "Alunos ativos"}</small>
        <h2 id="title86">{done?"Horários sincronizados":review?"Conferir alterações":previous?"Nova grade de horários":student?"Horários fixos":"Sincronizar horários"}</h2>
      </div>
      <button type="button" data-dismiss86="" disabled={!!busy} aria-label="Fechar" onClick={close}>×</button>
    </header>
    {done ? <div className={css.body} role="status" data-success86="">
      <p>Cadastro e agenda atualizados a partir de {dayBR(review!.command.from)}.</p>
      <button type="button" className={css.primary} onClick={close}>Concluir</button>
    </div> : !loaded ? <div className={css.body}>
      {error ? <><p role="alert">{error}</p><button type="button" onClick={()=>setAttempt(n=>n+1)}>Tentar novamente</button></>
        : <p role="status">Conferindo sincronizações pendentes…</p>}
    </div> : <>
      <div className={css.body}>
        {review ? <Preview review={review}/> : previous && separate ? <SeriesPanel pending={previous} check={check}/> : previous ? <div data-replan86="">
          <div className={css.resume}>
            <Symbol86 icon="clock"/>
            <div><b>Sincronização interrompida</b>
              <p>{previous.completed===1 ? "1 etapa concluída" : (previous.completed??0)+" etapas concluídas"} · Grade a partir de {dayBR(previous.command.from)}</p>
            </div>
          </div>
          <p>Vamos conferir o que já foi salvo no Google Agenda e reorganizar as aulas em blocos de uma hora, mantendo o histórico e os cancelamentos.</p>
          <p>A revisão não altera a agenda. Você poderá conferir os horários antes de confirmar a nova grade.</p>
        </div> : <fieldset disabled={!!busy}>
          {student ? <>
            <div className={css.heading}><b>Dias de treino</b><strong data-frequency86="">{describe86(slots).weeklyFrequency || "Sem horário"}</strong></div>
            {!old && <p className={css.warn}>Confira o cadastro anterior. Não foi possível identificar todos os horários. <b>{[student.trainingSchedule,student.weeklyFrequency].filter(Boolean).join(" · ")}</b></p>}
            <p>Escolha um bloco de uma hora ou use <b>Horário especial</b> para definir outro início ou término.</p>
            {slots.length>0 && <div className={css.row} aria-hidden="true"><span>Dia da semana</span><span>Horário</span></div>}
            {slots.map((slot,index)=>{
              const custom = slot.special || (!!slot.start && (!starts.includes(slot.start) || hourLater(slot.start)!==slot.end));
              return <div className={css.row} data-row86="" key={index}>
                <select value={slot.day} aria-label={"Dia da semana "+(index+1)} onChange={e=>change(index,{day:Number(e.target.value)})}>
                  {labels.slice(1).map((day,i)=><option key={day} value={i+1} disabled={slots.some((s,j)=>j!==index&&s.day===i+1)}>{day}</option>)}
                </select>
                <select data-block86="" aria-label={"Horário de "+labels[slot.day]} value={custom?"special":slot.start} onChange={e=>{
                  const start=e.target.value;
                  change(index,start==="special"?{special:true}:{start,end:hourLater(start),special:false});
                }}>
                  <option value="" disabled>Escolher horário</option>
                  {starts.map(t=><option key={t} value={t}>{t} – {hourLater(t)}</option>)}
                  <option value="special">Horário especial</option>
                </select>
                <button type="button" aria-label={"Remover "+labels[slot.day]} onClick={()=>{setSlots(slots.filter((_,i)=>i!==index));setError("");}}>
                  <Symbol86 icon="delete"/>
                </button>
                {custom && <div className={css.custom}>
                  <label>Início<input type="time" required aria-label={"Início de "+labels[slot.day]} value={slot.start}
                    onChange={e=>change(index,{start:e.target.value,end:hourLater(e.target.value),special:true})}/></label>
                  <label>Término<input type="time" required aria-label={"Término de "+labels[slot.day]} value={slot.end}
                    onChange={e=>change(index,{end:e.target.value,special:true})}/></label>
                </div>}
              </div>;
            })}
            {slots.length<7 && <button type="button" className={css.add} data-add86="" onClick={add}>＋ Adicionar horário</button>}
            {!slots.length && <p>O aluno ficará sem horário fixo a partir da data escolhida.</p>}
            {!old && !slots.length && <label className={css.check}><input type="checkbox" checked={clearUnreadable} onChange={e=>setClearUnreadable(e.target.checked)}/>Retirar os horários anteriores</label>}
          </> : <p>Use os horários fixos de <b>todos os alunos ativos</b>, mesmo com filtros na lista. Antes de confirmar, confira as aulas que vão mudar e as exceções mantidas.</p>}
          <label className={css.date}>Válido a partir de<input type="date" required min={earliest} value={from} onChange={e=>{setFrom(e.target.value);setError("");}}/></label>
          <p>{from && <b>{new Date(from+"T12:00:00Z").toLocaleDateString("pt-BR",{day:"numeric",month:"long",year:"numeric",timeZone:"America/Sao_Paulo"})}. </b>}Alunos do mesmo horário ficam juntos. A revisão verifica sobreposições e avisa quando há três ou mais alunos na aula.</p>
        </fieldset>}
      </div>
      <footer>
        {error && <p role="alert">{error}</p>}
        <div>
          {review && !resuming && <button type="button" disabled={!!busy} onClick={()=>{setReview(null);setError("");dialog.current?.scrollTo(0,0);}}>Voltar</button>}
          <button type="button" key={action} className={css.primary} data-action86={action} disabled={!!busy || (protect && !armed)} onClick={run}>
            {busy ? waiting[busy] : actionLabel}
          </button>
        </div>
      </footer>
    </>}
  </dialog>;
}

function SeriesPanel({pending,check}:{pending:Pending;check:SeriesCheck|null}) {
  const date = dayBR(pending.command.from);
  const closed = check?.state==="closed";
  return <div data-replan86="" data-series862={check?.state || "inspect"} aria-live="polite">
    <div className={css.resume}>
      <Symbol86 icon="clock"/>
      <div><b>{closed ? "Série das 9h conferida" : "Segunda-feira · 9h às 10h"}</b>
        <p>{pending.completed} etapas salvas · Grade a partir de {date}</p>
      </div>
    </div>
    {!check ? <>
      <p>Primeiro vamos conferir a série antiga das segundas às 9h no Google Agenda.</p>
      <p>Esta consulta não altera aulas nem cadastros.</p>
    </> : closed ? <>
      <p>O Google confirmou o encerramento da série de segunda às 9h a partir de <b>{date}</b>.</p>
      <p>Agora revise a nova grade. As demais mudanças aguardam sua confirmação.</p>
    </> : <>
      <p>Você vai encerrar apenas a série <b><bdi>{check.label}</bdi></b> das segundas às 9h a partir de <b>{date}</b>.</p>
      <p>As aulas anteriores e os 10 cancelamentos serão preservados.</p>
      <p className={css.warn}>Esta etapa ainda não cria a aula das 9h30. Você poderá revisar a nova grade em seguida.</p>
    </>}
  </div>;
}

function Preview({review}:{review:Review}) {
  const {command,preview,completed} = review;
  const fixed = command.kind==="student" ? command.slots.map(slot=>{
    const row=preview.rows.find(x=>x.day===slot.day&&x.start===slot.start&&x.action!=="close");
    return days86[slot.day]+" "+slot.start+"–"+(row?.end || slot.end);
  }) : [];
  const changed = preview.rows.filter(row=>row.action!=="keep");
  const kept = preview.rows.filter(row=>row.action==="keep");
  function render(row:Preview86["rows"][number],index:number) {
    return <div className={css.item} data-operation86={row.action} key={index}>
      <b>{labels[row.day]} · {row.start}–{row.end}</b><strong>{actions[row.action]}</strong>
      {row.before.length>0 && row.action!=="keep" && <span>Antes · {row.before.join(", ")}</span>}
      <span>{row.action!=="keep"&&"Depois · "}{row.after.join(", ") || "Sem aula fixa"}</span>
    </div>;
  }
  return <div data-preview86="">
    {completed!==undefined && <p className={css.warn}>Sincronização pendente. Etapas concluídas até agora <b>{completed}</b>. Retome para concluir o restante.</p>}
    {review.replaceId && completed===undefined && <p className={css.notice}>Ao confirmar, a nova grade substitui a fila anterior. As etapas já salvas serão conferidas antes de continuar.</p>}
    <b>A partir de {dayBR(command.from)}</b>
    {command.kind==="student" && <p>{fixed.length ? fixed.join(" · ") : "Sem horário fixo"}</p>}
    <p>{command.kind==="all" && <>{preview.students} {preview.students===1?"aluno":"alunos"} · </>}{preview.visits} {preview.visits===1?"treino por semana":"treinos por semana"} · {preview.changes} {preview.changes===1?"alteração":"alterações"}</p>
    {preview.warnings.map((text,i)=><p className={css.warn} key={i}>{text}</p>)}
    {preview.exceptions.length>0 && <details className={css.notice} open>
      <summary>Exceções preservadas ({preview.exceptions.length})</summary>
      {preview.exceptions.map((text,i)=><p key={i}>{text}</p>)}
    </details>}
    {changed.length ? changed.map(render) : <p>Nenhuma mudança nas aulas fixas da agenda.</p>}
    {kept.length>0 && <details><summary>Horários mantidos ({kept.length})</summary>{kept.map(render)}</details>}
  </div>;
}
