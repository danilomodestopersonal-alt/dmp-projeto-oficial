import type {PerformanceGear} from "@/types/performance";
import {dayWorkouts} from "../desktop/day54";
import {summarySport, type SummarySport} from "../desktop/modalities";
import MenuIcon65 from "../navigation/MenuIcon65";
import {Drawing, SportIcon71} from "../performance/Monthly71";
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
    // Older imports can have a duration without a recorded exercise list.
    const n=sport==="STRENGTH" && Array.isArray(a.strengthExercises)
      ? a.strengthExercises.filter(e=>
          (typeof e?.name==="string" || typeof e?.name==="number") &&
          String(e.name).replace(/[\x00-\x1f\x7f]/g," ").trim()
        ).length
      : 0;
    const exerciseLabel=n===1?"1 exercício":n>1?n+" exercícios":"";
    return {...entry,sport,label,time,distance,exerciseLabel};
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

// Only the Home summary changes. Keep the detail list and Performance palette.
function StrengthIcon75() {
  return <span className="sport73 strength75" aria-hidden="true">
    <svg data-sport71="STRENGTH" viewBox="0 0 32 32" width="30" height="30" focusable="false">
      <circle cx="16" cy="16" r="16" fill="#104735"/>
      <g fill="none" stroke="#fff" strokeLinecap="round" transform="translate(2 2) scale(.875)">
        <Drawing type="STRENGTH"/>
      </g>
    </svg>
  </span>;
}

export function WorkoutTile73({workouts}:{workouts:ReturnType<typeof workouts73>}) {
  if (!workouts.length) return null;
  const {sport,label,distance,time,exerciseLabel}=workouts[0];
  const strength=sport==="STRENGTH";
  return <span className="tile73">
    <span className="heading73">Meus treinos</span>
    {workouts.length>1&&<span className="count73">{workouts.length}</span>}
    {strength?<StrengthIcon75/>:<WorkoutIcon73 sport={sport}/>}
    <span className="type73">{label}</span>
    <span className="metrics73">
      {!exerciseLabel&&distance&&<span>{distance}</span>}
      {exerciseLabel?<span className="duration75 exercises80">
        <svg aria-hidden="true" focusable="false" width="1em" height="1em"
          viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round">
          <path d="M2 3h.3M2 8h.3M2 13h.3M5.5 3H14M5.5 8H14M5.5 13H14"/>
        </svg>
        {exerciseLabel}
      </span>:time&&<span className={strength?"duration75":undefined}>
        {strength&&<svg aria-hidden="true" focusable="false" width="1em" height="1em"
          viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
          <circle cx="8" cy="8" r="6.8"/>
          <path d="M8 4.2V8l3 1.8"/>
        </svg>}
        {time}
      </span>}
    </span>
  </span>;
}
