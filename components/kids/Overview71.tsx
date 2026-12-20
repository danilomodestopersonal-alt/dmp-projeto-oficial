import type {ReactNode} from "react"
import type {KidsCategory,KidsClass,KidsLesson} from "@/types/kids"
import ui from "./Overview71.module.css"

const paint={WHITE:"#fff",PURPLE:"#9252be",RED:"#e1444c",ORANGE:"#f48516",GREEN:"#75b83b",YELLOW:"#e7c617"}
export function Ball71({level}:{level:KidsCategory}){
 const seam=level==="WHITE"?"#789992":"white"
 return <svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true">
   <circle cx="10" cy="10" r="9.2" fill={paint[level]} stroke={level==="WHITE"?seam:"none"}/>
   <path d="M1.7 12.5Q11 11.3 11.7 1 M7.6 19Q9 8.8 18.8 7.3" stroke={seam} strokeWidth="1.3" fill="none"/>
 </svg>
}
type Group=KidsClass & {enrolled:number;classCapacity:number;vacancies:number;rate:number}
type Props={
  active:number;inactive:number;classes:Group[];done:number;cancelled:number;scheduled:number;day:string
  levels:ReactNode;replacements:ReactNode;lessons:KidsLesson[]
  label:Record<KidsCategory,string>;days:string[]
  agenda:(status:"ALL"|"COMPLETED"|"CANCELLED")=>void;students:()=>void;groups:(free:boolean)=>void
  openClass:(id:string)=>void;openLesson:(id:string)=>void
  time:(l:KidsLesson)=>string;group:(l:KidsLesson)=>KidsClass|undefined
  roster:(l:KidsLesson)=>string[];fifth:(l:KidsLesson)=>boolean
  results:{id:string;name:string;classIds:string[]}[];query:string;search:(value:string)=>void;profile:(id:string)=>void
}
export function Overview71(p:Props){
 const groups=p.classes.slice().sort((a,b)=>(a.weekday||7)-(b.weekday||7)||a.startTime.localeCompare(b.startTime))
 const seats=groups.reduce((n,g)=>n+g.classCapacity,0),used=groups.reduce((n,g)=>n+g.enrolled,0)
 // Excesso em um horário não ocupa vaga em outro.
 const free=groups.reduce((n,g)=>n+g.vacancies,0)
 const go=(id:string)=>{p.search("");p.profile(id)}
 return <div className={ui.mobile} data-overview71="">
  <div className={ui.head}><h2>Painel do semestre</h2><button onClick={()=>p.agenda("ALL")}>Abrir agenda →</button></div>
  <div className={ui.lookup} onKeyDown={e=>{if(e.key==="Escape")p.search("")}}>
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" stroke="currentColor" strokeWidth="2" fill="none"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/></svg>
    <input type="search" id="kids-dashboard-search" aria-label="Buscar aluno" value={p.query} onChange={e=>p.search(e.target.value)}
      onKeyDown={e=>{if(e.key==="Enter"&&p.results.length===1)go(p.results[0].id)}} placeholder="Buscar aluno" autoComplete="off"/>
    {p.query.trim()&&<div>
      {p.results.length?p.results.map(s=><button key={s.id} onClick={()=>go(s.id)}>{s.name}<span>›</span></button>):<p role="status">Nenhum aluno encontrado.</p>}
    </div>}
  </div>
  <div>
   <div className={ui.band} aria-label="Resumo do semestre">
    <button onClick={p.students}><b>{p.active}</b>Alunos ativos<small>{p.inactive} {p.inactive===1?"inativo":"inativos"}</small></button>
    <button onClick={()=>p.groups(false)}><b>{groups.length}</b>Turmas ativas<small>{used}/{seats} inscrições</small></button>
    <button onClick={()=>p.groups(true)}><b>{free}</b>Vagas livres<small>{seats?Math.round(100*used/seats)+"% de ocupação":"Sem capacidade"}</small></button>
    <button onClick={()=>p.agenda("COMPLETED")}><strong>{p.done} {p.done===1?"realizada":"realizadas"}</strong><small>de {p.scheduled} previstas</small></button>
    <button onClick={()=>p.agenda("CANCELLED")}><strong>{p.cancelled} {p.cancelled===1?"cancelada":"canceladas"}</strong><small>Sem contar feriados</small></button>
   </div>
   {p.levels}
  </div>
  <section className={ui.box}>
    <div className={ui.head}><h2>{p.lessons.length===1?"Aula":"Aulas"} de hoje <small>{p.day.slice(5).split("-").reverse().join("/")}</small></h2>
    {p.lessons.length===1?<button onClick={()=>p.openLesson(p.lessons[0].id)}>Abrir aula →</button>:<button onClick={()=>p.agenda("ALL")}>Ver agenda →</button>}</div>
    {!p.lessons.length&&<p>Nenhuma aula Kids hoje.</p>}
    {p.lessons.map(l=>{
      const cat=l.replacementCategory||p.group(l)?.category
      const ids=Array.from(new Set(p.roster(l)))
      const absent=ids.filter(id=>l.attendance?.[id]==="ABSENT").length
      const present=ids.length-absent
      const kind=l.status==="HOLIDAY"?"Feriado":l.status==="CANCELLED"?"Cancelada":l.kind==="REPLACEMENT"?"Reposição":p.fifth(l)?"5ª aula do mês":"Regular"
      const summary=l.status==="COMPLETED"?present+(present===1?" presença":" presenças")+" · "+absent+(absent===1?" falta":" faltas"):l.status==="SCHEDULED"?ids.length+(ids.length===1?" aluno":" alunos"):""
      return <button key={l.id} className={ui.lesson} onClick={()=>p.openLesson(l.id)}>
        <strong>{p.time(l)}</strong><b>{cat?<><Ball71 level={cat}/>Bola {p.label[cat]}</>:p.group(l)?.name||"Aula"}</b>
        <strong>{kind}</strong><span>{summary}</span><strong>{summary?"Ver alunos":"Ver aula"} ›</strong>
      </button>
    })}
  </section>
  {p.replacements}
  <section className={ui.box}>
    <div className={ui.head}><h2>Vagas por turma</h2><button onClick={()=>p.groups(false)}>Ver turmas →</button></div>
    <div className={ui.list}>
     {groups.map(g=><button key={g.id} onClick={()=>p.openClass(g.id)} title={g.name+" · "+g.teacher+" · "+g.rate+"% de ocupação"}>
       <b>{p.days[g.weekday].slice(0,3)} · {g.startTime}</b>
       <span><Ball71 level={g.category}/>{p.label[g.category]}</span>
       <b>{g.enrolled}/{g.classCapacity}</b>
       <strong data-load={g.enrolled>g.classCapacity?"over":g.vacancies?"free":"full"}>{g.enrolled>g.classCapacity?(g.enrolled-g.classCapacity)+" acima do limite":g.vacancies?g.vacancies+(g.vacancies===1?" vaga":" vagas"):"Lotada"}</strong>
     </button>)}
     {!groups.length&&<p>Nenhuma turma ativa.</p>}
    </div>
  </section>
 </div>
}
