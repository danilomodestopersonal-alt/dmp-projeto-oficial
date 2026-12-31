import type {Student} from '@/types/models';

export type Slot86 = { day:number; start:string; end:string };
export type Command86 = {kind:'all';from:string} | {kind:'student';studentId:string;from:string;slots:Slot86[]};
export type Preview86 = {
  digest:string; manualName?:string;
  rows:{day:number;start:string;end:string;before:string[];after:string[];action:'create'|'update'|'close'|'keep'}[];
  warnings:string[]; exceptions:string[]; students:number; visits:number; changes:number;
};
export const days86=['','Seg','Ter','Qua','Qui','Sex','Sáb','Dom'];
export const starts87=Array.from({length:46},(_,i)=>String(Math.floor(i/2)).padStart(2,'0')+(i%2?':30':':00'));
export const clock86=(v:unknown):v is string=>typeof v==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v);
// Personal appointments are grouped by day and start only. Keep the end
// for Calendar's event payload, never as a reservation of the next start.
export function hourLater87(start:string):string {
  if(!clock86(start)||start>='23:00')return '';
  return String(Number(start.slice(0,2))+1).padStart(2,'0')+start.slice(2);
}
export function validSlots86(value:unknown):value is Slot86[]{
  if(!Array.isArray(value)||value.length>7)return false;
  const used=new Set<number>();
  for(const row of value){
    if(!row||!Number.isInteger(row.day)||row.day<1||row.day>7||used.has(row.day)||
      !clock86(row.start)||!clock86(row.end)||row.end<=row.start)return false;
    used.add(row.day);
  }
  return true;
}
export function describe86(slots:Slot86[]){
  const sorted=[...slots].sort((a,b)=>a.day-b.day);
  const same=sorted.length>0&&sorted.every(r=>r.start===sorted[0].start);
  const trainingSchedule=same ? sorted.map(s=>days86[s.day]).join(', ')+' '+sorted[0].start
    : sorted.map(s=>days86[s.day]+' '+s.start).join(', ');
  return {trainingSchedule,weeklyFrequency:slots.length?slots.length+'x por semana':''};
}
const normalize=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
// The legacy fields can contain arbitrary notes, date ranges or frequency only.
// Parse the entire text or require review. Never extract a partial timetable.
export function readSlots86(student:Pick<Student,'weeklyFrequency'|'trainingSchedule'|'schedule86'>):Slot86[]|null{
  const text=normalize(student.trainingSchedule||''), freq=normalize(student.weeklyFrequency||'');
  if(student.schedule86){
    const saved=student.schedule86.slots;
    if(!validSlots86(saved))return null;
    const desc=describe86(saved);
    if(normalize(desc.trainingSchedule)===text&&normalize(desc.weeklyFrequency)===freq)return saved.map(s=>({...s}));
    // An older lifecycle action may have explicitly replaced the schedule.
  }
  const num=/^(\d+)\s*(?:x|vezes?)\s*(?:(?:por|na|\/)\s*)?(?:semana)?$/.exec(freq);
  if(text&&freq&&!num)return null;
  const source=text||(!num?freq:'');
  if(!source)return freq?null:[];
  const slots:Slot86[]=[], pending:number[]=[];
  const tokens=/\b(seg(?:undas?)?|ter(?:cas?)?|qua(?:rtas?)?|qui(?:ntas?)?|sex(?:tas?)?|sab(?:ados?)?|dom(?:ingos?)?)(?:[- ]feiras?)?\b|\b(\d{1,2})\s*(?::\s*([0-5]\d)|h(?:\s*([0-5]\d))?)\b/g;
  let i=0;
  for(const hit of source.matchAll(tokens)){
    const separator=source.slice(i,hit.index).trim();
    if(!/^(?:[,;·/\s]|\be\b|\bas\b)*$/.test(separator))return null;
    i=hit.index!+hit[0].length;
    if(hit[1]){
      pending.push(['','seg','ter','qua','qui','sex','sab','dom'].indexOf(hit[1].slice(0,3)));
    }else{
      const hour=Number(hit[2]),minutes=hit[3]||hit[4]||'00';
      if(!pending.length||hour>=23)return null;
      const start=String(hour).padStart(2,'0')+':'+minutes;
      for(const day of pending.splice(0))slots.push({day,start,end:hourLater87(start)});
    }
  }
  if(source.slice(i).trim()||!slots.length||pending.length||!validSlots86(slots)||(num&&Number(num[1])!==slots.length))return null;
  return slots.sort((a,b)=>a.day-b.day);
}
