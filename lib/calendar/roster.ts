import type {CalendarEvent,Student} from "@/types/models";
export type RosterEdit={op:string;at:number;from:string;ids:string[];add:string[];remove:string[];scope:"single"|"following";eventId:string;skip86?:number[];absent86?:[number,string][]};
export type CalendarRoster={single?:RosterEdit;rules:RosterEdit[]};
export const ROSTER_KEY="dmpRosterV1",RULE_PREFIX="dmpRosterRule";
function edits(p:Record<string,string>={}):RosterEdit[]{return Object.entries(p).filter(([k])=>k===ROSTER_KEY||k.startsWith(RULE_PREFIX)).map(([,v])=>{const e=JSON.parse(v);if(!e||typeof e.op!=="string"||!Number.isSafeInteger(e.at)||!/^\d{4}-\d{2}-\d{2}T/.test(e.from)||!["single","following"].includes(e.scope)||![e.ids,e.add,e.remove].every(a=>Array.isArray(a)&&a.length<=80&&a.every((v:unknown)=>typeof v==="string"&&v.length>0&&v.length<=256)))throw Error("Participantes da agenda inválidos");return e;});}
export function calendarRoster(instance:Record<string,string>={},parent:Record<string,string>={}):CalendarRoster{const all=[...edits(parent),...edits(instance)];return {single:edits(instance).find(e=>e.scope==="single"),rules:[...new Map(all.filter(e=>e.scope==="following").map(e=>[e.op,e])).values()].sort((a,b)=>a.at-b.at||a.op.localeCompare(b.op))};}
// A fixed schedule starts on a specific date. An explicit one-day roster or a
// moved occurrence remains the source of truth for that day, even after a resync.
function fixed86(rule:RosterEdit){return rule.op.startsWith("p86-")&&rule.scope==="following";}
// One recurring Personal session per student, per local date. A Calendar
// series moved earlier on its first day keeps its confirmed DMP roster.
// Always key detached instances by their original occurrence, never the day
// they were moved to. Legacy roster changes remain exact-time operations.
const localDay87=(t:number)=>Math.floor((t-10800000)/86400000);
export function rosterApplies87(rule:RosterEdit,time:number){
  const start=Date.parse(rule.from);
  return start<=time||fixed86(rule)&&localDay87(start)===localDay87(time);
}
export function rosterIds(event:CalendarEvent,legacy:string[]):string[]{
  const r=event.calendarRoster;if(!r)return legacy;
  let ids=r.single?[...r.single.ids]:[...legacy];
  const date=Date.parse(event.originalStartTime||event.start);
  for(const rule of r.rules){
    if(!(rosterApplies87(rule,date)&&rule.at>(r.single?.at||0)))continue;
    if(fixed86(rule)){
      if(r.single||rule.skip86?.some(at=>localDay87(at)===localDay87(date)))continue;
      const absent=new Set((rule.absent86||[]).filter(([at])=>localDay87(at)===localDay87(date)).map(([,id])=>id));
      ids=rule.ids.filter(id=>!absent.has(id));
    }else{
      ids=ids.filter(id=>!rule.remove.includes(id));
      ids.push(...rule.add.filter(id=>!ids.includes(id)));
    }
  }
  return ids;
}
export function projectRoster(event:CalendarEvent,legacy:string[],students:Student[]):CalendarEvent{
  const ids=rosterIds(event,legacy).filter(id=>students.some(s=>s.id===id));
  const scheduled=event.calendarRoster?.rules.some(rule=>fixed86(rule)&&rosterApplies87(rule,Date.parse(event.originalStartTime||event.start)));
  const people=scheduled?ids.map(id=>students.find(s=>s.id===id)!.name).join(' · '):'';
  const summary=scheduled?people||'Aula sem alunos':(event.calendarRoster?.single||JSON.stringify(ids)!==JSON.stringify(legacy))?rosterSummary(event.summary,legacy,ids,students):event.summary;
  return {...event,summary,matchedStudentId:ids[0]||null,matchedStudentIds:ids};
}
const norm=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");
export function rosterSummary(title:string,old:string[],ids:string[],students:Student[]):string{const tokens=new Set(students.filter(s=>old.includes(s.id)||ids.includes(s.id)).flatMap(s=>s.name.split(/\s+/).map(norm)).filter(s=>s.length>1));const context=title.split(/\s+/).filter(t=>{const n=norm(t);return n&&!tokens.has(n)&&!Array.from(tokens).some(v=>n.length>=3&&v.startsWith(n))&&!/^(e|aula)$/.test(n)&&!(/^[a-z]$/.test(n));}).join(" ");return [context||"Aula",...students.filter(s=>ids.includes(s.id)).map(s=>{const p=s.name.trim().split(/\s+/);return p.length>1?p[0]+" "+p.at(-1):p[0];})].join(" · ");}
import {retired89,obsolete89} from "./retired89";
export async function attachCalendarRosters(items:any[],read:(id:string)=>Promise<any>){
  const ids=[...new Set<string>(items.map(e=>e.recurringEventId).filter(Boolean))];
  const parents=new Map<string,any>();
  // One queue per read, never shared across requests. Keep the existing ceiling of four.
  let next=0,failed=false;
  async function worker(){
    while(!failed&&next<ids.length){
      const id=ids[next++];
      try{
        const parent=await read(id);
        if(parent.id!==id)throw Error("Série inválida");
        parents.set(id,parent);
      }catch(error){
        failed=true;
        throw error;
      }
    }
  }
  await Promise.all(Array.from({length:Math.min(ids.length,4)},worker));
  const retired=new Map<string,any>();
  for(const [id,parent] of parents)if(await retired89(parent))retired.set(id,parent);
  return items.filter(e=>!obsolete89(e,retired)).map(e=>({...e,calendarRoster:calendarRoster(e.extendedProperties?.private,parents.get(e.recurringEventId)?.extendedProperties?.private)}));
}
