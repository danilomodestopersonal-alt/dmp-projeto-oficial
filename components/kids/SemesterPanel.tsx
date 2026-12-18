"use client";
import { useState } from "react";
import type { KidsData } from "@/types/kids";
import { kidsInRecess, kidsSemesterDay, semesterLabel } from "@/lib/kids/semesters";
import { KIDS_LAST_BREAK_DAY, KIDS_RETURN } from "@/lib/kids/calendar";
import { kidsLessonClass } from "@/lib/kids/class-history";
import { kidsStudentHistory } from "@/lib/kids/student-history";
import { computeKidsStudentReplacementBalance } from "@/lib/kids/replacement-balance";
import styles from "./SemesterPanel.module.css";

const format=(date:string)=>date.split("-").reverse().join("/");
const search=(text:string)=>text.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("pt-BR").trim();

export function SemesterPanel({data,selected,onChange,disabled}:{
  data:KidsData;selected?:KidsData;onChange:(start:string)=>void;disabled:boolean;
}){
  const historical=Boolean(selected);
  const periods=[data,...(data.archivedSemesters||[])];
  const current=selected||data;
  const recess=kidsInRecess(kidsSemesterDay());
  if(current.semesterEnd!==KIDS_LAST_BREAK_DAY&&current.semesterStart!==KIDS_RETURN&&!data.archivedSemesters?.length)return null;
  return <section className={styles.bar} aria-label="Consulta de semestres">
    {periods.length>1?<label>Semestre
      <select value={current.semesterStart} disabled={disabled} onChange={event=>onChange(event.target.value)}>
        {periods.map(period=><option key={period.semesterStart} value={period.semesterStart}>
          {semesterLabel(period)}{period===data?" · Atual":""}
        </option>)}
      </select>
    </label>:<strong>{semesterLabel(data)}</strong>}
    {historical?<><span>Somente consulta · {format(current.semesterStart)} a {format(current.semesterEnd)}, incluindo as reposições do recesso.</span>
      <button type="button" onClick={()=>onChange(data.semesterStart)}>Voltar ao semestre atual</button></>:
      current.semesterEnd===KIDS_LAST_BREAK_DAY?<span>
        {recess?"Recesso até 31/01. ":"Aulas regulares até 19/12. "}
        Reposições até 31/01 contam para 2026. {recess?"Você já pode ajustar as turmas para o retorno em 01/02.":"Retorno em 01/02."}
      </span>:<span>Grade prevista até {format(current.semesterEnd)}. Consulte o saldo anterior pelo seletor.</span>}
  </section>;
}

export function ArchivedClasses({data,openReport}:{data:KidsData;openReport:(kind:"student"|"class",id:string)=>void}){
  const [query,setQuery]=useState("");
  const term=search(query);
  const idNames=new Map(data.classes.flatMap(g=>[...g.students,...(g.history||[]).flatMap(h=>h.value.students)].map(s=>[s.id,s.name] as const)));
  for(const entry of data.externalReplacements||[])if(!idNames.has(entry.studentId))idNames.set(entry.studentId,entry.studentName);
  const students=[...idNames].filter(([,name])=>search(name).includes(term)).sort((a,b)=>a[1].localeCompare(b[1],"pt-BR"));
  const groups=data.classes.filter(g=>search(g.name).includes(term)||g.students.some(s=>search(s.name).includes(term)));
  return <section className={styles.archive}>
    <h2>Histórico de turmas e alunos</h2>
    <input type="search" aria-label="Pesquisar turma ou aluno" placeholder="Pesquisar turma ou aluno" value={query} onChange={e=>setQuery(e.target.value)}/>
    <div className={styles.columns}>
      <div><h3>Turmas · {groups.length}</h3>
        {groups.map(group=><details key={group.id}>
          <summary>{group.name} · {group.startTime}</summary>
          <p>{group.students.filter(s=>s.active).map(s=>s.name).join(" · ")||"Sem alunos ativos no encerramento"}</p>
          <button type="button" onClick={()=>openReport("class",group.id)}>Relatório da turma</button>
          {data.lessons.filter(l=>l.classId===group.id).sort((a,b)=>b.date.localeCompare(a.date)).map(l=>{
            const snapshot=kidsLessonClass(data,l);
            const ids=new Set([...(l.kind==="REPLACEMENT"?[]:snapshot?.students.filter(s=>s.active&&(!s.startDate||s.startDate<=l.date)).map(s=>s.id)||[]),...(l.replacementStudentIds||[]),...Object.keys(l.attendance||{})]);
            return <div key={l.id} className={styles.record}>
              <b>{format(l.date)} · {l.replacementName||snapshot?.name} · {({SCHEDULED:"Agendada",COMPLETED:"Realizada",CANCELLED:"Cancelada",HOLIDAY:"Feriado"})[l.status]}</b>
              <p>{[...ids].map(id=>(snapshot?.students.find(s=>s.id===id)?.name||idNames.get(id)||"Aluno")+" ("+(l.attendance[id]==="ABSENT"?"ausente":l.attendance[id]==="PRESENT"?"presente":"sem marcação")+")").join(" · ")}</p>
            </div>;
          })}
        </details>)}
      </div>
      <div><h3>Alunos · {students.length}</h3>
        {students.map(([id,name])=><StudentRecord key={id} id={id} name={name} data={data} onReport={()=>openReport("student",id)}/>)}
      </div>
    </div>
  </section>;
}

function StudentRecord({id,name,data,onReport}:{id:string;name:string;data:KidsData;onReport:()=>void}){
  const [open,setOpen]=useState(false);
  const history=open?kidsStudentHistory(data,id):null;
  const balance=open?computeKidsStudentReplacementBalance(data,id,data.semesterEnd):null;
  return <details onToggle={event=>setOpen(event.currentTarget.open)}>
    <summary>{name}</summary>
    {history&&balance?<><p>{history.metrics.present} presenças · {history.metrics.absent} faltas · {history.metrics.replaced} reposições realizadas · {history.metrics.pending} pendentes · Saldo {balance.balance}</p>
      <button type="button" onClick={onReport}>Relatório individual</button>
      {history.rows.map(row=><div className={styles.record} key={row.id}><b>{format(row.date)} · {row.title}</b><p>{row.detail}</p></div>)}
    </>:null}
  </details>;
}
