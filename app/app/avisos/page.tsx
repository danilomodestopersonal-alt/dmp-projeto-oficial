"use client";

import {useEffect,useState} from "react";
import {BackLink} from "@/components/navigation/PageNavigation";
import {widgetLink,widgetReturn} from "@/lib/widget/links";
import {studentKinds95, type StudentKind95} from "@/lib/notifications94/policy";
import type {StudentAlert95} from "@/lib/notifications94/students95";
import styles from "./page.module.css";

type Today = {day:string;items:StudentAlert95[];selected:StudentKind95[];assessmentDays:number};
type Filter = StudentKind95 | "all" | "summary";
const titles:Record<StudentKind95,string>={
  birthday:"Aniversariantes", renew:"Treinos a renovar", missingPlan:"Sem ficha",
  absences:"Faltas consecutivas", dueAssessment:"Avaliações próximas",
  lateAssessment:"Avaliações atrasadas", missingAssessment:"Sem avaliação"
};
const order:StudentKind95[]=["birthday","renew","missingPlan","absences","dueAssessment","lateAssessment","missingAssessment"];
function initialFilter():Filter {
  const kind=new URLSearchParams(location.search).get("tipo");
  return kind==="summary" || studentKinds95.includes(kind as StudentKind95) ? kind as Filter : "all";
}

export default function AlertsToday() {
  const [data,setData]=useState<Today|null>(null);
  const [failed,setFailed]=useState(false);
  const [filter,setFilter]=useState<Filter>("all");
  const [version,setVersion]=useState(0);
  useEffect(()=>{ setFilter(initialFilter()); },[]);
  useEffect(()=>{
    let alive=true;
    const controller=new AbortController();
    const timeout=window.setTimeout(()=>controller.abort(),20000);
    async function load(){
      setFailed(false);
      setData(null);
      try{
        const response=await fetch("/api/settings/notifications/today",{
          credentials:"same-origin",cache:"no-store",redirect:"error",signal:controller.signal
        });
        if(!alive)return;
        if(response.status===401){
          const login=new URL("/login",location.origin);
          login.searchParams.set("next",widgetReturn(location.pathname+location.search));
          location.replace(login);return;
        }
        if(!response.ok)throw Error();
        const result=await response.json();
        if(!Array.isArray(result.items)||!Array.isArray(result.selected))throw Error();
        if(alive)setData(result);
      }catch {if(alive)setFailed(true);}
      finally{window.clearTimeout(timeout);}
    }
    void load();
    const refresh=()=>{if(!document.hidden)setVersion(v=>v+1);else setData(null);};
    const restore=(e:PageTransitionEvent)=>{if(e.persisted)refresh();};
    document.addEventListener("visibilitychange",refresh);
    window.addEventListener("pageshow",restore);
    return ()=>{alive=false;controller.abort();window.clearTimeout(timeout);
      window.removeEventListener("pageshow",restore);document.removeEventListener("visibilitychange",refresh);};
  },[version]);
  const shown=(k:StudentKind95)=> filter==="all" || filter===k || (filter==="summary" && data?.selected.includes(k));
  const items=data?.items.filter(item=>shown(item.kind)) || [];
  const count=new Set(items.map(item=>item.id)).size;
  return <main className={styles.page}>
    <nav><BackLink href="/app?home=1" label="Voltar para o DMP">DMP</BackLink>
      <a href="/app?avisos=1">Configurar avisos</a></nav>
    <header>
      <div><p>ALUNOS E TREINOS{data && "  ·  "+data.day.split("-").reverse().join("/")}</p>
        <h1>Avisos de hoje</h1>
        {data && <span>{count} {count===1?"aluno":"alunos"} · {items.length} {items.length===1?"aviso":"avisos"}</span>}</div>
      <button type="button" onClick={()=>setVersion(v=>v+1)} disabled={!data&&!failed} aria-label="Atualizar avisos">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M20 10a8 8 0 1 0-1 6M20 4v6h-6"/></svg></button>
    </header>
    {failed?<div className={styles.empty} role="alert">Não foi possível consultar os alunos. <button type="button" onClick={()=>setVersion(v=>v+1)}>Tentar de novo</button></div>
      : !data?<p role="status">Conferindo os cadastros…</p>:<>
      <div className={styles.filter}>
        <label>Mostrar
          <select value={filter} onChange={e=>setFilter(e.target.value as Filter)}>
            <option value="all">Todos os tipos</option>
            <option value="summary">Meu resumo</option>
            {order.map(k=><option key={k} value={k}>{titles[k]}</option>)}
          </select>
        </label>
        <p>{filter==="summary"?"Só os tipos que você ativou neste aparelho.":"A lista usa os prazos salvos neste aparelho."}
          {" "}Toque no nome para abrir o cadastro.</p>
      </div>
      {!items.length && <p className={styles.empty} role="status">
        {filter==="summary" && !data.selected.length?"Escolha os avisos de alunos nas configurações ou veja todos os tipos.":"Nenhum aviso para este filtro hoje."}
        {filter!=="all" && <button type="button" onClick={()=>setFilter("all")}>Ver todos</button>}
      </p>}
      <div className={styles.grid}>
        {order.map(kind=>{
          const list=items.filter(i=>i.kind===kind);
          return list.length?<section key={kind}>
            <h2>{titles[kind]} <span>{list.length}</span></h2>
            {list.map(entry=><a key={entry.id} href={widgetLink("student",data.day,entry.id)}>
              <span className={styles.initials} aria-hidden="true">{entry.name.trim().split(/\s+/).slice(0,2).map(n=>n[0]).join("").toUpperCase()}</span>
              <span><strong>{entry.name}</strong><small>{entry.detail}</small></span>
              <span aria-hidden="true">›</span>
            </a>)}
          </section>:null;
        })}
      </div>
      <footer>Avaliações a cada {data.assessmentDays} dias · Somente alunos ativos de Personal</footer>
    </>}
  </main>;
}
