import type {PerformanceGear} from "@/types/performance";
import {dayWorkouts} from "../desktop/day54";
import {summarySport, type SummarySport} from "../desktop/modalities";
import MenuIcon65 from "../navigation/MenuIcon65";
import {SportIcon71} from "../performance/Monthly71";
import {Velocity57} from "../Velocity57";
import "./workouts73.css";

const positive = (n?:number|null):n is number => typeof n==="number" && Number.isFinite(n) && n>0;

function duration73(minutes:number) {
  const total = Math.round(minutes);
  if (!total) return "<1 min";
  return total<60 ? total+" min" : Math.floor(total/60)+"h"+String(total%60).padStart(2,"0");
}

// Use the same deduplicated sessions, gear rules and sport names as Performance.
// Move only the featured ride; never reorder the underlying activity records.
export function workouts73(entries:ReturnType<typeof dayWorkouts>, gears:PerformanceGear[]) {
  const list=entries.map(entry=>{
    const a=entry.activity;
    const sport=summarySport(a,gears);
    const minutes=positive(a.durationMinutes)?a.durationMinutes:a.elapsedMinutes;
    const time=positive(minutes)?duration73(minutes):"";
    const distance=positive(a.distanceKm)?a.distanceKm.toLocaleString("pt-BR",{maximumFractionDigits:2})+" km":"";
    const label=entry.name.slice(entry.name.indexOf(" ")+1);
    return {...entry,sport,label,time,distance};
  });
  const at=list.findIndex(w=>w.activity.type==="CYCLING");
  return at>0 ? [list[at], ...list.slice(0,at), ...list.slice(at+1)] : list;
}

export function WorkoutIcon73({sport}:{sport:SummarySport}) {
  return <span className="sport73" aria-hidden="true">
    {sport==="SPINNING"?<Velocity57/>:sport==="CYCLING"||sport==="UNRESOLVED"?
      <MenuIcon65 name="performance"/>:<SportIcon71 type={sport}/>}
  </span>;
}

export function WorkoutTile73({workouts}:{workouts:ReturnType<typeof workouts73>}) {
  if (!workouts.length) return null;
  const {sport,label,distance,time}=workouts[0];
  return <span className="tile73">
    <span className="heading73">Meus treinos</span>
    {workouts.length>1&&<span className="count73">{workouts.length}</span>}
    <WorkoutIcon73 sport={sport}/>
    <span className="type73">{label}</span>
    <span className="metrics73">
      {distance&&<span>{distance}</span>}
      {time&&<span>{time}</span>}
    </span>
  </span>;
}
