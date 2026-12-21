import type {CSSProperties} from "react";
import type {CalendarEvent,Session,Student} from "@/types/models";

const labels={attended:"Presença",absent:"Ausência",pending:"Pendente"};
type Segment={id:string;name:string;time:string;status:keyof typeof labels};
type Day={
  timed:CalendarEvent[];
  sessions:{student:Student;session:Session}[];
  programmedStudents:Map<string,Student>;
  attendedIds:Set<string>;
  absentIds:Set<string>;
  roster:(event:CalendarEvent)=>Student[];
  formatCalendarTime:(event:CalendarEvent)=>string;
};

// The same operational sessions and students as the four counters. Rebuild
// removed Personal slots in the same order as CalendarTodayPanel, even if
// the absence was recorded much earlier than its scheduled time.
export function daySegments65({timed,sessions,programmedStudents,attendedIds,absentIds,roster,formatCalendarTime}:Day){
  const slots=new Map(timed.map(event=>[event.id,{event,ids:new Set(roster(event).map(s=>s.id))}]));
  const firstRegistration=new Map<string,number>();
  for(const {student,session} of sessions){
    const saved=Date.parse(session.finishedAt||"");
    const registered=Number.isFinite(saved)?saved:Date.parse(session.startedAt||"");
    if(Number.isFinite(registered)&&registered<(firstRegistration.get(student.id)??Infinity)){
      firstRegistration.set(student.id,registered);
    }
    const stored=session.calendarEvent;
    if(!stored||stored.allDay)continue;
    const slot=slots.get(stored.id);
    if(slot)slot.ids.add(student.id);
    else slots.set(stored.id,{event:stored,ids:new Set([student.id])});
  }

  // Count each student once. A real appointment always takes precedence
  // over an unscheduled session for the same student.
  const ordered=new Map<string,Segment>();
  function add(id:string,time:string){
    const student=programmedStudents.get(id);
    if(!student||ordered.has(id))return;
    ordered.set(id,{id,name:student.name,time,
      status:attendedIds.has(id)?"attended":absentIds.has(id)?"absent":"pending"});
  }
  const byTime=[...slots.values()].filter(({event,ids})=>!event.allDay&&ids.size&&Number.isFinite(Date.parse(event.start)));
  byTime.sort((a,b)=>Date.parse(a.event.start)-Date.parse(b.event.start)||a.event.id.localeCompare(b.event.id));
  const scheduled=new Set(byTime.flatMap(({ids})=>[...ids]));
  const untimed=[...programmedStudents.keys()].filter(id=>!scheduled.has(id));
  // Sort by registration only within the untimed group. The stable sort
  // keeps the input order for tied timestamps and legacy records.
  const stamp=(id:string)=>firstRegistration.get(id)??Number.MAX_SAFE_INTEGER;
  untimed.sort((a,b)=>stamp(a)-stamp(b));
  for(const id of untimed)add(id,"Sem horário");
  for(const {event,ids} of byTime){
    const time=formatCalendarTime(event);
    for(const id of ids)add(id,time);
  }
  return [...ordered.values()];
}

export function DayProgress64({segments}:{segments:Segment[]}){
  const total=segments.length;
  if(!total)return null;
  const attended=segments.filter(s=>s.status==="attended").length;
  const absent=segments.filter(s=>s.status==="absent").length;
  const marked=attended+absent,remaining=total-marked;
  const percent=Math.round(marked*100/total);
  return <span className="day-progress64">
    <span role="progressbar" aria-label="Alunos com registro"
      aria-valuemin={0} aria-valuemax={total} aria-valuenow={marked}
      aria-valuetext={`${marked} de ${total} com registro, ${attended} atendidos, ${absent} ausentes, ${remaining} pendentes`}>
      {marked} de {total} com registro
    </span>
    <span>{percent}%</span>
    <i role="group" aria-label="Alunos na ordem da agenda" style={{gap:`min(4px, ${25/total}%)`}}>
      {segments.map(({id,time,name,status},i)=>
        <b key={id} data-status={status} role="img" tabIndex={0}
          style={{"--position65":`${(i+.5)*100/total}%`} as CSSProperties}
          aria-label={`${i+1}º · ${time} · ${name} · ${labels[status]}`}/>)}
    </i>
  </span>;
}
