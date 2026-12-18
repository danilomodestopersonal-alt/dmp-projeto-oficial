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
  for(const {student,session} of sessions){
    const stored=session.calendarEvent;
    if(!stored||stored.allDay)continue;
    const slot=slots.get(stored.id);
    if(slot)slot.ids.add(student.id);
    else slots.set(stored.id,{event:stored,ids:new Set([student.id])});
  }

  // A student is counted once, at their first slot. A legacy unscheduled
  // record has no appointment time, so never use the time of data entry.
  const ordered=new Map<string,Segment>();
  function add(id:string,time:string){
    const student=programmedStudents.get(id);
    if(!student||ordered.has(id))return;
    ordered.set(id,{id,name:student.name,time,
      status:attendedIds.has(id)?"attended":absentIds.has(id)?"absent":"pending"});
  }
  const byTime=[...slots.values()].filter(({event,ids})=>ids.size&&Number.isFinite(Date.parse(event.start)));
  byTime.sort((a,b)=>Date.parse(a.event.start)-Date.parse(b.event.start)||a.event.id.localeCompare(b.event.id));
  for(const {event,ids} of byTime){
    const time=formatCalendarTime(event);
    for(const id of ids)add(id,time);
  }
  for(const id of programmedStudents.keys())add(id,"Sem horário");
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
