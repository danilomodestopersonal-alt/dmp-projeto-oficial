'use strict';
const A=require("node:assert/strict"),H=require("./p15-harness.cjs");
const {dayWorkouts,lessonTones,railDate,showLessonColors}=H.loader()("components/desktop/day54.ts");
A.equal(showLessonColors,true);
A.equal(railDate("2026-12-15"),"Ter., 15 dez.");
A.equal(railDate("2027-01-01"),"Sex., 01 jan.");
const ride={id:"road",date:"2026-12-15",type:"CYCLING",title:"Pedalada",distanceKm:50.1,durationMinutes:115,cyclingKind:"SPEED",cyclingKindSource:"GEAR",gearId:"b123"};
const rows=[ride,{...ride,id:"indoor",title:"Aula Velocity"},{...ride,id:"mtb",cyclingKind:"MTB"},
  {id:"strength",type:"STRENGTH",durationMinutes:45},{id:"tennis",type:"TENNIS",elapsedMinutes:65},
  {id:"pilates",type:"PILATES"},{...ride,id:"manual",title:"Spinning",cyclingKindSource:"MANUAL"},
  {...ride,id:"missing",distanceKm:null},{...ride,id:"false",title:"Velócity",durationMinutes:0},
  {id:"run",type:"RUNNING",durationMinutes:32.5,distanceKm:5},{...ride,id:"mtbgear",cyclingKind:null,gearId:"b223"}];
const snap=JSON.stringify(rows);
const gears=[{id:"b123",name:"Trek",cyclingKind:"SPEED"},{id:"b223",cyclingKind:"MTB"}];
const cards=dayWorkouts([...rows,ride],gears);
A.equal(cards.length,rows.length);
A.deepEqual(cards.map(c=>c.summary),["🚴 Speed · 50,1 km","🚴 Spinning · 115 min","🚴 MTB · 50,1 km","🏋️ Musculação · 45 min","🎾 Tênis · 65 min","🤸 Pilates","🚴 Speed · 50,1 km","🚴 Speed","🚴 Spinning","🏃 Corrida · 32,5 min","🚴 MTB · 50,1 km"]);
A.equal(cards[7].details,"115 min");
A.equal(JSON.stringify(rows),snap);
A.equal(dayWorkouts([],[]).length,0);
const event=(id,a,b)=>({id,start:"2026-12-15T"+a+":00-03:00",end:"2026-12-15T"+b+":00-03:00"});
const events=[event("later","13:00","14:00"),event("short","09:45","10:00"),event("long","08:30","10:30"),event("next","11:00","11:40"),
 event("appointment","10:15","10:45"),event("unknown","09:00","08:30"),{...event("day","09:00","11:00"),allDay:true}];
const snapshot=JSON.stringify(events);
const at=time=>lessonTones(events,Date.parse("2026-12-15T"+time+":00-03:00"),e=>e.id!=="appointment");
A.deepEqual([...at("10:00")],[["later","future"],["short","ended"],["long","current"],["next","next"]]);
A.equal(at("09:59").get("short"),"current");
A.equal(at("10:30").get("long"),"ended");
A.equal(at("11:00").get("next"),"current");
A.equal(at("11:00").get("later"),"next");
A.ok([...at("14:00").values()].every(x=>x==="ended"));
A.equal(JSON.stringify(events),snapshot);
console.log("PASS Date, real end boundaries, appointments, Speed, MTB, Velocity + Trek, manual choices, elapsed time, no imputation, read only.");
