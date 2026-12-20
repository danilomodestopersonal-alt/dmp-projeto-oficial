"use client"
import {useState,useMemo,useEffect} from "react"
import {Ball71} from "./Overview71"
import ui71 from "./Overview71.module.css"
import agenda from "./Agenda70.module.css"
import type {KidsClass,KidsData,KidsLesson,KidsCategory,KidsStudent} from "@/types/kids"
import type {FinanceData} from "@/types/financeiro"
import {kidsSemesterDay,semesterLabel} from "@/lib/kids/semesters"
import {PlanView68} from "./Term69"
import {Lessons69} from "./Lessons69"
export {PlanView68}
import {kidsLessonClass,kidsClassAt} from "@/lib/kids/class-history"
import {computeKidsStudentReplacementBalance,isKidsFifthMonthlyLesson} from "@/lib/kids/replacement-balance"
import {matches68,status68} from "@/lib/kids/directory68"
import {Timeline68} from "./Timeline68"
const colors={WHITE:"Branca",PURPLE:"Roxa",RED:"Vermelha",ORANGE:"Laranja",GREEN:"Verde",YELLOW:"Amarela"}
const levels=Object.keys(colors) as KidsCategory[]
const dayNames=["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"]
const money=(n?:number)=>n==null?"A definir":n.toLocaleString("pt-BR",{style:"currency",currency:"BRL"})
const date=(d:string)=>d.split("-").reverse().join("/")
const slot=(g:KidsClass)=>dayNames[g.weekday]+" · "+g.startTime
const dot=(l:KidsCategory)=><span><i style={{display:"inline-block",width:13,height:13,borderRadius:"50%",border:"1px solid #0002",marginRight:6,background:({WHITE:"#fff",PURPLE:"#904bc7",RED:"#d9364c",ORANGE:"#f68c19",GREEN:"#86c144",YELLOW:"#efcd28"})[l]}}/>{colors[l]}</span>
export function Design68(){return <style>{`
.d68{background:white;border:1px solid #d6e4de;border-radius:18px;padding:clamp(10px,2vw,24px);color:#173f34;margin:12px 0;min-width:0}
.d68 .bar68,.bar68{display:flex;flex-wrap:wrap;gap:9px;align-items:center;margin:12px 0}
.d68 h2,.d68 h3{color:#134d40;margin:10px 0}.d68 button,.d68 input,.d68 select,.bar68 button{border:1px solid #d6e2df;background:white;padding:10px 14px;border-radius:10px;color:#16473d;font:inherit;max-width:100%;min-width:0}
.d68 button,.bar68 button{cursor:pointer;font-weight:600}.d68 button:hover{background:#ebf8ee}.d68 button[aria-pressed=true],.bar68 button[aria-pressed=true]{background:#105b48;color:white}
.d68 .line68{width:100%;display:grid;grid-template-columns:1.6fr 1fr 1.5fr 1fr 16px;text-align:left;align-items:center;gap:10px;padding:15px 10px;border:0;border-radius:0;border-bottom:1px solid #dae7df}
.d68 .split68{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.d68 article,.d68 details{border:1px solid #dfe9e3;border-radius:14px;padding:14px;margin:8px 0}.d68 summary{cursor:pointer;font-weight:700}.d68 p{margin:10px 0}.d68 small{font-size:13px}.d68 .hero68{padding:21px;background:#124c3d;color:white;border-radius:14px}.hero68 h2{color:white}.d68 label{display:grid;gap:4px;font-size:14px}
@media(max-width:740px){.d68 .split68{grid-template-columns:1fr}.d68 .line68{grid-template-columns:1fr 1fr;font-size:14px}.d68 .line68>:last-child{display:none}.d68 .bar68 button{font-size:13px;padding:9px}}
`}</style>}
type Save=(d:KidsData,msg:string)=>Promise<boolean>
function registry(groups:KidsClass[]){
 const out=new Map<string,{s:KidsStudent;groups:KidsClass[]}>()
 for(const g of groups)for(const s of g.students){
  const item=out.get(s.id)||{s,groups:[] as KidsClass[]}
  if(s.active&&g.active){item.s=s;item.groups.push(g)}
  out.set(s.id,item)
 }
 return Array.from(out.values()).sort((a,b)=>a.s.name.localeCompare(b.s.name,"pt-BR"))
}
export function Levels68({data,open}:{data:KidsData;open:(l:string)=>void}){
 const kids=registry(data.classes.map(g=>kidsClassAt(g,kidsSemesterDay()))).filter(x=>x.groups.length)
 const counts=levels.map(l=>kids.filter(x=>x.groups[0].category===l).length)
 return <div className={ui71.categories} data-categories71="">
   <h3 title="Cada aluno conta uma vez, pela primeira turma ativa.">Alunos por bola</h3>
   <div>{levels.map((l,i)=>l!=="YELLOW"||counts[i]?
     <button key={l} onClick={()=>open(l)} data-level71={l} data-empty={!counts[i]}
       aria-label={"Bola "+colors[l]+", "+counts[i]+(counts[i]===1?" aluno":" alunos")}>
       <Ball71 level={l}/>{colors[l]}<strong>{counts[i]}</strong>
     </button>:null)}</div>
 </div>
}
export function Students68({data,initial,level,edit,save,report,finance}:{data:KidsData;initial:string;level:string;edit:(id:string)=>void;save:Save;report:(id:string)=>void;finance:FinanceData|null}){
 const [id,pick]=useState(initial),[tab,choose]=useState("Cadastro"),[query,find]=useState(""),[inactive,toggle]=useState(false),[course,courseSet]=useState(""),[l,set]=useState(level),[plan,next]=useState(false)
 const groups=useMemo(()=>data.classes.map(g=>kidsClassAt(g,kidsSemesterDay())),[data])
 const kids=useMemo(()=>registry(groups),[groups]),selected=kids.find(x=>x.s.id===id)
 const list=useMemo(()=>kids.filter(x=>!!x.groups.length!==inactive&&(!course||x.groups.some(g=>g.id===course))&&(!l||x.groups[0]?.category===l)&&matches68([x.s.name,...x.groups.map(g=>g.name+" "+colors[g.category])].join(" "),query)).map(x=>({...x,b:computeKidsStudentReplacementBalance(data,x.s.id)})),[data,kids,inactive,course,l,query])
 if(!selected)return <div className="d68"><div className="bar68"><h2>Alunos</h2><input placeholder="Buscar criança, turma ou nível" value={query} onChange={e=>find(e.target.value)}/>
 <select aria-label="Turma" value={course} onChange={e=>courseSet(e.target.value)}><option value="">Todas as turmas</option>{groups.filter(g=>g.active).map(g=><option key={g.id} value={g.id}>{g.name}</option>)}</select>
 <select aria-label="Categoria" value={l} onChange={e=>set(e.target.value)}><option value="">Todos os níveis</option>{levels.map(v=><option key={v} value={v}>{colors[v]}</option>)}</select>
 {[false,true].map(v=><button key={String(v)} aria-pressed={inactive===v} onClick={()=>{toggle(v);courseSet("");set("")}}>{v?"Inativos":"Ativos"} · {kids.filter(x=>!!x.groups.length!==v).length}</button>)}</div>
 <div className="line68"><b>Aluno</b><b>Nível</b><b>Dias e horários</b><b>Reposições</b></div>
 {list.map(({s,groups,b})=><button className="line68" key={s.id} onClick={()=>{pick(s.id);choose("Cadastro")}}><b>{s.name}</b><span>{Array.from(new Set(groups.map(g=>g.category))).map(k=><span key={k}>{dot(k)} </span>)}</span><span>{groups.map(slot).join(" / ")}</span><span>{status68(b.due-b.replaced)}</span><b>›</b></button>)}{!list.length&&<p>Nenhum aluno encontrado.</p>}</div>
 if(plan)return <PlanView68 data={data} save={save} focus={id} back={()=>next(false)}/>
 const {s,groups:linked}=selected
 const entries=(finance?.dsKids||[]).filter(x=>x.studentId===id&&!x.excludedFromTotals&&x.competence>=data.semesterStart.slice(0,7)&&x.competence<=data.semesterEnd.slice(0,7)).sort((a,b)=>b.competence.localeCompare(a.competence))
 const fields=(title:string,a:string[][])=><article><h3>{title}</h3>{a.map(([k,v])=><p key={k}><small>{k}</small><br/><strong>{v||"Não informado"}</strong></p>)}</article>
 return <div className="d68"><div className="bar68"><button onClick={()=>pick("")}>← Voltar aos alunos</button><select value="now" onChange={e=>next(e.target.value==="next")} aria-label="Período"><option value="now">{semesterLabel(data)} · Atual</option><option value="next">Próximo semestre · Preparação</option></select></div>
 <div className="hero68"><h2>{s.name}</h2>{linked.map(g=>colors[g.category]+" · "+slot(g)).join(" / ")||"Inativo"}<div className="bar68"><button onClick={()=>edit(id)}>Editar cadastro</button><button onClick={()=>report(id)}>Relatório</button></div></div>
 <div className="bar68">{["Cadastro","Financeiro","Aulas do semestre","Reposições"].map(x=><button key={x} aria-pressed={x===tab} onClick={()=>choose(x)}>{x}</button>)}</div>
 {tab==="Cadastro"?<div className="split68">{fields("Dados do aluno",[["Nome",s.name],["Nascimento",s.birthDate?date(s.birthDate):""],["Observações",s.notes||""]])}{fields("Responsáveis",[["Mãe",[s.motherName,s.motherPhone].filter(Boolean).join(" · ")],["Pai",[s.fatherName,s.fatherPhone].filter(Boolean).join(" · ")],["Financeiro",s.financialResponsible||""]])}</div>:
 tab==="Financeiro"?<><div className="split68">{fields("Turmas e mensalidade",[["Turmas",linked.map(g=>g.name+" · "+slot(g)).join(" / ")],["Valor mensal final",money(s.monthlyAmount)],["Vencimento",s.dueDay?String(s.dueDay):""]])}<article><h3>Valores do semestre</h3>{entries.length?entries.map(e=><p key={e.id}>{e.competence} · {money(e.amount)}</p>):"Sem lançamentos vinculados disponíveis."}</article></div><button onClick={()=>edit(id)}>Editar turmas e valor</button> <button onClick={()=>next(true)}>Preparar próximo semestre</button></>:
 tab==="Reposições"?<Timeline68 data={data} id={id}/>:<Lessons69 key={id} data={data} id={id}/>}</div>
}
function shift(day:string,n:number){return new Date(Date.parse(day+"T12:00Z")+n*86400000).toISOString().slice(0,10)}
const fullDay=["Domingo","Segunda-feira","Terça-feira","Quarta-feira","Quinta-feira","Sexta-feira","Sábado"]
const weekday=(v:string)=>new Date(v+"T12:00Z").getUTCDay()
const situation={COMPLETED:"Realizada",CANCELLED:"Cancelada",SCHEDULED:"Agendada",HOLIDAY:"Feriado",SYNC:"Aguardando sincronização"}
type AgendaStatus=keyof typeof situation
function mark(status:AgendaStatus,category?:KidsCategory,key?:string){
 return <span key={key} className={agenda.mark} data-status={status} data-ball={category||"NEUTRAL"} aria-hidden="true"/>
}
function agendaLesson(data:KidsData,l:KidsLesson){
 const g=kidsLessonClass(data,l)
 const time=l.replacementStartTime||g?.startTime||""
 const end=l.replacementEndTime||g?.endTime
 const category=l.replacementCategory||g?.category
 const ball=category?"Bola "+colors[category]:""
 const title=l.replacementName||g?.name||ball||"Reposição"
 const custom=ball&&title!==ball&&!title.startsWith(ball+" — ")&&title!=="Aula avulsa de reposição · "+ball?title:""
 const extra=l.kind==="REPLACEMENT"
 const fifth=!extra&&isKidsFifthMonthlyLesson(data,l)
 const added=l.replacementStudentIds||[]
 const regular=extra?[]:(g?.students||[]).filter(s=>s.active&&(!s.startDate||s.startDate<=l.date))
 const ids=new Set([...regular.map(s=>s.id),...added])
 const reason=l.cancelReason==="RAIN"?"Chuva":l.cancelReasonOther
 const kind=extra?"Aula de reposição":fifth?"5ª aula do mês":"Aula regular"
 const note=l.status==="CANCELLED"&&reason?reason:
   !extra&&added.length?kind+" com "+added.length+(added.length===1?" reposição":" reposições"):kind
 const names=data.classes.flatMap(c=>c.students.filter(s=>ids.has(s.id)).map(x=>x.name))
 return {l,time,category,ball,title,custom,note,students:ids.size,hasReplacement:extra||fifth||added.length>0,
   // Use Brasília time even when the browser is in another time zone.
   endsAt:end?Date.parse(l.date+"T"+end+"-03:00"):NaN,
   text:[title,ball,kind,reason,l.objective,l.plannedPlan,l.actualPlan,...names].join(" ")}
}
export function Agenda68({data,open,create,initial=""}:{data:KidsData;open:(id:string)=>void;create:()=>void;initial?:string}){
 const today=kidsSemesterDay(),[d,set]=useState(today),[mode,view]=useState(initial?"Semestre":"Semana")
 const [q,find]=useState(""),[state,filter]=useState(initial),[group,pick]=useState("")
 const [now,clock]=useState(()=>Date.now())
 const start=shift(d,-((weekday(d)+6)%7)),month=d.slice(0,7)+"-01"
 const slots=useMemo(()=>data.lessons.map(l=>agendaLesson(data,l))
   .sort((a,b)=>a.l.date.localeCompare(b.l.date)||a.time.localeCompare(b.time)),[data])
 // Passing the end time never writes attendance or assumes that a credit has been consumed.
 useEffect(()=>{
   const tick=()=>clock(Date.now())
   const timer=window.setInterval(tick,60000)
   document.addEventListener("visibilitychange",tick)
   return ()=>{window.clearInterval(timer);document.removeEventListener("visibilitychange",tick)}
 },[])
 const entries=slots.map(x=>{
   const status:AgendaStatus=x.l.status==="SCHEDULED"&&x.endsAt<=now?"SYNC":x.l.status
   return {...x,status}
 })
 const matches=entries.filter(x=>(!group||x.l.classId===group)&&(!state||situation[x.status]===state||
   (state==="Reposições"&&x.hasReplacement))&&(!q||matches68(x.text,q)))
 const byDate=new Map<string,typeof matches>()
 for(const x of matches){
   const list=byDate.get(x.l.date)
   if(list)list.push(x)
   else byDate.set(x.l.date,[x])
 }
 const visible=mode==="Semestre"?matches.slice().reverse():byDate.get(d)||[]
 const move=(n:number)=>{
   if(mode==="Semana")set(shift(d,7*n))
   else{const a=new Date(month+"T12:00Z");a.setUTCMonth(a.getUTCMonth()+n);set(a.toISOString().slice(0,10))}
 }
 const weekly=mode==="Semana"
 const days=Array.from({length:weekly?7:31},(_,i)=>shift(weekly?start:month,i)).filter(x=>weekly||x.slice(0,7)===month.slice(0,7))
 const period=days.flatMap(v=>byDate.get(v)||[])
 const count=(key:AgendaStatus)=>period.filter(x=>x.status===key).length
 const stat=(n:number,label:string)=><span><b>{n}</b> {label}{n===1?"":"s"}</span>
 const legend:AgendaStatus[]=["COMPLETED","CANCELLED","SCHEDULED"]
 if(count("HOLIDAY"))legend.push("HOLIDAY")
 if(count("SYNC"))legend.push("SYNC")
 const states=["Agendada","Realizada","Cancelada","Feriado","Reposições"]
 if(state===situation.SYNC||entries.some(x=>x.status==="SYNC"))states.push(situation.SYNC)
 return <div className={"d68 "+agenda.panel} data-agenda70="">
   <div className="bar68">
     <h2>Agenda Kids</h2>
     {["Semana","Mês","Semestre"].map(v=><button type="button" aria-pressed={mode===v} key={v} onClick={()=>view(v)}>{v}</button>)}
     <button type="button" onClick={()=>{set(today);view("Semana");filter("");find("");pick("")}}>Hoje</button>
     <button type="button" onClick={create}>＋ Reposição</button>
   </div>
   <div className={agenda.filters}>
     <input aria-label="Aluno, turma ou conteúdo" placeholder="Aluno, turma ou conteúdo" value={q} onChange={e=>find(e.target.value)}/>
     <select aria-label="Turma" value={group} onChange={e=>pick(e.target.value)}><option value="">Todas as turmas</option>{data.classes.map(g=><option key={g.id} value={g.id}>{g.name}</option>)}</select>
     <select aria-label="Situação" value={state} onChange={e=>filter(e.target.value)}><option value="">Todas</option>{states.map(t=><option key={t}>{t}</option>)}</select>
   </div>
   {mode!=="Semestre"&&<>
     <div className={agenda.period}>
       <div>
         <button type="button" aria-label="Anterior" onClick={()=>move(-1)}>‹</button>
         <b>{weekly?date(start)+" a "+date(shift(start,6)):new Date(month+"T12:00Z").toLocaleDateString("pt-BR",{month:"long",year:"numeric",timeZone:"America/Sao_Paulo"})}</b>
         <button type="button" aria-label="Próximo" onClick={()=>move(1)}>›</button>
       </div>
       <input type="date" aria-label="Data da agenda" value={d} onChange={e=>e.target.value&&set(e.target.value)}/>
     </div>
     {weekly&&<div className={agenda.totals} data-week70="">
       {stat(period.length-count("HOLIDAY"),"prevista")}
       {stat(count("COMPLETED"),"realizada")}
       {stat(count("CANCELLED"),"cancelada")}
     </div>}
     <div className={"cal68 "+agenda.calendar} role="group" aria-label={weekly?"Aulas da semana":"Aulas do mês"} data-weekly={weekly}>
       {!weekly&&["Seg","Ter","Qua","Qui","Sex","Sáb","Dom"].map(x=><b key={x}>{x}</b>)}
       {days.map((v,i)=>{
         const items=byDate.get(v)||[]
         const summary=items.map(x=>[x.time,x.ball||x.title,situation[x.status]].join(" ")).join(". ")
         return <button type="button" key={v} data-day={v} style={{gridColumn:i?undefined:(weekday(v)+6)%7+1}}
           aria-label={[fullDay[weekday(v)],date(v),summary||"Sem aulas"].join(". ")}
           aria-pressed={v===d} aria-current={v===today?"date":undefined} onClick={()=>set(v)}>
           {weekly&&<span>{dayNames[weekday(v)]}</span>}<b>{v.slice(-2)}</b>
           <span className={agenda.dots}>{items.map(x=>mark(x.status,x.category,x.l.id))}</span>
         </button>
       })}
     </div>
     <div className={agenda.legend} data-legend70="">{legend.map(k=><span key={k}>{mark(k)}{situation[k]}</span>)}</div>
   </>}
   <div className={agenda.entries}>
     <h3 aria-live="polite">{mode==="Semestre"?semesterLabel(data):fullDay[weekday(d)]+", "+date(d)}<small>{visible.length} {visible.length===1?"aula":"aulas"}</small></h3>
     {visible.map(x=><button type="button" key={x.l.id} data-lesson70={x.l.id} onClick={()=>open(x.l.id)}>
       <b>{mode==="Semestre"&&<span>{date(x.l.date)} </span>}{x.time}</b>
       <span className={agenda.label}>{mark(x.status,x.category)}<span>{x.ball||x.title}
         {x.custom&&<small>{x.custom}</small>}
       </span></span>
       <span className={agenda.note}>{x.note} · {x.students} {x.students===1?"aluno":"alunos"}</span>
       <span className={agenda.badge} data-state={x.status}>{situation[x.status]}</span>
       <span aria-hidden="true">›</span>
     </button>)}
     {!visible.length&&<p>Nenhuma aula neste período com os filtros selecionados.</p>}
   </div>
 </div>
}
