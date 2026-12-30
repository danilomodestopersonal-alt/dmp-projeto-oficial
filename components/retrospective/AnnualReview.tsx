"use client";

import {useEffect, useLayoutEffect, useMemo, useRef, useState} from "react";
import {createPortal} from "react-dom";
import type {Student} from "@/types/models";
import {annualReview, MESSAGE_LIMIT} from "@/lib/retrospective/annual";
import {useAnnualCaption} from "./useAnnualCaption";
import {openAnnualChat,recipient} from "@/lib/retrospective/whatsapp";
import styles from "./AnnualReview.module.css";

export default function AnnualReview({student}:{student:Student}) {
  const [open,setOpen] = useState(false);
  return <>
    <button type="button" className="secondary" style={{gridColumn:"auto",whiteSpace:"normal"}} aria-haspopup="dialog"
      onClick={()=>setOpen(true)}>Retrospectiva 2026</button>
    {open && createPortal(<Editor key={student.id} student={student} close={()=>setOpen(false)}/>,document.body)}
  </>;
}

function Editor({student,close}:{student:Student;close:()=>void}) {
  const dialog=useRef<HTMLDialogElement>(null);
  const data=useMemo(()=>annualReview(student),[student]);
  const caption=useAnnualCaption();
  const [message,setMessage]=useState(data.message);
  const [health,setHealth]=useState(!!(data.comparison || data.singleAssessment));
  const [retry,setRetry]=useState(0);
  const [error,setError]=useState("");
  const [preview,setPreview]=useState<{
    data:typeof data; message:string; health:boolean; url:string; pdf:Blob; image:string; description:string;
  } | null>(null);
  const current=preview?.data===data && preview.message===message && preview.health===health ? preview : null;

  useEffect(()=>{
    const el=dialog.current!;
    el.showModal();
    return ()=>el.close();
  },[]);

  useEffect(()=>{
    let stale=false, url="";
    setError("");
    setPreview(null);
    const timer=setTimeout(async()=>{
      try {
        const {makePreview}=await import("./preview");
        if(stale) return;
        const result=await makePreview(data,message,health);
        if(stale) return;
        url=URL.createObjectURL(result.pdf);
        setPreview({data,message,health,url,pdf:result.pdf,image:result.image,description:result.description});
      } catch(e) {
        if(!stale) setError(e instanceof Error && e.name==="AnnualInputError" ? e.message :
          "Não foi possível gerar a prévia. Confira a conexão e tente novamente.");
      }
    },300);
    return ()=>{stale=true;clearTimeout(timer);if(url) URL.revokeObjectURL(url);};
  },[data,message,health,retry]);

  const filename="Retrospectiva-2026-"+(data.name.normalize("NFD").replace(/[\u0300-\u036f]/g,"")
    .replace(/[^A-Za-z0-9]+/g,"-").slice(0,80) || "Aluno");
  return <dialog ref={dialog} aria-labelledby="annual-heading" className={styles.dialog}
    onCancel={e=>{e.preventDefault();close();}}>
    <div className={styles.head}>
      <div><small>RETROSPECTIVA 2026</small><h2 id="annual-heading">{data.name || "Seu Ano em Treinos"}</h2></div>
      <button type="button" onClick={close}>Fechar</button>
    </div>
    <div className={styles.body}>
      <div className={styles.sheet} aria-busy={!current && !error}>
        {current ? <img src={current.image} alt={current.description}/> :
          <span>{error ? "Prévia indisponível" : "Preparando a prévia…"}</span>}
      </div>
      <div className={styles.controls}>
        <details data-annual-art="" className={styles.fold}>
          <summary>Dedicatória da arte</summary>
          <p>Este texto aparece na imagem e no PDF.</p>
          <textarea aria-label="Mensagem final" maxLength={MESSAGE_LIMIT} value={message} rows={6}
            onChange={e=>setMessage(e.target.value)}/>
          <div className={styles.counter}>
            <button type="button" disabled={message===data.message} onClick={()=>setMessage(data.message)}>Restaurar texto</button>
            <small>{message.length} / {MESSAGE_LIMIT}</small>
          </div>
        </details>
        {(data.comparison || data.singleAssessment) && <label className={styles.choice}>
          <input type="checkbox" checked={health} onChange={e=>setHealth(e.target.checked)}/>
          {data.comparison
            ? <span>Incluir avaliações<small>{data.comparison.from} a {data.comparison.to}</small></span>
            : <span>Incluir avaliação<small>{data.singleAssessment?.date}</small></span>}
        </label>}
        {!data.hasStart && <p>Início sem data válida. O gráfico considera o período a partir do primeiro treino registrado no ano.</p>}
        <div role="status" aria-live="polite">{error ? <div className={styles.error}>{error}
          <button type="button" onClick={()=>setRetry(n=>n+1)}>Tentar novamente</button></div> :
          !current ? "Atualizando a prévia…" : null}</div>
        <div className={styles.compose}>
          <label htmlFor="annual-whatsapp">Mensagem do WhatsApp</label>
          <textarea aria-label="Mensagem do WhatsApp" id="annual-whatsapp" value={caption.text}
            rows={10} onChange={e=>caption.edit(e.target.value)} maxLength={1000} disabled={caption.blocked}/>
          <div className={styles.defaults}>
            <button type="button" onClick={caption.save} disabled={!caption.canSave}>Salvar como padrão</button>
            <button type="button" onClick={caption.restore} disabled={!caption.canRestore}>Restaurar original</button>
          </div>
          <div role="status" className={styles.feedback}>{caption.hint && <span className={caption.problem?styles.error:undefined}>{caption.hint}</span>}
            {caption.retry && (caption.problem || caption.individual) && <>
              <button type="button" onClick={caption.reload}>{caption.blocked?"Tentar novamente":"Recarregar padrão"}</button>
              {caption.blocked && <button type="button" onClick={caption.useOnce}>Usar original neste envio</button>}
            </>}
          </div>
        </div>
        <ShareAnnual key={JSON.stringify([current?.url,student.id,student.phone])}
          name={data.name} phone={student.phone} caption={caption.text} blocked={caption.blocked}
          pdf={current?.pdf} filename={filename+".png"}/>
        <details data-annual-downloads="" className={styles.fold}>
          <summary>Arquivos</summary>
          <div className={styles.downloads}>
            {current ? <a href={current.url} download={filename+".pdf"} className={styles.download}>Baixar PDF</a> :
              <button type="button" disabled className={styles.download}>Baixar PDF</button>}
            <ImageDownload key={current?.url} pdf={current?.pdf} filename={filename+".png"}/>
          </div>
        </details>
      </div>
    </div>
  </dialog>;
}

function ShareAnnual({name,phone,caption,pdf,filename,blocked}:{
  name:string;phone?:string;caption:string;pdf?:Blob;filename:string;blocked:boolean;
}) {
  const contact=recipient(phone);
  const [image,setImage]=useState<File|null>(null);
  const [status,setStatus]=useState("");
  const [problem,setProblem]=useState("");
  const [attempt,setAttempt]=useState(0);
  const [preparationFailed,fail]=useState(false);
  const [busy,setBusy]=useState(false);
  const pending=useRef<AbortController|null>(null);
  const mobile=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
    || matchMedia("(pointer: coarse) and (max-width: 1024px)").matches;

  // Prepare on preview changes only, keeping native sharing inside the tap gesture.
  useEffect(()=>{
    if(!pdf || !contact) return;
    const job=new AbortController();
    async function render(source:Blob) {
      try {
        const {exportPng}=await import("./preview");
        job.signal.throwIfAborted();
        const png=await exportPng(source,job.signal);
        if(!job.signal.aborted) setImage(new File([png],filename,{type:"image/png"}));
      } catch {
        if(!job.signal.aborted) fail(true);
      }
    }
    void render(pdf);
    return ()=>job.abort();
  },[pdf,filename,contact?.number,attempt]);

  useLayoutEffect(()=>{
    setStatus("");setProblem("");setBusy(false);
    return ()=>{pending.current?.abort();pending.current=null;};
  },[caption]);

  async function share(){
    if(blocked||pending.current||!contact||!image||!caption.trim())return;
    const job=new AbortController();
    pending.current=job;
    setStatus("");setProblem("");setBusy(true);
    try {
      if(mobile){
        const payload={files:[image],text:caption.trim()};
        if(!navigator.share||!navigator.canShare?.(payload)){
          setProblem("Este navegador não compartilha imagens com texto. Baixe a arte em Arquivos e anexe no WhatsApp.");
          return;
        }
        await navigator.share(payload);
        if(!job.signal.aborted)setStatus("Confira a mensagem e a imagem na conversa do WhatsApp.");
      }else{
        await openAnnualChat(contact.number,caption,image,job.signal);
        if(!job.signal.aborted)setStatus("Imagem copiada. Cole com Ctrl+V no WhatsApp e confira a conversa antes de enviar.");
      }
    }catch(e){
      if(!job.signal.aborted && (e as Error)?.name!=="AbortError"){
        setProblem(!mobile&&e instanceof Error&&e.name==="Error" ? e.message :
          "Não foi possível abrir o compartilhamento. Tente novamente ou baixe a imagem em Arquivos.");
      }
    }finally{
      if(pending.current===job){pending.current=null;setBusy(false);}
    }
  }

  const hint=!contact ? "Confira o telefone com DDD no cadastro do aluno." :
    blocked ? "" : !caption.trim() ? "Preencha a mensagem do WhatsApp." :
    !pdf ? "" : preparationFailed ? "Não foi possível preparar a imagem." :
    !image ? "Preparando a imagem…" : busy ? "Abrindo o compartilhamento…" : status ||
    (mobile ? "Escolha o WhatsApp e confira o contato antes de enviar." :
      "Na conversa, cole a imagem com Ctrl+V e confirme o envio.");
  return <div className={styles.share}>
    <div className={styles.recipient}>Para <strong>{name}</strong>
      {contact && <span>{contact.label}</span>}</div>
    <button data-annual-send="" type="button" className={styles.send}
      onClick={()=>void share()} aria-busy={busy} disabled={blocked||!contact||!image||busy||!caption.trim()}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12.04 2a9.84 9.84 0 0 0-8.39 14.98L2 22l5.18-1.62A9.96 9.96 0 1 0 12.04 2Zm0 17.93a8.02 8.02 0 0 1-4.09-1.12l-.29-.17-3.07.96 1-2.99-.19-.31a7.91 7.91 0 1 1 6.64 3.63Zm4.4-5.93c-.24-.12-1.43-.7-1.65-.78-.22-.08-.38-.12-.54.12-.16.24-.62.78-.76.94-.14.16-.28.18-.52.06-.24-.12-1.01-.37-1.93-1.19-.71-.63-1.19-1.42-1.33-1.66-.14-.24-.02-.37.11-.49.11-.11.24-.28.36-.42.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.42-.06-.12-.54-1.3-.74-1.78-.19-.47-.39-.41-.54-.42h-.46c-.16 0-.42.06-.64.3-.22.24-.84.82-.84 2s.86 2.32.98 2.48c.12.16 1.69 2.58 4.1 3.62.57.25 1.02.4 1.37.51.58.18 1.1.16 1.51.1.46-.07 1.43-.58 1.63-1.15.2-.56.2-1.04.14-1.14-.06-.1-.22-.16-.46-.28Z"/></svg>
      Enviar pelo WhatsApp
    </button>
    <div aria-live="polite" className={problem||!contact||preparationFailed ? styles.error : styles.tip}>
      {problem||hint}
      {preparationFailed && <button type="button" onClick={()=>{fail(false);setAttempt(a=>a+1);}}>Tentar novamente</button>}
    </div>
  </div>;
}

function ImageDownload({pdf,filename}:{pdf?:Blob;filename:string}) {
  const active=useRef<AbortController|null>(null);
  const [busy,setBusy]=useState(false);
  const [failed,setFailed]=useState(false);
  // A change of preview or closing the dialog unmounts this button.
  useEffect(()=>()=>active.current?.abort(),[]);

  async function download() {
    if(!pdf || active.current) return;
    const job=new AbortController();
    active.current=job;
    setBusy(true);
    setFailed(false);
    try {
      const {exportPng}=await import("./preview");
      const image=await exportPng(pdf,job.signal);
      if(job.signal.aborted) return;
      const link=document.createElement("a");
      const url=URL.createObjectURL(image);
      link.href=url;
      link.download=filename;
      link.hidden=true;
      document.body.appendChild(link);
      try {link.click();} finally {
        link.remove();
        window.setTimeout(()=>URL.revokeObjectURL(url),60000);
      }
    } catch {
      if(!job.signal.aborted) setFailed(true);
    } finally {
      active.current=null;
      if(!job.signal.aborted) setBusy(false);
    }
  }
  return <>
    <button type="button" className={styles.download} onClick={download} disabled={!pdf||busy} aria-busy={busy}>
      {busy ? "Gerando…" : "Baixar imagem"}
    </button>
    {failed && <span className={styles.imageError} role="alert">Não foi possível gerar a imagem. Tente novamente ou baixe o PDF.</span>}
  </>;
}
