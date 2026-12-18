import type {CalendarEvent} from "@/types/models";
import {kidsInRecess} from "./calendar";
import {kidsCalendarRequest,normalizeName} from "@/lib/widget/home-source";

// Only the regular DS timetable goes on break. Never cancel an event in Google,
// hide a manually scheduled make-up, or match a Personal student by surname.
export function visibleDuringKidsBreak(event:CalendarEvent) {
  if(event.allDay||event.id.startsWith("dmp-kids:"))return true;
  const name=normalizeName(event.summary||"");
  if(/\b(reposicao|reposicoes|avulsa|extra|torneio|evento)\b/.test(name))return true;
  if(!event.kidsLesson&&!/\bkids\b|^(?:bola )?(?:vermelh[ao]|laranja|verde|amarel[ao])$/.test(name))return true;
  const info=event.kidsLesson||kidsCalendarRequest(event);
  return !info||!kidsInRecess(info.date);
}
