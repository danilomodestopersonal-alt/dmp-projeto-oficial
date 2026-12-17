import {createHash, createHmac, timingSafeEqual} from "node:crypto";
import type {CalendarEvent, Student} from "@/types/models";
import type {KidsData} from "@/types/kids";
import {calendarEventDate, getCalendarEventStudents, kidsCalendarRequest, matchCalendarEvents} from "@/lib/widget/home-source";
import {dayKey} from "@/lib/widget/today";
import {officialPeople} from "@/lib/widget/summary";
import {occurrenceState} from "@/lib/widget/attendance-state";
import {actionTarget,prepareStudentAction} from "@/lib/widget/student-action";
import {widgetAgenda,widgetCommitments} from "@/lib/widget/v2";
import {mergeAgendaMirrors} from "@/lib/widget/agenda-mirrors";

export class Deny extends Error { constructor(public status=409){super("Watch");} }
export function check(ok:unknown,status=409):asserts ok {if(!ok)throw new Deny(status);}
export function validDay(s:string) {
  return typeof s==="string" && /^20\d\d-(0[1-9]|1[0-2])-([0-2]\d|3[01])$/.test(s) &&
    Number.isFinite(Date.parse(s+"T12:00:00Z")) && new Date(s+"T12:00:00Z").toISOString().slice(0,10)===s;
}
// A separate subkey for each purpose. No DB token or Google credential leaves the server.
function sign(purpose:string,...values:unknown[]) {
  const root=process.env.GOOGLE_CLIENT_SECRET;check(root,503);
  const key=createHmac("sha256",root).update("DMP-Watch/1.4/"+purpose).digest();
  return createHmac("sha256",key).update(JSON.stringify(values)).digest("hex");
}
export function equal(x:unknown,y:string){return typeof x==="string" && x.length===y.length &&
  /^[a-f0-9.]+$/.test(x) && timingSafeEqual(Buffer.from(x),Buffer.from(y));}
const lifetime=90*86400000;
export function challenge(id:string,nonce:string,t:number,afterClass=false){
  check(/^[a-f0-9]{64}$/.test(nonce)&&Number.isSafeInteger(t),400);
  return id+"."+t+"."+nonce+"."+sign(afterClass?"request-ended":"request",id,nonce,t);
}
export function decodeTicket(ticket:string,now:number) {
  check(typeof ticket==="string"&&ticket.length<220,400);
  const [id,stamp,nonce,sig,...extra]=ticket.split(".");
  check(/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(id)&&!extra.length&&/^\d{13}$/.test(stamp)&&/^[a-f0-9]{64}$/.test(sig),400);
  const afterClass=equal(ticket.replace(/-/g,""),challenge(id,nonce,+stamp,true).replace(/-/g,""));
  check((afterClass||equal(ticket.replace(/-/g,""),challenge(id,nonce,+stamp).replace(/-/g,"")))&&+stamp<=now&&now-Number(stamp)<600000,403);
  return {id,stamp,nonce,afterClass};
}
export const approval=(ticket:string)=>sign("browser-approval",ticket).slice(0,16);
export function issue(id:string,ticket:string,code:string,now:number) {
  const c=decodeTicket(ticket,now);
  check(id===c.id&&equal(code,approval(ticket)),403);
  const end=Number(c.stamp)+lifetime;
  return end+"."+sign(c.afterClass?"grant-ended":"grant",id,end);
}
export function granted(id:string,g:unknown,t:number,requireEnded=false){
  if(typeof g!=="string"||!/^\d{13}\.[a-f0-9]{64}$/.test(g))return false;
  const [end,sig]=g.split(".");
  return +end>t&&+end<=t+lifetime&&
    (equal(sig,sign("grant-ended",id,+end))||(!requireEnded&&equal(sig,sign("grant",id,+end))));
}
const clean=(s:string,alt:string)=>!s||/https?:|www\.|@|dmpw_|bearer\s|(?:\d[ .()+-]*){8}/i.test(s)?alt:
  s.replace(/[\x00-\x1f\x7f]/g," ").replace(/\s+/g," ").trim().slice(0,52)||alt;
function label(s:Student) {
  const a=clean(s.name,"Aluno").split(" ");
  return a[0]+(a.length>1?" "+a[a.length-1][0]+".":"");
}
function clock(date:string){return new Intl.DateTimeFormat("sv-SE",{timeZone:"America/Sao_Paulo",hour:"2-digit",minute:"2-digit",hour12:false}).format(new Date(date));}
type Note={id:string;title:string;dueDate:string;dueTime:string};
export type Data14={students:Student[];google:CalendarEvent[];kids:KidsData|null;notes:Note[]};
// The monthly view needs dates only. Avoid projecting the entire month once per day.
export function commitmentDates(data:Data14,from:string,to:string){
  const {google,notes,students,kids}=data;
  const dates=new Set(notes.filter(n=>n.dueDate>=from&&n.dueDate<=to).map(n=>n.dueDate));
  const byDate=new Map<string,CalendarEvent[]>(), candidates=new Set<string>();
  for(const event of matchCalendarEvents(google.filter(e=>!e.cancelled),students)){
    const d=calendarEventDate(event);
    if(d<from||d>to||dates.has(d))continue;
    const events=byDate.get(d)||[];events.push(event);byDate.set(d,events);
    if(!kidsCalendarRequest(event)&&!getCalendarEventStudents(event,students).length)candidates.add(d);
  }
  for(const d of candidates){
    if(widgetAgenda(students,byDate.get(d)!,kids,d).some(e=>e.type==="Compromisso"&&!e.historyOnly))dates.add(d);
  }
  return [...dates].sort();
}
// "active" keeps its 1.4 meaning. A finished slot is a separate authorization
// window opened only by a fresh 1.5 request on the same São Paulo civil day.
function started(data:Data14,day:string,now:number,afterClass:boolean){
  if(day!==dayKey(new Date(now)))return [];
  const {students,google}=data;
  const all=matchCalendarEvents(google.filter(x=>!x.cancelled),students);
  return all.flatMap(e=>{
    const start=Date.parse(e.start),end=Date.parse(e.end),finished=end<=now;
    if(e.allDay||!e.id||kidsCalendarRequest(e)||calendarEventDate(e)!==day||
       all.filter(x=>x.id===e.id).length!==1||!(start<=now && start<end)||(!afterClass&&finished))return [];
    const roster=getCalendarEventStudents(e,students);
    if(!roster.length||roster.length>3||new Set(roster.map(s=>s.id)).size!==roster.length)return [];
    return roster.map(s=>({s,e,roster,finished}));
  });
}
type Slot=ReturnType<typeof started>[number];
function eligible({s,e,roster}:Slot,data:Data14,day:string){
  // Do not choose between two identical labels, missing links or contradictory records.
  return s.status==="ACTIVE"&&data.students.filter(x=>x.id===s.id).length===1&&label(s)!=="Aluno"&&
    roster.filter(x=>label(s)===label(x)).length===1&&
    occurrenceState(s,e.id,day).state==="pending"&&
    !(s.sessions||[]).some(x=>x.date===day&&x.source==="ABSENCE"&&x.absenceMode==="ADVANCE_CANCELLATION")&&
    !(data.students.some(p=>p.sessions?.some(x=>x.date===day&&x.calendarEvent?.id===e.id&&
      (Date.parse(x.calendarEvent.start)!==Date.parse(e.start)||Date.parse(x.calendarEvent.end)!==Date.parse(e.end)))));
}
function proof(device:string,slot:Slot,t:number) {
  const {s,e,roster}=slot;
  // Never turn an in-progress confirmation into a post-class one at the boundary.
  return sign(slot.finished?"personal-ended":"personal",device,t,e.id,e.start,e.end,e.etag,s.id,roster.map(p=>[p.id,p.name]),s.sessions?.map(x=>x.id));
}
export function snapshot(data:Data14,day:string,device:string,canWrite:boolean,now:number,afterClass=false,canWriteFinished=canWrite){
  const {students,google,kids,notes}=data;
  const live=google.filter(x=>!x.cancelled);
  const slots=started(data,day,now,afterClass===true);
  const projected=widgetAgenda(students,live,kids,day);
  const tasks=widgetCommitments(notes.filter(n=>n.dueDate===day));
  const rows=mergeAgendaMirrors(projected,tasks,live)
    .filter(x=>x.date===day).sort((a,b)=>(a.start||"").localeCompare(b.start||""))
    .map(item=>{
      const personal=item.type==="Personal" && "studentStates" in item;
      const slot=personal&&!item.historyOnly?slots.find(x=>x.e.id===item.id):undefined;
      const people=personal?item.studentIds.map((id,i)=>{
        const s=students.find(x=>x.id===id);
        const state=item.studentStates.find(x=>x.studentId===id)?.state||"unknown";
        const option=slots.find(x=>x.e.id===item.id&&x.s.id===id);
        const allow=!!s&&canWrite&&state==="pending"&&option&&(!option.finished||canWriteFinished)&&!item.historyOnly&&
          item.start===clock(option.e.start)&&eligible(option,data,day)&&
          !slots.some(o=>o.e.id!==item.id&&clock(o.e.start)===item.start&&label(o.s)===label(s));
        return {name:s?label(s):"Aluno "+(i+1),state,
          ...(allow&&option?{ref:proof(device,option,now)}:{})};
      }):[];
      return {time:item.start||"Dia",end:item.end||"",title:personal?"Personal":item.type==="Compromisso"?clean(item.title,"Compromisso"):"Kids "+(item.category||""),
        people,active:!!slot&&!slot.finished,...(afterClass===true&&slot?.finished?{finished:true}:{})};
    });
  const events=matchCalendarEvents(live.filter(e=>calendarEventDate(e)===day),students);
  const sessions=students.flatMap(student=>(student.sessions||[]).filter(s=>s.date===day).map(session=>({student,session})));
  const sets=officialPeople(events,students,sessions);
  const lists=[sets.programmed,sets.attended,sets.absent,sets.remaining].map(group=>group.map(s=>{
    const evt=events.find(e=>!e.allDay&&!kidsCalendarRequest(e)&&getCalendarEventStudents(e,students).some(p=>p.id===s.id));
    const start=evt?.start||sessions.find(x=>s.id===x.student.id)?.session.calendarEvent?.start;
    return {time:start&&Number.isFinite(Date.parse(start))?clock(start):"",name:label(s)};
  }).sort((a,b)=>a.time.localeCompare(b.time)));
  return {day,stamp:now,canWrite,rows,lists};
}
export function record(data:Data14,device:string,body:{day:string;stamp:number;ref:string;action:string;afterClass?:boolean},now:number){
  const {day,stamp,ref,action}=body;
  check(action==="presence"||action==="absence",400);
  check(validDay(day)&&day===dayKey(new Date(now))&&Number.isSafeInteger(stamp)&&stamp<=now&&now-stamp<120000);
  const afterClass=body.afterClass===true;
  const options=started(data,day,now,afterClass).filter(x=>equal(ref,proof(device,x,stamp)));
  check(options.length===1&&eligible(options[0],data,day));
  const {s,e}=options[0];
  const live=snapshot(data,day,device,true,stamp,afterClass);
  check(live.rows.flatMap(r=>r.people).filter(p=>p.ref===ref).length===1);
  const target=actionTarget({kind:"student-action",id:e.id,date:day,time:clock(e.start),studentId:s.id,action});
  const id="widget:"+createHash("sha256").update(JSON.stringify([s.id,e.id,day])).digest("hex");
  const result=prepareStudentAction(data.students,data.google,target,id);
  check(!result.already&&result.session.source===(action==="presence"?"ATTENDANCE":"ABSENCE"));
  check(action!=="absence"||result.session.absenceMode==="KEEP_OCCURRENCE");
  return result.students;
}
