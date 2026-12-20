import type {KidsClass, KidsData, KidsStudent, Plan68} from "@/types/kids"
import {newPlan68} from "./semesters"

// The existing schedule, or the user's last saved preparation, is the starting point.
export function startRoster(data:KidsData):Plan68 {
  return structuredClone(data.plan68 ?? newPlan68(data))
}
export const members=(g:KidsClass)=>g.students.filter(s=>s.active)
export const seats=(g:KidsClass)=>["RED","ORANGE"].includes(g.category)?6:4
export const isMember=(g:KidsClass,id:string)=>g.students.some(s=>s.id===id&&s.active)
export function rosterPeople(groups:KidsClass[]){
  const people=new Map<string,KidsStudent>()
  for(const g of groups)for(const s of g.students){
    if(!people.has(s.id)||(s.active&&g.active))people.set(s.id,s)
  }
  return people
}
export function occupiedSlot(p:Plan68,id:string,to:KidsClass,except?:string){
  return p.classes.some(g=>g.active&&g.id!==except&&g.id!==to.id&&g.weekday===to.weekday&&
    g.startTime<to.endTime&&g.endTime>to.startTime&&isMember(g,id))
}

// Apply a move as one immutable edit. A second regular slot remains enrolled.
export function enroll(p:Plan68,student:KidsStudent,toId:string,fromId?:string):Plan68 {
  const to=p.classes.find(g=>g.id===toId)
  const from=p.classes.find(g=>g.id===fromId)
  if(!to?.active||to.id===fromId||isMember(to,student.id))throw Error("Escolha outra turma disponível.")
  if(fromId&&(!from||!isMember(from,student.id)))throw Error("Confira a turma de origem.")
  if(occupiedSlot(p,student.id,to,fromId))throw Error("A criança já tem outra turma nesse horário.")
  const current=from?.students.find(s=>s.id===student.id) ??
    p.classes.find(g=>g.active&&isMember(g,student.id))?.students.find(s=>s.id===student.id) ?? student
  return {...p,classes:p.classes.map(g=>{
    if(g.id===fromId)return {...g,students:g.students.map(s=>s.id===student.id?{...s,active:false}:s)}
    if(g.id===to.id)return {...g,students:[...g.students.filter(s=>s.id!==student.id),{...current,active:true}]}
    return g
  })}
}
export function tuition(p:Plan68,id:string,monthlyAmount?:number):Plan68{
  if(monthlyAmount!==undefined&&(!Number.isFinite(monthlyAmount)||monthlyAmount<0))throw Error("Confira o valor mensal.")
  return {...p,classes:p.classes.map(g=>({...g,students:g.students.map(s=>s.id===id?{...s,monthlyAmount}:s)}))}
}
