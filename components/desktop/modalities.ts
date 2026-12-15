import {activityGearId,classifyCycling} from "../../lib/performance-cycling";
import type {PerformanceActivity as Activity, PerformanceGear} from "../../types/performance";

// A view over the selected calendar slice. Never change the records or sport totals.
const labels=["Ciclismo","Musculação","Spinning","Tênis"] as const;
function uniqueSessions(rows:Activity[]){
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
export function monthlyCards(rows:Activity[],gears:PerformanceGear[]=[]){
  const sessions=uniqueSessions(rows);
  const groups=labels.map(()=>[] as Activity[]);
  for(const row of sessions){
    if(row.type==="STRENGTH")groups[1].push(row);
    if(row.type==="TENNIS")groups[3].push(row);
    if(row.type!=="CYCLING")continue;
    const gear=gears.find(item=>item.id===activityGearId(row));
    // A saved classification survives a gear that is no longer available.
    const kind=row.cyclingKindSource==="MANUAL"?row.cyclingKind:
      row.stravaSportType?.toLowerCase()==="virtualride"?"INDOOR":
      row.cyclingKind&&row.cyclingKind!=="OTHER"?row.cyclingKind:classifyCycling(row,gear).cyclingKind;
    if(kind==="INDOOR")groups[2].push(row);
    if(kind==="MTB"||kind==="SPEED")groups[0].push(row);
  }
  return {count:sessions.length,cards:labels.map((title,i)=>{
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
