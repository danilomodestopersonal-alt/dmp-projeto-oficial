'use strict';
const A=require('node:assert/strict'),run=require('./p63-home.cjs');
function setup(){
 window.__data['/api/performance'].data.assessments=[
  {id:'a77',date:'2026-09-05',weightKg:70.5,bodyFatPercent:24,muscleMassKg:32.3},
  {id:'b77',date:'2026-11-02',weightKg:69.5,bodyFatPercent:22.5,muscleMassKg:32.7},
  {id:'c77',date:'2026-12-14',weightKg:69,bodyFatPercent:22,muscleMassKg:33}
 ];
}
async function check({resize,start,visible,click,wait,runJS,inspect}){
 for(const width of [1366,390]){
  await resize(width,850);await start('kids3');
  await click('.dashboard-nav-item[aria-label="Performance"]');
  const fit=async selector=>{
   await visible(selector);
   const result=await inspect(query=>{
    const body=document.querySelector(query);
    return [document.documentElement.scrollWidth-innerWidth,body.scrollWidth-body.clientWidth];
   },selector);
   A.ok(result.every(delta=>delta<=1),selector+' '+width+' '+JSON.stringify(result));
  };
  await fit('[data-comparisons77]');
  A.equal(await runJS('document.querySelectorAll("[data-comparisons77]>section").length'),4);
  A.equal(await runJS('document.querySelectorAll("[data-day71]").length'),31);
  const pick=async (selector,value)=>inspect(({selector,value})=>{
   const input=document.querySelector(selector);
   input.value=value;
   input.dispatchEvent(new Event('change',{bubbles:true}));
  },{selector,value});
  await pick('[data-comparisons77] select','6');
  await wait('document.querySelector("[data-comparisons77] select").value==="6"');
  await click('[data-comparisons77] details summary');
  await visible('[data-comparisons77] details[open] button');
  await click('[data-perf74] nav button',2);
  await fit('[data-assessments77]');
  const chosen='[data-assessments77] select[aria-label="Indicador"]';
  await pick(chosen,'bodyFatPercent');
  await visible('[role="group"][aria-label^="Gordura corporal"]');
  if(width<940)await click('button[aria-controls="panel77-compare"]');
  await fit('#panel77-compare table');
  await click('button[aria-label="Inverter avaliações A e B"]');
  await wait('document.querySelector("#panel77-compare table").innerText.includes("+0,5 kg")');
  await click('[data-assessments77] [role="group"] button');
  await visible('#performance-assessment-a77[open] button');
  await fit('#panel77-history');
  if(width<940)await click('button[aria-controls="panel77-bell"]');
  await visible('#panel77-bell select');
  await pick('#panel77-bell select','30');
  await wait('localStorage.getItem("dmp_assessment_reminder_v1:performance-owner")==="30"');
  await wait('document.querySelector("#panel77-bell").innerText.includes("13/01/2027")');
  await fit('[data-assessments77]');
  A.deepEqual(await runJS('window.errors'),[]);
  console.log('PASS P77 • Comparativos e avaliações em '+width+' px.');
 }
}
run(check,setup).catch(error=>{console.error(error.stack||error);process.exitCode=1});
