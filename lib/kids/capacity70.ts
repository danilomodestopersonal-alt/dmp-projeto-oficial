import type {KidsClass} from "../../types/kids"
import {members,seats} from "./roster69"

export const levels70 = ["WHITE","PURPLE","RED","ORANGE","GREEN"] as const
export type Scope70 = typeof levels70[number] | "ALL"
export type Filter70 = {level:Scope70, mode:"pupils"|"classes"|"free"|"occupancy"}

export function load70(group:KidsClass) {
  const used=new Set(members(group).map(s=>s.id)).size
  const capacity=seats(group)
  const free=Math.max(0,capacity-used)
  return {
    used,capacity,free,
    percent:Math.round(100*used/capacity),
    tone:free?"open":used===capacity?"full":"over"
  }
}

// A child occupies a seat in each class but counts only once per level and overall.
// Surplus enrolments in one class do not consume vacancies at a different time.
export function capacity70(classes:KidsClass[],level:Scope70="ALL") {
  const groups=classes.filter(g=>g.active && (level==="ALL"?g.category!=="YELLOW":g.category===level))
  const pupils=new Set<string>()
  let used=0,capacity=0,free=0
  for(const group of groups){
    const load=load70(group)
    used+=load.used
    capacity+=load.capacity
    free+=load.free
    for(const s of members(group))pupils.add(s.id)
  }
  return {groups,pupils:pupils.size,used,capacity,free,percent:capacity?Math.round(100*used/capacity):0}
}

export function filter70(classes:KidsClass[], filter:Filter70|null) {
  if(!filter)return classes
  const {groups}=capacity70(classes,filter.level)
  if(filter.mode==="free")return groups.filter(g=>load70(g).free>0)
  if(filter.mode==="pupils")return groups.filter(g=>members(g).length>0)
  if(filter.mode==="occupancy"){
    const ratio=(g:KidsClass)=>load70(g).used/seats(g)
    return groups.sort((a,b)=>ratio(b)-ratio(a))
  }
  return groups
}
