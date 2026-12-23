'use strict';
const A=require('node:assert/strict'),run=require('./p63-home.cjs');
function setup(){
 const db=window.__data,events=db['/api/google/calendar'].events;
 for(let i=8;i<=18;i++){
  const time=h=>'2026-12-15T'+String(h).padStart(2,'0')+':30:00-03:00';
  const pupil=db['/api/data'].data[i-2];
  events.push({id:'agenda74-'+i,start:time(i),end:time(i+1),summary:'Aula '+pupil.name,matchedStudentIds:[pupil.id]});
 }
}
async function check({start,resize,click,visible,inspect,wait,shot,delay,runJS}){
 for(const [width,height,n] of [[1536,864,0],[1366,768,3],[1100,780,5],[1000,700,3],[390,844,1]]){
  await resize(width,height);
  await start('kids'+n);
  await visible('.today-summary-card');
  await visible('.month-closing-today-card');
  await wait('document.querySelectorAll(".calendar-slot-student").length>=12');
  if(width<1000){
   A.equal(await runJS('!!document.querySelector(".home-dock74,.date58,.month-title74")'),false);
   A.equal(await runJS('document.querySelectorAll(".today-summary-card").length'),1);
   A.equal(await runJS('document.documentElement.scrollWidth>innerWidth+1'),false);
   continue;
  }
  await visible('#home-summary74 .today-summary-card [data-home-metric=programmed]');
  await visible('.date58 .date-line74');
  await visible('.month-title74');
  const state=()=>inspect(()=>{
   const $=s=>document.querySelector(s),box=s=>$(s).getBoundingClientRect(),errors=[];
   const check=(cond,msg)=>{if(!cond)errors.push(msg)};
   const scr=$('.home-scroll74'),summary=box('.today-summary-card'),month=box('.month-title74');
   const tools=[...document.querySelectorAll('.today-tools a.drive-shortcut')];
   const first=tools[0].getBoundingClientRect();
   check(tools.length===3&&tools.every(el=>{
    const r=el.getBoundingClientRect();
    return !!el.getAttribute('aria-label')&&r.width>=32&&r.width===r.height&&r.width===first.width;
   }),'tamanhos ou rótulos dos atalhos');
   check($('.drive-shortcut-premium').hostname==='drive.google.com'&&getComputedStyle($('.drive-shortcut-copy')).display==='none','Google Drive');
   check($('.date58 .stamp58 b').textContent==='HOJE'&&$('.date58 em').textContent==='15'&&/^(Dezembro de |Dez )2026$/.test($('.date58 .date-line74').innerText.replace(/\s+/g,' ')),'data');
   check(box('.date58 strong').right<=box('.header-weather').left+1,'dia e clima sobrepostos');
   check(box('.whatsapp-shortcut').right<=box('.dashboard-topbar').right+1,'último atalho cortado');
   check(!!$('.month-title74 br')&&month.height>=26,'fechamento em duas linhas');
   check(document.querySelectorAll('.month-closing-today-card [data-home-metric]').length===6,'métricas do fechamento');
   check(['today','finance'].every(v=>!!$('.dashboard-nav-item > svg[data-menu64="'+v+'"] path[fill-rule=evenodd]')),'menu');
   check(scr.scrollHeight>scr.clientHeight&&getComputedStyle(scr).overflowY==='auto','agenda rolável');
   check(summary.bottom<box('.home-scroll74').top&&!scr.contains($('.today-summary-card')),'resumo separado da rolagem');
   check(Math.abs(summary.right-box('.whatsapp-shortcut').right)<3,'alinhamento à direita');
   check(document.documentElement.scrollWidth<=innerWidth+1,'rolagem horizontal');
   return {errors,top:summary.top,y:scr.scrollTop,agenda:box('.calendar-today-panel').top,scroll:box('.home-scroll74').top};
  });
  const before=await state();
  if(width===1536||width===1000||before.errors.length)await shot('Topo-'+width);
  A.deepEqual(before.errors,[],width+' px '+JSON.stringify(before));
  A.ok(Math.abs(before.agenda-before.scroll)<2,'Início da agenda '+width+' px '+JSON.stringify(before));
  await inspect(()=>{document.querySelector('.home-scroll74').scrollTop=240});
  await delay(120);
  const after=await state();
  A.ok(after.y>100&&Math.abs(after.top-before.top)<1&&after.agenda<before.agenda-100,'rolagem '+width);
  await click('.today-summary-card [data-home-metric=programmed]');
  await visible('#desk-home-details[data-period=day] .panel-head');
  await wait('document.querySelector(".home-scroll74").scrollTop<1');
  await click('#desk-home-details .panel-head button');
  await wait('!document.getElementById("desk-home-details")');
  const restored=await state();
  A.ok(Math.abs(after.y-restored.y)<2,'posição preservada '+width);
  A.deepEqual(await runJS('window.errors'),[]);
  console.log('PASS P74 • Home, menu, agenda, data e fechamento • '+width+' px');
 }
}
run(check,setup).catch(e=>{console.error(e.stack||e);process.exitCode=1});
