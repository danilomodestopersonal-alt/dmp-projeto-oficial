"use client";
import {useState,useEffect,useRef} from "react";
import {useWeekHeader} from "../weekScroll57";
import type {Student,CalendarEvent} from "@/types/models";
import {boundaries,hhmm,midnight,type Slot} from "./week52";
import {starts87} from "@/lib/schedule86/shared";
import status from "./AgendaAbsence79.module.css";
import view from "./AgendaStarts87.module.css";

type Info={people:Student[];ball?:string;fixed?:boolean;absent:(s:Student)=>boolean};
type Entry={event:CalendarEvent;details:Info};
type Card={minute:number;end:number;stamp:number;kind:"Personal"|"Kids"|"Fixo"|"Compromisso";entries:Entry[]};
const balls:Record<string,string>={RED:"Vermelha",ORANGE:"Laranja",GREEN:"Verde",WHITE:"Branca",PURPLE:"Roxa",YELLOW:"Amarela"};
const labels=["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"];
const hour=3_600_000;
const starts=starts87.map(t=>Number(t.slice(0,2))*60+Number(t.slice(3)));

// Cards follow starts, not the space occupied by a duration. Keep the individual
// Google events even when multiple Personal entries share a card.
function groupByStart(events:CalendarEvent[],days:string[],info:(event:CalendarEvent)=>Info){
  const active=events.filter(event=>!event.cancelled).map(event=>({event,bounds:boundaries(event),details:info(event)}));
  return days.map(day=>{
    const begin=midnight(day),until=begin+24*hour;
    const cards:Card[]=[],allDay:CalendarEvent[]=[];
    const groups=new Map<number,Card>();
    for(const {event,bounds:[start,end],details} of active){
      if(!(start<until&&end>begin))continue;
      if(event.allDay){allDay.push(event);continue}
      const kind=details.ball?"Kids":details.people.length?"Personal":details.fixed?"Fixo":"Compromisso";
      // Overnight appointments remain visible on both days. A Personal lesson
      // is a single start and must not also appear at 00:00 the following day.
      if(kind==="Personal"&&start<begin)continue;
      const minute=Math.max(0,Math.floor((start-begin)/60000));
      const group=kind==="Personal"?groups.get(minute):undefined;
      if(group){
        group.entries.push({event,details});
        group.stamp=Math.min(group.stamp,start);
      }else{
        const card:Card={minute,stamp:start,end:Math.min(1440,Math.ceil((end-begin)/60000)),kind,entries:[{event,details}]};
        cards.push(card);
        if(kind==="Personal")groups.set(minute,card);
      }
    }
    cards.sort((a,b)=>a.minute-b.minute||b.end-a.end);
    return {day,cards,allDay};
  });
}

export function Week52({events,days,info,compact,today,open,student,fit,connected,scroll}:{
 events:CalendarEvent[];days:string[];info:(e:CalendarEvent)=>Info;compact:boolean;today:string;open:(e:CalendarEvent)=>void;student:(s:string)=>void;fit:(s:Slot)=>void;connected:boolean;scroll:{current:{key:string;y:number}};
}){
  const [now,tick]=useState(()=>Date.now());
  useEffect(()=>{
    // Recheck on the minute as well as when the tab wakes up.
    let timer:ReturnType<typeof setTimeout>;
    function refresh(){
      clearTimeout(timer);
      const current=Date.now();
      tick(current);
      timer=setTimeout(refresh,60_000-current%60_000);
    }
    refresh();
    window.addEventListener("focus",refresh);
    document.addEventListener("visibilitychange",refresh);
    return ()=>{clearTimeout(timer);window.removeEventListener("focus",refresh);document.removeEventListener("visibilitychange",refresh)};
  },[]);
  const key=days[0]+String(compact);
  const rail=useRef<HTMLDivElement>(null);
  useWeekHeader(rail);
  useEffect(()=>{
    if(rail.current)rail.current.scrollLeft=scroll.current.key===key?scroll.current.y:0;
  },[key,scroll]);

  const columns=groupByStart(events,days,info);
  const next=columns.flatMap(c=>c.cards).find(c=>c.stamp>now&&(c.kind==="Personal"||c.kind==="Kids"));
  const columnsStyle={gridTemplateColumns:"repeat("+days.length+",minmax(0,1fr))"};
  function renderCard(card:Card){
    const {minute,stamp,kind,entries}=card;
    const personal=kind==="Personal",isNext=card===next;
    const state=personal&&stamp+hour<=now?"past":personal&&stamp<=now?"running":isNext?"next":"future";
    const time=hhmm(minute),label=personal?time:time+"–"+hhmm(card.end);
    return <article key={entries[0].event.id} className="event52" data-kind={kind} data-ball={entries[0].details.ball}
        data-next={isNext} data-state87={state} data-start87={time}>
      <div className={view.when}><time>{label}</time>
        {state!=="future"&&<small>{state==="running"?"Em aula":isNext?"Próxima":"Encerrada"}</small>}
      </div>
      {entries.map(({event,details:{people,ball,absent}},index)=>
        <div key={event.id} className={view.entry} data-separate={entries.length>1}>
          <button className="area52" type="button" aria-label={kind+" · "+label+" "+event.summary} onClick={()=>open(event)}/>
          {entries.length>1&&<small>Aula {index+1}</small>}
          {ball?<strong>Bola {balls[ball]||ball}</strong>:personal?people.map(s=>{
            const missing=absent(s);
            return <button className={missing?"person52 "+status.row:"person52"} type="button" key={s.id} onClick={()=>student(s.id)}>
              {missing?<><span className={status.name}>{s.name}</span>{" "}<span className={status.absent} data-absence79="">Ausente</span></>:s.name}
            </button>;
          }):<strong>{event.summary}</strong>}
        </div>
      )}
    </article>;
  }
  return <div className={"week52 "+view.week} tabIndex={0} aria-label="Agenda semanal por horário de início" ref={rail}
      onScroll={e=>{scroll.current={key,y:e.currentTarget.scrollLeft}}}>
    <div className={"head57 "+view.header} style={columnsStyle}>
      {columns.map(({day})=>
        <div key={day} className="day52" data-today={today===day}>
          <b aria-current={today===day?"date":undefined}>{labels[new Date(day+"T12:00:00Z").getUTCDay()]} {day.slice(8)}</b>
          <button type="button" disabled={!connected} aria-label={"Encaixe em "+day.split("-").reverse().join("/")} onClick={()=>fit({date:day,start:480})}>+ Encaixe</button>
        </div>
      )}
    </div>
    <div className={view.board} style={columnsStyle}>
      {columns.map(({day,allDay,cards})=>{
        const taken=new Set(cards.map(c=>c.minute));
        const items:(number|Card)[]=compact?cards:[...cards,...starts.filter(s=>!taken.has(s))].sort((a,b)=>
          (typeof a==="number"?a:a.minute)-(typeof b==="number"?b:b.minute));
        return <div key={day} data-day87={day} className={view.stack} data-today={today===day}>
          {allDay.map(e=><button className={view.allDay} type="button" key={e.id} onClick={()=>open(e)}>Dia todo · {e.summary}</button>)}
          {items.map(item=>typeof item==="number"?
            <button key={item} type="button" className={view.add} aria-label={"Encaixe "+day+" "+hhmm(item)}
              disabled={!connected} onClick={()=>fit({date:day,start:item})}><time>{hhmm(item)}</time> +</button>
            :renderCard(item))}
          {!items.length&&!allDay.length&&<p className={view.empty}>Sem eventos</p>}
        </div>;
      })}
    </div>
  </div>;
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
