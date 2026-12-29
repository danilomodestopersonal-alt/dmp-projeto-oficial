"use client";

import {useCallback, useEffect, useLayoutEffect, useRef, useState} from "react";
import {createPortal} from "react-dom";
import {initials} from "./directory74";
import styles from "./StudentPhoto82.module.css";

type Props={studentId:string;name:string;compact?:boolean};
type Portrait={studentId:string;photo:string|null;revision:string};
type Mode="manage"|"crop"|"remove"|"error";
const edge=320;

async function readResponse(response:Response,studentId:string):Promise<Portrait>{
  const data=await response.json();
  if(!response.ok || !data?.ok) throw Error(data?.error || "Não foi possível consultar a foto.");
  if(data.studentId!==studentId || typeof data.revision!=="string" ||
     !(data.photo===null || typeof data.photo==="string" && data.photo.startsWith("data:image/jpeg;base64,")))
    throw Error("Não foi possível conferir a foto.");
  return data;
}

export default function StudentPhoto82(props:Props) {
  // A switch of student must discard the previous image, dialog and pending work
  // *before* the next screen paints, even when the two students have the same name.
  return <PortraitControl key={props.studentId} {...props}/>;
}

function PortraitControl({studentId,name,compact}:Props) {
  const [saved,setSaved]=useState<Portrait|null>(null);
  const [mode,setMode]=useState<Mode|null>(null);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const [image,setImage]=useState<HTMLImageElement|null>(null);
  const [zoom,setZoom]=useState(1);
  const [position,setPosition]=useState({x:0,y:0});
  const controller=useRef<AbortController|null>(null);
  const drag=useRef<{id:number;left:number;top:number;x:number;y:number}|null>(null);
  const chooser=useRef<HTMLInputElement>(null);
  const dialog=useRef<HTMLDialogElement>(null);
  const canvas=useRef<HTMLCanvasElement>(null);
  const trigger=useRef<HTMLButtonElement>(null);
  const url="/api/students/photo?studentId="+encodeURIComponent(studentId);

  const load=useCallback(async()=>{
    controller.current?.abort();
    const job=controller.current=new AbortController();
    try {
      const response=await fetch(url,{cache:"no-store",signal:job.signal});
      const portrait=await readResponse(response,studentId);
      if(!job.signal.aborted){setSaved(portrait);setError("");}
    } catch {
      if(!job.signal.aborted)setError("Não foi possível carregar a foto. Tente novamente.");
    }
  },[studentId,url]);

  useEffect(()=>{
    void load();
    return ()=>{controller.current?.abort();};
  },[load]);
  useEffect(()=>{
    if(mode || busy) return;
    const refresh=()=>{if(document.visibilityState==="visible") void load();};
    window.addEventListener("focus",refresh);
    return ()=>window.removeEventListener("focus",refresh);
  },[load,mode,busy]);

  const visible=!!mode;
  useLayoutEffect(()=>{
    if(!visible)return;
    const modal=dialog.current!;
    modal.showModal();
    return ()=>modal.close();
  },[visible]);

  function close(){
    if(busy)return;
    setMode(null);setImage(null);setError("");drag.current=null;
    trigger.current?.focus();
  }
  async function choose(file:File){
    if(busy)return;
    controller.current?.abort();
    const job=controller.current=new AbortController();
    setBusy(true);setError("");
    const source=URL.createObjectURL(file);
    try {
      if(!/^image\/(jpeg|png|webp|avif)$/.test(file.type) || file.size>25*1024*1024)
        throw Error();
      const pic=new Image();
      pic.src=source;
      await pic.decode();
      if(!job.signal.aborted){
        setImage(pic);setZoom(1);setPosition({x:0,y:0});setMode("crop");
      }
    } catch {
      if(!job.signal.aborted){
        setError("Escolha uma foto JPG, PNG, WebP ou AVIF válida de até 25 MB.");
        setMode("error");
      }
    } finally {
      URL.revokeObjectURL(source);
      if(!job.signal.aborted)setBusy(false);
    }
  }

  const scale=image ? edge*zoom/Math.min(image.naturalWidth,image.naturalHeight) : 1;
  const width=(image?.naturalWidth||edge)*scale;
  const height=(image?.naturalHeight||edge)*scale;
  function move(x:number,y:number,w=width,h=height) {
    const bound=(v:number,length:number)=>Math.max((edge-length)/2,Math.min((length-edge)/2,v));
    setPosition({x:bound(x,w),y:bound(y,h)});
  }
  useLayoutEffect(()=>{
    const ctx=canvas.current?.getContext("2d");
    if(!ctx || !image)return;
    ctx.fillStyle="#e2f0e8";ctx.fillRect(0,0,edge,edge);
    ctx.imageSmoothingQuality="high";
    ctx.drawImage(image,(edge-width)/2+position.x,(edge-height)/2+position.y,width,height);
  },[image,width,height,position]);

  async function save(remove=false) {
    if(!saved || busy)return;
    controller.current?.abort();
    const job=controller.current=new AbortController();
    setBusy(true);setError("");
    try {
      const headers=new Headers({"x-dmp-photo-revision":saved.revision});
      let body:Blob|undefined;
      if(!remove){
        const crop=canvas.current;
        if(!crop)throw Error("Selecione uma foto.");
        body=await new Promise<Blob>((resolve,reject)=>crop.toBlob(
          file=>file?resolve(file):reject(Error("Não foi possível preparar a foto.")),"image/jpeg",0.9));
        headers.set("Content-Type","image/jpeg");
      }
      const response=await fetch(url,{method:remove?"DELETE":"PUT",headers,body,cache:"no-store",signal:job.signal});
      const next=await readResponse(response,studentId);
      if(!job.signal.aborted){
        setSaved(next);setMode(null);setImage(null);
      }
    } catch(e) {
      if(!job.signal.aborted)setError(e instanceof Error?e.message:"Não foi possível salvar a foto.");
    } finally {if(!job.signal.aborted)setBusy(false);}
  }

  const label=(saved?.photo?"Alterar foto de ":"Adicionar foto de ")+name;
  return <>
    <button type="button" data-student-photo="" className={styles.avatar} data-compact={!!compact}
      ref={trigger} aria-label={label} title={label} disabled={busy || (!saved && !error)}
      onClick={()=>{
        if(!saved){setMode("error");return;}
        setError("");
        if(saved.photo)setMode("manage");
        else chooser.current?.click();
      }}>
      {saved?.photo?<img alt="" src={saved.photo}/>:initials(name)}
      <span className={styles.camera} aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
          <path d="M3 7h4l2-3h6l2 3h4q1 0 1 2v9q0 2-2 2H4q-2 0-2-2V9q0-2 1-2z"/><circle cx="12" cy="13" r="4"/>
        </svg>
      </span>
    </button>
    <input ref={chooser} type="file" tabIndex={-1} data-photo-file="" style={{display:"none"}}
      accept="image/jpeg,image/png,image/webp,image/avif" onChange={e=>{
        const file=e.currentTarget.files?.[0];e.currentTarget.value="";
        if(file)void choose(file);
      }}/>
    {mode && createPortal(<dialog ref={dialog} data-photo-editor="" className={styles.editor} aria-label={"Foto de "+name}
      onCancel={e=>{e.preventDefault();close();}} onClick={e=>e.stopPropagation()}>
      <h2>{mode==="remove"?"Remover foto?":mode==="crop"?"Ajustar foto":"Foto do aluno"}</h2>
      <p>{name}</p>
      {mode==="manage" && saved?.photo && <img className={styles.preview} src={saved.photo} alt={"Foto de "+name}/>}
      {mode==="remove" && <p>As iniciais {initials(name)} voltarão ao perfil.</p>}
      {mode==="crop" && <>
        <canvas ref={canvas} width={edge} height={edge} data-photo-crop="" className={styles.crop}
          aria-label="Posição da foto. Arraste ou use as setas." tabIndex={0}
          onPointerDown={e=>{
            if(busy)return;
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current={id:e.pointerId,left:e.clientX,top:e.clientY,...position};
          }}
          onPointerMove={e=>{
            const start=drag.current;
            if(!start || e.pointerId!==start.id || busy)return;
            const factor=edge/e.currentTarget.getBoundingClientRect().width;
            move(start.x+(e.clientX-start.left)*factor,start.y+(e.clientY-start.top)*factor);
          }}
          onLostPointerCapture={()=>{drag.current=null;}}
          onKeyDown={e=>{
            if(busy || !["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.key))return;
            e.preventDefault();
            move(position.x+(e.key==="ArrowRight"?8:e.key==="ArrowLeft"?-8:0),
              position.y+(e.key==="ArrowDown"?8:e.key==="ArrowUp"?-8:0));
          }}/>
        <p>Arraste a foto para centralizar o rosto.</p>
        <label>Zoom<input type="range" min="1" max="4" step="0.01" disabled={busy} value={zoom} onChange={e=>{
          const next=Number(e.target.value),factor=next/zoom;
          setZoom(next);move(position.x*factor,position.y*factor,width*factor,height*factor);
        }}/></label>
      </>}
      {error && <p role="alert">{error}</p>}
      <div className={styles.buttons}>
        {(mode==="manage" || mode==="error") && saved &&
          <button type="button" disabled={busy} data-action="main" onClick={()=>chooser.current?.click()}>
            {saved.photo?"Trocar foto":"Escolher foto"}
          </button>}
        {mode==="error" && !saved && <button type="button" data-action="main" onClick={()=>{close();void load();}}>Tentar novamente</button>}
        {mode==="manage" && <button type="button" disabled={busy} data-action="remove" onClick={()=>setMode("remove")}>Remover foto</button>}
        <button type="button" disabled={busy} onClick={close}>Cancelar</button>
        {mode==="remove" && <button type="button" disabled={busy} data-action="remove" onClick={()=>void save(true)}>{busy?"Removendo…":"Confirmar remoção"}</button>}
        {mode==="crop" && <button type="button" disabled={busy} data-action="main" onClick={()=>void save()}>{busy?"Salvando…":"Salvar foto"}</button>}
      </div>
    </dialog>,document.body)}
  </>;
}
