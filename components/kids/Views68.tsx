"use client"
import {useState,useMemo} from "react"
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
.d68 .split68{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.d68 article,.d68 details{border:1px solid #dfe9e3;border-radius:14px;padding:14px;margin:8px 0}.d68 summary{cursor:pointer;font-weight:700}.d68 p{margin:10px 0}.d68 small{font-size:13px}.d68 .hero68{padding:21px;background:#124c3d;color:white;border-radius:14px}.hero68 h2{color:white}.d68 label{display:grid;gap:4px;font-size:14px}.d68 .cal68{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));text-align:center;gap:4px}.d68 .cal68 button{padding:7px 0;font-size:14px}.d68 .cal68 small{display:block;font-size:11px}.d68 .warn68{color:#9d5202;background:#fff3d7;padding:4px;border-radius:6px}
@media(max-width:740px){.d68 .split68{grid-template-columns:1fr}.d68 .line68{grid-template-columns:1fr 1fr;font-size:14px}.d68 .line68>:last-child{display:none}.d68 .cal68 button{font-size:12px}.d68 .bar68 button{font-size:13px;padding:9px}}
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
 return <div className="d68"><h3>Alunos por categoria · {kids.length} ativos</h3><div className="bar68">{levels.map((l,i)=>l!=="YELLOW"||counts[i]?<button style={{flex:1}} key={l} onClick={()=>open(l)}>{dot(l)}<br/><strong style={{fontSize:22}}>{counts[i]}</strong></button>:null)}</div>{kids.some(x=>new Set(x.groups.map(g=>g.category)).size>1)&&<small>Para alunos em mais de um nível, o total considera a primeira turma ativa.</small>}</div>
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
export function Agenda68({data,open,create,initial=""}:{data:KidsData;open:(id:string)=>void;create:()=>void;initial?:string}){
 const today=kidsSemesterDay(),[d,set]=useState(today),[mode,view]=useState(initial?"Semestre":"Semana"),[q,find]=useState(""),[state,filter]=useState(initial),[group,pick]=useState("")
 const start=shift(d,-((new Date(d+"T12:00Z").getUTCDay()+6)%7)),month=d.slice(0,7)+"-01"
 const slots=useMemo(()=>data.lessons.map(l=>{
 const g=kidsLessonClass(data,l),time=l.replacementStartTime||g?.startTime||"",end=l.replacementEndTime||g?.endTime||"23:59"
 const title=l.replacementName||g?.name||"Reposição"
 const kind=l.kind==="REPLACEMENT"?"Reposição":isKidsFifthMonthlyLesson(data,l)?"5ª aula do mês":"Regular"
 const ids=l.kind==="REPLACEMENT"?l.replacementStudentIds||[]:Array.from(new Set([...(g?.students||[]).filter(s=>s.active&&(!s.startDate||s.startDate<=l.date)).map(x=>x.id),...l.replacementStudentIds||[]]))
 const status=l.status==="COMPLETED"?"Realizada":l.status==="CANCELLED"?"Cancelada":l.status==="HOLIDAY"?"Feriado":Date.parse(l.date+"T"+end+"-03:00")<Date.now()?"Chamada pendente":"Agendada"
 return {l,title,time,status,kind,ids,text:[title,l.objective,l.plannedPlan,l.actualPlan,...data.classes.flatMap(c=>c.students.filter(s=>ids.includes(s.id)).map(x=>x.name))].join(" ")}
 }).sort((a,b)=>a.l.date.localeCompare(b.l.date)||a.time.localeCompare(b.time)),[data,today,mode])
 const week=slots.filter(x=>x.l.date>=start&&x.l.date<=shift(start,6)&&(!group||x.l.classId===group))
 const visible=slots.filter(x=>(mode==="Semestre"||x.l.date===d)&&(!group||x.l.classId===group)&&(!state||x.status===state||state==="Reposições"&&x.kind!=="Regular")&&matches68(x.text,q))
 if(mode==="Semestre")visible.reverse()
 const move=(n:number)=>{if(mode==="Semana")set(shift(d,7*n));else{const a=new Date(month+"T12:00Z");a.setUTCMonth(a.getUTCMonth()+n);set(a.toISOString().slice(0,10))}}
 const days=Array.from({length:mode==="Semana"?7:31},(_,i)=>shift(mode==="Semana"?start:month,i)).filter(x=>mode==="Semana"||x.slice(0,7)===month.slice(0,7))
 return <div className="d68"><div className="bar68"><h2>Agenda Kids</h2>{["Semana","Mês","Semestre"].map(v=><button aria-pressed={mode===v} key={v} onClick={()=>view(v)}>{v}</button>)}<button onClick={()=>{set(today);view("Semana");filter("");find("");pick("")}}>Hoje</button><button onClick={create}>＋ Reposição</button></div>
 <div className="bar68"><input placeholder="Aluno, turma ou conteúdo" value={q} onChange={e=>find(e.target.value)}/><select aria-label="Turma" value={group} onChange={e=>pick(e.target.value)}><option value="">Todas as turmas</option>{data.classes.map(g=><option key={g.id} value={g.id}>{g.name}</option>)}</select>
 <select aria-label="Situação" value={state} onChange={e=>filter(e.target.value)}><option value="">Todas</option>{["Agendada","Realizada","Cancelada","Feriado","Reposições","Chamada pendente"].map(t=><option key={t}>{t}</option>)}</select></div>
 {mode!=="Semestre"&&<><div className="bar68"><button aria-label="Anterior" onClick={()=>move(-1)}>‹</button><b>{mode==="Semana"?date(start)+" a "+date(shift(start,6)):new Date(month+"T12:00Z").toLocaleDateString("pt-BR",{month:"long",year:"numeric"})}</b><button aria-label="Próximo" onClick={()=>move(1)}>›</button><input type="date" value={d} onChange={e=>e.target.value&&set(e.target.value)}/></div>
 {mode==="Semana"&&<p>{week.filter(x=>x.status!=="Feriado").length} previstas · {week.filter(x=>x.status==="Realizada").length} realizadas · {week.filter(x=>x.status==="Cancelada").length} canceladas · {week.filter(x=>x.status==="Chamada pendente").length} chamadas pendentes</p>}
 <div className="cal68">{["Seg","Ter","Qua","Qui","Sex","Sáb","Dom"].map(x=><b key={x}>{x}</b>)}{days.map((v,i)=><button key={v} style={{gridColumn:i?undefined:(new Date(v+"T12:00Z").getUTCDay()+6)%7+1}} aria-pressed={v===d} onClick={()=>set(v)}>{v.slice(-2)}<small>{Array.from(new Set(slots.filter(x=>x.l.date===v&&(!group||group===x.l.classId)).map(x=>x.status==="Cancelada"?"🔴":x.status==="Feriado"?"⚪":x.kind!=="Regular"?"🟠":x.status==="Realizada"?"🟢":"🔵"))).join("")||" "}</small></button>)}</div></>}
 <h3>{mode==="Semestre"?semesterLabel(data):date(d)}</h3>
 {visible.map(x=><button className="line68" key={x.l.id} onClick={()=>open(x.l.id)}><b>{mode==="Semestre"?date(x.l.date)+" ":""}{x.time}</b><span>{x.title}</span><span>{x.kind} · {x.ids.length} alunos</span><span className={x.status==="Chamada pendente"?"warn68":""}>{x.status}</span><b>›</b></button>)}
 {!visible.length&&<p>Nenhuma aula neste período com os filtros selecionados.</p>}</div>
}
