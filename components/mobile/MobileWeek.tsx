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

// Keep every event, including simultaneous lessons. Only slots with activity need a row.
export function MobileWeek({days, events, today, pick, open, info, dayOf, timeOf}: Props) {
  const slots=new Map<string,Map<string,CalendarEvent[]>>();
  for (const event of events) {
    const key = event.allDay ? "" : timeOf(event);
    const day = dayOf(event);
    if (!days.includes(day)) continue;
    const row = slots.get(key) ?? new Map<string,CalendarEvent[]>();
    row.set(day,[...(row.get(day)||[]),event]);
    slots.set(key,row);
  }
  return <div className="m53-week" aria-label="Agenda semanal">
    <div className="m53-days">{days.map((day,i)=>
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
          {people.length?people.map(s=><span key={s.id}>{s.name}{absent(s)&&<em>Ausente</em>}</span>):
            <span>{ball&&!/kids/i.test(title)&&<b>Kids</b>}{title}{fixed&&<em>Fixo</em>}</span>}
        </button>
       })}
      </div>)}</div>
    </div>)}
  </div>;
}
