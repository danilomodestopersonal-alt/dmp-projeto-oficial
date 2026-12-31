import { useLayoutEffect, useRef, useState } from "react";
import "../p55.css";
import {useWeekHeader} from "../weekScroll57";
import type { CalendarEvent, Student } from "@/types/models";

type Props = {
  days: string[];
  events: CalendarEvent[];
  today: string;
  connected:boolean;
  fit:(day:string)=>void;
  pick: (day:string)=>void;
  open: (event:CalendarEvent)=>void;
  info: (event:CalendarEvent)=>{ ball?:string; fixed:boolean; people:Student[]; absent:(student:Student)=>boolean };
  dayOf: (event:CalendarEvent)=>string;
  timeOf: (event:CalendarEvent)=>string;
};

// The full name stays in the accessible event label and in the original student record.
function StudentName({name}:{name:string}) {
  const line=useRef<HTMLSpanElement>(null);
  const [label,setLabel]=useState(name);
  useLayoutEffect(()=>{
    const el=line.current!;
    const ctx=document.createElement("canvas").getContext("2d");
    if(!ctx)return;
    const fit=()=>{
      const style=getComputedStyle(el);
      ctx.font=style.fontWeight+" "+style.fontSize+" "+style.fontFamily;
      const width=el.clientWidth;
      const fits=(s:string)=>ctx.measureText(s).width+(parseFloat(style.letterSpacing)||0)*s.length<=width;
      const words=name.trim().split(/\s+/);
      const first=words[0], last=words[words.length-1];
      const options=words.length>1?[name,first+" "+last,first+" "+last[0]+".",first[0]+". "+last]:[name];
      setLabel(options.find(fits) || (words.length>1?[first,last]:[first]).map(w=>Array.from(w)[0]+".").join(" "));
    };
    fit();
    const observer=new ResizeObserver(fit);
    observer.observe(el);
    document.fonts.addEventListener("loadingdone",fit);
    return ()=>{observer.disconnect();document.fonts.removeEventListener("loadingdone",fit)};
  },[name]);
  return <span className="name55" title={name} ref={line}>{label}</span>;
}

function useWeekScroll(week:string,today:string) {
  const grid=useRef<HTMLDivElement>(null);
  const bar=useRef<HTMLInputElement>(null);
  useWeekHeader(grid);
  const updateBar=()=>{
    if(grid.current&&bar.current)bar.current.value=String(Math.round(grid.current.scrollLeft));
  };
  useLayoutEffect(()=>{
    const area=grid.current!,control=bar.current!;
    let previous=0;
    const align=()=>{
      const width=area.clientWidth;
      if(!width||width===previous)return;
      const current=area.querySelector<HTMLElement>("[aria-current=date]")?.parentElement;
      control.max=String(area.scrollWidth-width);
      control.style.setProperty("--visible55",100*width/area.scrollWidth+"%");
      area.scrollLeft=previous?area.scrollLeft*(width+6)/(previous+6):current?.offsetLeft||0;
      previous=width;
      updateBar();
    };
    align();
    const observer=new ResizeObserver(align);
    observer.observe(area);
    return ()=>observer.disconnect();
  },[week,today]);
  return {grid,bar,updateBar};
}

export function MobileWeek({days,events,today,pick,open,info,dayOf,timeOf,connected,fit}:Props){
  const {grid,bar,updateBar}=useWeekScroll(days[0],today);
  const [now,setNow]=useState(()=>Date.now());
  useLayoutEffect(()=>{
    let timer:ReturnType<typeof setTimeout>;
    function refresh(){
      clearTimeout(timer);
      const current=Date.now();
      setNow(current);
      timer=setTimeout(refresh,60_000-current%60_000);
    }
    refresh();
    window.addEventListener("focus",refresh);
    document.addEventListener("visibilitychange",refresh);
    return ()=>{
      clearTimeout(timer);
      window.removeEventListener("focus",refresh);
      document.removeEventListener("visibilitychange",refresh);
    };
  },[]);
  const columns=new Map(days.map(day=>[day,[] as CalendarEvent[]]));
  for(const event of events)columns.get(dayOf(event))?.push(event);
  const time=(e:CalendarEvent)=>e.allDay?"":timeOf(e);
  const empty=Array.from(columns.values()).every(c=>!c.length);
  return <div className="week55 week57">
    <div className="m53-week" aria-label="Agenda semanal" role="region" tabIndex={0} ref={grid} onScroll={updateBar}>
      <div className="head57">{days.map((day,i)=>
        <div key={day} data-current={today===day||undefined}>
          <button type="button" aria-current={today===day?"date":undefined} aria-label={"Abrir "+day.split("-").reverse().join("/")} onClick={()=>pick(day)}>
            {["Seg","Ter","Qua","Qui","Sex","Sáb","Dom"][i]} {day.slice(-2)}
          </button>
          <button type="button" disabled={!connected} aria-label={"Encaixe em "+day.split("-").reverse().join("/")} onClick={()=>fit(day)}>+ Encaixe</button>
        </div>)}
      </div>
      <div className="m53-days columns57">{days.map(day=>{
        const rows=columns.get(day)!.sort((a,b)=>time(a).localeCompare(time(b)));
        return <div className="day57" key={day} data-current={today===day||undefined}>
          {rows.length===0&&<small>Sem eventos</small>}
          {rows.map(event=>{
            const {ball,people,fixed,absent}=info(event);
            const kind=ball?"kids":people.length?"personal":"appointment";
            const names=people.map(p=>p.name+(absent(p)?" (ausente)":"")).join(", ");
            const title=names||event.summary||"Compromisso";
            const stamp=time(event)||"Dia inteiro";
            const personal=kind==="personal"&&!event.allDay;
            const begin=Date.parse(event.start);
            const ended=!event.allDay&&(personal?begin+3_600_000:Date.parse(event.end))<=now;
            const state=personal?(ended?"past":begin<=now?"running":"future"):undefined;
            const label=state==="past"?"Encerrada":state==="running"?"Em aula":"";
            return <button className="m53-event" type="button" key={event.id} data-kind={kind} data-ball={ball}
              data-ended={ended||undefined} data-state87={state} data-start87={personal?stamp:undefined}
              aria-label={[day.split("-").reverse().join("/"),stamp,title,label].filter(Boolean).join(" · ")}
              onClick={()=>open(event)}>
              {label?<div className="when87"><time>{stamp}</time><small>{label}</small></div>:<time>{stamp}</time>}
              {people.length?people.map(s=><span key={s.id}><StudentName name={s.name}/>{absent(s)&&<em>Ausente</em>}</span>):
                <span>{ball&&!/kids/i.test(title)&&<b>Kids</b>}{title}{fixed&&<em>Fixo</em>}</span>}
            </button>;
          })}
        </div>;
      })}</div>
      {empty&&<span className="empty57">Sem eventos nesta semana.</span>}
    </div>
    <input type="range" className="pan55" ref={bar} min="0" defaultValue="0"
     aria-label="Rolar dias da semana" onInput={e=>{if(grid.current)grid.current.scrollLeft=Number(e.currentTarget.value)}}/>
  </div>;
}
