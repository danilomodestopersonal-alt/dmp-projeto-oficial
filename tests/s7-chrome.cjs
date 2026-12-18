'use strict';
const A=require('node:assert/strict'),run=require('./p63-home.cjs');
function setup(){
 const orig=window.fetch;
 window.s7={calls:0,paths:[]};
 window.fetch=async(url,opts={})=>{
  const u=new URL(url.url||url,location.href);
  s7.paths.push(u.pathname);
  if(u.pathname==='/api/performance'){
   s7.month=u.searchParams.get('homeMonth');
   if(++s7.calls===1)return Response.json({ok:false},{status:503});
   return Response.json({ok:true,homeMonth:s7.month,data:{activities:[],gears:[]}});
  }
  if(u.pathname==='/api/settings/health')return Response.json({database:true,updatedAt:null,backup:false,latestBackup:null});
  return orig(url,opts);
 };
}
async function check({resize,start,click,runJS,wait}){
 for(const width of [1366,390]){
  await resize(width,844);await start('kids3');
  await wait('document.body.innerText.includes("Tentar carregar treinos")');
  A.equal(await runJS('s7.month'),'2026-12');
  A.ok(await runJS('document.body.innerText.includes("Treinos indisponíveis")'));
  if(width===1366)A.equal(await runJS('document.querySelector("[data-home-metric=workouts] b")?.textContent'),'—');
  await runJS('[...document.querySelectorAll("button")].find(b=>b.textContent==="Tentar carregar treinos").click();true');
  await wait('document.body.innerText.includes("Nenhum treino") && !document.body.innerText.includes("Tentar carregar treinos")');
  A.equal(await runJS('s7.calls'),2);
  if(width===1366){
   await runJS('s7.paths=[];true');
   await click('.dashboard-nav-item[aria-label="Configurações"]');
   await wait('document.querySelector(".settings-health-panel")?.textContent.includes("Indisponível")');
   const paths=await runJS('s7.paths');
   A.ok(paths.includes('/api/settings/health'));
   A.ok(!paths.includes('/api/data')&&!paths.includes('/api/backup'),JSON.stringify(paths));
  }
  console.log('PASS S7',width);
 }
}
run(check,setup).catch(e=>{console.error(e.stack||e);process.exitCode=1});
