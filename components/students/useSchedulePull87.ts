import {useEffect,useRef,useState} from "react";
import type {Student} from "@/types/models";

// Reconcile only after the first confirmed timetable. Calendar refreshes
// include the refresh triggered by changing the time inside the DMP.
export function useSchedulePull87(enabled:boolean,refresh:string,
  getBase:()=>Student[]|null,accept:(next:Student[],broadcast:boolean)=>void){
  const [notice,setNotice]=useState("");
  const last=useRef(0),busy=useRef(false),queued=useRef(false);
  const hooks=useRef({getBase,accept});
  hooks.current={getBase,accept};
  const handler=useRef<(()=>void)|null>(null);
  useEffect(()=>{
    if(!enabled){setNotice("");return;}
    let active=true;
    let continuation:ReturnType<typeof setTimeout>|undefined;
    const check=async(force=false,agenda89=false)=>{
      if(!active||document.visibilityState!=="visible"||!navigator.onLine)return;
      if(busy.current){queued.current=true;return;}
      if(!force&&Date.now()-last.current<10000)return;
      const base=hooks.current.getBase();
      if(!base||document.querySelector("[data-editor86]"))return;
      clearTimeout(continuation);
      busy.current=true;
      last.current=Date.now();
      try{
        const res=await fetch("/api/students/schedule",{cache:"no-store",method:"POST",
          headers:{"Content-Type":"application/json"},body:JSON.stringify({action:agenda89?"agenda89":"pull"}),signal:AbortSignal.timeout(60000)});
        const result=await res.json();
        if(!active)return;
        if(hooks.current.getBase()!==base){queued.current=true;return;}
        if(res.status===409||result.pending)return;
        if(!res.ok||!result.ok)throw Error();
        if(result.continue89)continuation=setTimeout(()=>void check(true,true),2000);
        let next=result.data;
        // Another computer or phone can have accepted the same change first.
        if(!next&&Array.isArray(result.timetable)&&result.timetable.some(([id,schedule]:[string,string])=>
          base.find(s=>s.id===id)?.trainingSchedule!==schedule)){
          const response=await fetch("/api/data",{cache:"no-store"});
          if(!response.ok)throw Error();
          next=(await response.json()).data;
        }
        if(!active)return;
        if(hooks.current.getBase()!==base){queued.current=true;return;}
        if(Array.isArray(next))hooks.current.accept(next,!!result.count);
        setNotice(result.warning||(result.count?"Horários atualizados pelo Google Agenda.":""));
      }catch{
        if(active)setNotice("Não foi possível conferir os horários fixos. Atualize a agenda para tentar de novo.");
      }finally{
        busy.current=false;
        if(queued.current&&active){queued.current=false;void check(true);}
      }
    };
    const resume=()=>void check();
    const again=()=>void check(true);
    handler.current=again;
    const interval=window.setInterval(resume,300000);
    window.addEventListener("focus",resume);
    window.addEventListener("online",again);
    document.addEventListener("visibilitychange",resume);
    return()=>{
      active=false;clearTimeout(continuation);handler.current=null;window.clearInterval(interval);
      window.removeEventListener("focus",resume);
      window.removeEventListener("online",again);
      document.removeEventListener("visibilitychange",resume);
    };
  },[enabled]);
  useEffect(()=>{
    if(!enabled)return;
    const timer=window.setTimeout(()=>handler.current?.(),250);
    return ()=>window.clearTimeout(timer);
  },[enabled,refresh]);
  return notice;
}
