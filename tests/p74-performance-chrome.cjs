'use strict';
const A=require('node:assert/strict'),run=require('./p63-home.cjs');
function setup(){
  const perf=window.__data['/api/performance'].data;
  perf.assessments=[{id:'a74',date:'2026-12-13',weightKg:86.1,bodyFatPercent:17.8,muscleMassKg:40.6,waistCm:90},
    {id:'b74',date:'2026-11-11',weightKg:87.2,bodyFatPercent:18.1,muscleMassKg:41,waistCm:91}];
}
async function check({resize,start,visible,click,wait,runJS,inspect,shot}){
  for(const width of [1366,390]){
    await resize(width,850);await start('kids3');
    await click('.dashboard-nav-item[aria-label="Performance"]');
    const board='section[aria-label^="Calendário de atividades"]';
    const fit=async tab=>{
      await visible('[data-performance74="'+tab+'"]');
      const result=await inspect(()=>{
        const panel=document.querySelector('[data-performance74]');
        return [document.documentElement.scrollWidth-innerWidth,panel.scrollWidth-panel.clientWidth,
          panel.querySelectorAll('[data-day71]').length,document.querySelectorAll('[data-perf74] nav [aria-current=page]').length];
      });
      A.ok(result[0]<=1&&result[1]<=1,tab+' '+width+' '+JSON.stringify(result));
      A.equal(result[2],tab==='summary'?31:0);
      A.equal(result[3],1);
      await shot('performance74-'+tab+'-'+width);
    };
    await visible(board);await fit('summary');
    const sectors=await inspect(()=>{
      const target=document.querySelector('[data-day71="15/12/2026"]');
      target.scrollIntoView({block:'center'});
      const r=target.getBoundingClientRect();
      return [.21,.79].map(f=>document.elementFromPoint(r.left+r.width*f,r.top+r.height/2)?.closest('button')?.dataset.activity71).sort();
    });
    A.deepEqual(sectors,['CYCLING','SPINNING']);
    await click(board+' button[aria-label^="Semana de 14/12"]');
    await visible('button[aria-label="Fechar resumo da semana"]');
    await click('button[aria-label="Fechar resumo da semana"]');
    await click('.desk-sports article button',2);
    await visible('[role=dialog]');
    A.match(await runJS("document.querySelector('[role=dialog]').innerText"),/Velocity/);
    await runJS("document.querySelector('[role=dialog] button').click()");
    await wait('!document.querySelector("[role=dialog]")');
    const tabs='[data-perf74] nav button';
    await click(tabs,1);await fit('activities');
    await click('[data-performance74] button[aria-pressed]',1);
    await visible('#detail74');
    A.equal(await runJS('!!document.querySelector("#detail74 [data-remove77]")'),false);
    await click('#detail74 [data-more77]');
    await visible('#detail74 [data-remove77]');
    A.match(await runJS('document.querySelector("#detail74").innerText'),/Editar/);
    A.match(await runJS('document.querySelector("#detail74 [data-remove77]").innerText'),/Excluir/);
    await click('#detail74 [data-more77]');
    await click(tabs,2);await fit('assessments');
    if(width<940)await click('button[data-history77]');
    await click('#performance-assessment-a74 summary');
    await visible('#performance-assessment-a74[open] button');
    await click(tabs,3);await fit('records');
    await visible('[aria-label="Modalidade dos recordes"]');
    await click(tabs,4);
    await visible('nav[aria-label="Áreas de Minha Rotina"]');
    await fit('routine');
    await click(tabs,0);await visible(board);
    A.deepEqual(await runJS('window.errors'),[]);
    console.log('PASS P74 Performance • Resumo, calendário, modalidades e quatro abas em '+width+' px');
  }
}
run(check,setup).catch(error=>{console.error(error.stack||error);process.exitCode=1;});
