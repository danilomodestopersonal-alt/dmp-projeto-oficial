'use strict';
const A=require('node:assert/strict'),run=require('./p63-home.cjs');
function setup(){
 const db=window.__data,students=db['/api/data'].data,events=db['/api/google/calendar'].events;
 const day='2026-12-15';
 function add(id,start,end,ids,missing){
  const event={id,start:day+'T'+start+':00-03:00',end:day+'T'+end+':00-03:00',summary:'Aula '+ids.map(i=>students[i].name).join(' e '),matchedStudentIds:ids.map(i=>students[i].id)};
  events.push(event);
  for(const i of missing)students[i].sessions.unshift({id:id+i,calendarEvent:{...event},date:day,source:'ABSENCE',absenceMode:'KEEP_OCCURRENCE',workoutName:'Ausência',completedExercises:[]});
 }
 const orig=window.fetch;
 window.fetch=async(url,opts={})=>{
  if(new URL(url.url||url,location.href).pathname!=='/api/google/absence'||opts.method!=='POST')return orig(url,opts);
  const {event,studentId}=JSON.parse(opts.body);
  window.record66=event.id;
  const session={id:'saved66',source:'ABSENCE',date:day,absenceMode:'KEEP_OCCURRENCE',calendarEvent:event,workoutName:'Ausência',completedExercises:[]};
  students.find(s=>s.id===studentId).sessions.unshift(session);
  return Response.json({saved:true,session,operation:{key:'mock',state:'confirmed'},event});
 };
 add('click66','13:00','14:00',[13],[]);
 add('solo66','15:00','16:00',[8],[8]);
 add('pair66','17:30','18:30',[9,10],[9]);
 add('other66','18:45','19:45',[8],[]);
 add('all66','20:00','21:00',[11,12],[11,12]);
}
async function check({resize,start,visible,inspect,runJS,wait}){
 await resize(1366,844);await start('kids1');await visible('.desktop-agenda-rail [data-event-id="other66"]');
 const state=await inspect(()=>{
  const students=window.__data['/api/data'].data;
  const card=id=>document.querySelector('.desktop-agenda-rail [data-event-id="'+id+'"]');
  const has=(id,i)=>card(id)?.textContent.includes(students[i].name)??false;
  const home=(time,i)=>[...document.querySelectorAll('.calendar-preview-row')].some(row=>row.querySelector('.calendar-time')?.textContent===time&&[...row.querySelectorAll('.calendar-slot-student')].some(n=>n.textContent.includes(students[i].name)&&n.textContent.includes('Ausente')));
  return {solo:!!card('solo66'),absent:has('pair66',9),peer:has('pair66',10),other:has('other66',8),all:!!card('all66'),home15:home('15:00',8),home17:home('17:30',9),tomorrow:has('mid',0),kids:!!card('kids1'),appointment:!!card('e1')};
 });
 console.log(JSON.stringify(state));
 A.deepEqual(state,{solo:false,absent:false,peer:true,other:true,all:false,home15:true,home17:true,tomorrow:true,kids:true,appointment:true});
 await visible('.desktop-agenda-rail [data-event-id="click66"]');
 await runJS('[...document.querySelectorAll(".calendar-preview-row")].find(n=>n.querySelector(".calendar-time")?.textContent==="13:00").querySelector(".absence-action").click();true');
 await wait('window.record66==="click66" && !document.querySelector("[data-event-id=click66]") && [...document.querySelectorAll(".calendar-preview-row")].some(n=>n.querySelector(".calendar-time")?.textContent==="13:00"&&n.textContent.includes("Ausente"))');
 console.log('PASS P66 rail and Home');
}
run(check,setup).catch(e=>{console.error(e.stack||e);process.exitCode=1});
