'use strict';
const A=require('node:assert/strict'),run=require('./p63-home.cjs');
function setup(){
 const data=window.__data['/api/performance'].data;
 const item=(id,opts)=>({id,type:'CYCLING',title:'Pedalada',date:'2026-01-11',source:'STRAVA',cyclingKind:'OTHER',cyclingKindSource:'UNKNOWN',...opts});
 data.activities=[
   item('road',{date:'2026-12-01',distanceKm:103.43,cyclingKind:'SPEED',cyclingKindSource:'MANUAL',durationMinutes:210}),
   item('all',{distanceKm:181.53,durationMinutes:496,elevationMeters:3250}),
   item('a',{date:'2023-06-15',title:'Spinning',durationMinutes:91}),
   item('b',{date:'2025-09-18',title:'Velocity',durationMinutes:91}),
   item('st',{type:'STRENGTH',title:'Treino',durationMinutes:50})
 ];
}
async function check({resize,start,visible,click,wait,runJS,inspect,shot}){
 const root='[data-records77]',select='[aria-label="Modalidade dos recordes"]';
 for(const width of [1366,390,320]){
  await resize(width,850);await start('kids3');
  await click('.dashboard-nav-item[aria-label="Performance"]');
  await visible('[data-performance74="summary"]');await click('[data-perf74] nav button',3);await visible(root);
  const info=await inspect(()=>{
    const p=document.querySelector('[data-records77]');
    return [document.documentElement.scrollWidth-innerWidth,p.scrollWidth-p.clientWidth,p.innerText,p.querySelectorAll('[data-review77] button').length];
  });
  A.ok(info[0]<=1&&info[1]<=1,JSON.stringify(info.slice(0,2))+' '+width);
  A.match(info[2],/181,5/);A.match(info[2],/Domingo, 11\/01\/2026/);A.match(info[2],/103,4/);A.equal(info[3],1);
  await shot('recordes77-'+width);
  await click('[data-group77="SPINNING"] summary');
  A.match(await runJS('document.querySelector(\'[data-group77="SPINNING"]\').innerText'),/Qui, 15\/06\/2023/);
  await click('[data-review77] summary');await click('[data-review77] button');
  await visible('[role=dialog]');A.match(await runJS("document.querySelector('[role=dialog]').innerText"),/Tipo de ciclismo/);
  await runJS("document.querySelector('[role=dialog] button').click()");
  await wait('!document.querySelector("[role=dialog]")');
  await visible('[data-review77]');
  await inspect(sel=>{const el=document.querySelector(sel);el.value='CYCLING';el.dispatchEvent(new Event('change',{bubbles:true}));},select);
  await wait('!document.querySelector("[data-review77]")');
  A.doesNotMatch(await runJS('document.querySelector("[data-records77]").innerText'),/181,5/);
  await click('[data-group77="CYCLING"] button');await visible('[role=dialog]');
  A.deepEqual(await runJS('window.errors'),[]);
  console.log('PASS P77 Recordes • revisão, filtro e abertura em '+width+' px');
 }
}
run(check,setup).catch(error=>{console.error(error.stack||error);process.exitCode=1;});
