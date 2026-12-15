import type {CalendarEvent} from "../../types/models";
import type {PerformanceActivity as Activity,PerformanceGear} from "../../types/performance";
import {activityGearId,classifyCycling} from "../../lib/performance-cycling";
import {summarySport,uniqueSessions} from "./modalities";

// Single switch for the classroom palette, prompts and labels. No attendance writes.
export const showLessonColors = true;
export type LessonTone = "ended" | "current" | "next" | "future";
export function lessonTones(events: CalendarEvent[], now: number, lesson:(e:CalendarEvent)=>boolean) {
  const tones=new Map<string,LessonTone>();
  let next:CalendarEvent|undefined;
  for(const e of events) {
    if(e.allDay || !lesson(e))continue;
    const from=Date.parse(e.start), until=Date.parse(e.end);
    if(!Number.isFinite(from)||!(until>from))continue;
    const tone=now>=until?"ended":now>=from?"current":"future";
    tones.set(e.id,tone);
    if(tone==="future"&&(!next||from<Date.parse(next.start)))next=e;
  }
  if(next)tones.set(next.id,"next");
  return tones;
}

const names={STRENGTH:"Musculação",PILATES:"Pilates",RUNNING:"Corrida",TENNIS:"Tênis",
  SPINNING:"Spinning",CYCLING:"Ciclismo",UNRESOLVED:"Ciclismo",OTHER:"Atividade"};
const icons={STRENGTH:"🏋️",PILATES:"🤸",RUNNING:"🏃",TENNIS:"🎾",SPINNING:"🚴",CYCLING:"🚴",UNRESOLVED:"🚴",OTHER:"●"};
const valid=(n?:number|null):n is number=>typeof n==="number"&&Number.isFinite(n)&&n>0;
const metric=(n:number,unit:string)=>n.toLocaleString("pt-BR",{maximumFractionDigits:2})+" "+unit;

export function dayWorkouts(rows:Activity[],gears:PerformanceGear[]) {
  return uniqueSessions(rows).map(activity=>{
    const sport=summarySport(activity,gears);
    const kind=sport==="CYCLING"?(activity.cyclingKind??
      classifyCycling(activity,gears.find(g=>g.id===activityGearId(activity))).cyclingKind):undefined;
    const label=kind==="SPEED"?"Speed":kind==="MTB"?"MTB":names[sport];
    const time=valid(activity.durationMinutes)?activity.durationMinutes:activity.elapsedMinutes;
    const duration=valid(time)?metric(time,"min"):"";
    const distance=valid(activity.distanceKm)?metric(activity.distanceKm,"km"):"";
    const outdoor=sport==="CYCLING"||sport==="UNRESOLVED";
    const primary=outdoor?distance:duration;
    const details=[...(outdoor?[distance,duration]:[duration,distance]),valid(activity.averageSpeedKmh)?metric(activity.averageSpeedKmh,"km/h"):"",
      valid(activity.elevationMeters)?metric(activity.elevationMeters,"m de elevação"):""].filter(Boolean).join(" · ");
    const name=icons[sport]+" "+label;
    return {activity,name,summary:primary?name+" · "+primary:name,details};
  });
}

export function railDate(date:string) {
  const d=new Date(date+"T12:00:00Z");
  const part=(field:"weekday"|"month")=>d.toLocaleDateString("pt-BR",{[field]:"short",timeZone:"UTC"}).replace(/\.$/,"");
  const weekday=part("weekday");
  return weekday[0].toUpperCase()+weekday.slice(1)+"., "+date.slice(-2)+" "+part("month")+".";
}
