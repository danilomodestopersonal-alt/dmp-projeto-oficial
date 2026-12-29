import {useState,type ReactNode} from "react";
import {taskColumns79} from "./TaskBoard79";
import "./reminders83.css";

type Task = {id:string; title?:string; text:string; done:boolean; dueDate?:string; dueTime?:string};
type Actions<T extends Task> = {
  busy:boolean; today:string; edit:(note:T)=>void; complete:(note:T)=>void; remove:(note:T)=>void;
  priority:(note:T)=>number;
};

const paths={
  bell:"M18 9a6 6 0 0 0-12 0c0 5-2.5 6-2.5 7.5 0 .9 1 1 1.6 1h13.8c.6 0 1.6-.1 1.6-1C20.5 15 18 14 18 9ZM10 20a2.3 2.3 0 0 0 4 0M12 2v1",
  check:"M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM7 12l3.4 3.4L17 9",
  next:"M4 5h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1ZM7 3v4m10-4v4M3 10h18m-12 5h6m-2-2 2 2-2 2",
  today:"M4 5h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1ZM7 3v4m10-4v4M3 10h18m-13 5 2.5 2.5L16 13",
  inbox:"M3 13l4-9h10l4 9v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1ZM3 13h5l2 3h4l2-3h5",
  late:"M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 7v6m0 3v.3",
  clock:"M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 6v6l4 2",
  plus:"M5 12h14M12 5v14", close:"M6 6l12 12M6 18 18 6",
  flag:"M5 21V4q3-2 7 0t7 0v10q-3 2-7 0t-7 0",
  open:"M7 17 17 7M6 7h11v11", more:"M5 12h.1M12 12h.1M19 12h.1"
};
function Glyph({kind}:{kind:keyof typeof paths}) {
  return <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={kind==="more"?3.5:2} strokeLinecap="round" strokeLinejoin="round"><path d={paths[kind]}/></svg>;
}
export function ReminderHead83({expanded,toggle}:{expanded:boolean;toggle:()=>void}){
  return <header className="r83-head todoist-inbox-widget">
    <h2><span><Glyph kind="bell"/></span>Lembretes</h2>
    <button type="button" aria-expanded={expanded} aria-controls="desk-compose" onClick={toggle}>
      <Glyph kind={expanded?"close":"plus"}/>{expanded?"Recolher":"Nova tarefa"}
    </button>
  </header>;
}
export function TodoistLabel83(){
  return <><svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true"><rect x="1" y="1" width="22" height="22" rx="5" fill="#de4839"/><path d="M4 7.6 8.7 10 19 5.2M4 12l4.7 2.4L19 9.6M4 16.4l4.7 2.4L19 14" fill="none" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>Abrir Todoist<Glyph kind="open"/></>;
}

function dateAfter(today:string) {
  const d=new Date(today+"T12:00:00Z");
  d.setUTCDate(d.getUTCDate()+1);
  return d.toISOString().slice(0,10);
}
export function groups83<T extends Task>(items:T[],today:string){
  const {scheduled,inbox}=taskColumns79(items);
  const tomorrow=dateAfter(today);
  const date=(n:T)=>n.dueDate!.slice(0,10);
  return [
    {tone:"late",title:"Em atraso",items:scheduled.filter(n=>date(n)<today)},
    {tone:"today",title:"Hoje",items:scheduled.filter(n=>date(n)===today)},
    {tone:"next",title:"Amanhã",items:scheduled.filter(n=>date(n)===tomorrow)},
    {tone:"next",title:"Próximos dias",items:scheduled.filter(n=>date(n)>tomorrow)},
    {tone:"inbox",title:"Sem data",items:inbox}
  ] as const;
}
function badge(note:Task,showDate:boolean,today:string){
  const d=note.dueDate?.slice(0,10);
  if(!d)return "";
  return [showDate?d.slice(8)+"/"+d.slice(5,7)+(today.slice(0,4)!==d.slice(0,4)?"/"+d.slice(2,4):""):"",note.dueTime?.slice(0,5)].filter(Boolean).join(" · ");
}
export function ReminderList83<T extends Task>({notes,actions:a,loaded,error,children}:{
  notes:T[];actions:Actions<T>;loaded:boolean;error:boolean;children:ReactNode;
}){
  const [open,setOpen]=useState<string|null>(null);
  const [expanded,setExpanded]=useState<string[]>([]);
  const groups=groups83(notes,a.today);
  const total=groups.reduce((sum,g)=>sum+g.items.length,0);
  return <>
    {groups.map(g=>{
      if(!g.items.length)return null;
      const full=expanded.includes(g.title);
      const more=g.items.length-3;
      return <section className="r83-group" key={g.title} data-tone={g.tone} aria-label={g.title}>
        <h3><Glyph kind={g.tone}/>{g.title}<span>{g.items.length}</span></h3>
        <ul>{g.items.slice(0,full?undefined:3).map(note=>{
          const name=note.title||"Sem título",priority=a.priority(note);
          const time=badge(note,g.tone==="late"||g.title==="Próximos dias",a.today);
          const active=open===note.id;
          return <li key={note.id}>
            <div className="todoist-task-row r83-row">
              <button type="button" className="r83-check" aria-label={"Concluir "+name} disabled={a.busy} onClick={()=>a.complete(note)}><span/></button>
              <button type="button" className="r83-copy" aria-label={"Editar "+name+(time?", "+time:g.tone==="inbox"?", definir data":"")} onClick={()=>{setOpen(null);a.edit(note)}}>
                <span className="r83-text"><strong>{name}</strong>
                  {note.text&&<small>{note.text}</small>}
                </span>
                {priority<4&&<span data-priority={priority} aria-label={"Prioridade "+priority}><Glyph kind="flag"/></span>}
                {time&&<span className="r83-time">{!time.includes("/")&&<Glyph kind="clock"/>}{time}</span>}
                {g.tone==="inbox"&&<span className="r83-time">Definir data</span>}
              </button>
              <button type="button" className="r83-more" aria-label={"Mais ações de "+name} aria-expanded={active} onClick={()=>setOpen(active?null:note.id)}><Glyph kind="more"/></button>
            </div>
            {active&&<div className="r83-tools">
              <button type="button" onClick={()=>{setOpen(null);a.edit(note)}}>Editar</button>
              <a target="_blank" rel="noreferrer" href={"https://app.todoist.com/app/task/"+encodeURIComponent(note.id)}>Abrir no Todoist<Glyph kind="open"/></a>
              <button type="button" disabled={a.busy} onClick={()=>{setOpen(null);a.remove(note)}}>Excluir</button>
            </div>}
          </li>;
        })}</ul>
        {more>0&&<button type="button" className="r83-expand" aria-expanded={full} onClick={()=>setExpanded(prev=>full?prev.filter(t=>t!==g.title):[...prev,g.title])}>{full?"Mostrar menos":"Ver mais "+more}</button>}
      </section>;
    })}
    <footer className="r83-foot">
      <span role="status">{total?total+(total===1?" pendente":" pendentes"):error?"":!loaded?"Carregando…":<><Glyph kind="check"/>Tudo em dia</>}</span>
      {children}
    </footer>
  </>;
}
