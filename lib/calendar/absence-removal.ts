import type {AbsenceMode} from "./absence-policy";
import {createHash} from "node:crypto";
import {calendarRoster,ROSTER_KEY,rosterIds,rosterSummary,type RosterEdit} from "./roster";
import {matchCalendarEvents,kidsCalendarRequest} from "../widget/home-source";
import type {CalendarEvent,Student} from "../../types/models";

export const ABSENCE_MARKER="dmpAbsenceRemovalV1";
export type AbsenceOperation={mode?:AbsenceMode;key:string;studentId:string;event:CalendarEvent;state:"pending"|"confirmed"|"conflict";message:string;updatedAt:string;repairEmpty?:boolean};
export const absenceKey=(studentId:string,eventId:string)=>createHash("sha256").update(JSON.stringify([studentId,eventId])).digest("hex");
export class AbsenceConflict extends Error {}
// Only fields relevant to ownership, participants and occurrence identity. No credentials.
function fingerprint(e:any){const privateFields={...e.extendedProperties?.private};delete privateFields[ABSENCE_MARKER];return createHash("sha256").update(JSON.stringify([e.summary||"",e.description||"",e.location||"",e.start,e.end,e.recurringEventId||"",e.originalStartTime||null,e.recurrence||[],e.attendees||[],Object.entries(privateFields).sort(([a],[b])=>a.localeCompare(b))])).digest("hex");}
/** A cancellation is restorable only with the exact DMP empty-roster receipt.
 * Missing/tombstone metadata or any change in the recorded fields fails closed.
 * This deliberately does not infer ownership from a local absence alone. */
export function cancelledByAbsence(event:any,studentId:string):boolean{
 try{
  if(event.status!=="cancelled"||!event.id||!event.etag)return false;
  const fields=event.extendedProperties?.private||{},marker=JSON.parse(fields[ABSENCE_MARKER]||"null"),single=calendarRoster(fields).single;
  if(!marker||typeof marker.rootEtag!=="string"||!marker.rootEtag||marker.signature!==fingerprint(event)||!Array.isArray(marker.removed)||!marker.removed.includes(absenceKey(studentId,event.id)))return false;
  return !!single&&single.scope==="single"&&single.eventId===event.id&&single.ids.length===0&&single.add.length===0&&single.remove.length===1&&single.op==="absence-"+absenceKey(single.remove[0],event.id).slice(0,48)&&marker.removed.includes(absenceKey(single.remove[0],event.id));
 }catch{return false;}
}
export async function removeAbsentParticipant(op:AbsenceOperation,students:Student[],token:string,request:typeof fetch=fetch):Promise<CalendarEvent>{
 if(op.mode==="KEEP_OCCURRENCE")throw new AbsenceConflict("Esta ausência preserva a ocorrência no Google; não há retirada para repetir.");
 const url=(id:string)=>"https://www.googleapis.com/calendar/v3/calendars/primary/events/"+encodeURIComponent(id);
 const read=async(id:string)=>{const r=await request(url(id),{headers:{authorization:`Bearer ${token}`},cache:"no-store",signal:AbortSignal.timeout(15000)});if(r.status===404||r.status===410)throw new AbsenceConflict("A ocorrência não está disponível no Google. Confira manualmente; a ausência foi preservada.");if(!r.ok)throw Error(`Google não pôde ser consultado (HTTP ${r.status}). Tente novamente.`);const e=await r.json();if(e.id!==id)throw new AbsenceConflict("Identidade da ocorrência divergente.");return e;};
 const event=await read(op.event.id);
 if(!students.some(s=>s.id===op.studentId&&s.sessions.some(a=>a.source==="ABSENCE"&&a.calendarEvent?.id===op.event.id)))throw new AbsenceConflict("Ausência não confirmada no DMP.");
 if(event.status==="cancelled")return {...op.event,cancelled:true,matchedStudentId:null,matchedStudentIds:[]};
 if(event.status==="cancelled"||event.start?.date||event.recurrence?.length||!event.etag||Date.parse(event.start?.dateTime)!==Date.parse(op.event.start)||Date.parse(event.end?.dateTime)!==Date.parse(op.event.end))throw new AbsenceConflict("A ocorrência foi cancelada ou teve seu horário alterado. Revise na Agenda; nenhuma alteração foi aplicada.");
 const parent=event.recurringEventId?await read(event.recurringEventId):null;
 const mapped:CalendarEvent={id:event.id,etag:event.etag,summary:event.summary||"",description:event.description||"",location:event.location||"",start:event.start.dateTime,end:event.end.dateTime,recurringEventId:event.recurringEventId,originalStartTime:event.originalStartTime?.dateTime,calendarRoster:calendarRoster(event.extendedProperties?.private,parent?.extendedProperties?.private)};
 if(kidsCalendarRequest(mapped))throw new AbsenceConflict("Esta operação é exclusiva de aulas Personal. Use a chamada Kids.");
 const projected=matchCalendarEvents([mapped],students)[0];const current=projected.matchedStudentIds||[];
 let marker:any;try{marker=JSON.parse(event.extendedProperties?.private?.[ABSENCE_MARKER]||"null");}catch{throw new AbsenceConflict("Metadados da ocorrência inválidos. Revise manualmente.");}
 const ownVersion=marker?.signature===fingerprint(event)&&Array.isArray(marker.removed);
 // Legacy releases confirmed participant removal but left an empty live instance.
 // Repair is explicit, versioned and requires the original DMP removal signature.
 if(op.repairEmpty){
  const single=mapped.calendarRoster?.single;
  if(event.etag!==op.event.etag)throw new AbsenceConflict("A ocorrência mudou desde a conferência. Atualize a Agenda antes de corrigir.");
  if(!ownVersion||!marker.removed.includes(op.key)||!single||single.scope!=="single"||single.eventId!==event.id||!single.op.startsWith("absence-")||single.ids.length!==0||rosterIds(mapped,current).length!==0||current.length!==0)throw new AbsenceConflict("Não foi confirmada uma ocorrência vazia deixada por ausência. Nenhum evento foi cancelado.");
 }
 // A lost response is safe to retry, but never remove somebody who was re-added later.
 if(ownVersion&&marker.removed.includes(op.key)&&!current.includes(op.studentId)&&current.length>0)return projected;
 if(event.etag!==op.event.etag&&!(ownVersion&&marker.rootEtag===op.event.etag))throw new AbsenceConflict("A aula mudou desde a solicitação. Atualize e revise os participantes na Agenda antes de tentar novamente.");
 if(!current.includes(op.studentId)&&!(ownVersion&&current.length===0&&marker.removed.includes(op.key)))return projected;
 if(!students.some(s=>s.id===op.studentId&&s.sessions.some(a=>a.source==="ABSENCE"&&a.calendarEvent?.id===op.event.id)))throw new AbsenceConflict("Ausência não confirmada no DMP. Nenhum participante foi retirado.");
 const ids=current.filter(id=>id!==op.studentId);const roster=mapped.calendarRoster!;
 if(rosterIds(mapped,current).some(id=>!current.includes(id)))throw new AbsenceConflict("Há participantes não reconhecidos nesta ocorrência. Revise a Agenda; nenhum participante foi retirado.");
 const edit:RosterEdit={op:"absence-"+op.key.slice(0,48),at:Math.max(Date.now(),(roster.single?.at||0)+1,...roster.rules.map(r=>r.at+1)),from:mapped.originalStartTime||mapped.start,scope:"single",eventId:event.id,ids,add:[],remove:[op.studentId]};
 const privateFields={...event.extendedProperties?.private,[ROSTER_KEY]:JSON.stringify(edit)};
 const summary=ids.length?rosterSummary(event.summary||"",current,ids,students):event.summary||"Aula";
 const next={...event,...(!ids.length?{status:"cancelled"}:{}),summary,extendedProperties:{...event.extendedProperties,private:privateFields}};
 privateFields[ABSENCE_MARKER]=JSON.stringify({rootEtag:ownVersion?marker.rootEtag:event.etag,removed:[...new Set<string>([...(ownVersion?marker.removed:[]),op.key])],signature:fingerprint(next)});
 if(Object.values(privateFields).some(v=>new TextEncoder().encode(String(v)).length>1024)||Object.keys(privateFields).length>280)throw new AbsenceConflict("Limite de metadados atingido. Revise a ocorrência manualmente.");
 if(parent&&(await read(parent.id)).etag!==parent.etag)throw new AbsenceConflict("A série mudou durante a conferência. Nenhuma alteração aplicada.");
 const body={...(!ids.length?{status:"cancelled"}:{}),summary,extendedProperties:{private:privateFields}};
 try{const r=await request(url(event.id),{method:"PATCH",headers:{authorization:`Bearer ${token}`,"Content-Type":"application/json","If-Match":event.etag},body:JSON.stringify(body),signal:AbortSignal.timeout(15000)});if(r.status===412)throw new AbsenceConflict("A aula mudou durante a gravação. Revise na Agenda.");if(!r.ok)throw Error(`Google recusou a retirada (HTTP ${r.status}). A ausência permanece salva.`);}catch(error){if(error instanceof AbsenceConflict)throw error;const check=await read(event.id);if(!(ids.length===0&&check.status==="cancelled")&&check.extendedProperties?.private?.[ABSENCE_MARKER]!==privateFields[ABSENCE_MARKER])throw error;}
 const check=await read(event.id);
 if(ids.length===0){if(check.status!=="cancelled")throw new AbsenceConflict("Cancelamento não confirmado. Confira a ocorrência antes de tentar novamente.");return {...mapped,cancelled:true,matchedStudentId:null,matchedStudentIds:[]};}
 if(check.extendedProperties?.private?.[ABSENCE_MARKER]!==privateFields[ABSENCE_MARKER]||fingerprint(check)!==fingerprint(next))throw new AbsenceConflict("A resposta não confirmou a versão esperada. Revise a ocorrência.");
 return matchCalendarEvents([{...mapped,etag:check.etag,summary:check.summary,calendarRoster:calendarRoster(check.extendedProperties?.private,parent?.extendedProperties?.private)}],students)[0];
}
