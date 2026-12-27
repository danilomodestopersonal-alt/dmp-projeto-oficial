'use strict';
// Usa apenas o build local com respostas sintéticas do harness, sem APIs reais.
const A=require('node:assert/strict'),run=require('./p63-home.cjs');
async function check({start,resize,visible,click,wait,inspect,runJS,shot}){
 const tabs='[data-finance-tab] > nav button';
 for(const width of [1366,1024,390]){
  await resize(width,844);
  await start('kids3');
  await click('.dashboard-nav-item[aria-label="Financeiro"]');
  await visible('[data-finance-tab="summary"]');
  if(width<1000){
   await visible('[data-recent]');
   A.equal(await runJS('!!document.querySelector("[data-nav78], [data-summary78], [data-header78]")'),false);
   A.match(await runJS('document.querySelector("[data-finance-tab] > nav").textContent'),/Fechamento/);
   continue;
  }
  await visible('[data-summary78]');await visible('[data-header78] select');
  A.equal(await runJS('document.querySelectorAll("[data-header78] select, [data-header78] input").length'),1);
  A.equal(await runJS('document.querySelectorAll("[data-nav78] button").length'),8);
  for(const [i,sel] of [[0,'[data-summary78]'],[2,'[data-manage="personal"]'],[3,'[data-manage="ds"]'],[4,'[data-manage="expenses"]'],[6,'[data-insight="closing"]'],[7,'[data-insight="reports"]']]){
   if(i)await click(tabs,i);
   await visible(sel);
   const ok=await inspect(q=>[document.querySelector(q),document.querySelector('[data-nav78]')].every(el=>{
     const r=el.getBoundingClientRect();return r.width>0 && r.left>=-1 && r.right<=innerWidth+1;
   }),sel);
   A.ok(ok,'Painel ou navegação fora da tela '+width+' '+sel);
   if(i===2||i===4)await visible(sel+' input[type="search"]');
   if(i===6){
    const view='[data-insight="closing"] [role="group"][aria-label="Conferência"] > button';
    await click(view,1);
    await wait('document.querySelector(\'[data-insight="closing"]\').innerText.includes("Revisão de")');
    await click(view,0);
    await wait('document.querySelector(\'[data-insight="closing"]\').innerText.includes("Simular valores")');
   }
   if(i===7){
    const view='[data-insight="reports"] [role="group"][aria-label="Relatórios"] > button';
    await click(view,1);
    for(const n of [3,6,12]){
      const period=sel+' button[aria-label="'+n+' meses"]';
      await click(period);await visible(period+'[aria-pressed="true"]');
    }
    await click(view,0);await visible(sel+' [data-theme="dark"]');
   }
   if(width===1366)await shot('financeiro78-'+i);
  }
  await click(tabs,0);await visible('[data-summary78]');
  A.deepEqual(await runJS('window.errors'),[]);
  console.log('PASS P78 • Financeiro no Chrome em '+width+' px.');
 }
}
run(check).catch(e=>{console.error(e.stack||e);process.exitCode=1});
