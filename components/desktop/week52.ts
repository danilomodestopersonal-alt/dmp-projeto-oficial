import type {CalendarEvent} from "@/types/models";
export type Slot={date:string;start:number};
export const pad=(v:number)=>String(v).padStart(2,"0");
export const hhmm=(n:number)=>pad(Math.floor(n/60))+":"+pad(n%60);
export const midnight=(day:string)=>Date.parse(day+"T00:00:00-03:00");
export function boundaries(e:Pick<CalendarEvent,"start"|"end"|"allDay">){
 const parse=(t:string)=>t.length===10?midnight(t):Date.parse(t);
 return [parse(e.start),parse(e.end)];
}
export function conflict(events:CalendarEvent[],start:number,end:number){
 return events.find(e=>{
   const [a,b]=boundaries(e);
   return !e.cancelled&&a<end&&b>start;
 });
}
type Block={e:CalendarEvent;a:number;b:number;lane:number;lanes:number};
export function weekLayout(days:string[],events:CalendarEvent[],compact:boolean){
 const columns=days.map(day=>{
   const start=midnight(day);
   const rows:Block[]=events.flatMap(e=>{
     const [from,to]=boundaries(e);
     if(e.cancelled||e.allDay||!(from<start+86400000&&to>start))return [];
     const a=Math.max(0,Math.floor((from-start)/60000)),b=Math.min(1440,Math.ceil((to-start)/60000));
     return [{a,b:Math.max(a+1,b),lane:0,lanes:1,e}];
   }).sort((x,y)=>x.a-y.a||y.b-x.b||x.e.id.localeCompare(y.e.id));
   let group:Block[]=[],ends:number[]=[];
   for(const row of rows){
     if(ends.every(v=>v<=row.a)){ends=[];group=[];}
     const lane=ends.findIndex(n=>n<=row.a);
     row.lane=lane<0?ends.length:lane;
     ends[row.lane]=row.b;group.push(row);
     group.forEach(r=>r.lanes=ends.length);
   }
   return rows;
 });
 const all=columns.flat(), slots=Array.from({length:48},(_,i)=>i*30)
   .filter(n=>!compact||!all.length&&n>=360&&n<1260||all.some(r=>r.a<n+30&&r.b>n));
 const breaks=[...new Set([...slots.flatMap(n=>[n,n+30]),...all.flatMap(r=>[r.a,r.b])])].sort((a,b)=>a-b);
 const marks=breaks.filter(n=>slots.includes(Math.floor(n/30)*30));
 const place=(a:number,b:number)=>{
   const start=marks.indexOf(a);
   return (start+2)+" / span "+Math.max(1,marks.slice(start).filter(n=>n<b).length);
 };
 return {columns,slots,marks,place,track:marks.map(n=>"minmax("+Math.max(3,(breaks[breaks.indexOf(n)+1]-n)*(compact?1.16:1.42))+"px,auto)").join(" ")};
}
