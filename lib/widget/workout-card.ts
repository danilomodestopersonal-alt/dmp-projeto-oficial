import type {PerformanceActivity as Activity,PerformanceGear} from "../../types/performance";
import {summarySport} from "../../components/desktop/modalities";
import {activityGearId,classifyCycling} from "../performance-cycling";

function positive(n:unknown) {
  return typeof n==="number" && Number.isFinite(n) && n>0?n:undefined;
}

// Optional display data for v3. Same IDs, order, legacy fields and authenticated response.
export function withWorkoutCards<T extends {workouts:{id:string}[]}>(today:T,rows:Activity[],gears:PerformanceGear[]){
  const byId=new Map<string,Activity|null>();
  for(const a of rows) if(a.id) byId.set(a.id,byId.has(a.id)?null:a);
  return {...today,workouts:today.workouts.map(item=>{
    const a=byId.get(item.id);
    if(!a)return item;
    const sport=summarySport(a,gears);
    const kind=sport==="CYCLING"?(a.cyclingKind??classifyCycling(a,gears.find(g=>g.id===activityGearId(a))).cyclingKind):undefined;
    const mode=sport==="SPINNING"?"Spinning":kind==="SPEED"?"Speed":kind==="MTB"?"MTB":undefined;
    const exercises=sport==="STRENGTH"&&Array.isArray(a.strengthExercises)?
      a.strengthExercises.filter(e=>e&&typeof e.name==="string"&&e.name.trim()).length:undefined;
    return {...item,card:{mode,minutes:positive(a.durationMinutes),
      kmh:sport==="CYCLING"?positive(a.averageSpeedKmh):undefined,exercises:positive(exercises)}};
  })};
}
