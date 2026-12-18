"use client";
import {MaintenanceDialog} from "./PersonalAgendaTools";
import type {MaintenanceCommand} from "@/lib/calendar/personal-maintenance";
import styles from "./CalendarRosterEditor.module.css";
import {useEffect,useRef,useState} from "react";
import {matches} from "../desktop/desk52";
import type {CalendarEvent,Student} from "@/types/models";
export default function CalendarRosterEditor({event,students,onClose,onSaved,onRosterConfirmed,onChangeTime,onDetails,wide=false}:{wide?:boolean;event:CalendarEvent;students:Student[];onClose:()=>void;onSaved:()=>void;onRosterConfirmed?:()=>void;onChangeTime?:()=>void;onDetails?:()=>void}){
 const [cancellation,setCancellation]=useState<MaintenanceCommand|null>(null);
 const initial=event.matchedStudentIds||[];const [selected,setSelected]=useState(initial),[search,setSearch]=useState(""),[scope,setScope]=useState<"single"|"following">("single"),[saving,setSaving]=useState(false),[error,setError]=useState("");const lock=useRef(false),operation=useRef("");
 const dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{
   if(!wide||cancellation)return;
   const el=dialog.current,previous=document.activeElement as HTMLElement|null;
   el?.showModal();
   return ()=>{el?.close();previous?.focus();};
 },[wide,cancellation]);
 const change=(ids:string[])=>{operation.current="";setSelected(ids);};
 async function save(){if(lock.current)return;if(!event.etag){setError("Atualize a agenda e reabra esta aula para conferir a versão atual.");return;}if(selected.length===0){setCancellation({kind:initial.length?"roster":"repair",id:event.id,etag:event.etag,expected:initial,scope});return;}const removed=students.filter(s=>initial.includes(s.id)&&!selected.includes(s.id));if(!confirm((scope==="single"?"Somente esta aula":"Esta e as próximas aulas")+". Remover: "+(removed.map(s=>s.name).join(", ")||"ninguém")+". Confirmar participantes?"))return;lock.current=true;setSaving(true);setError("");operation.current ||= crypto.randomUUID();try{const r=await fetch("/api/google/event-students",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:event.id,etag:event.etag,expected:initial,ids:selected,scope,operationId:operation.current})});const data=await r.json();if(!r.ok||data.confirmed!==true)throw Error(data.message||"Alteração não confirmada.");if(initial.length!==selected.length||initial.some(id=>!selected.includes(id)))onRosterConfirmed?.();onSaved();}catch(e){setError(e instanceof Error?e.message:"Sem conexão. Seleção preservada.");}finally{lock.current=false;setSaving(false);}}
 if(cancellation)return <MaintenanceDialog command={cancellation} onConfirmed={onRosterConfirmed?()=>{onRosterConfirmed();onSaved();}:undefined} onClose={()=>{setCancellation(null);onSaved();}} onChanged={()=>{}}/>;
 if(wide){
   const dirty=JSON.stringify([...selected].sort())!==JSON.stringify([...initial].sort());
   const when=(v:string,what:Intl.DateTimeFormatOptions)=>new Date(v).toLocaleString("pt-BR",{timeZone:"America/Sao_Paulo",...what});
   const hour=(v:string)=>when(v,{hour:"2-digit",minute:"2-digit"});
   const choices=students.filter(s=>(s.status==="ACTIVE"||initial.includes(s.id))&&!selected.includes(s.id)&&matches(s.name,search)).sort((a,b)=>a.name.localeCompare(b.name,"pt-BR"));
   const unknown=initial.some(id=>!students.some(s=>s.id===id));
   return <dialog ref={dialog} className="roster52" aria-labelledby="roster-title" onCancel={e=>{e.preventDefault();if(!saving)onClose()}}>
    <header><h2 id="roster-title">Editar aula</h2><button disabled={saving} onClick={onClose} aria-label="Fechar">×</button></header>
    <section><small>Personal · {when(event.start,{dateStyle:"full"})}</small>
    <div className="row52"><strong>{event.allDay?"Dia todo":hour(event.start)+" às "+hour(event.end)}</strong>
    {onChangeTime&&<button disabled={dirty||saving} onClick={onChangeTime}>Alterar horário</button>}
    {onDetails&&<button disabled={dirty||saving} onClick={onDetails}>Detalhes</button>}</div>
    {dirty&&<small>Salve ou cancele a seleção antes de alterar o horário.</small>}
    <h3>Alunos neste horário ({selected.length})</h3>
    {selected.map(id=><div className="choice52" key={id}><b>{students.find(s=>s.id===id)?.name||"Vínculo não identificado"}</b>
      <button disabled={saving||unknown} onClick={()=>change(selected.filter(x=>x!==id))}>Retirar</button></div>)}
    {unknown&&<p role="alert">Atualize a agenda para conferir os vínculos antes de editar.</p>}
    <label>Adicionar aluno<input type="search" disabled={saving} value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar aluno pelo nome"/></label>
    {choices.map(s=><div className="choice52" key={s.id}><b>{s.name}</b><button disabled={saving||unknown} onClick={()=>{change([...selected,s.id]);setSearch("")}}>Adicionar</button></div>)}
    {!choices.length&&<p>Nenhum outro aluno encontrado.</p>}</section>
    <footer>{error&&<p role="alert">{error}</p>}
    <select disabled={saving} aria-label="Aplicar a" value={scope} onChange={e=>{operation.current="";setScope(e.target.value as "single"|"following")}}>
     <option value="single">Somente esta aula</option>{event.recurringEventId&&<option value="following">Esta e as próximas aulas</option>}</select>
    <small>A lista só muda ao salvar. O histórico é preservado.</small>
    <div><button disabled={saving} onClick={onClose}>Cancelar</button><button className="primary" disabled={saving||unknown||!dirty} onClick={()=>void save()}>{saving?"Salvando…":"Salvar alterações"}</button></div></footer></dialog>;
 }
 return <div className={styles.backdrop}><section className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="roster-title"><div className={styles.head}><h2 id="roster-title">Alunos do horário</h2><button disabled={saving} onClick={onClose}>Fechar</button></div><p>{event.summary}</p>{onDetails?<button type="button" disabled={saving||JSON.stringify([...selected].sort())!==JSON.stringify([...initial].sort())} onClick={onDetails}>Detalhes da aula</button>:null}{onChangeTime?<div className={styles.actions}><button type="button" disabled={saving||JSON.stringify([...selected].sort())!==JSON.stringify([...initial].sort())} onClick={onChangeTime}>Alterar horário</button></div>:null}<p className={styles.muted}>Remover do horário não apaga presença, ausência, treino, crédito ou histórico.</p><input className={styles.search} disabled={saving} value={search} onChange={e=>setSearch(e.target.value)} placeholder="Adicionar aluno / buscar"/><div className={styles.picker}>{students.filter(s=>(s.status==="ACTIVE"||initial.includes(s.id))&&s.name.toLocaleLowerCase("pt-BR").includes(search.toLocaleLowerCase("pt-BR"))).sort((a,b)=>Number(selected.includes(b.id))-Number(selected.includes(a.id))||a.name.localeCompare(b.name,"pt-BR")).map(s=><button type="button" key={s.id} disabled={saving} aria-pressed={selected.includes(s.id)} className={styles.row} onClick={()=>change(selected.includes(s.id)?selected.filter(id=>id!==s.id):[...selected,s.id])}><strong>{s.name}</strong><span>{selected.includes(s.id)?"Remover do horário":"Adicionar ao horário"}</span></button>)}</div><div className={styles.scopes}><button disabled={saving} aria-pressed={scope==="single"} onClick={()=>{operation.current="";setScope("single");}}>Somente esta aula</button>{event.recurringEventId?<button disabled={saving} aria-pressed={scope==="following"} onClick={()=>{operation.current="";setScope("following");}}>Esta e as próximas aulas</button>:null}</div>{error?<p className={styles.error} role="alert">{error}</p>:null}<div className={styles.actions}><button disabled={saving} onClick={onClose}>Cancelar</button><button className={styles.primary} disabled={saving} onClick={()=>void save()}>{saving?"Conferindo e salvando…":"Salvar alunos"}</button></div></section></div>;
}
