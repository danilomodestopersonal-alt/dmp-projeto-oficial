'use strict';
// Browser checks against the compiled site, with disposable fixture students only.
const A=require('node:assert/strict'),run=require('./p63-home.cjs');
function setup(){
  for(const student of window.__data['/api/data'].data){
    student.trainingSchedule='Segundas e Quartas 7h30';
    student.weeklyFrequency='2x semana';
    student.phone='11900000000';
    student.startDate='2024-10-15';
  }
}
async function check({start,resize,visible,click,wait,inspect,runJS,shot}){
  const root='[data-notebook-head]',more=root+' summary[aria-label="Mais ações do aluno"]';
  const tabs=root+' .student-profile-primary-tabs button';
  for(const width of [1536,1024,390,340]){
    await resize(width,875);
    await start('kids3');
    await click('.dashboard-nav-item[aria-label="Alunos"]');
    await visible('.student-card-open');
    await click('.student-card-open');
    const mobile=width<1000;
    await visible(root+(mobile?' [data-schedule83]':' [data-notebook-day]'));
    await visible(root+' [aria-label="Registrar presença"]');
    await visible(root+' a[aria-label="WhatsApp"]');
    await visible(more);
    await shot('caderno76-'+width);
    const view=await inspect(sel=>{
      const el=document.querySelector(sel);
      const rect=el.getBoundingClientRect();
      const items=Array.from(el.querySelectorAll('[data-notebook-day]'));
      const buttons=Array.from(el.querySelectorAll('nav button'));
      return {
        days:items.map(e=>e.dataset.notebookDay),
        active:items.filter(e=>e.dataset.active==='true').map(e=>e.dataset.notebookDay),
        fits:rect.left>=-1&&rect.right<=innerWidth+1&&el.scrollWidth<=el.clientWidth+1,
        overflow:el.scrollWidth-el.clientWidth,
        controls:[...items,...buttons.filter(e=>!e.closest('[data-more83]'))].every(e=>e.offsetWidth>0&&e.offsetHeight>0),
        schedule:el.querySelector('[data-schedule83]')?.innerText,
        main:buttons.filter(e=>!e.closest('[data-more83]')).map(e=>e.innerText.trim()),
        icons:buttons.filter(b=>b.querySelector('svg')).length,
        title:el.querySelector('h1').innerText,
        text:el.innerText
      };
    },root);
    if(!mobile){
      A.equal(view.days.length,7);
      A.deepEqual(view.active,['Seg','Qua']);
    }else{
      A.match(view.schedule,/Seg e Qua/);
      A.deepEqual(view.main,['Visão geral','Treinos','Histórico']);
      await click(root+' [data-more83] summary');
      await visible(root+' [data-more83][open] button');
      A.deepEqual(await inspect(sel=>[...document.querySelectorAll(sel+' [data-more83] button')].map(e=>e.innerText.trim()),root),
        ['Linha do tempo','Avaliações','Financeiro','Arquivos']);
      await click(root+' [data-more83] summary');
    }
    A.ok(view.fits&&view.controls,JSON.stringify({width,overflow:view.overflow}));
    A.equal(view.icons,7);
    A.ok(view.title.length>0);
    for(const field of ['07:30','2x por semana','15/10/2024','Registrar treino'])A.ok(view.text.includes(field),field+' em '+width);
    await click(more);
    await visible(root+' details[open] button');
    const menu=await inspect(sel=>Array.from(document.querySelectorAll(sel+' details[open]:not([data-more83]) button'),b=>{
      const r=b.getBoundingClientRect();
      return {text:b.textContent,ok:r.left>=-1&&r.right<=innerWidth+1&&r.width>0};
    }),root);
    A.ok(menu.length>=5&&menu.every(b=>b.ok),JSON.stringify(menu));
    A.ok(menu.some(b=>b.text==='Editar cadastro'));
    await click(more);
    await click(tabs,mobile?2:3);
    await visible('#history74');
    A.equal(await inspect(sel=>document.querySelector(sel+'[aria-current="page"] strong').innerText,tabs),'Histórico');
    await click(tabs,0);
    await wait('document.querySelector("[data-notebook-head] nav button")?.getAttribute("aria-current")==="page"');
    A.deepEqual(await runJS('window.errors'),[]);
    console.log('PASS P76 Caderno em '+width+' px | identidade, dias, horários, abas, menu e atalhos');
  }
}
run(check,setup).catch(error=>{console.error(error.stack||error);process.exitCode=1;});
