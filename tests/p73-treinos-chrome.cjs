'use strict';
const A=require('node:assert/strict'),run=require('./p63-home.cjs');
function setup(mode){
 const data=window.__data['/api/performance'].data;
 const day='2026-12-15';
 const gym={id:'g73',date:day,type:'STRENGTH',source:'MANUAL',title:'Treino de força',durationMinutes:40,createdAt:day+'T13:00:00Z'};
 const bike={id:'b73',date:day,type:'CYCLING',title:'Ciclovia',source:'STRAVA',cyclingKind:'SPEED',distanceKm:30.04,durationMinutes:60,createdAt:day+'T10:00:00Z'};
 data.activities=mode==='kids0'?[{...bike,cyclingKind:'INDOOR',title:'Velocity',distanceKm:0,durationMinutes:45}]:[gym,bike];
}
async function check({resize,start,visible,wait,click,inspect,runJS,shot}){
 const card='[data-home-metric=workouts]';
 await resize(1366,768);await start('kids3');await visible(card+' .count73');
 for(const width of [1000,1366,1536,1920]){
   await resize(width,800);
   const r=await inspect(async sel=>{
     await document.fonts.ready;
     const card=document.querySelector(sel),box=card.getBoundingClientRect();
     const issues=[...window.errors];
     for(const item of card.querySelectorAll('.count73,.type73,.metrics73>span,.sport73 svg')){
       const rect=item.getBoundingClientRect();
       if(!rect.width||!rect.height||rect.left<box.left-1||rect.top<box.top-1||
         rect.right>box.right+1||rect.bottom>box.bottom+1)issues.push(item.outerHTML.slice(0,100));
     }
     return {issues,text:card.innerText,count:card.querySelector('.count73').textContent,
       bike:!!card.querySelector('[data-menu65=performance]'),height:box.height};
   },card);
   A.deepEqual(r.issues,[],width+' px • '+JSON.stringify(r.issues));
   A.equal(r.count,'2');A.ok(r.bike&&r.height<=80);
   A.match(r.text,/Speed[\s\S]*30,04 km[\s\S]*1h00/);
 }
 await resize(1366,768);await click(card+' .count73');
 await visible('.workouts54 .workoutName73');
 const entries=await runJS('[...document.querySelectorAll(".workouts54 .workoutName73")].map(e=>e.textContent)');
 A.deepEqual(entries,['Speed','Musculação']);
 A.match(await runJS('document.querySelector(".workouts54").innerText'),/40 min/);
 await shot('P73-DoisTreinos');await click(card);
 await wait('!document.querySelector(".workouts54")');
 await start('kids0');await visible(card+' .velocity57');
 A.match(await runJS('document.querySelector("[data-ride73]").innerText'),/Spinning[\s\S]*45 min/);
 A.equal(await runJS('document.querySelectorAll("[data-ride73] .count73").length'),0);
 await shot('P73-Spinning');
 A.deepEqual(await runJS('window.errors'),[]);
 console.log('PASS P73 • Resumo de treinos, bicicleta, indicador e abertura dos detalhes.');
}
run(check,setup).catch(err=>{console.error(err.stack||err);process.exitCode=1});
