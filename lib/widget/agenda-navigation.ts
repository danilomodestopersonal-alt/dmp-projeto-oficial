import type {CalendarEvent,Student} from "@/types/models";
import type {WidgetEntry} from "./links";
import {calendarEventDate,getCalendarEventStudents,kidsCalendarRequest} from "./home-source";

export const agendaViews=["day","week","month","year","list"] as const;
export type AgendaView=typeof agendaViews[number];
// Legacy Android range=week remains a valid URL, but never selects a second calendar.
export function widgetCalendarRange(target:WidgetEntry,preferred:string|null):AgendaView{
 return target.kind==="agenda"?(agendaViews.includes(preferred as AgendaView)?preferred as AgendaView:"week"):"day";
}
export type WidgetOccurrence={id:string;date:string};
export function widgetOccurrenceDestination(event:CalendarEvent,students:Student[],target:WidgetOccurrence){
 if(event.id!==target.id||event.cancelled||calendarEventDate(event)!==target.date)return "history";
 if(kidsCalendarRequest(event))return "kids";
 return getCalendarEventStudents(event,students).length?"students":"appointment";
}
