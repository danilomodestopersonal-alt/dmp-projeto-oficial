import {fixedOccurrences,validDay} from "@/lib/appointments/fixed";
import {kidsLessonClass} from "@/lib/kids/class-history";
import {taughtBySubstitute} from "@/lib/kids/personal-teaching";
import {starts87,hourLater87} from "@/lib/schedule86/shared";
import {matchCalendarEvents,getCalendarEventStudents} from "@/lib/widget/home-source";
import type {KidsData} from "@/types/kids";
import type {CalendarEvent,Student} from "@/types/models";
import {conflict,midnight} from "./week52";
async function read(url:string){
 const r=await fetch(url,{cache:"no-store"});
 if(!r.ok)throw Error("Não foi possível conferir toda a agenda. Atualize antes de salvar.");
 return r.json();
}
const oneDay=86_400_000;
type Lesson={students:Student[];ids:string[]};
export async function checkSlot(date:string,start:string,end:string,until:string,repeat:boolean,lesson?:Lesson){
 if(lesson){
  if(!starts87.includes(start))throw Error("Escolha um horário de início entre 00:00 e 22:30.");
  end=hourLater87(start);
 }
 if(!validDay(date)||!start||!end||end<=start)throw Error("Confira a data e o intervalo de início e fim.");
 const days=repeat?(midnight(until)-midnight(date))/oneDay+1:1;
 if(repeat&&(!validDay(until)||!(days>=1&&days<=370)))throw Error("Informe o fim da série em até 370 dias para conferir cada ocorrência.");
 const [remote,fixed,kids]=await Promise.all([read("/api/google/calendar?date="+date+"&days="+days),read("/api/appointments"),read("/api/kids")]);
 if(!Array.isArray(remote.events)||remote.events.length>=5000||remote.range?.date!==date||remote.range.days!==days||!fixed.data?.series||!kids.data?.lessons)
   throw Error("Agenda incompleta. Recarregue antes de tentar novamente.");
 const data:KidsData=kids.data;
 const personal=lesson?.ids.length&&lesson.ids.every(id=>lesson.students.some(s=>s.status==="ACTIVE"&&s.id===id))?lesson:null;
 // Only overlapping Personal lessons with distinct students and starts are
 // compatible. Keep all uncertain events, Kids and fixed appointments blocking.
 const startsAt=Number(start.slice(0,2))*60+Number(start.slice(3));
 const events:CalendarEvent[]=personal?matchCalendarEvents(remote.events,personal.students).filter(e=>{
   if(e.allDay||e.cancelled)return true;
   const minute=Math.floor((Date.parse(e.start)-midnight(date))/60000)%1440;
   if(minute===startsAt)return true;
   const people=getCalendarEventStudents(e,personal.students);
   return !people.length||people.some(s=>personal.ids.includes(s.id));
 }):[...remote.events];
 for(let d=0;d<days;d+=7){
  const day=new Date(midnight(date)+d*oneDay).toISOString().slice(0,10);
  const at=(t:string)=>day+"T"+t+":00-03:00";
  const busy=[...events,...fixedOccurrences(fixed.data,day).map(o=>({...o,summary:o.title}))];
  for(const item of data.lessons.filter(l=>l.date===day&&!taughtBySubstitute(l)&&!["CANCELLED","HOLIDAY"].includes(l.status))){
    const group=kidsLessonClass(data,item);
    const a=item.replacementStartTime||group?.startTime,b=item.replacementEndTime||group?.endTime;
    if(!a||!b)throw Error("Horário Kids indisponível em "+day+". Confira a aula.");
    busy.push({id:item.id,summary:"Aula Kids",start:at(a),end:at(b)});
  }
  const clash=conflict(busy,Date.parse(at(start)),Date.parse(at(end)));
  if(clash)throw Error("Conflito em "+day.split("-").reverse().join("/")+" com "+clash.summary+". Escolha outro intervalo ou edite o horário existente.");
 }
}
