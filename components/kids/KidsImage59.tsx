"use client";
import {useLayoutEffect,useRef,useState} from "react";
import styles from "./KidsImage59.module.css";
type Contact={label:string;phone?:string};
type Props={html:string;title:string;period:string;contacts:Contact[]};
function phone(value?:string){
 const v=(value||"").replace(/\D/g,"");
 if(/^55[1-9]\d{9,10}$/.test(v))return v;
 if(/^[1-9]\d{9,10}$/.test(v))return "55"+v;
 return "";
}
function download(blob:File){
 const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=blob.name;
 document.body.appendChild(a);a.click();a.remove();
 window.setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
export default function KidsImage59({html,title,period,contacts}:Props){
 const task=useRef<AbortController|null>(null);
 const [files,setFiles]=useState<File[]>([]), [index,select]=useState(0),[url,setUrl]=useState("");
 const [message,say]=useState(""),[busy,lock]=useState(false),[share,choose]=useState(false);
 const [recipient,pick]=useState(""),[copied,mark]=useState(false),[mobile,setMobile]=useState(false);
 const file=files[index];
 const destination=phone(contacts[Number(recipient)-1]?.phone);
 function close(){
  task.current?.abort();task.current=null;setFiles([]);select(0);setUrl("");say("");mark(false);pick("");lock(false);
 }
 useLayoutEffect(()=>()=>{task.current?.abort();task.current=null},[]);
 useLayoutEffect(()=>{
  if(!file)return;
  const value=URL.createObjectURL(file);setUrl(value);
  return ()=>URL.revokeObjectURL(value);
 },[file]);
 async function prepare(whatsapp:boolean){
  if(busy)return;
  close();lock(true);choose(whatsapp);
  const token=new AbortController();task.current=token;
  try{
   const engine=await import("@/lib/kids/png59");
   const images=await engine.pages59(html,token.signal);
   if(token.signal.aborted)return;
   setFiles(images);
   const handheld=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)||matchMedia("(pointer: coarse) and (max-width: 1024px)").matches;
   setMobile(handheld);
   if(whatsapp&&handheld){
    try{if(navigator.canShare?.({files:images})&&typeof navigator.share==="function"){await send(images);return}}catch{}
    say("Este aparelho não aceitou os arquivos. Baixe cada página e anexe no WhatsApp.");
   }else if(!whatsapp&&images.length===1)download(images[0]);
  }catch{if(!token.signal.aborted)say("Não foi possível gerar todas as páginas. Não cole uma imagem antiga. Tente novamente ou use Imprimir / PDF.")}
  finally{if(!token.signal.aborted)lock(false)}
 }
 async function send(images:File[]){
  const active=task.current; if(!active)return;
  lock(true);
  try{
   if(!navigator.canShare?.({files:images}))throw Error();
   await navigator.share({files:images});
   if(!active.signal.aborted)close();
  }catch(e){
   if(active.signal.aborted)return;
   if((e as Error).name==="AbortError"){close();return}
   say("Confira o responsável. Toque em Compartilhar imagens ou baixe as páginas e anexe no WhatsApp.");
  }finally{if(!active.signal.aborted)lock(false)}
 }
 async function copy(){
  const active=task.current;if(!active||!file)return;
  mark(false);lock(true);say("");
  try{
   await navigator.clipboard.write([new ClipboardItem({"image/png":file})]);
   if(!active.signal.aborted){mark(true);say("Página "+(index+1)+" copiada. Cole com Ctrl+V e confira o destinatário e a imagem antes de enviar.")}
  }catch{if(!active.signal.aborted)say("Cópia bloqueada. Não cole uma imagem antiga. Baixe esta página e anexe no WhatsApp.")}
  finally{if(!active.signal.aborted)lock(false)}
 }
 return <>
  <button type="button" disabled={busy} onClick={()=>void prepare(false)}>Baixar imagem</button>
  <button type="button" className={styles.whats} disabled={busy} onClick={()=>void prepare(true)}>Enviar pelo WhatsApp</button>
  {busy||message||file?<section className={styles.box} aria-live="polite">
    <div className={styles.head}><strong>{title}</strong><button type="button" disabled={busy&&!!file} onClick={close}>Fechar</button></div>
    <small>{period}</small>
    {busy?<p role="status">{file?"Aguardando confirmação…":"Preparando as imagens A4…"}</p>:null}
    {file?<div className={styles.wrap}>
     {url?<a href={url} download={file.name} aria-label="Baixar a página exibida"><img src={url} alt={"Prévia da página "+(index+1)}/></a>:null}
     <div>
      <strong>{files.length} {files.length===1?"página":"páginas"} · PNG</strong>
      {files.length>1?<div className={styles.line}><button disabled={busy||!index} onClick={()=>{select(index-1);say("");mark(false)}}>Anterior</button><span>{index+1} / {files.length}</span><button disabled={busy||index===files.length-1} onClick={()=>{select(index+1);say("");mark(false)}}>Próxima</button></div>:null}
      {share&&!mobile?<><label>Responsável <select disabled={busy} value={recipient} onChange={e=>{pick(e.target.value);mark(false);say("")}}>
       <option value="">Escolher no WhatsApp</option>{contacts.map((c,i)=><option key={i} value={i+1}>{c.label}{!phone(c.phone)?" · sem telefone":""}</option>)}</select></label>
       <p>{destination?"Confirme o contato antes de enviar.":"Escolha a conversa manualmente."} O WhatsApp abre sem anexo.</p>
       <div className={styles.line}><button disabled={busy} onClick={()=>void copy()}>Copiar imagem</button><a referrerPolicy="no-referrer" rel="noopener noreferrer" target="_blank" href={destination?"https://wa.me/"+destination:"https://web.whatsapp.com/"}>Abrir WhatsApp</a></div>
       {!copied&&!message?<p>Copie a página atual antes de colar. Confira cada imagem e o responsável.</p>:null}</>:null}
      {share&&mobile?<button disabled={busy} onClick={()=>void send(files)}>Compartilhar imagens</button>:null}
      {files.length>1?<p>Baixe as páginas em ordem, uma por vez.</p>:null}
      <button disabled={busy} onClick={()=>download(file)}>Baixar página {index+1}</button>
     </div>
    </div>:null}
    {message?<p role="status">{message}</p>:null}
  </section>:null}
 </>
}
