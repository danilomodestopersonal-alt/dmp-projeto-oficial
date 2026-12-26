'use strict';
const A=require('node:assert/strict'),run=require('./p63-home.cjs');
function setup(){
 const perf=window.__data['/api/performance'].data;
 const road=perf.activities.find(a=>a.id==='road');
 Object.assign(road,{title:'Estrada de sábado',date:'2026-12-24',elapsedMinutes:153,powerAverage:137,powerMax:0,calories:0,notes:'Teste local',elevationMeters:130});
 perf.activities.push({...road,id:'roadzero',date:'2026-12-16',title:'Percurso de quarta',distanceKm:0});
 window.confirm=()=>{window.confirmed77=true;return false};
}
async function check({resize,start,visible,click,wait,runJS,inspect,shot}){
 for(const width of [390,1366]){
   await resize(width,830);await start('kids3');
   await click('.dashboard-nav-item[aria-label="Performance"]');
   await click('.desk-sports article button',0);
   await visible('[role=dialog] time[datetime="2026-12-24"]');
   A.equal(await runJS('document.querySelector(\'[role=dialog] time[datetime="2026-12-24"]\').textContent'),'Qui, 24/12/2026');
   await click('[role=dialog] button');
   await click('[data-perf74] nav button',1);
   await visible('[data-activities77]');
   await visible('#detail74[data-selected77=road]');
   await click('[data-row77=roadzero]');
   await visible('#detail74[data-selected77=roadzero]');
   A.match(await runJS('document.querySelector("#detail74").innerText'),/0,00/);
   if(width===390){
     A.ok(await runJS('!!document.querySelector("[data-entry77=roadzero] #detail74")'));
     await click('#detail74 button[aria-expanded=true]');
     await wait('!document.querySelector("#detail74")');
     await click('[data-toggle77]');
   }
   const input='[data-activities77] input[type=search]';
   await visible(input);
   await inspect(s=>{
     const el=document.querySelector(s);
     Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,'sabado');
     el.dispatchEvent(new Event('input',{bubbles:true}));
   },input);
   await wait('document.querySelector("[data-count77]").textContent==="1"');
   await visible('#detail74[data-selected77=road]');
   await click('#detail74 [data-more77]'); await click('#detail74 [data-remove77]');
   A.equal(await runJS('!!window.confirmed77'),true);
   await visible('#detail74[data-selected77=road]');
   A.ok(await runJS('document.documentElement.scrollWidth <= innerWidth+1'));
   await shot('atividades77-'+width);
   await click('#detail74 [data-open77]');
   await visible('[data-bike77]');
   const screen=await inspect(()=>{
     const d=document.querySelector('[data-bike77]');
     return [d.innerText,d.scrollWidth-d.clientWidth,d.querySelectorAll('button[aria-label=Fechar]').length,!!d.querySelector('details[open]')];
   });
   A.match(screen[0],/137 W/);A.match(screen[0],/0 kcal/);A.doesNotMatch(screen[0],/Potência ponderada/);
   A.ok(screen[1]<=1);A.equal(screen[2],1);A.equal(screen[3],false);
   await shot('detalhes77-'+width);
   await click('[data-bike77] details summary');
   await visible('[data-bike77] details[open] details summary');
   await click('[data-bike77] button[aria-label=Fechar]');
   await wait('!document.querySelector("[data-bike77]")');
   A.deepEqual(await runJS('window.errors'),[]);
   console.log('PASS P77 • Origem, lista, foco, busca, exclusão cancelada e detalhes em '+width+' px.');
 }
}
run(check,setup).catch(e=>{console.error(e.stack||e);process.exitCode=1});
