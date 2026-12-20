import type {KidsData} from "../../types/kids";
export function folded68(s:string){return s.trim().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/\s+/g," ").toLocaleLowerCase("pt-BR")}
export function directory68(data:KidsData){
 const book=new Map<string,{id:string;name:string;active:boolean;groups:string[]}>();
 for(const g of data.classes)for(const s of g.students){
  const active=g.active!==false&&s.active!==false;
  const item=book.get(s.id)??{id:s.id,name:s.name,active:false,groups:[] as string[]};
  if(active){item.name=s.name;item.active=true}
  item.groups.push(g.name);book.set(s.id,item)
 }
 return Array.from(book.values()).sort((a,b)=>a.name.localeCompare(b.name,"pt-BR"))
}
export function find68(data:KidsData,query:string){
 const needle=folded68(query),ids=new Set<string>();
 for(const x of directory68(data))if(matches68([x.name,...x.groups].join(" "),needle))ids.add(x.id)
 return ids
}
export function status68(n:number){
 return n>0?n+" a repor":n<0?n+" · "+(n===-1?"antecipada":"antecipadas"):"0 · Em dia"
}
export function matches68(value:string,query:string){
 const text=folded68(value)
 return folded68(query).split(" ").every(word=>text.includes(word))
}
import {computeKidsStudentReplacementBalance} from "./replacement-balance";
export function timeline68(data:KidsData,id:string){
 const times=new Map(data.lessons.map(l=>[l.id,l]))
 const events=computeKidsStudentReplacementBalance(data,id).events
 const linked=new Set(events.map(e=>e.lessonId))
 const other=data.lessons.filter(l=>l.status==="COMPLETED"&&l.date>=data.semesterStart&&l.date<=data.semesterEnd&&l.attendance?.[id]==="ABSENT"&&!linked.has(l.id)).map(l=>({
  id:"absence:"+l.id,date:l.date,time:l.replacementStartTime||l.classSnapshot?.startTime||data.classes.find(c=>c.id===l.classId)?.startTime||"",label:l.kind==="REPLACEMENT"?"Falta na reposição":"Falta"
 }))
 return events.map(e=>{
  const l=times.get(e.lessonId),g=l?.classSnapshot||data.classes.find(c=>c.id===e.classId)
  const hour=l?.replacementStartTime||g?.startTime||data.externalReplacements?.find(x=>"external-replacement:"+x.id===e.lessonId)?.time
  const fifth=e.source==="FIFTH_CLASS"?" · 5ª aula do mês":""
  const action=e.type==="DUE"?(e.source==="INDIVIDUAL_ABSENCE"?"Falta":"Aula cancelada"+(l?.cancelReason==="RAIN"?" – Chuva":"")):
    e.stage==="REALIZED"?"Reposição realizada":e.stage==="CONSUMED_ABSENCE"?"Falta na reposição":e.stage==="ANTICIPATED"?"Reposição agendada":"Chamada a conferir"
  return {id:e.id,date:e.date,time:hour||"",label:action+fifth}
 }).concat(other).sort((a,b)=>b.date.localeCompare(a.date)||b.time.localeCompare(a.time))
}
