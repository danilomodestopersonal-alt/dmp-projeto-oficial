"use client";
import {useSyncExternalStore,type ReactNode} from "react";

const query="(min-width: 1000px)";
function listen(notify:()=>void){
  const media=window.matchMedia(query);
  media.addEventListener("change",notify);
  return ()=>media.removeEventListener("change",notify);
}
export function useWideWorkspace(){
  return useSyncExternalStore(listen,()=>window.matchMedia(query).matches,()=>false);
}
export function CompactActions({label,children}:{label:string;children:ReactNode}){
  const wide=useWideWorkspace();
  if(!wide)return <>{children}</>;
  return <details className="desk-actions" onKeyDown={ev=>{
    if(ev.key==="Escape"){ev.currentTarget.open=false;ev.currentTarget.querySelector("summary")?.focus();}
  }}><summary>{label}</summary><div>{children}</div></details>;
}
export function Bike(){
 return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="5" cy="16" r="4"/><circle cx="19" cy="16" r="4"/><path d="m5 16 4-8h7l-4 8H5m7 0L8 5M6 5h4m9 11L15 4h3"/></svg>
}
