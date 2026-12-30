"use client";

import {useEffect, useRef, useState} from "react";
import {annualCaption} from "@/lib/retrospective/whatsapp";

type Saved = {caption:string|null; revision:string};
type Action = "GET" | "PUT" | "DELETE";
const endpoint="/api/settings/annual-caption";

export function useAnnualCaption(){
  const [saved,setSaved]=useState<Saved|null>(null);
  const [text,setText]=useState("");
  const [busy,setBusy]=useState<Action|null>("GET");
  const [problem,setProblem]=useState("");
  const [notice,setNotice]=useState("");
  const [conflict,setConflict]=useState(false);
  const [individual,setIndividual]=useState(false);
  const pending=useRef<AbortController|null>(null);
  const changed=text!==(saved?.caption??annualCaption);

  async function request(method:Action,current?:Saved,draft?:string) {
    if(pending.current)return;
    const job=new AbortController();
    pending.current=job;
    const timer=window.setTimeout(()=>job.abort(),12000);
    setBusy(method);
    setNotice("");
    setProblem("");
    try {
      const headers:Record<string,string>={};
      if(current)headers["x-dmp-caption-revision"]=current.revision;
      if(method==="PUT")headers["Content-Type"]="application/json";
      const response=await fetch(endpoint,{
        method,headers,cache:"no-store",mode:"same-origin",signal:job.signal,
        body:method==="PUT"?JSON.stringify({caption:draft}):undefined
      });
      if(pending.current!==job)return;
      if(response.status===409){
        setConflict(true);
        setProblem("O padrão mudou em outro dispositivo. Seu texto foi mantido.");
        return;
      }
      if(response.status===401){
        setProblem("Entre novamente no DMP para acessar o padrão.");
        return;
      }
      const data=response.ok?await response.json():null;
      if(pending.current!==job)return;
      if(data?.ok!==true || typeof data.revision!=="string" || !data.revision ||
          (data.caption!==null && (typeof data.caption!=="string" || !data.caption.trim() || data.caption.length>1000)) ||
          (method==="DELETE" && data.caption!==null) || (method==="PUT" && data.caption!==draft)) {
        throw new Error("caption");
      }
      setSaved({caption:data.caption,revision:data.revision});
      setText(data.caption??annualCaption);
      setIndividual(false);
      setConflict(false);
      if(method==="PUT")setNotice("Padrão salvo para todos os alunos.");
      if(method==="DELETE")setNotice("Mensagem original restaurada para todos os alunos.");
    } catch {
      if(pending.current===job)setProblem(method==="GET"?"Não foi possível carregar o padrão.":
        "Não foi possível confirmar a alteração. Seu texto foi mantido.");
    } finally {
      window.clearTimeout(timer);
      if(pending.current===job){pending.current=null;setBusy(null);}
    }
  }

  useEffect(()=>{
    void request("GET");
    return ()=>{pending.current?.abort();pending.current=null;};
  },[]);

  function edit(value:string){
    if(busy)return;
    setText(value);
    setNotice("");
    if(!conflict)setProblem("");
  }
  function reload(){
    if(changed && (saved||individual) &&
      !window.confirm("Descartar a edição deste envio e carregar o padrão atual?"))return;
    void request("GET");
  }
  function save(){
    if(!saved || busy || conflict || !text.trim() || !changed)return;
    if(window.confirm("Usar esta mensagem para todos os alunos, no computador e no celular? Confira se o texto não contém dados de um aluno."))
      void request("PUT",saved,text.trim());
  }
  function restore(){
    if(!saved || busy || conflict)return;
    if(saved.caption===null){edit(annualCaption);return;}
    if(window.confirm("Restaurar a mensagem original do DMP para todos os alunos? Isso também substituirá o texto deste envio."))
      void request("DELETE",saved);
  }
  function useOnce(){
    if(saved || busy || individual)return;
    setIndividual(true);
    setText(annualCaption);
    setProblem("");
  }
  const blocked=!!busy || (!saved && !individual);
  const canWrite=!!saved && !busy && !conflict;
  return {
    text,edit,reload,save,restore,useOnce,blocked,individual,problem,
    canSave:canWrite && changed && !!text.trim(),
    canRestore:canWrite && (saved?.caption!==null || changed),
    retry:!saved || conflict,
    hint:busy==="GET"?"Carregando mensagem…":busy?"Salvando…":problem||notice||
      (individual?"Somente neste envio. Padrão indisponível.":changed?"Edição só para este envio.":"")
  };
}
