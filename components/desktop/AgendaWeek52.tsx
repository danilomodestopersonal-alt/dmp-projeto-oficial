"use client";
import {useState,useEffect,useRef} from "react";
import {useWeekHeader} from "../weekScroll57";
import type {Student,CalendarEvent} from "@/types/models";
import {conflict,hhmm,midnight,weekLayout,type Slot} from "./week52";
import status from "./AgendaAbsence79.module.css";
type Info={people:Student[];ball?:string;fixed?:boolean;absent:(s:Student)=>boolean};
const balls:Record<string,string>={RED:"Vermelha",ORANGE:"Laranja",GREEN:"Verde",WHITE:"Branca",PURPLE:"Roxa",YELLOW:"Amarela"};
export function Week52({events,days,info,compact,today,open,student,fit,connected,scroll}:{
 events:CalendarEvent[];days:string[];info:(e:CalendarEvent)=>Info;compact:boolean;today:string;open:(e:CalendarEvent)=>void;student:(s:string)=>void;fit:(s:Slot)=>void;connected:boolean;scroll:{current:{key:string;y:number}};
}){
 const {columns,slots,marks,place,track}=weekLayout(days,events,compact);
 const [now,tick]=useState(()=>Date.now());
 useEffect(()=>{const id=setInterval(()=>tick(Date.now()),30000);return ()=>clearInterval(id)},[]);
 const key=days[0]+String(compact);
 const rail=useRef<HTMLDivElement>(null);
 useWeekHeader(rail);
 useEffect(()=>{
  if(rail.current)rail.current.scrollLeft=scroll.current.key===key?scroll.current.y:0;
 },[key,scroll]);
 const next=events.filter(e=>!e.allDay&&Date.parse(e.start)>=now&&(info(e).ball||info(e).people.length)).sort((a,b)=>Date.parse(a.start)-Date.parse(b.start))[0];
 const multi=columns.map(c=>Math.max(1,...c.map(b=>b.lanes)));
 return <div className="week52" tabIndex={0} aria-label="Grade semanal de segunda a sábado" ref={rail} onScroll={e=>{scroll.current={key,y:e.currentTarget.scrollLeft}}}>
 <div className="grid52" style={{gridTemplateRows:"auto "+track,gridTemplateColumns:"64px "+multi.map(k=>"minmax("+k*130+"px,"+k+"fr)").join(" ")}}>
 <b className="day52 corner52">Hora</b>
 {slots.map(t=><time className="hour52" style={{gridRow:place(t,t+30),gridColumn:1}} key={t}>{hhmm(t)}</time>)}
 {days.map((day,d)=>{
  const col=d+2,isToday=today===day,allDay=events.filter(e=>e.allDay&&e.start.slice(0,10)<=day&&e.end.slice(0,10)>day);
  return <div key={day} style={{display:"contents"}}>
    <div className="day52" data-today={isToday} style={{gridColumn:col,gridRow:1}}>
      <b>{day.slice(8)} {new Date(day+"T12:00:00").toLocaleString("pt-BR",{weekday:"short"})} {isToday&&"· Hoje"}</b><small>{columns[d].length+allDay.length} eventos</small>
      {allDay.map(e=><button key={e.id} onClick={()=>open(e)}>{e.summary}</button>)}
    </div>
    {slots.map(t=>{
     const start=midnight(day)+t*60000;
     return <div key={t} className="slot52" data-today={isToday} style={{gridRow:place(t,t+30),gridColumn:col}}>
     {connected&&!conflict(events,start,start+1800000)&&<button type="button" aria-label={"Encaixe "+day+" "+hhmm(t)} onClick={()=>fit({date:day,start:t})}>+ Encaixe</button>}</div>;
    })}
    {columns[d].map(({e,a,b,lanes,lane})=>{
      const {people,ball,absent,fixed}=info(e);
      const kind=ball?"Kids":people.length?"Personal":fixed?"Fixo":"Compromisso";
      const label=kind+" · "+hhmm(a)+"–"+hhmm(b);
      return <article key={e.id} className="event52" data-kind={kind} data-ball={ball} data-next={next?.id===e.id} style={{gridRow:place(a,b),gridColumn:col,marginLeft:"calc("+lane*100/lanes+"% + 2px)",width:"calc("+100/lanes+"% - 4px)"}}>
       <button className="area52" aria-label={label+" "+e.summary} onClick={()=>open(e)}/>
       <small>{label} {next?.id===e.id&&<b>· Próxima</b>}</small>
       {ball?<strong>Bola {balls[ball]||ball}</strong>:people.length?people.map(s=>{
         const missing=absent(s);
         return <button className={missing?"person52 "+status.row:"person52"} type="button" key={s.id} onClick={()=>student(s.id)}>
           {missing?<><span className={status.name}>{s.name}</span>{" "}<span className={status.absent} data-absence79="">Ausente</span></>:s.name}
         </button>;
       }):<strong>{e.summary}</strong>}
      </article>;
    })}
  </div>;
 })}
 </div></div>;
}
type Range="day"|"week"|"month"|"year"|"list";
export function AgendaHead52(p:{range:Range;onRange:(r:Range)=>void;count:number;period:string;date:string;change:(v:string)=>void;move:(v:1|-1)=>void;
 newEvent:()=>void;fixed:()=>void;connect:boolean;refresh:()=>void;disconnect:()=>void;last:string;today:string;compact:boolean;toggle:()=>void;
 more:boolean;options:()=>void;full:boolean;expand:()=>void}){
 const ranges:Record<Range,string>={day:"Dia",week:"Semana",month:"Mês",year:"Ano",list:"Lista"};
 return <section className="cal52">
 <div className="row52"><h2>Agenda <small>· {p.count} eventos</small></h2>
 {p.range==="week"&&<button onClick={p.toggle}>{p.compact?"Grade compacta":"Grade completa"} ⇅</button>}
 <details className="google52"><summary>Google Agenda · {p.connect?"Conectado":"Conectar"} ▾</summary><div>
 {p.connect&&<><span>{p.last}</span><button onClick={p.refresh}>Sincronizar</button></>}
 <a href="/api/google/auth">{p.connect?"Reconectar":"Conectar"}</a>{p.connect&&<button onClick={p.disconnect}>Desconectar</button>}</div></details>
 {p.connect&&<button title="Atualizar" aria-label="Atualizar agenda" onClick={p.refresh}>↻</button>}
 <button className="go52" onClick={p.newEvent}>+ Novo compromisso</button><button onClick={p.fixed}>+ Compromisso fixo</button>
 <button aria-expanded={p.more} aria-controls="agenda-maintenance-options" onClick={p.options}>Mais ▾</button></div>
 <div className="row52"><button onClick={()=>p.change(p.today)}>Hoje</button>
 <button aria-label="Período anterior" onClick={()=>p.move(-1)}>‹</button><button aria-label="Próximo período" onClick={()=>p.move(1)}>›</button>
 <strong>{p.period}</strong><input aria-label="Data da agenda" type="date" value={p.date} onChange={e=>e.target.value&&p.change(e.target.value)}/>
 <div className="switch52">{(Object.keys(ranges) as Range[]).map(k=><button key={k} aria-pressed={p.range===k} onClick={()=>p.onRange(k)}>{ranges[k]}</button>)}</div>
 <button aria-label={p.full?"Sair da tela cheia":"Tela cheia"} onClick={p.expand}>{p.full?"Sair":"⛶"}</button></div></section>
}
