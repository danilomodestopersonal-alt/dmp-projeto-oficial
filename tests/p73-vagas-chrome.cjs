'use strict';
const A = require('node:assert/strict');
const run = require('./p63-home.cjs');

// Dados de demonstração em memória. Os registros locais e remotos não são usados.
function setup() {
  const k = window.__data['/api/kids'].data;
  const sample = k.classes[0],lesson = k.lessons[0];
  k.semesterStart = '2026-08-03';
  k.semesterEnd = '2027-01-31';
  k.classes = Array.from({length:13}, (_,i)=>{
    const hour=14+(i%3);
    return {...sample,id:'g'+i,name:'Grupo '+i,category:i%2?'RED':'ORANGE',
      weekday:1+Math.floor(i/3),startTime:hour+':00',endTime:(hour+1)+':00',
      students:[{id:'s'+i,name:'Aluno '+i,active:true,startDate:k.semesterStart}]};
  });
  k.lessons = k.classes.map(g=>({...lesson,id:'lesson-'+g.id,classId:g.id,
    date:'2026-12-'+(13+g.weekday),kind:'REGULAR',status:'COMPLETED',attendance:{}}));
}
async function check({resize,start,click,visible,inspect,shot}){
  for(const width of [1366,390]){
    const desktop=width===1366;
    await resize(width,800);
    await start('kids1');
    await click('.dashboard-nav-item[aria-label="Aulas Kids"]');
    const selector=desktop?'[data-kview=dashboard] [data-table71=seats]':'[data-overview71] strong[data-load]';
    await visible(selector);
    const result=await inspect(async ({desktop,selector})=>{
      await document.fonts.ready;
      const el=document.querySelector(selector),list=desktop?el:el.closest('button').parentElement;
      const rows=[...list.querySelectorAll(desktop?'tbody tr[data-group71]':':scope > button')];
      const last=rows.at(-1);
      last.scrollIntoView({behavior:'instant',block:'center'});
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
      const rect=list.getBoundingClientRect(),end=last.getBoundingClientRect();
      return {count:rows.length,overflow:getComputedStyle(list).overflowY,
        fits:list.scrollHeight<=list.clientHeight+1 && end.bottom<=rect.bottom+1,
        reachable:end.top>=0 && end.bottom<=innerHeight+1 && last.offsetHeight>0,
        horizontal:document.documentElement.scrollWidth>innerWidth+1};
    },{desktop,selector});
    A.deepEqual(result,{count:13,overflow:'visible',fits:true,reachable:true,horizontal:false},
      width+' px • '+JSON.stringify(result));
    await shot('Vagas73-'+width);
    if(desktop){
      await click(selector+' [data-group71=g12] button');
      await visible('[data-kview=classes] [data-panel71=g12]');
    }
    console.log('PASS P73 • Vagas por turma • 13 turmas sem rolagem interna em '+width+' px.');
  }
}
run(check,setup).catch(error=>{console.error(error.stack||error);process.exitCode=1});
