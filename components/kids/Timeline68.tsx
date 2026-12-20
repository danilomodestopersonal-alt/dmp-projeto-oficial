import {timeline68} from "@/lib/kids/directory68"
import type {KidsData} from "@/types/kids"
export function Timeline68({data,id}:{data:KidsData;id:string}){
 const events=timeline68(data,id)
 return <div style={{display:"block",width:"100%",gridColumn:"1/-1"}}>{events.map(e=>
 <div key={e.id} style={{display:"grid",gridTemplateColumns:"88px 1fr",padding:"10px 2px",borderBottom:"1px solid #dae7df",fontSize:14,lineHeight:1.4,textAlign:"left"}}>
 <time dateTime={e.date}>{e.date.split("-").reverse().join("/")}</time>
 <div><strong style={{color:e.label.startsWith("Falta")?"#ad392e":"#145444"}}>{e.label}</strong> {e.time&&" · "+e.time}</div>
 </div>)}{!events.length&&"Sem registros no semestre."}</div>
}
