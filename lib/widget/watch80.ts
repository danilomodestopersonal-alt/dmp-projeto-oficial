import type {PerformanceActivity as Activity, PerformanceGear} from "../../types/performance";
import {summarySport} from "../../components/desktop/modalities";
import {activityGearId, classifyCycling} from "../performance-cycling";

// A small, display-only projection of the owner's Performance records.
// Never send student workouts, notes, loads, identifiers or private routine documents.
const positive = (v:unknown) => typeof v === "number" && Number.isFinite(v) && v>0 ? v : undefined;
function clean(v:unknown,limit:number) {
  if(typeof v!=="string" && typeof v!=="number")return "";
  return Array.from(String(v).replace(/[\x00-\x1f\x7f]/g," ").trim()).slice(0,limit).join("");
}
function day(date:string,n:number) {
  return new Date(Date.parse(date+"T12:00:00Z")+n*86400000).toISOString().slice(0,10);
}
function modeFor(a:Activity,gears:PerformanceGear[]) {
  if(a.type==="STRENGTH")return "Musculação";
  if(a.type==="TENNIS")return "Tênis";
  if(a.type==="PILATES")return "Pilates";
  if(a.type==="RUNNING")return "Corrida";
  if(a.type!=="CYCLING"){
    const sport=clean(a.stravaSportType,40).toLowerCase();
    return sport==="walk"?"Caminhada":sport==="swim"?"Natação":"Atividade";
  }
  const sport=summarySport(a,gears);
  if(sport==="SPINNING")return "Spinning";
  if(sport==="CYCLING"){
    const kind=a.cyclingKind??classifyCycling(a,gears.find(g=>g.id===activityGearId(a))).cyclingKind;
    if(kind==="SPEED")return "Speed";
    if(kind==="MTB")return "MTB";
  }
  return "Ciclismo";
}
function workout(a:Activity,gears:PerformanceGear[],date:string) {
  const mode=modeFor(a,gears);
  const cycle=a.type==="CYCLING" && mode!=="Spinning";
  const exercises = a.type==="STRENGTH" && Array.isArray(a.strengthExercises)
    ? a.strengthExercises.map(e=>({name:clean(e?.name,110),sets:clean(e?.sets,48),reps:clean(e?.reps,64)})).filter(e=>e.name)
    : undefined;
  return {
    date:a.date,mode,planned:a.date>date,minutes:positive(a.durationMinutes),kcal:positive(a.calories),
    distanceKm:mode!=="Spinning"?positive(a.distanceKm):undefined,
    kmh:cycle?positive(a.averageSpeedKmh):undefined,maxKmh:cycle?positive(a.maxSpeedKmh):undefined,
    elevation:cycle && a.elevationMeters===0?0:cycle?positive(a.elevationMeters):undefined,
    watts:cycle?positive(a.powerAverage):undefined,count:exercises?.length||undefined,
    exercises:exercises?.length && exercises.length<=256?exercises:undefined
  };
}
export function watchTraining80(date:string,records:Activity[],gears:PerformanceGear[]){
  const first=date.slice(0,7)+"-01";
  let from=first===date?day(date,-1):first, through=day(date,7);
  const grouped=new Map<string,ReturnType<typeof workout>[]>();
  const seen=new Set<string>();
  for(const a of records){
    if(!a || typeof a.date!=="string" || a.date<from || a.date>through || !/^\d{4}-\d\d-\d\d$/.test(a.date))continue;
    if(a.id && seen.has(a.id))continue;
    try{
      if(day(a.date,0)!==a.date)continue;
      const row=workout(a,gears,date);
      const group=grouped.get(a.date)||[];
      group.push(row);
      grouped.set(a.date,group);
      if(a.id)seen.add(a.id);
    }catch{ /* Isolate a malformed imported record from the daily agenda. */ }
  }
  // Reserve room for the agenda on the phone-to-watch link. Shrink whole days,
  // never truncating a list while claiming it contains every recorded exercise.
  const size=(value:unknown)=>Buffer.byteLength(JSON.stringify(value),"utf8");
  const budget=56*1024;
  let used=256, total=0;
  for(let i=0;i<=7;i++){
    const key=day(date,i), group=grouped.get(key)||[];
    let bytes=size(group);
    if(used+bytes>budget && i===0){
      for(const w of group)w.exercises=undefined;
      bytes=size(group);
    }
    if(used+bytes>budget || total+group.length>512){
      if(i===0)return undefined;
      through=day(date,i-1); break;
    }
    used+=bytes;total+=group.length;
  }
  for(let key=day(date,-1);key>=from;key=day(key,-1)){
    used+=size(grouped.get(key)||[]);
    total+=grouped.get(key)?.length||0;
    if(used>budget || total>512){from=day(key,1);break;}
  }
  const workouts=[...grouped.keys()].filter(k=>k>=from&&k<=through).sort().flatMap(k=>grouped.get(k)!);
  return {date,from,through,workouts};
}
