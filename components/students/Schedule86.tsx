"use client";

import {useEffect, useRef, useState} from "react";
import {createPortal} from "react-dom";
import type {Student} from "@/types/models";
import {saoPauloDate} from "@/lib/students/lifecycle";
import {days86, describe86, hourLater87, readSlots86, starts87 as starts, validSlots86, type Command86, type Preview86, type Slot86} from "@/lib/schedule86/shared";
import {schedule76, weekdays76} from "./schedule76";
import {useMonthly90,FeePreview90} from "./Monthly90";
import type {Fee90,FeeView90} from "@/lib/financeiro/rates90";
import css from "./Schedule86.module.css";

type Props = {
  student?: Student;
  mobile: boolean;
  students: Student[];
  place: "directory" | "profile" | "registration";
  canSave: () => boolean;
  onSaved: (next: Student[], feeOnly?:boolean) => void;
};
type Review = {fee?:Fee90;feeView?:FeeView90;onlyFee?:boolean;hasFee90?:boolean;command: Command86; preview: Preview86; operationId: string; completed?: number; replaceId?: string;
  cadastros88?:true; partial88?:boolean; issues88?:string[]; repair881?:true; cancelled881?:string[]};
type Pending = Review & {needsReview?: boolean; check862?: boolean; manualName?: string};
type ThursdayReview = Pending & {repair881:true; cancelled881:string[]};
type SeriesCheck = {state:"open"|"closed"; from:string; label:string; digest:string};
type Action = "inspect"|"finish"|"preview"|"execute"|"apply88"|"fix881";
const waiting:Record<Action,string> = {
  inspect:"Conferindo no Google…", finish:"Encerrando a série…", preview:"Preparando prévia…", execute:"Sincronizando…",
  apply88:"Atualizando os horários…", fix881:"Corrigindo quinta-feira…"
};
const endpoint = "/api/students/schedule";
const labels = ["", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"];
const actions = {create:"Criar",update:"Alterar",close:"Encerrar",keep:"Manter"};
const dayBR = (value:string) => value.split("-").reverse().join("/");
const message = (e:unknown) => e instanceof Error ? e.message : "Não foi possível consultar os horários.";

function thursdayReview(p:Review|null, id?:string):p is ThursdayReview {
  return !!p?.repair881 && !!p.cadastros88 && !!p.partial88 && !!p.operationId && (!id || id===p.operationId) &&
    p.command?.kind==="all" && p.command.from==="2027-01-04" && /^[a-f0-9]{64}$/.test(p.preview?.digest) &&
    Array.isArray(p.cancelled881) && p.cancelled881.length===14 && new Set(p.cancelled881).size===14 &&
    p.cancelled881.every(d=>typeof d==="string" && /^2026-\d\d-\d\d$/.test(d));
}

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
    <Symbol86 icon="edit"/>{place==="registration" ? (student.monthlyRates90?"Editar horários e valor":"Editar horários") : "Editar"}
  </button>;
  if (place==="registration") return <fieldset className={"full "+css.registration}>
    <legend>Horários fixos</legend>
    <div><span>{raw}</span>{edit}</div>
    <small>{edit ? "Você pode mudar horários e mensalidade juntos. Use Salvar aluno para os outros campos." : "Defina os horários ao reativar o aluno."}</small>
    {popup}
  </fieldset>;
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
        <span>{days86[slot.day]}</span><b>{slot.start}</b>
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
  const repairId = useRef<string|undefined>(undefined);
  const old = student ? readSlots86(student) : [];
  const earliest = ["2027-01-04", saoPauloDate(), student?.schedule86?.from || ""].sort().at(-1)!;
  const [slots,setSlots] = useState<Slot86[]>(() => old || []);
  const [previous,setPrevious] = useState<Pending | null>(null);
  const [check,setCheck] = useState<SeriesCheck | null>(null);
  const [armed,setArmed] = useState(false);
  const [from,setFrom] = useState(earliest);
  const [review,setReview] = useState<Review | null>(null);
  const [loaded,setLoaded] = useState(false);
  const [busy,setBusy] = useState<""|Action>("");
  const [error,setError] = useState("");
  const [done,setDone] = useState(false);
  const [automatic89,setAutomatic89] = useState(false);
  const [needsDirectory,setNeedsDirectory] = useState(false);
  const [attempt,setAttempt] = useState(0);
  const [clearUnreadable,setClearUnreadable] = useState(false);
  const monthly=useMonthly90(student,from,()=>setError(""));
  const scheduleChanged=!!student&&(clearUnreadable||from!==earliest||
    JSON.stringify(slots.map(s=>[s.day,s.start,s.end]).sort())!==JSON.stringify((old||[]).map(s=>[s.day,s.start,s.end]).sort()));
  const resuming = review?.completed!==undefined;
  const target = review?.command.kind==="student" ? review.command.studentId : undefined;
  const name = target ? students.find(s=>s.id===target)?.name : student?.name;
  const separate = previous?.check862===true && !previous.manualName;
  const action:Action = review?.repair881 ? "fix881" : review?.cadastros88 ? "apply88" : review ? "execute" : !separate || check?.state==="closed" ? "preview" : check ? "finish" : "inspect";
  const protect = action==="fix881" || action==="apply88" || action==="finish" || (action==="execute" && (separate || !!review?.preview.manualName));
  const actionLabel = review?.onlyFee?"Confirmar mensalidade":review?.fee&&!resuming?"Confirmar horários e valor":action==="fix881" ? "Corrigir quinta-feira" : action==="apply88" ? review?.partial88 ? "Concluir horários pendentes" : "Aplicar grade dos cadastros" :
    action==="inspect" ? "Conferir aula das 9h" : action==="finish" ? "Encerrar só a série das 9h" :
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
      if(data.pending?.automatic89){
        setAutomatic89(true);setLoaded(true);return;
      }
      const pending:Pending|null = data.pending;
      if (!student && (pending?.repair881 || repairId.current)) {
        if (!thursdayReview(pending,repairId.current)) throw Error("A correção de quinta mudou. Feche esta janela e confira a agenda.");
        repairId.current=pending.operationId;
      }
      if (pending?.cadastros88) {
        // A grade geral só pode ser aplicada na lista. Pendências isoladas
        // não bloqueiam a edição dos demais alunos.
        if (!student) setReview(pending);
        else if (!pending.partial88) setNeedsDirectory(true);
        setLoaded(true);
        return;
      }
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

  function selectedSlot(day:number,start:string):Slot86 {
    // An unchanged legacy start keeps the existing end, even when it is
    // shorter than one hour. Only a new day/start gets the default duration.
    const saved=old?.find(s=>s.day===day&&s.start===start);
    if(saved)return saved;
    return starts.includes(start)?{day,start,end:hourLater87(start)}:{day,start:"",end:""};
  }
  function change(index:number,day:number,start:string) {
    setError("");
    setSlots(slots.map((slot,i)=>i===index ? selectedSlot(day,start) : slot));
  }
  function add() {
    const day = labels.findIndex((_,i)=>i>0 && !slots.some(slot=>slot.day===i));
    if (day<1) return;
    const start = slots.at(-1)?.start || "";
    setSlots([...slots,selectedSlot(day,start)]);
    setError("");
  }
  async function run() {
    if (flight.current || (protect && !armed)) return;
    if (!canSave()) return setError("Aguarde a confirmação das alterações no cadastro e tente novamente.");
    let fee:Fee90|undefined;
    if(!review&&!previous)try{fee=monthly.change();}catch(e){return setError(message(e));}
    const onlyFee=!!fee&&!scheduleChanged;
    if (!review && !previous && !onlyFee) {
      if (!from || from<earliest || !dialog.current?.querySelector<HTMLInputElement>("input[type=date]")?.reportValidity())
        return setError("Informe uma data a partir de "+dayBR(earliest)+".");
      if (!validSlots86(slots)) return setError("Escolha o horário de início de cada dia.");
      if (!old && !slots.length && !clearUnreadable) return setError("Cadastre os horários ou confirme que o aluno ficará sem horário fixo.");
    }
    flight.current = true;
    setError("");
    setBusy(action);
    try {
      if (review?.cadastros88) {
        const data = await request({action, operationId:review.operationId, digest:review.preview.digest, confirmed:true});
        if (!Array.isArray(data.data) || (data.done!==true &&
          (data.done!==false || !data.pending?.cadastros88 || !data.pending.partial88 || !data.pending.preview?.digest ||
           (review.repair881 && !thursdayReview(data.pending,review.operationId)))))
          throw Error("O DMP ainda não confirmou a atualização dos horários.");
        onSaved(data.data);
        if (data.done) setDone(true);
        else setReview(data.pending);
      } else if (previous && (action==="inspect" || action==="finish")) {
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
        const data = fee ? await monthly.send({action:"preview",fee,command:onlyFee?undefined:command}) :
          await request({action:"preview",command,replaceId});
        if(fee&&(!data.feeView||data.feeView.from!==fee.from||data.feeView.amount!==fee.amount))
          throw Error("Não foi possível conferir o valor da mensalidade.");
        if (!data.preview?.digest) throw Error("Prévia indisponível. Tente novamente.");
        if (previous?.manualName && data.preview.manualName!==previous.manualName)
          throw Error("A prévia mudou. Feche e reabra a sincronização para conferir quem ficou de fora.");
        setReview({command,preview:data.preview,operationId:crypto.randomUUID(),replaceId,fee,feeView:data.feeView,onlyFee});
      } else {
        const {command,preview,operationId,replaceId} = review;
        const data = review.fee ? await monthly.send({action:"execute",fee:review.fee,command:review.onlyFee?undefined:command,
          digest:preview.digest,confirmed:true,operationId}) :
          await request({action:"execute",command,digest:preview.digest,confirmed:true,operationId,replaceId});
        if (!data.done || !Array.isArray(data.data)) throw Error("Sincronização ainda não confirmada.");
        onSaved(data.data,review.onlyFee);
        setDone(true);
      }
      dialog.current?.scrollTo(0,0);
    } catch (e) {
      if (review?.cadastros88) {
        // Uma resposta interrompida pode chegar depois da gravação. Reabrir
        // apenas a prévia atual, sem reenviar a anterior.
        try {
          const {pending} = await request();
          if (pending?.cadastros88 && pending.preview?.digest &&
            (!review.repair881 || thursdayReview(pending,review.operationId))) {
            setReview(pending);
            setError(message(e));
          } else {
            setReview(null);
            setLoaded(false);
            setError(review.repair881 ? "Não foi possível confirmar o resultado. Feche esta janela e confira a quinta-feira na agenda." :
              "A prévia mudou. Confira os horários antes de fazer outra alteração.");
          }
        } catch {
          setReview(null);
          setLoaded(false);
          setError("Não foi possível conferir o que já foi salvo. Tente consultar os horários novamente.");
        }
        dialog.current?.scrollTo(0,0);
        return;
      }
      if (!review && separate) {
        // Mesmo após perda da resposta, a próxima ação só consulta a série.
        setCheck(null);
        setError(message(e)+" Envie uma captura desta tela para conferência.");
        dialog.current?.scrollTo(0,0);
        return;
      }
      if (review&&!review.onlyFee) {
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
        <h2 id="title86">{done?review?.onlyFee?"Mensalidade atualizada":review?.fee||review?.hasFee90?"Alterações salvas":"Horários sincronizados":review?.repair881?"Aulas de quinta-feira":review?.cadastros88 ? review.partial88?"Horários pendentes":"Grade dos cadastros" :review?"Conferir alterações":previous?"Nova grade de horários":student?student.financialActive?"Horários e mensalidade":"Horários fixos":"Sincronizar horários"}</h2>
      </div>
      <button type="button" data-dismiss86="" disabled={!!busy} aria-label="Fechar" onClick={close}>×</button>
    </header>
    {done ? <div className={css.body} role="status" data-success86="">
      {(review?.fee||review?.hasFee90)&&<p>A mensalidade foi atualizada no cadastro e no Financeiro.</p>}
      {review?.onlyFee?<p>Os horários foram mantidos.</p>:review?.repair881 ? <p>Quinta-feira confirmada às 7h e às 10h. O DMP conferiu os cancelamentos de 2026.</p> :
        <p>Horários confirmados a partir de {dayBR(review!.command.from)}.</p>}
      {!review?.repair881 && review?.preview.manualName && <ManualNotice name={review.preview.manualName} done/>}
      <button type="button" className={css.primary} onClick={close}>Concluir</button>
    </div> : automatic89 ? <div className={css.body} role="status">
      <b>Os horários dos alunos já estão salvos.</b>
      <p>Com o Google Agenda conectado, o DMP termina a conferência em segundo plano. Pode fechar esta janela.</p>
      <button type="button" className={css.primary} onClick={close}>Fechar janela</button>
    </div> : needsDirectory ? <div className={css.body} role="status">
      <p>Antes de editar um aluno, abra <b>Alunos → Sincronizar horários</b> e aplique a grade dos cadastros.</p>
    </div> : !loaded ? <div className={css.body}>
      {error ? <><p role="alert">{error}</p><button type="button" onClick={()=>setAttempt(n=>n+1)}>Tentar novamente</button></>
        : <p role="status">Conferindo sincronizações pendentes…</p>}
    </div> : <>
      <div className={css.body}>
        {thursdayReview(review) ? <ThursdayPanel review={review}/> : review ? <>
          {review.feeView&&monthly.unlocked&&<FeePreview90 view={review.feeView} only={review.onlyFee}/>}
          {review.feeView&&!monthly.unlocked&&<p className={css.warn}>Volte e desbloqueie o Financeiro para conferir o valor.</p>}
          {review.hasFee90&&<p className={css.notice}>A mensalidade já aprovada será atualizada ao concluir a sincronização.</p>}
          {!review.onlyFee&&<Preview review={review}/>}
        </> : previous && separate ? <SeriesPanel pending={previous} check={check}/> : previous ? <div data-replan86="">
          <div className={css.resume}>
            <Symbol86 icon="clock"/>
            <div><b>{previous.manualName ? "Continuar com os demais alunos" : "Sincronização interrompida"}</b>
              <p>{previous.completed===1 ? "1 etapa concluída" : (previous.completed??0)+" etapas concluídas"} · Grade a partir de {dayBR(previous.command.from)}</p>
            </div>
          </div>
          {previous.manualName ? <ManualNotice name={previous.manualName}/> :
            <p>Vamos conferir o que já foi salvo no Google Agenda e agrupar os alunos pelo início da aula, mantendo o histórico e os cancelamentos.</p>}
          <p>A revisão não altera a agenda. Você poderá conferir os horários antes de confirmar a nova grade.</p>
        </div> : <fieldset disabled={!!busy}>
          {student ? <>
            <div className={css.heading}><b>Dias de treino</b><strong data-frequency86="">{describe86(slots).weeklyFrequency || "Sem horário"}</strong></div>
            {!old && <p className={css.warn}>Confira o cadastro anterior. Não foi possível identificar todos os horários. <b>{[student.trainingSchedule,student.weeklyFrequency].filter(Boolean).join(" · ")}</b></p>}
            <p>Escolha o início de cada aula, de meia em meia hora. A duração padrão é de uma hora.</p>
            {slots.length>0 && <div className={css.row} aria-hidden="true"><span>Dia da semana</span><span>Início</span></div>}
            {slots.map((slot,index)=>{
              const saved=old?.find(s=>s.day===slot.day);
              const choices=saved&&!starts.includes(saved.start)?[...starts,saved.start].sort():starts;
              return <div className={css.row} data-row86="" key={index}>
                <select value={slot.day} aria-label={"Dia da semana "+(index+1)} onChange={e=>change(index,Number(e.target.value),slot.start)}>
                  {labels.slice(1).map((day,i)=><option key={day} value={i+1} disabled={slots.some((s,j)=>j!==index&&s.day===i+1)}>{day}</option>)}
                </select>
                <select data-block86="" aria-label={"Início de "+labels[slot.day]} required value={slot.start} onChange={e=>change(index,slot.day,e.target.value)}>
                  <option value="" disabled>Escolher</option>
                  {choices.map(t=><option key={t} value={t}>{t}</option>)}
                </select>
                <button type="button" aria-label={"Remover "+labels[slot.day]} onClick={()=>{setSlots(slots.filter((_,i)=>i!==index));setError("");}}>
                  <Symbol86 icon="delete"/>
                </button>
              </div>;
            })}
            {slots.length<7 && <button type="button" className={css.add} data-add86="" onClick={add}>＋ Adicionar horário</button>}
            {!slots.length && <p>O aluno ficará sem horário fixo a partir da data escolhida.</p>}
            {!old && !slots.length && <label className={css.check}><input type="checkbox" checked={clearUnreadable} onChange={e=>setClearUnreadable(e.target.checked)}/>Retirar os horários anteriores</label>}
          </> : <p>A sincronização usa os horários fixos dos alunos ativos, mesmo com filtros na lista. A prévia mostra as mudanças e as exceções.</p>}
          <label className={css.date}>Válido a partir de<input type="date" required min={earliest} value={from} onChange={e=>{setFrom(e.target.value);setError("");}}/></label>
          <p>{student ? "Ao confirmar, o novo horário entra no cadastro e no Google Agenda." : "Você escolhe quantos alunos treinam juntos. Uma aula pode começar enquanto outra está em andamento."}</p>
          {monthly.fields}
          <p className={css.notice} data-notice87="">O DMP confere as trocas de horário da série no Google Agenda. Mudar uma única aula mantém o horário fixo do cadastro.</p>
        </fieldset>}
      </div>
      <footer>
        {error && <p role="alert">{error}</p>}
        {busy==="fix881" && <p role="status">Aguarde a confirmação do Google Agenda. Isso pode levar alguns minutos.</p>}
        <div>
          {review && !review.cadastros88 && !resuming && <button type="button" disabled={!!busy} onClick={()=>{setReview(null);setError("");dialog.current?.scrollTo(0,0);}}>Voltar</button>}
          <button type="button" key={action} className={css.primary} data-action86={action} disabled={!!busy || monthly.busy || (protect && !armed) || !!review?.fee&&!monthly.unlocked} onClick={run}>
            {busy ? review?.onlyFee?"Salvando mensalidade…":waiting[busy] : actionLabel}
          </button>
        </div>
      </footer>
    </>}
  </dialog>;
}

function ThursdayPanel({review}:{review:ThursdayReview}) {
  const {command,preview,cancelled881,issues88} = review;
  const participant=(start:string)=>preview.rows.find(r=>r.day===4 && r.start===start)?.before.join(", ");
  return <div data-repair881="">
    <div className={css.resume}>
      <Symbol86 icon="clock"/>
      <div><b>{preview.students} cadastros salvos</b>
        <p>As aulas das 7h e das 10h já estão no Google Agenda.</p>
      </div>
    </div>
    {issues88?.map((issue,i)=><p key={i} role="alert">{issue}</p>)}
    <div className={css.item} data-operation86="close">
      <b>07:30 · <bdi>{participant("07:30")}</bdi></b><strong>Encerrar</strong>
      <span>Retirar a aula duplicada a partir de {dayBR(command.from)} e manter a das <b>07:00</b>.</span>
    </div>
    <div className={css.item} data-operation86="keep">
      <b>11:30 · <bdi>{participant("11:30")}</bdi></b><strong>Conferir</strong>
      <span>Esse horário já saiu de janeiro. Confirmar o encerramento e manter a aula das <b>10:00</b>.</span>
    </div>
    <p style={{marginTop:14}}>Antes de alterar a agenda, o DMP fará uma cópia de segurança. Das 14 datas abaixo, só vai restaurar os cancelamentos das 11h30 que conseguir confirmar.</p>
    <details className={css.notice}>
      <summary>Ver os 14 cancelamentos de 2026</summary>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(100px,1fr))",gap:6,marginTop:8}}>
        {[...cancelled881].sort().map(d=><time key={d} dateTime={d}>{dayBR(d)}</time>)}
      </div>
    </details>
  </div>;
}

function ManualNotice({name,done=false}:{name:string;done?:boolean}) {
  return <p className={css.warn} data-manual863="">
    <b><bdi>{name}</bdi> · Ajuste manual</b><br/>
    {done ? "O cadastro e as aulas foram mantidos. Ajuste o horário pelo DMP quando quiser."
      : "O cadastro e as aulas ficam fora da sincronização. Você pode ajustar o horário depois pelo DMP."}
  </p>;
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
  const fixed = command.kind==="student" ? command.slots.map(slot=>days86[slot.day]+" "+slot.start) : [];
  const changed = preview.rows.filter(row=>row.action!=="keep");
  const kept = preview.rows.filter(row=>row.action==="keep");
  function render(row:Preview86["rows"][number],index:number) {
    return <div className={css.item} data-operation86={row.action} key={index}>
      <b>{labels[row.day]} · {row.start}</b><strong>{actions[row.action]}</strong>
      {row.before.length>0 && row.action!=="keep" && <span>Antes · {row.before.join(", ")}</span>}
      <span>{row.action!=="keep"&&"Depois · "}{row.after.join(", ") || "Sem aula fixa"}</span>
    </div>;
  }
  return <div data-preview86="">
    {review.partial88 && <div data-issues88="" role="status">
      <p className={css.notice}><b>Cadastros salvos.</b> O DMP vai tentar de novo só os horários pendentes no Google Agenda.</p>
      {review.issues88?.map((issue,i)=><p key={i} className={css.warn}>{issue}</p>)}
    </div>}
    {!review.cadastros88 && completed!==undefined && <p className={css.warn}>Sincronização pendente. Etapas concluídas até agora <b>{completed}</b>. Retome para concluir o restante.</p>}
    {!review.cadastros88 && review.replaceId && completed===undefined && <p className={css.notice}>Ao confirmar, a nova grade substitui a fila anterior. As etapas já salvas serão conferidas antes de continuar.</p>}
    <b>A partir de {dayBR(command.from)}</b>
    {command.kind==="student" && <p>{fixed.length ? fixed.join(" · ") : "Sem horário fixo"}</p>}
    <p>{command.kind==="all" && <>{preview.students} {preview.students===1?"aluno":"alunos"} · </>}{preview.visits} {preview.visits===1?"treino por semana":"treinos por semana"} · {review.cadastros88 ? <>{preview.rows.filter(r=>r.action!=="close").length} horários de início</> : <>{preview.changes} {preview.changes===1?"alteração":"alterações"}</>}</p>
    {review.cadastros88 && !review.partial88 && <div className={css.notice} data-cadastros88="">
      <b>{kept.length} mantidos · {changed.filter(r=>r.action==="create").length} novos · {changed.filter(r=>r.action==="update").length} a ajustar · {changed.filter(r=>r.action==="close").length} a encerrar</b>
      <p>O DMP faz uma cópia de segurança, salva os horários fixos nos cadastros e atualiza o Google Agenda. O histórico e os cancelamentos ficam preservados.</p>
    </div>}
    {preview.manualName && <ManualNotice name={preview.manualName}/>}
    {preview.warnings.map((text,i)=><p className={css.warn} key={i}>{text}</p>)}
    {preview.exceptions.length>0 && <details className={css.notice} open>
      <summary>Exceções preservadas ({preview.exceptions.length})</summary>
      {preview.exceptions.map((text,i)=><p key={i}>{text}</p>)}
    </details>}
    {review.cadastros88 ? changed.length>0 && <details><summary>Alterações da grade ({changed.length})</summary>{changed.map(render)}</details>
      : changed.length ? changed.map(render) : <p>Nenhuma mudança nas aulas fixas da agenda.</p>}
    {kept.length>0 && <details><summary>Horários mantidos ({kept.length})</summary>{kept.map(render)}</details>}
  </div>;
}
