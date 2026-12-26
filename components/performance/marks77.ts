import type {PerformanceActivity as Activity,PerformanceGear} from "@/types/performance";
import {summarySport,type SummarySport} from "../desktop/modalities";

export const fields = ["distanceKm","durationMinutes","elevationMeters"] as const;
export type Field = typeof fields[number];
export const titles = {distanceKm:"Maior distância",durationMinutes:"Maior duração",elevationMeters:"Maior altimetria"};
const weekdays=["Domingo","Segunda-feira","Terça-feira","Quarta-feira","Quinta-feira","Sexta-feira","Sábado"];
export function day77(iso:string,long=false){
  const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if(!m)return iso||"Data indisponível";
  const date=new Date(iso+"T00:00:00Z");
  if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==iso)return "Data indisponível";
  const weekday=weekdays[date.getUTCDay()];
  return (long?weekday:weekday.slice(0,3))+", "+m[3]+"/"+m[2]+"/"+m[1];
}
export function mark77(value:number,field:Field){
  if(field==="durationMinutes"){
    const total=Math.round(value),h=Math.floor(total/60),m=total%60;
    return {value:h?h+"h"+(m?" "+m:""):String(m),unit:h&&!m?"":"min"};
  }
  const digits=field==="distanceKm"?1:0;
  return {value:value.toLocaleString("pt-BR",{minimumFractionDigits:digits,maximumFractionDigits:digits}),unit:digits?"km":"m"};
}
// Compare unrounded values. Zero or missing measurements cannot win a record.
export function winners(rows:Activity[],field:Field){
  let maximum=0;const hits:Activity[]=[];
  for(const a of rows){
    const v=a[field];
    if(v==null||!Number.isFinite(v)||v<=0||v<maximum)continue;
    if(v>maximum){hits.length=0;maximum=v;}
    hits.push(a);
  }
  return hits.sort((a,b)=>b.date.localeCompare(a.date));
}
const order:SummarySport[]=["CYCLING","STRENGTH","SPINNING","TENNIS","PILATES","UNRESOLVED","OTHER","RUNNING"];
export function records77(rows:Activity[],gears:PerformanceGear[]=[]){
  const bySport=new Map<SummarySport,Activity[]>();
  for(const row of rows){
    const key=summarySport(row,gears);
    if(!bySport.has(key))bySport.set(key,[]);
    bySport.get(key)!.push(row);
  }
  const metrics=fields.map(field=>({field,hits:winners(rows,field)}));
  // Only the actual winners with a pending classification, once per activity.
  const pending=Array.from(new Map(metrics.flatMap(m=>m.hits)
    .filter(a=>summarySport(a,gears)==="UNRESOLVED").map(a=>[a.id,a])).values());
  const sports=order.filter(k=>bySport.has(k)).map(k=>{
    const field:Field=k==="CYCLING"||k==="RUNNING"?"distanceKm":"durationMinutes";
    return {sport:k,field,hits:winners(bySport.get(k)!,field)};
  });
  return {metrics,pending,sports};
}
