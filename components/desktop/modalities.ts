import {activityGearId,classifyCycling} from "../../lib/performance-cycling";
import type {PerformanceActivity as Activity, PerformanceGear} from "../../types/performance";

// A view over the selected calendar slice. Never change the records or sport totals.
const labels=["Ciclismo","Musculação","Spinning","Tênis"] as const;
export function uniqueSessions(rows:Activity[]){
  const byKey=new Map<string,Activity>();
  const score=(a:Activity)=>a.cyclingKindSource==="MANUAL"?3:a.cyclingKindSource==="LEGACY"?2:1;
  for(const row of rows){
    const keys=[row.id&&"id:"+row.id,row.externalId&&"external:"+row.externalId].filter(Boolean) as string[];
    const existing=keys.map(key=>byKey.get(key)).filter((x):x is Activity=>!!x);
    const best=[...existing,row].reduce((a,b)=>score(a)>=score(b)?a:b);
    if(existing.some(item=>item!==best))for(const [key,item] of byKey)if(existing.includes(item))byKey.set(key,best);
    for(const key of keys)byKey.set(key,best);
  }
  return [...new Set(byKey.values())];
}
export type SummarySport=Activity["type"]|"SPINNING"|"UNRESOLVED";
const sportForKind=(kind:Activity["cyclingKind"]):SummarySport=>
  kind==="INDOOR"?"SPINNING":kind==="MTB"||kind==="SPEED"?"CYCLING":"UNRESOLVED";

// Resolve only the desktop summary. An automatically assigned road bike is not
// an explicit choice for this session. Keep the source object for edits.
export function summarySport(row:Activity & {trainer?:boolean}, gears:PerformanceGear[]=[]):SummarySport{
  if(row.type!=="CYCLING")return row.type;
  if(row.cyclingKindSource==="MANUAL")return sportForKind(row.cyclingKind);
  const title=(row.title||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"")
    .toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
  const sport=row.stravaSportType?.toLowerCase();
  if(row.trainer===true||sport==="virtualride"||sport==="indoorcycling"||row.cyclingKind==="INDOOR")return "SPINNING";
  if(/\b(velocity|spinning|spin|bike ?indoor|indoor ?cycling|indoor ?bike|ciclismo indoor)\b/.test(title)){
    // A conflicting title like "Velocity MTB" requires review, not a guess.
    return /\b(mtb|mountain bike|outdoor|estrada|ao ar livre)\b/.test(title)?"UNRESOLVED":"SPINNING";
  }
  if(row.cyclingKind && row.cyclingKind!=="OTHER")return sportForKind(row.cyclingKind);
  const gear=gears.find(item=>item.id===activityGearId(row));
  return sportForKind(classifyCycling(row,gear).cyclingKind);
}

export function monthlyCards(rows:Activity[],gears:PerformanceGear[]=[]){
  const sessions=uniqueSessions(rows);
  const groups=labels.map(()=>[] as Activity[]);
  const unresolved:Activity[]=[];
  for(const row of sessions){
    const sport=summarySport(row,gears);
    if(sport==="UNRESOLVED")unresolved.push(row);
    if(sport==="CYCLING")groups[0].push(row);
    if(sport==="STRENGTH")groups[1].push(row);
    if(sport==="SPINNING")groups[2].push(row);
    if(sport==="TENNIS")groups[3].push(row);
  }
  return {count:sessions.length,unresolved,cards:labels.map((title,i)=>{
    const list=groups[i],count=list.length;
    const values=list.map(row=>i===0?row.distanceKm:row.durationMinutes)
      .filter((n):n is number=>typeof n==="number"&&Number.isFinite(n)&&n>=0);
    const sum=values.reduce((a,b)=>a+b,0),minutes=Math.round(sum);
    const display=i===0?sum.toLocaleString("pt-BR",{maximumFractionDigits:1})+" km":
      Math.floor(minutes/60)+"h "+String(minutes%60).padStart(2,"0")+"min";
    return {title,count,detail:!count?"Sem registro no mês":!values.length?(i===0?"Distância":"Tempo")+" indisponível":
      display+(count===values.length?" no total":" · parcial")};
  })};
}
