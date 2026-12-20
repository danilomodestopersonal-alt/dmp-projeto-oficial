'use strict';
// Serve the local production build in P63's isolated browser with synthetic data only.
const A=require("node:assert/strict"), run=require("./p63-home.cjs");
function setup(){
 const k=window.__data["/api/kids"].data;
 k.semesterStart="2026-08-03";
 k.semesterEnd="2027-01-31";
 k.lessons.push({...k.lessons[0],id:"rain69",date:"2026-12-01",status:"CANCELLED",cancelReason:"RAIN",replacementEligible:true,attendance:{}});
}
async function check({start,resize,visible,click,wait,runJS,delay,shot}){
 const label=async (name,area="nav[data-nav69]")=>{
   const selector=JSON.stringify(area+" button"), exact=JSON.stringify(name);
   const find='[...document.querySelectorAll('+selector+')].find(e=>e.textContent.trim()==='+exact+'&&e.getBoundingClientRect().width)';
   await wait("!!"+find);
   await runJS(find+'.click();true');await delay(180);
 };
 for(const width of [390,1366]){
   await resize(width,840);await start("kids1");
   await click('.dashboard-nav-item[aria-label="Aulas Kids"]');
   await label("Preparar próximo semestre");await visible("[data-term69]");
   A.ok(await runJS('document.querySelectorAll("[data-term69] fieldset button[aria-expanded]").length>=2'));
   A.equal(await runJS('document.querySelector("[data-term69]").innerText.includes("Transferir")'),false);
   await click("[data-term69] fieldset button[aria-expanded]",1);
   await label("Transferir","[data-term69]");
   await visible('select[aria-label="Turma de destino"]');
   await shot("Grade-"+width);
   await label("Eventos");await visible('[aria-label="Todos os meses"]');
   await click('[aria-label="Todos os meses"]');
   A.equal(await runJS('document.querySelectorAll("[aria-label=Meses] button").length'),13);
   await shot("Eventos-"+width);
   await label("Alunos");await visible("button.line68");await click("button.line68");
   await label("Aulas do semestre",".d68");await visible(".lessons69 .l69-stats");
   await shot("Aulas-"+width);
   await label("Reposições",".d68");await visible(".rh69-summary");
   await label("Reposições");await visible(".all68 .balance69");
   A.ok(await runJS('[...document.querySelectorAll(".all68 .balance69")].every(b=>getComputedStyle(b).whiteSpace==="nowrap")'));
   await shot("Lista-"+width);
   await click(".all68 tbody tr");
   await visible('[role=dialog] .rh69-summary');
   A.equal(await runJS('document.querySelectorAll("[role=dialog] .rh69-summary").length'),1);
   await shot("Individual-"+width);
   await click('[aria-label="Fechar detalhamento"]');
   await wait('!document.querySelector("[role=dialog] .rh69-summary")');
   console.log("PASS P69 Kids "+width+"px");
 }
}
run(check,setup).catch(e=>{console.error(e.stack||e);process.exitCode=1});
