import { useLayoutEffect, useRef, useState } from "react";
import "../p55.css";
import type { CalendarEvent, Student } from "@/types/models";

type Props = {
  days: string[];
  events: CalendarEvent[];
  today: string;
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
  const updateBar=()=>{
    const area=grid.current, control=bar.current;
    if(area&&control)control.value=String(Math.round(area.scrollLeft));
  };
  useLayoutEffect(()=>{
    const area=grid.current!,control=bar.current!;
    const head=area.firstElementChild!;
    let previousWidth=0;
    const align=()=>{
      const width=area.clientWidth;
      if(!width||width===previousWidth)return;
      const first=head.querySelector("button");
      const current=head.querySelector("[aria-current=date]");
      const limit=area.scrollWidth-width;
      const fixed=first?first.getBoundingClientRect().left-head.getBoundingClientRect().left:0;
      const fraction=(width-fixed)/Math.max(1,area.scrollWidth-fixed);
      control.max=String(limit);
      control.style.setProperty("--visible55",(100*fraction)+"%");
      const offset=current&&first?current.getBoundingClientRect().left-first.getBoundingClientRect().left:0;
      area.scrollLeft=previousWidth?area.scrollLeft*(width-fixed)/Math.max(1,previousWidth-fixed):offset;
      previousWidth=width;
      updateBar();
    };
    align();
    const observer=new ResizeObserver(align);
    observer.observe(area);
    return ()=>observer.disconnect();
  },[week,today]);
  return {grid,bar,updateBar};
}


// Keep every event, including simultaneous lessons. Only slots with activity need a row.
export function MobileWeek({days, events, today, pick, open, info, dayOf, timeOf}: Props) {
  const {grid,bar,updateBar}=useWeekScroll(days[0],today);
  const slots=new Map<string,Map<string,CalendarEvent[]>>();
  for (const event of events) {
    const key = event.allDay ? "" : timeOf(event);
    const day = dayOf(event);
    if (!days.includes(day)) continue;
    const row = slots.get(key) ?? new Map<string,CalendarEvent[]>();
    row.set(day,[...(row.get(day)||[]),event]);
    slots.set(key,row);
  }
  return <div className="week55">
   <div className="m53-week" aria-label="Agenda semanal" role="region" tabIndex={0} ref={grid} onScroll={updateBar}>
    <div className="m53-days"><span>Hora</span>{days.map((day,i)=>
      <button key={day} type="button" aria-current={today===day?"date":undefined}
       aria-label={"Abrir "+day.split("-").reverse().join("/")} onClick={()=>pick(day)}>
        {["Seg","Ter","Qua","Qui","Sex","Sáb","Dom"][i]}<b>{day.slice(-2)}</b>
      </button>)}</div>
    {!slots.size&&<p>Sem eventos nesta semana.</p>}
    {[...slots.keys()].sort().map(time=><div className="m53-slot" key={time}>
      <time>{time||"Dia inteiro"}</time>
      <div className="m53-days">{days.map(day=><div key={day} data-current={day===today||undefined}>
       {slots.get(time)?.get(day)?.map(event=>{
        const {ball,people,fixed,absent}=info(event);
        const kind=ball?"kids":people.length?"personal":"appointment";
        const names=people.map(p=>p.name+(absent(p)?" (ausente)":"")).join(", ");
        const title=names||event.summary||"Compromisso";
        return <button className="m53-event" type="button" key={event.id} data-kind={kind} data-ball={ball}
          aria-label={[day.split("-").reverse().join("/"),time||"Dia inteiro",title].join(" · ")}
          onClick={()=>open(event)}>
          {people.length?people.map(s=><span key={s.id}><StudentName name={s.name}/>{absent(s)&&<em>Ausente</em>}</span>):
            <span>{ball&&!/kids/i.test(title)&&<b>Kids</b>}{title}{fixed&&<em>Fixo</em>}</span>}
        </button>
       })}
      </div>)}</div>
    </div>)}
   </div>
   <input type="range" className="pan55" ref={bar} min="0" defaultValue="0"
     aria-label="Rolar dias da semana" onInput={e=>{if(grid.current)grid.current.scrollLeft=Number(e.currentTarget.value)}}/>
  </div>;
}
