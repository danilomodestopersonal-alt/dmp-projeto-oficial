import {fixedOccurrences,validDay} from "@/lib/appointments/fixed";
import {kidsLessonClass} from "@/lib/kids/class-history";
import {taughtBySubstitute} from "@/lib/kids/personal-teaching";
import type {KidsData} from "@/types/kids";
import type {CalendarEvent} from "@/types/models";
import {conflict,midnight} from "./week52";
async function read(url:string){
 const r=await fetch(url,{cache:"no-store"});
 if(!r.ok)throw Error("Não foi possível conferir toda a agenda. Atualize antes de salvar.");
 return r.json();
}
export async function checkSlot(date:string,start:string,end:string,until:string,repeat:boolean){
 if(!validDay(date)||!start||!end||end<=start)throw Error("Confira a data e o intervalo de início e fim.");
 const days=repeat?(midnight(until)-midnight(date))/86400000+1:1;
 if(repeat&&(!validDay(until)||!(days>=1&&days<=370)))throw Error("Informe o fim da série em até 370 dias para conferir cada ocorrência.");
 const [remote,fixed,kids]=await Promise.all([read("/api/google/calendar?date="+date+"&days="+days),read("/api/appointments"),read("/api/kids")]);
 if(!Array.isArray(remote.events)||remote.events.length>=5000||remote.range?.date!==date||remote.range.days!==days||!fixed.data?.series||!kids.data?.lessons)
   throw Error("Agenda incompleta. Recarregue antes de tentar novamente.");
 const data:KidsData=kids.data;
 const events:CalendarEvent[]=[...remote.events];
 for(let d=0;d<days;d+=7){
  const day=new Date(midnight(date)+d*86400000).toISOString().slice(0,10);
  const at=(t:string)=>day+"T"+t+":00-03:00";
  const busy=[...events,...fixedOccurrences(fixed.data,day).map(o=>({...o,summary:o.title}))];
  for(const lesson of data.lessons.filter(l=>l.date===day&&!taughtBySubstitute(l)&&!["CANCELLED","HOLIDAY"].includes(l.status))){
    const group=kidsLessonClass(data,lesson);
    const a=lesson.replacementStartTime||group?.startTime,b=lesson.replacementEndTime||group?.endTime;
    if(!a||!b)throw Error("Horário Kids indisponível em "+day+". Confira a aula.");
    busy.push({id:lesson.id,summary:"Aula Kids",start:at(a),end:at(b)});
  }
  const clash=conflict(busy,Date.parse(at(start)),Date.parse(at(end)));
  if(clash)throw Error("Conflito em "+day.split("-").reverse().join("/")+" com "+clash.summary+". Escolha outro intervalo ou edite o horário existente.");
 }
}
