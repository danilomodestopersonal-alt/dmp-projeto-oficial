"use client";

import {useEffect, useMemo, useRef, useState} from "react";
import {createPortal} from "react-dom";
import type {Student} from "@/types/models";
import {annualReview, MESSAGE_LIMIT} from "@/lib/retrospective/annual";
import styles from "./AnnualReview.module.css";

export default function AnnualReview({student}:{student:Student}) {
  const [open,setOpen] = useState(false);
  return <>
    <button type="button" className="secondary" style={{gridColumn:"auto",whiteSpace:"normal"}} aria-haspopup="dialog"
      onClick={()=>setOpen(true)}>Retrospectiva 2026</button>
    {open && createPortal(<Editor student={student} close={()=>setOpen(false)}/>,document.body)}
  </>;
}

function Editor({student,close}:{student:Student;close:()=>void}) {
  const dialog=useRef<HTMLDialogElement>(null);
  const data=useMemo(()=>annualReview(student),[student]);
  const [message,setMessage]=useState(data.message);
  const [health,setHealth]=useState(!!data.comparison);
  const [retry,setRetry]=useState(0);
  const [error,setError]=useState("");
  const [preview,setPreview]=useState<{
    data:typeof data; message:string; health:boolean; url:string; image:string; description:string;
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
        setPreview({data,message,health,url,image:result.image,description:result.description});
      } catch(e) {
        if(!stale) setError(e instanceof Error && e.name==="AnnualInputError" ? e.message :
          "Não foi possível gerar a prévia. Confira a conexão e tente novamente.");
      }
    },300);
    return ()=>{stale=true;clearTimeout(timer);if(url) URL.revokeObjectURL(url);};
  },[data,message,health,retry]);

  const filename="Retrospectiva-2026-"+(data.name.normalize("NFD").replace(/[\u0300-\u036f]/g,"")
    .replace(/[^A-Za-z0-9]+/g,"-").slice(0,80) || "Aluno")+".pdf";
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
        <div><h3>Mensagem do Personal</h3>
          <p>Edite a dedicatória antes de baixar. A alteração vale só para este PDF.</p>
        </div>
        <div>
          <textarea aria-label="Mensagem final" maxLength={MESSAGE_LIMIT} value={message} rows={7}
            onChange={e=>setMessage(e.target.value)}/>
          <div className={styles.counter}>
            <button type="button" disabled={message===data.message} onClick={()=>setMessage(data.message)}>Restaurar texto</button>
            <small>{message.length} / {MESSAGE_LIMIT}</small>
          </div>
        </div>
        {data.comparison && <label className={styles.choice}>
          <input type="checkbox" checked={health} onChange={e=>setHealth(e.target.checked)}/>
          <span>Incluir avaliações<small>{data.comparison.from} a {data.comparison.to}</small></span>
        </label>}
        {!data.hasStart && <p>Início sem data válida. O gráfico considera o período a partir do primeiro treino registrado no ano.</p>}
        <div role="status" aria-live="polite">{error ? <div className={styles.error}>{error}
          <button type="button" onClick={()=>setRetry(n=>n+1)}>Tentar novamente</button></div> :
          current ? "Prévia pronta · 1 página" : "Atualizando a prévia…"}</div>
        {current ? <a href={current.url} download={filename} className={styles.download}>Baixar PDF</a> :
          <button type="button" disabled className={styles.download}>Baixar PDF</button>}
      </div>
    </div>
  </dialog>;
}
