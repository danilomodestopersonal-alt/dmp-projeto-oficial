import type {PerformanceActivity} from "@/types/performance";
import type {SummarySport} from "../desktop/modalities";
import {Drawing} from "./Monthly71";
import ui from "./Workspace74.module.css";

const palette: Record<SummarySport, [string,string,string]> = {
  STRENGTH:["#cc9bff","#743bc4","#f1e9ff"],
  CYCLING:["#68caff","#005db4","#e4f2ff"],
  SPINNING:["#ffbb49","#a14f00","#fff1d7"],
  PILATES:["#61edd2","#08644f","#dbfaf3"],
  RUNNING:["#ff9f96","#a33529","#ffe6de"],
  TENNIS:["#bbef66","#415f08","#edf9d4"],
  UNRESOLVED:["#e6d8ba","#66583d","#f6f2e6"],
  OTHER:["#e8f0ff","#3f5665","#ecf2f5"]
};

export function Sign74({type, legend=false}:{type:SummarySport;legend?:boolean}){
  const [ring, ink, backing]=palette[type]||palette.OTHER;
  return <svg data-sport71={type} width={legend?21:36} height={legend?21:36} viewBox="0 0 32 32"
    style={{color:legend?ring:ink,background:legend?"none":backing,borderRadius:"50%",flexShrink:0}}
    fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <Drawing type={type}/>
  </svg>;
}

// Divide the hit area at the same angles as the visible arcs. Each control
// remains a native button with a distinct keyboard destination.
export function sector(index:number,total:number) {
  if(total===1)return {clipPath:undefined,d:"M25 3 A22 22 0 1 1 25 47 A22 22 0 1 1 25 3Z"};
  const angle=2*Math.PI/total, first=index*angle, last=(index+1)*angle;
  const xy=(t:number,r:number,c:number)=>[c+r*Math.sin(t),c-r*Math.cos(t)];
  const points=[first,(first+last)/2,last].map(a=>xy(a,100,50).map(x=>x+"%").join(" "));
  const clipPath=`polygon(50% 50%,${points.join(",")})`;
  return {clipPath,d:`M${xy(first+.14,22,25).join(" ")} A22 22 0 0 1 ${xy(last-.14,22,25).join(" ")}`};
}

export function DayRing74({activities,getSport,labels,onOpen,dateLabel,day,today,future}:{
  activities:PerformanceActivity[];getSport:(a:PerformanceActivity)=>SummarySport;
  labels:Record<SummarySport,string>;onOpen:(a:PerformanceActivity)=>void;
  dateLabel:string;day:number;today:boolean;future:boolean;
}){
  const first=new Map<SummarySport,PerformanceActivity>();
  for(const activity of activities){
    const type=getSport(activity);
    if(!first.has(type))first.set(type,activity);
  }
  return <span className={ui.day} data-day71={dateLabel} data-future={future} data-rest={!first.size&&!future}
    aria-current={today?"date":undefined}>
    <span>{day}</span>
    <span className={ui.arcs}>{Array.from(first,([type,activity],index)=>{
      const {clipPath,d}=sector(index,first.size);
      const description=`${labels[type]} em ${dateLabel} · ${activity.title}`;
      return <button key={type} type="button" style={{clipPath}} title={description}
        data-activity71={type} aria-label={description}
        onClick={e=>{e.stopPropagation();onOpen(activity);}}>
        <svg data-sport71={type} viewBox="0 0 50 50" aria-hidden="true" width="100%" height="100%">
          <path fill="none" strokeWidth="4.2" strokeLinecap="round" stroke={(palette[type]||palette.OTHER)[0]} d={d}/>
        </svg>
      </button>;
    })}</span>
  </span>;
}
