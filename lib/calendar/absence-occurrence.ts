import type {CalendarEvent,Student} from "@/types/models";
import {AbsenceConflict} from "./absence-removal";
import {calendarRoster} from "./roster";
import {matchCalendarEvents,kidsCalendarRequest} from "../widget/home-source";
export async function verifyAbsenceOccurrence(snapshot:CalendarEvent,studentId:string,students:Student[],token:string,request:typeof fetch=fetch):Promise<CalendarEvent>{
 const read=async(id:string)=>{
  const r=await request("https://www.googleapis.com/calendar/v3/calendars/primary/events/"+encodeURIComponent(id),{headers:{authorization:`Bearer ${token}`},cache:"no-store",signal:AbortSignal.timeout(15000)});
  if(r.status===404||r.status===410)throw new AbsenceConflict("Esta ocorrência não está mais disponível. Atualize a Agenda antes de registrar a ausência.");
  if(!r.ok)throw Error("Não foi possível conferir a aula no Google. Tente novamente; nenhuma ausência nova foi salva.");
  const e=await r.json();if(e.id!==id)throw new AbsenceConflict("Identidade da ocorrência divergente.");return e;
 };
 const e=await read(snapshot.id);
 if(e.status==="cancelled"||e.start?.date||e.recurrence?.length||!e.etag||e.etag!==snapshot.etag||Date.parse(e.start?.dateTime)!==Date.parse(snapshot.start)||Date.parse(e.end?.dateTime)!==Date.parse(snapshot.end))throw new AbsenceConflict("A aula mudou. Atualize a Agenda antes de registrar a ausência.");
 const parent=e.recurringEventId?await read(e.recurringEventId):null;
 if(parent?.status==="cancelled")throw new AbsenceConflict("A série foi cancelada. Atualize a Agenda.");
 const mapped:CalendarEvent={...snapshot,summary:e.summary||"",description:e.description||"",location:e.location||"",recurringEventId:e.recurringEventId,originalStartTime:e.originalStartTime?.dateTime,calendarRoster:calendarRoster(e.extendedProperties?.private,parent?.extendedProperties?.private)};
 const matched=matchCalendarEvents([mapped],students)[0];
 if(kidsCalendarRequest(mapped)||!students.some(s=>s.id===studentId&&s.status==="ACTIVE")||!matched.matchedStudentIds?.includes(studentId))throw new AbsenceConflict("Aluno ou aula mudou. Confira o atendimento Personal antes de registrar a ausência.");
 return matched;
}
