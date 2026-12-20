"use client";
import {useMemo,useState,useRef,useEffect,type ReactNode} from "react";
import type {KidsData,KidsClass,KidsLesson,KidsCategory} from "@/types/kids";
import {kidsStudentHistory} from "@/lib/kids/student-history";
import {computeKidsStudentReplacementBalance,kidsReplacementLedger,isKidsFifthMonthlyLesson} from "@/lib/kids/replacement-balance";
import {KidsReplacementOperationSummary,computeKidsReplacementOperationMetrics,periodIncludes} from "../kids/KidsReplacementBalance";
import {All68} from "../kids/All68";
import {PendingList54} from "./PendingList54";
import HomeKidsLessonCard from "../home/HomeKidsLessonCard";
import {homeKidsCard} from "@/lib/kids/home-card";
import {Ball71} from "../kids/Overview71";
import ui from "./Kids71.module.css";
import {dateBR,initials,matches} from "./desk52";
type Kid={id:string;name:string;categories:KidsCategory[];classIds:string[]};
type Group=KidsClass&{classCapacity:number;enrolled:number;rate:number;vacancies:number};
type Tab="dashboard"|"agenda"|"classes"|"students"|"replacements"|"events"|"reports";
type Props={
 data:KidsData;tab:Tab;setTab:(v:Tab)=>void;groups:Group[];classes:KidsClass[];active:Kid[];inactive:Kid[];today:string;
 label:Record<KidsCategory,string>;days:string[];semesterCompleted:number;semesterCancelled:number;semesterScheduled:number;
 getGroup:(l:KidsLesson)=>KidsClass|undefined;time:(l:KidsLesson)=>string;passed:(l:KidsLesson)=>boolean;
 term71:ReactNode;onAgenda71:(filter:"ALL"|"CANCELLED"|"COMPLETED")=>void;onStudents71:()=>void;
 levels68:ReactNode;onProfile:(id:string)=>void;onClass:(id:string)=>void;onStudent:(id:string)=>void;onReport:(id:string)=>void;
 onLesson:(id:string)=>void;onData:(d:KidsData)=>void;onNew:()=>void;onNewLesson:()=>void;
 external:ReactNode;events:ReactNode;reports:ReactNode;upcoming:KidsLesson[];past:KidsLesson[];
 searchText:(l:KidsLesson)=>string;roster:(l:KidsLesson)=>string[];
};
const stamp=(d:Date)=>d.toISOString().slice(0,10);
const calendar=(m:string)=>new Date(m+"-01T12:00:00Z");
const monthName=(m:string)=>calendar(m).toLocaleDateString("pt-BR",{month:"long",year:"numeric",timeZone:"UTC"});
const byTime=(a:KidsClass,b:KidsClass)=>a.weekday-b.weekday||a.startTime.localeCompare(b.startTime);
const slot=(g:KidsClass,d:string[])=>d[g.weekday]+" · "+g.startTime;
const ledgerLabel=(pending:number,advance:number)=>pending?pending+" a repor":advance?advance+(advance===1?" antecipada":" antecipadas"):"Em dia";
function Book({list,size=8,headers}:{list:ReactNode[];size?:number;headers:string[]}){
 const [n,set]=useState(0),last=Math.max(0,Math.ceil(list.length/size)-1),p=Math.min(n,last),i=p*size;
 return <><table><thead><tr>{headers.map(s=><th scope="col" key={s}>{s}</th>)}</tr></thead>
 <tbody>{list.slice(i,i+size)}</tbody></table>{!list.length?<p role="status">Nenhum registro para este filtro.</p>:<footer className="row52"><span>{i+1} a {Math.min(i+size,list.length)} de {list.length}</span>{last>0&&<><button disabled={!p} onClick={()=>set(p-1)}>‹ Anteriores</button><button disabled={p===last} onClick={()=>set(p+1)}>Próximas ›</button></>}</footer>}</>;
}
function Mini({m,day,setDay,dates,today}:{m:string;day:string;setDay:(s:string)=>void;dates:KidsLesson[];today:string}){
 const start=calendar(m),end=new Date(Date.UTC(start.getUTCFullYear(),start.getUTCMonth()+1,0)).getUTCDate();
 function move(x:number){const d=calendar(m);d.setUTCMonth(d.getUTCMonth()+x);setDay(stamp(d))}
 return <div className="sheet52"><div className="row52"><h2>{monthName(m)}</h2><button aria-label="Mês anterior" onClick={()=>move(-1)}>‹</button><button aria-label="Mês seguinte" onClick={()=>move(1)}>›</button></div>
 <div className="km52">{["Seg","Ter","Qua","Qui","Sex","Sáb","Dom"].map(v=><b key={v}>{v}</b>)}
 {Array.from({length:end},(_,i)=>{const k=m+"-"+String(i+1).padStart(2,"0"),all=dates.filter(l=>l.date===k);
 return <button key={k} style={{gridColumn:i===0?(start.getUTCDay()+6)%7+1:undefined}} aria-current={today===k?"date":undefined} aria-label={dateBR(k)+" · "+all.length+" aulas"} aria-pressed={day===k} onClick={()=>setDay(k)}>{i+1}<span>{all.some(l=>l.status!=="CANCELLED")&&"•"}{all.some(l=>l.status==="CANCELLED")&&<em>•</em>}</span></button>})}</div>
 <p>● Aula　 <em>● Cancelamento</em></p></div>
}
function ball71(c:KidsCategory,name:string){
 return <span className={ui.ball} data-ball={c}><Ball71 level={c}/>{name}</span>
}
const indicators=[
 <><circle cx="9" cy="7" r="4"/><path d="M2 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2M16 3a4 4 0 0 1 0 8M18 14q4 1 4 6"/></>,
 <>{[3,14].flatMap(x=>[3,14].map(y=><rect x={x} y={y} width="7" height="7" rx="1.5" key={x+"-"+y}/>))}</>,
 ...["M8 14l3 3 5-5","M10 12l5 5m0-5-5 5"].map(d=><g key={d}><rect x="3" y="4" width="18" height="17" rx="3"/><path d={"M3 9h18M7 2v4m10-4v4"+d}/></g>),
 <><circle cx="9" cy="7" r="4"/><path d="M2 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2M19 7v7m-3.5-3.5h7"/></>
];
const upper71=(name:string)=>name.charAt(0).toUpperCase()+name.slice(1);
function occupancy71(g:Group){
 const load=g.enrolled>g.classCapacity?"more":g.vacancies?"free":"full";
 return <span className={ui.load} data-load71={load}>
   <span>{g.enrolled}/{g.classCapacity}</span>
   <span className={ui.track} aria-hidden="true"><i style={{width:Math.min(100,g.rate)+"%"}}/></span>
   <span>{g.rate}%</span>
 </span>
}
function places71(g:Group){
 const more=g.enrolled-g.classCapacity;
 return <span className={"kpill52 "+ui.pill} data-over={more>0?"more":g.vacancies?"free":"full"}>{more>0?more+" acima do limite":g.vacancies?g.vacancies+(g.vacancies===1?" vaga":" vagas"):"Lotada"}</span>
}
function GroupTable71({rows,days,label,current,open,compact=false}:{
 rows:Group[];days:string[];label:Props["label"];current?:string;open:(id:string)=>void;compact?:boolean;
}){
 const box=useRef<HTMLDivElement>(null);
 useEffect(()=>{
   const body=box.current, row=body?.querySelector("tr[data-current=true]");
   if(!body||!row)return;
   const {top,bottom}=body.getBoundingClientRect(), r=row.getBoundingClientRect();
   const safeTop=top+(body.querySelector("thead")?.offsetHeight||0);
   if(r.top<safeTop)body.scrollTop+=r.top-safeTop;
   else if(r.bottom>bottom)body.scrollTop+=r.bottom-bottom;
 },[current]);
 return <div ref={box} className={ui.table} data-table71={compact?"seats":"classes"} role="region" tabIndex={0} aria-label={compact?"Vagas por turma":"Turmas por dia e hora"}>
   <table>
     <thead><tr><th scope="col">Dia e hora</th><th scope="col">{compact?"Nível":"Turma"}</th><th scope="col">Ocupação</th><th scope="col">Vagas</th><th scope="col" aria-label="Ver turma"/></tr></thead>
     <tbody>{rows.map(g=>{
       const day=upper71(days[g.weekday]);
       return <tr key={g.id} data-group71={g.id} data-current={current===g.id} onClick={()=>open(g.id)}>
         <td><button className="n52" aria-label={"Ver turma "+g.name+" · "+slot(g,days)} aria-pressed={compact?undefined:current===g.id}>
           {compact?day.slice(0,3)+" · "+g.startTime:<><b>{day}</b>{g.startTime}</>}
         </button></td>
         <td>{ball71(g.category,(compact?"":"Bola ")+label[g.category])}</td>
         <td>{occupancy71(g)}</td><td>{places71(g)}</td><td aria-hidden="true"><span className={ui.chevron}/></td>
       </tr>
     })}</tbody>
   </table>
   {!rows.length&&<p role="status">Nenhuma turma encontrada.</p>}
 </div>
}

export default function Kids52(p:Props){
 const {data,tab,setTab,active,inactive,groups,today,classes,onStudent,onLesson,getGroup,time,label,days}=p;
 useEffect(()=>{if(tab!=="replacements"){change("Todos");query("");two(false);range("semester")}},[tab]);
 const [when,date]=useState(today),[earlier,previous]=useState(false),[classId,filterClass]=useState(""),[state,filter]=useState("Todas");
 const [chosen,choose]=useState(""),[student,show]=useState(""),[isPast,past]=useState(false);
 const [level,levelSet]=useState(""),[weekday,setDay]=useState(""),[availability,available]=useState("Todas");
 const [homeName,homeFind]=useState("");
 const [name,find]=useState(""),[course,setCourse]=useState(""),[category,setCategory]=useState(""),[rep,change]=useState("Todos"),[more,two]=useState(false);
 const [period,range]=useState<"semester"|"month">("semester"),[search,query]=useState(""),[individual,detail]=useState("");
 const stats=useMemo(()=>computeKidsReplacementOperationMetrics(data,tab==="dashboard"?"semester":period),[data,period,tab]);
 const list=useMemo(()=>data.lessons.slice().sort((a,b)=>a.date.localeCompare(b.date)||time(a).localeCompare(time(b))),[data,time]);
 const m=when.slice(0,7),occupied=groups.reduce((a,g)=>a+g.enrolled,0),capacity=groups.reduce((a,g)=>a+g.classCapacity,0),vacancies=groups.reduce((a,g)=>a+g.vacancies,0);
 const sorted=groups.slice().sort((a,b)=>(a.weekday+6)%7-(b.weekday+6)%7||a.startTime.localeCompare(b.startTime)),scope=sorted.filter(g=>(!level||level===g.category)&&(!weekday||Number(weekday)===g.weekday));
 const status=(g:Group)=>g.enrolled>g.classCapacity?"Acima da lotação":g.vacancies?"Com vagas":"Lotadas";
 const visible=scope.filter(g=>availability==="Todas"||availability===status(g)),group=visible.find(g=>g.id===chosen)||visible[0];
 const members=group?.students.filter(k=>k.active).sort((a,b)=>a.name.localeCompare(b.name,"pt-BR"))||[];
 const found=homeName.trim()?active.filter(k=>matches(k.name,homeName)):[];
 const levels=(s:string,fn:(s:string)=>void)=><select aria-label="Nível" value={s} onChange={e=>fn(e.target.value)}><option value="">Todos os níveis</option>{Object.entries(label).map(([k,t])=><option key={k} value={k}>Bola {t}</option>)}</select>;
 const courses=(s:string,fn:(s:string)=>void)=><select aria-label="Turma" value={s} onChange={e=>fn(e.target.value)}><option value="">Todas as turmas</option>{classes.slice().sort(byTime).map(g=><option value={g.id} key={g.id}>{slot(g,days)} · {label[g.category]}</option>)}</select>;
 function browse(s:string,id=""){choose(id);setDay("");levelSet("");available(s);setTab("classes")}
 function profile(id:string){p.onProfile(id)}
 const lessons=list.filter(l=>l.date===today),lesson=(l:KidsLesson)=>l.replacementName||getGroup(l)?.name||"Aula Kids";
 const done=(l:KidsLesson)=>l.status==="COMPLETED"||(l.status==="SCHEDULED"&&p.passed(l));
 const condition=(l:KidsLesson)=>l.status==="CANCELLED"?"Cancelada":l.status==="HOLIDAY"?"Feriado":done(l)?"Realizada":"Agendada";
 const chooseDay=(s:string)=>{if(s){date(s);previous(false);filter("Todas")}};
 const filtered=list.filter(l=>(!classId||l.classId===classId)&&(
 state==="Reposições"?l.kind==="REPLACEMENT"||isKidsFifthMonthlyLesson(data,l)||!!l.replacementStudentIds?.length:
 state==="Todas"||condition(l)+"s"===state));
 const monthOnly=filtered.filter(l=>l.date.startsWith(m));
 const matching=state==="Todas"||state==="Reposições"||state==="Feriados"||state==="Agendadas"?monthOnly:filtered.filter(l=>l.date>=data.semesterStart&&l.date<=data.semesterEnd);
 const agendaList=earlier?matching.filter(l=>l.date<when).reverse():matching.filter(l=>l.date>=when);
 const kidList=(isPast?inactive:active).filter(k=>{const gs=classes.filter(g=>k.classIds.includes(g.id));return matches([k.name,...gs.flatMap(g=>[g.name,slot(g,days),label[g.category]])].join(" "),name)&&gs.some(g=>(!course||course===g.id)&&(!category||g.category===category))});
 const kid=kidList.find(k=>k.id===student);
 const history=kid?kidsStudentHistory(data,kid.id):null,counts=history?.metrics,total=counts?counts.present+counts.absent:0;
 const studentBalance=(id:string)=>{const b=kidsReplacementLedger(computeKidsStudentReplacementBalance(data,id));return ledgerLabel(b.pending.length,b.advance.length)};
 const attention=stats.rows.filter(k=>matches(k.name,search)&&(rep==="Antecipados"?k.advance>0:k.pending>=(more?2:1)));
 const repLessons=(rep==="Agendadas"?p.upcoming:p.past).filter(l=>periodIncludes(l.date,period,data)&&matches(p.searchText(l)+" "+dateBR(l.date),search));
 const [selectedLesson,pick]=useState("");
 const statusPanel=<div className="sheet52"><div className="row52"><h2>{period==="month"?"Créditos do mês":"Créditos do semestre"}</h2></div>
 <div className="kbig52"><b>{stats.creditsPending}</b> pendentes · {stats.studentsWaiting} alunos</div>
 <progress value={stats.creditsCoverage} max="100"/> <small>{stats.creditsCoverage}% compensados · {stats.creditsGenerated} gerados</small>
 <div className="ktotals52">{[[stats.creditsPerformed,"Com presença"],[stats.attendanceAbsent,"Faltas com consumo"],[stats.creditsAdvance,"Antecipados"]].map(([v,s])=><span key={s}><b>{v}</b>{s}</span>)}</div>
</div>;
 if(tab==="events")return <>{p.events}</>;
 if(tab==="reports")return <>{p.reports}</>;
 return <div className={"kid52 "+ui.root} data-kview={tab}>
 {tab==="dashboard"&&<>
 <div>
   <div className={ui.term}>
     {p.term71}
     <div className={ui.search} onKeyDown={e=>{if(e.key==="Escape")homeFind("")}} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))homeFind("")}}>
       <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
       <input type="search" autoComplete="off" aria-label="Buscar aluno" placeholder="Buscar aluno" value={homeName} onChange={e=>homeFind(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&found.length===1)profile(found[0].id)}}/>
       {homeName.trim()&&<div className={ui.results}>
         {!found.length&&<p role="status">Nenhum aluno encontrado.</p>}
         {found.map(k=><button key={k.id} onClick={()=>profile(k.id)}>{k.name}<span className={ui.chevron}/></button>)}
       </div>}
     </div>
   </div>
   <section className={"meters52 "+ui.metrics} aria-label="Resumo do semestre">{([
     ["Alunos ativos",active.length,inactive.length+" inativos",p.onStudents71],
     ["Turmas ativas",groups.length,occupied+"/"+capacity+" inscrições",()=>browse("Todas")],
     ["Aulas realizadas",p.semesterCompleted,"de "+p.semesterScheduled+" previstas",()=>p.onAgenda71("COMPLETED")],
     ["Aulas canceladas",p.semesterCancelled,"Sem contar feriados",()=>p.onAgenda71("CANCELLED")],
     ["Vagas livres",vacancies,capacity?Math.round(occupied/capacity*100)+"% de ocupação":"Sem capacidade",()=>browse("Com vagas")]
   ] as const).map(([t,v,s,f],i)=><button key={t} onClick={f}>
     <svg viewBox="0 0 24 24" aria-hidden="true">{indicators[i]}</svg>
     <strong>{v}</strong><span>{t}<small>{s}</small></span><i className={ui.chevron} aria-hidden="true"/>
   </button>)}</section>
   <div data-levels71="">{p.levels68}</div>
 </div>
 <div className={"ksplit52 "+ui.columns}>
   <div className="kcol52">
   {lessons.map(l=>{
     const g=getGroup(l),category=l.replacementCategory||g?.category;
     const request=category?{date:l.date,time:time(l),category,lessonId:l.id}:undefined;
     const card=request?homeKidsCard(data,request):undefined;
     const closed=l.status==="CANCELLED"||l.status==="HOLIDAY";
     const badge=closed?condition(l):isKidsFifthMonthlyLesson(data,l)?"5ª aula do mês":l.kind==="REPLACEMENT"?"Reposição":"Aula regular";
     const students=card?.students||[],absent=students.filter(k=>k.state==="absent").length;
     const present=students.filter(k=>k.state==="present"||(k.presumed&&done(l))).length;
     const end=card?.endTime||g?.endTime;
     return <section key={l.id} className={"sheet52 "+ui.today} data-closed71={closed}>
       <header className={ui.head}>
         <h2>Aula de hoje</h2><span>{upper71(days[new Date(l.date+"T12:00:00Z").getUTCDay()])}, {dateBR(l.date).slice(0,5)}</span>
         <button onClick={()=>onLesson(l.id)}>Abrir aula →</button>
       </header>
       <div className={ui.lesson}>
         <div><strong>{time(l)}</strong>{end&&<small>até {end}</small>}</div>
         <div><b>{category?ball71(category,"Bola "+label[category]):lesson(l)}</b><small>{l.teacherSubstitution?.teacherName||g?.teacher}</small></div>
         <span>{badge}</span>
       </div>
       {request&&<><div className={ui.subhead}>
         <h3>Alunos da aula</h3>
         {!closed&&students.length>0&&<span>{done(l)?present+" presença"+(present===1?"":"s"):students.length+" aluno"+(students.length===1?"":"s")} · {absent} falta{absent===1?"":"s"}</span>}
       </div>
       <HomeKidsLessonCard data={data} event={{id:l.id,summary:lesson(l),start:l.date+"T"+time(l),end:l.date+"T"+(end||time(l))}} request={request} onData={p.onData} onOpen={()=>onLesson(l.id)}/>
       {!closed&&students.some(s=>s.canOpenAttendance)&&<div className={ui.hint}>Presença automática ao fim da aula. Marque apenas as faltas.</div>}</>}
     </section>
   })}
   {!lessons.length&&<div className={"sheet52 "+ui.head}><h2>Sem aulas hoje</h2><button onClick={()=>p.onAgenda71("ALL")}>Consultar agenda →</button></div>}
   </div>
   <div className="kcol52">
     <section className={"sheet52 "+ui.credits}>
       <header className={ui.head}><h2>Reposições</h2><button onClick={()=>{two(false);change("Todos");range("semester");query("");setTab("replacements")}}>Gerenciar →</button></header>
       <div className={ui.amount}><strong>{stats.creditsPending}</strong><b>pendentes</b><span>· {stats.studentsWaiting} alunos</span><b>{stats.creditsCoverage}% compensados</b></div>
       <div className={ui.track} aria-hidden="true"><i style={{width:Math.min(100,stats.creditsCoverage)+"%"}}/></div>
       <small>{stats.creditsGenerated} créditos gerados no semestre</small>
       <div className={ui.totals}>{[[stats.creditsPerformed,"Com presença"],[stats.attendanceAbsent,"Faltas com consumo"],[stats.creditsAdvance,"Antecipados"]].map(([v,s])=><span key={s}><b>{v}</b>{s}</span>)}</div>
     </section>
     <section className={"sheet52 "+ui.seats}>
       <header className={ui.head}><h2>Vagas por turma</h2><button onClick={()=>browse("Todas")}>Ver turmas →</button></header>
       <GroupTable71 compact rows={sorted} days={days} label={label} open={id=>browse("Todas",id)}/>
     </section>
   </div>
 </div></>}
 {tab==="agenda"&&<>
 <div className="row52"><h2>Agenda do semestre</h2><button onClick={()=>chooseDay(today)}>Hoje</button><input aria-label="Mês das aulas" type="month" value={m} onChange={e=>e.target.value&&chooseDay(e.target.value+"-01")}/>{courses(classId,filterClass)}</div>
 <div className="ksplit52 calendar"><div className="kcol52"><Mini m={m} day={when} dates={monthOnly} today={today} setDay={chooseDay}/>
 {(data.events||[]).filter(e=>e.startDate.startsWith(m)).map(e=><button key={e.id} onClick={()=>setTab("events")}>{dateBR(e.startDate)} · {e.name} ›</button>)}</div>
 <section className="sheet52"><div className="row52"><h2>{["Realizadas","Canceladas"].includes(state)?"Semestre":"Aulas de "+monthName(m)}</h2>
 {["Todas","Agendadas","Realizadas","Canceladas","Feriados","Reposições"].map(v=><button key={v} aria-pressed={v===state} onClick={()=>{filter(v);previous(false);date(v==="Todas"?today:["Realizadas","Canceladas"].includes(v)?data.semesterStart:m+"-01")}}>{v}</button>)}</div>
 <Book key={when+earlier+classId+state} headers={["Data","Hora","Turma e conteúdo","Situação","Chamada",""]} list={agendaList.map(l=>{const a=Object.values(l.attendance||{});return <tr key={l.id} data-current={selectedLesson===l.id} onClick={()=>{pick(l.id);onLesson(l.id)}}><td>{dateBR(l.date)}</td><td>{time(l)}</td><td>{lesson(l)}<small>{l.kind==="REPLACEMENT"?"Reposição · ":""}{l.theme||l.objective}</small></td><td>{condition(l)}</td><td>{a.length?a.filter(s=>s==="PRESENT").length+"/"+a.length:"—"}</td><td><button onClick={e=>{e.stopPropagation();pick(l.id);onLesson(l.id)}}>Abrir ›</button></td></tr>})}/>
 <div className="row52">{!earlier&&matching.some(l=>l.date<when)&&<button onClick={()=>previous(true)}>Ver anteriores</button>}{earlier&&<button onClick={()=>previous(false)}>Voltar a {dateBR(when)}</button>}</div></section></div></>}


 {tab==="classes"&&<>
 <div className={"row52 "+ui.classHead}>
   <h2>Turmas <small>{groups.length} ativas</small></h2>
   <span>{occupied} inscrições · {vacancies} vagas</span>{levels(level,levelSet)}
   <select aria-label="Dia da semana" value={weekday} onChange={e=>setDay(e.target.value)}><option value="">Todos os dias</option>{days.map((s,i)=><option key={s} value={i}>{upper71(s)}</option>)}</select>
 </div>
 <div className={"ksplit52 wide "+ui.groups}>
   <section className="sheet52">
     <div className="row52" data-filters71="">{["Todas","Com vagas","Lotadas","Acima da lotação"].map(s=><button key={s} aria-pressed={availability===s} onClick={()=>available(s)}>{s} · {scope.filter(g=>s==="Todas"||status(g)===s).length}</button>)}</div>
     <GroupTable71 key={weekday+availability+level} days={days} label={label} rows={visible} current={group?.id} open={choose}/>
   </section>
   {group&&<aside className={"sheet52 "+ui.panel} data-panel71={group.id}>
     <div className="row52"><h2>{ball71(group.category,"Bola "+label[group.category])}</h2><button onClick={()=>p.onClass(group.id)}>Editar turma</button></div>
     <p>{upper71(slot(group,days))} às {group.endTime} · {group.teacher}</p>
     <div className={ui.panelLoad}>{occupancy71(group)}{places71(group)}</div>
     <div className={ui.subhead}><h3>Alunos da turma</h3><span>{members.length} aluno{members.length===1?"":"s"}</span></div>
     {members.map(k=><button className="kperson52" key={k.id} onClick={()=>profile(k.id)}>{k.name}<span aria-hidden="true" className={ui.chevron}/></button>)}
     {lessons.filter(l=>l.classId===group.id).map(l=><button className="go52" key={l.id} onClick={()=>onLesson(l.id)}>Abrir aula de hoje · {time(l)}</button>)}
   </aside>}
 </div></>}
 {tab==="students"&&<>
 <div className="row52"><h2>Alunos</h2><button className="go52" onClick={p.onNew}>+ Novo aluno</button></div>
 <section className="sheet52"><div className="row52"><input type="search" placeholder="Buscar criança, turma ou nível" aria-label="Buscar criança" value={name} onChange={e=>{find(e.target.value);show("")}}/>{courses(course,setCourse)}{levels(category,setCategory)}
 {[false,true].map(v=><button key={String(v)} aria-pressed={isPast===v} onClick={()=>{past(v);show("")}}>{v?"Inativos · "+inactive.length:"Ativos · "+active.length}</button>)}</div>
 <div className={kid?"ksplit52 wide":""}>
 <div><Book key={name+isPast+course+category} headers={["Aluno","Nível","Dias e horários","Reposições","Ficha"]} list={kidList.map(k=><tr key={k.id} data-current={k.id===kid?.id} onClick={()=>show(k.id)}><td><button className="n52" onClick={()=>show(k.id)}><i>{initials(k.name)}</i>{k.name}</button></td><td>{k.categories.map(c=>label[c]).join(" · ")}</td><td>{classes.filter(g=>k.classIds.includes(g.id)).sort(byTime).map(g=>slot(g,days)).join(" / ")}</td><td>{studentBalance(k.id)}</td><td><button onClick={()=>show(k.id)}>Abrir ›</button></td></tr>)}/></div>
 {kid&&history&&counts&&<aside className="kprofile52"><div className="row52"><h2>{kid.name}</h2><button aria-label="Fechar ficha" onClick={()=>show("")}>×</button></div>
 <div className="row52"><button className="go52" onClick={()=>onStudent(kid.id)}>Editar cadastro</button>{!isPast&&<button onClick={()=>p.onReport(kid.id)}>Relatório</button>}</div>
 <p>Frequência · <b>{total?Math.round(counts.present*100/total)+"%":"—"}</b></p>
 <p>{counts.present} presenças · {counts.absent} faltas · {counts.cancelled} canceladas</p>
 <button onClick={()=>detail(kid.id)}>Saldo atual · {studentBalance(kid.id)} ›</button>
 <h3>Histórico do semestre</h3>
 <Book key={kid.id} size={5} headers={["Data","Atividade"]} list={history.rows.map(r=><tr key={r.id}><td>{dateBR(r.date)}</td><td><b>{r.title}</b><small>{r.detail}</small></td></tr>)}/></aside>}</div></section></>}
 {tab==="replacements"&&<>
 <div className="row52"><h2>Gestão de reposições</h2><button onClick={()=>change("Outros professores")}>Registrar com outro professor</button><button className="go52" onClick={p.onNewLesson}>+ Aula avulsa de reposição</button></div>
 {rep==="Todos"&&<div className="sheet52 row52" style={{justifyContent:"space-between",gap:"12px",flexWrap:"wrap"}}>
   <span><b>{stats.creditsPending}</b> pendentes</span><span><b>{stats.studentsWaiting}</b> alunos com pendências</span><span><b>{stats.creditsAdvance}</b> antecipadas</span>
   <span>{stats.creditsCoverage}% compensados · {stats.creditsGenerated} gerados</span>
   <span>{stats.creditsPerformed} com presença · {stats.attendanceAbsent} com falta</span>
 </div>}
 <div className={rep==="Todos"?"kcol52":"ksplit52 wide"}><section className="sheet52"><div className="row52">{["Todos","Pendentes","Agendadas","Histórico","Antecipados","Outros professores"].map(s=><button key={s} aria-pressed={s===rep} onClick={()=>{change(s);query("");two(false)}}>{s}</button>)}</div>
 {rep==="Outros professores"?p.external:<>
 <div className="row52"><input type="search" placeholder={rep==="Todos"?"Buscar criança ou turma":"Buscar criança, turma ou data"} aria-label="Buscar reposição" value={search} onChange={e=>query(e.target.value)}/>
 {rep==="Pendentes"&&<button aria-pressed={more} onClick={()=>two(!more)}>2 ou mais</button>}
 <button aria-pressed={period==="semester"} onClick={()=>range("semester")}>Semestre</button><button aria-pressed={period==="month"} onClick={()=>range("month")}>Este mês</button></div>
 {rep==="Todos"?<All68 data={data} query={search} month={period==="month"} select={detail}/>:rep==="Pendentes"?<PendingList54 key={period+search+more} rows={attention} open={detail}
   period={period==="month"?monthName(today.slice(0,7)):"Semestre de "+dateBR(data.semesterStart)+" a "+dateBR(data.semesterEnd)}
   search={search} more={more}/>:rep==="Antecipados"?<Book key={rep+period+search+more} headers={["Aluno","Geradas","Com presença","Faltas com consumo","Antecipadas"]} list={attention.map(k=><tr key={k.id} onClick={()=>detail(k.id)}><td><button className="n52" onClick={()=>detail(k.id)}><i>{initials(k.name)}</i>{k.name}</button></td><td>{k.due}</td><td>{k.replaced}</td><td>{k.absentReplacementEvents.length}</td><td><b>{k.advance}</b></td></tr>)}/>:
 <Book key={rep+period+search} headers={["Data e hora","Turma","Tipo",...(rep==="Agendadas"?["Inscritos"]:["Presenças","Faltas"]),"Chamada"]} list={repLessons.map(l=>{const ids=p.roster(l),states=ids.map(id=>l.attendance?.[id]);return <tr key={l.id} onClick={()=>onLesson(l.id)}><td>{dateBR(l.date)} · {time(l)}</td><td>{lesson(l)}</td><td>{l.kind==="REPLACEMENT"?"Reposição":"5ª aula do mês"}</td>{rep==="Agendadas"?<td>{ids.length}</td>:<><td>{states.filter(s=>s==="PRESENT").length}</td><td>{states.filter(s=>s==="ABSENT").length}</td></>}<td><button onClick={()=>onLesson(l.id)}>Ver chamada ›</button></td></tr>})}/>}</>}</section>
 <aside className="kcol52">{rep!=="Todos"&&statusPanel}<section className={rep==="Todos"?"sheet52 row52":"sheet52"}><h2>Consulta por aluno</h2>
 <select aria-label="Histórico individual" value={individual} onChange={e=>detail(e.target.value)}><option value="">Selecione uma criança</option>{[...active,...inactive].map(k=><option key={k.id} value={k.id}>{k.name}</option>)}</select>
 <h3>Exportação coletiva</h3><KidsReplacementOperationSummary data={data} exportPeriod={period}/></section></aside></div></>}
 {individual&&<KidsReplacementOperationSummary data={data} studentTarget={individual} onCloseDetail={()=>detail("")} onOpenStudent={onStudent}/>}
 </div>
}

export function KidsPreview52({html}:{html:string}){
 const box=useRef<HTMLDivElement>(null);
 const [scale,set]=useState(.5);
 useEffect(()=>{const el=box.current;if(!el)return;const r=new ResizeObserver(()=>set(Math.min(1,el.clientWidth/800)));r.observe(el);return ()=>r.disconnect()},[]);
 return <aside><h3>Prévia de impressão</h3><div ref={box} style={{height:1140*scale,overflow:"hidden"}}><iframe sandbox="" title="Prévia de impressão Kids" style={{border:0,width:800,maxWidth:"none",height:1140,transform:"scale("+scale+")",transformOrigin:"top left"}} srcDoc={html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"")}/></div></aside>
}
