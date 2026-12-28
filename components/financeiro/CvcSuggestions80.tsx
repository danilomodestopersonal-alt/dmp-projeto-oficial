"use client";

import {useEffect,useRef,useState} from "react";
import {cvcHidden80,type CvcPreference80} from "../../lib/mercado-pago/cvc80";

const url="/api/finance/cvc-suggestions";
const previousKey="dmp.hideCvcAug68";
type State={id:string;hiddenId:string;phase:"loading"|"ready"|"saving"|"offline";message:string};
const initial:State={id:"",hiddenId:"",phase:"loading",message:""};

async function request80(change?:CvcPreference80) {
  const response=await fetch(url,{
    cache:"no-store",
    signal:AbortSignal.timeout(15000),
    ...(change ? {method:"POST",body:JSON.stringify(change),headers:{"Content-Type":"application/json","x-dmp-action":"cvc-suggestions"}} : {})
  });
  if(!response.ok) throw Error();
  const result=await response.json();
  if(!result.ok || (result.preference!==null &&
    (typeof result.preference?.expenseId!=="string" || typeof result.preference?.hidden!=="boolean"))) throw Error();
  return result.preference as CvcPreference80|null;
}

export function useCvc80(id:string) {
  const [snapshot,setSnapshot]=useState(initial);
  const update=useRef<(change?:CvcPreference80)=>void>(()=>{});
  useEffect(()=>{
    if(!id) return;
    let active=true,writing=false,revision=0;
    let previous="";
    try { previous=localStorage.getItem(previousKey)||""; } catch {}
    setSnapshot({...initial,id,hiddenId:cvcHidden80(id,null,previous)});
    const refresh=async (change?:CvcPreference80)=>{
      if(writing || !active) return;
      const ticket=++revision;
      if(change) {
        writing=true;
        setSnapshot(s=>({...s,phase:"saving",message:"Salvando preferência…"}));
      }
      try {
        const saved=await request80(change);
        if(!active || ticket!==revision) return;
        if(change && (saved?.expenseId!==id || saved.hidden!==change.hidden)) throw Error();
        const hiddenId=cvcHidden80(id,saved,previous);
        // Only cache a confirmed choice. On a fresh connection the server wins,
        // including an explicit restoration made on another device.
        if(saved && previous!==hiddenId) {
          previous=hiddenId;
          try {
            if(hiddenId) localStorage.setItem(previousKey,hiddenId);
            else localStorage.removeItem(previousKey);
          } catch {}
        }
        const message=change ? (hiddenId
          ? "Fatura de agosto oculta nas sugestões do Mercado Pago. Saldo preservado."
          : "Fatura de agosto liberada nas sugestões do Mercado Pago.") : "";
        setSnapshot({id,hiddenId,phase:"ready",message});
      } catch {
        if(!active || ticket!==revision) return;
        setSnapshot(s=>({...s,phase:"offline",message:change
          ? "Não foi possível confirmar a alteração. Confira a conexão e tente novamente."
          : "Sem conexão com a preferência de sugestões do Mercado Pago."}));
      } finally {
        if(change) writing=false;
      }
    };
    const read=()=>{if(!document.hidden) void refresh();};
    update.current=refresh;
    void refresh();
    window.addEventListener("focus",read);
    window.addEventListener("online",read);
    document.addEventListener("visibilitychange",read);
    const timer=window.setInterval(read,30000);
    return ()=>{
      active=false;
      window.clearInterval(timer);
      window.removeEventListener("focus",read);
      window.removeEventListener("online",read);
      document.removeEventListener("visibilitychange",read);
    };
  },[id]);
  const state=id===snapshot.id ? snapshot : initial;
  return {...state,id,toggle:()=>{
    if(state.phase==="offline") update.current();
    else if(state.phase==="ready") update.current({expenseId:id,hidden:!state.hiddenId});
  }};
}

export function CvcAction80({control:c}:{control:ReturnType<typeof useCvc80>}) {
  return <button type="button" data-cvc-toggle disabled={c.phase==="loading" || c.phase==="saving"} onClick={c.toggle}
    style={{whiteSpace:"normal",lineHeight:1.35}}>
    {c.phase==="offline" ? "Tentar sincronizar novamente" : c.phase==="loading" ? "Consultando sugestões…"
      : c.phase==="saving" ? "Salvando…" : c.hiddenId ? "Mostrar novamente" : "Ocultar nas sugestões do Mercado Pago"}
  </button>;
}
