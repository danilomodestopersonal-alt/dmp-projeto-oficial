"use client";
import {useMemo,useState,useRef,useEffect,type ReactNode} from "react";
import type {KidsData,KidsClass,KidsLesson,KidsCategory} from "@/types/kids";
import {kidsStudentHistory} from "@/lib/kids/student-history";
import {computeKidsStudentReplacementBalance,kidsReplacementLedger,isKidsFifthMonthlyLesson} from "@/lib/kids/replacement-balance";
import {KidsReplacementOperationSummary,computeKidsReplacementOperationMetrics,periodIncludes} from "../kids/KidsReplacementBalance";
import {All68} from "../kids/All68";
import {PendingList54} from "./PendingList54";
import HomeKidsLessonCard from "../home/HomeKidsLessonCard";
import {dateBR,initials,matches} from "./desk52";
type Kid={id:string;name:string;categories:KidsCategory[];classIds:string[]};
type Group=KidsClass&{classCapacity:number;enrolled:number;rate:number;vacancies:number};
type Tab="dashboard"|"agenda"|"classes"|"students"|"replacements"|"events"|"reports";
type Props={
 data:KidsData;tab:Tab;setTab:(v:Tab)=>void;groups:Group[];classes:KidsClass[];active:Kid[];inactive:Kid[];today:string;
 label:Record<KidsCategory,string>;days:string[];semesterCompleted:number;semesterCancelled:number;semesterScheduled:number;
 getGroup:(l:KidsLesson)=>KidsClass|undefined;time:(l:KidsLesson)=>string;passed:(l:KidsLesson)=>boolean;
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
 const sorted=groups.slice().sort(byTime),scope=sorted.filter(g=>(!level||level===g.category)&&(!weekday||Number(weekday)===g.weekday));
 const status=(g:Group)=>g.enrolled>g.classCapacity?"Acima da lotação":g.vacancies?"Com vagas":"Lotadas";
 const visible=scope.filter(g=>availability==="Todas"||availability===status(g)),group=visible.find(g=>g.id===chosen)||visible[0];
 const title=(g:KidsClass)=><span className="kball52" data-ball={g.category}>Bola {label[g.category]}</span>;
 const occupancy=(g:Group)=><span className="kbar52">{g.enrolled}/{g.classCapacity} <progress max={100} value={Math.min(100,g.rate)}/></span>;
 const places=(g:Group)=><span className="kpill52" data-over={g.enrolled>g.classCapacity?"more":g.vacancies?"free":"full"}>{g.enrolled>g.classCapacity?g.enrolled-g.classCapacity+" acima do limite":g.vacancies?g.vacancies+(g.vacancies===1?" vaga":" vagas"):"Lotada"}</span>;
 const summary=(g:Group)=><><td><button className="n52" onClick={()=>tab==="dashboard"?browse("Todas",g.id):choose(g.id)}>{slot(g,days)}</button></td><td>{title(g)}</td><td>{occupancy(g)}</td><td>{places(g)}</td></>;
 const levels=(s:string,fn:(s:string)=>void)=><select aria-label="Nível" value={s} onChange={e=>fn(e.target.value)}><option value="">Todos os níveis</option>{Object.entries(label).map(([k,t])=><option key={k} value={k}>Bola {t}</option>)}</select>;
 const courses=(s:string,fn:(s:string)=>void)=><select aria-label="Turma" value={s} onChange={e=>fn(e.target.value)}><option value="">Todas as turmas</option>{classes.slice().sort(byTime).map(g=><option value={g.id} key={g.id}>{slot(g,days)} · {label[g.category]}</option>)}</select>;
 function agenda(s:string){filter(s);date(s==="Todas"?today:data.semesterStart);previous(false);filterClass("");setTab("agenda")}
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
 const statusPanel=<div className="sheet52"><div className="row52"><h2>{tab==="dashboard"?"Reposições":period==="month"?"Créditos do mês":"Créditos do semestre"}</h2>{tab==="dashboard"&&<button onClick={()=>{two(false);change("Todos");range("semester");query("");setTab("replacements")}}>Gerenciar →</button>}</div>
 <div className="kbig52"><b>{stats.creditsPending}</b> pendentes · {stats.studentsWaiting} alunos</div>
 <progress value={stats.creditsCoverage} max="100"/> <small>{stats.creditsCoverage}% compensados · {stats.creditsGenerated} gerados</small>
 <div className="ktotals52">{[[stats.creditsPerformed,"Com presença"],[stats.attendanceAbsent,"Faltas com consumo"],[stats.creditsAdvance,"Antecipados"]].map(([v,s])=><span key={s}><b>{v}</b>{s}</span>)}</div>
</div>;
 if(tab==="events")return <>{p.events}</>;
 if(tab==="reports")return <>{p.reports}</>;
 return <div className="kid52" data-kview={tab}>
 {tab==="dashboard"&&<>
 <section className="meters52">{([
 ["Alunos ativos",active.length,inactive.length+" inativos",()=>{past(false);find("");show("");setCourse("");setCategory("");setTab("students")}],
 ["Turmas ativas",groups.length,occupied+"/"+capacity+" inscrições",()=>browse("Todas")],
 ["Aulas realizadas",p.semesterCompleted,"de "+p.semesterScheduled+" previstas",()=>agenda("Realizadas")],
 ["Aulas canceladas",p.semesterCancelled,"Sem contar feriados",()=>agenda("Canceladas")],
 ["Vagas disponíveis",vacancies,capacity?Math.round(occupied/capacity*100)+"% de ocupação":"Sem capacidade",()=>browse("Com vagas")]
 ] as const).map(([t,v,s,f])=><button key={t} onClick={f}><span>{t}</span><strong>{v}</strong> <small>{s}</small></button>)}</section>
 {p.levels68}<div className="ksplit52"><div className="kcol52">{lessons.map(l=>{const g=getGroup(l);return <section className="sheet52" key={l.id}><header className="khero52"><small>AULA DE HOJE · {dateBR(l.date)}</small><h2>{time(l)}　{g?title(g):lesson(l)}</h2>{g?.teacher}</header>
 <div className="row52"><h2>Chamada</h2><button onClick={()=>onLesson(l.id)}>Abrir aula →</button></div>
 {g&&<HomeKidsLessonCard data={data} event={{id:l.id,summary:lesson(l),start:l.date+"T"+time(l),end:l.date+"T"+g.endTime}} request={{date:l.date,time:time(l),category:l.replacementCategory||g.category,lessonId:l.id}} onData={p.onData} onOpen={()=>onLesson(l.id)}/>}</section>})}
 {!lessons.length&&<div className="sheet52"><h2>Sem aulas hoje</h2><button onClick={()=>agenda("Todas")}>Consultar agenda</button></div>}
 <div className="sheet52"><div className="row52"><h2>Localizar criança</h2><input type="search" placeholder="Buscar aluno" value={homeName} onChange={e=>homeFind(e.target.value)}/></div>
 {homeName&&active.filter(k=>matches(k.name,homeName)).map(k=><button key={k.id} onClick={()=>profile(k.id)}>{k.name}</button>)}</div></div>
 <div className="kcol52">{statusPanel}<section className="sheet52"><div className="row52"><h2>Vagas por turma</h2><button onClick={()=>browse("Todas")}>Ver turmas →</button></div>
 <Book headers={["Dia e hora","Nível","Ocupação","Vagas"]} size={5} list={groups.map(g=><tr key={g.id} onClick={()=>browse("Todas",g.id)}>{summary(g)}</tr>)}/></section></div></div></>}
 {tab==="agenda"&&<>
 <div className="row52"><h2>Agenda do semestre</h2><button onClick={()=>chooseDay(today)}>Hoje</button><input aria-label="Mês das aulas" type="month" value={m} onChange={e=>e.target.value&&chooseDay(e.target.value+"-01")}/>{courses(classId,filterClass)}</div>
 <div className="ksplit52 calendar"><div className="kcol52"><Mini m={m} day={when} dates={monthOnly} today={today} setDay={chooseDay}/>
 {(data.events||[]).filter(e=>e.startDate.startsWith(m)).map(e=><button key={e.id} onClick={()=>setTab("events")}>{dateBR(e.startDate)} · {e.name} ›</button>)}</div>
 <section className="sheet52"><div className="row52"><h2>{["Realizadas","Canceladas"].includes(state)?"Semestre":"Aulas de "+monthName(m)}</h2>
 {["Todas","Agendadas","Realizadas","Canceladas","Feriados","Reposições"].map(v=><button key={v} aria-pressed={v===state} onClick={()=>{filter(v);previous(false);date(v==="Todas"?today:["Realizadas","Canceladas"].includes(v)?data.semesterStart:m+"-01")}}>{v}</button>)}</div>
 <Book key={when+earlier+classId+state} headers={["Data","Hora","Turma e conteúdo","Situação","Chamada",""]} list={agendaList.map(l=>{const a=Object.values(l.attendance||{});return <tr key={l.id} data-current={selectedLesson===l.id} onClick={()=>{pick(l.id);onLesson(l.id)}}><td>{dateBR(l.date)}</td><td>{time(l)}</td><td>{lesson(l)}<small>{l.kind==="REPLACEMENT"?"Reposição · ":""}{l.theme||l.objective}</small></td><td>{condition(l)}</td><td>{a.length?a.filter(s=>s==="PRESENT").length+"/"+a.length:"—"}</td><td><button onClick={e=>{e.stopPropagation();pick(l.id);onLesson(l.id)}}>Abrir ›</button></td></tr>})}/>
 <div className="row52">{!earlier&&matching.some(l=>l.date<when)&&<button onClick={()=>previous(true)}>Ver anteriores</button>}{earlier&&<button onClick={()=>previous(false)}>Voltar a {dateBR(when)}</button>}</div></section></div></>}


 {tab==="classes"&&<>
 <div className="row52"><h2>Turmas · {groups.length} ativas</h2><span>{occupied} inscrições · {vacancies} vagas</span>{levels(level,levelSet)}
 <select aria-label="Dia da semana" value={weekday} onChange={e=>setDay(e.target.value)}><option value="">Todos os dias</option>{days.map((s,i)=><option key={s} value={i}>{s}</option>)}</select></div>
 <div className="ksplit52 wide"><section className="sheet52"><div className="row52">{["Todas","Com vagas","Lotadas","Acima da lotação"].map(s=><button key={s} aria-pressed={availability===s} onClick={()=>available(s)}>{s} · {scope.filter(g=>s==="Todas"||status(g)===s).length}</button>)}</div>
 <Book key={weekday+availability+level} headers={["Dia e hora","Turma","Ocupação","Vagas",""]} list={visible.map(g=><tr key={g.id} onClick={()=>choose(g.id)} data-current={g.id===group?.id}>{summary(g)}<td><button aria-label={"Ver turma "+g.name+" "+g.startTime} onClick={()=>choose(g.id)}>›</button></td></tr>)}/></section>
 {group&&<aside className="sheet52"><div className="row52"><h2>{title(group)}</h2><button onClick={()=>p.onClass(group.id)}>Editar turma</button></div><p>{slot(group,days)} às {group.endTime} · {group.teacher}</p><div className="row52">{occupancy(group)} {places(group)}</div><h3>Alunos da turma</h3>
 {group.students.filter(k=>k.active).map(k=><button className="kperson52" key={k.id} onClick={()=>profile(k.id)}>{k.name} ›</button>)}
 {lessons.filter(l=>l.classId===group.id).map(l=><button className="go52" key={l.id} onClick={()=>onLesson(l.id)}>Abrir aula de hoje · {time(l)}</button>)}</aside>}</div></>}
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
