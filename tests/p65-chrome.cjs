'use strict';
// Same static, local-only browser harness as P63. No login or real records.
const A=require('node:assert/strict'),run=require('./p63-home.cjs');
async function check({start,resize,visible,click,wait,runJS,delay,inspect,shot}){
  const labels={performance:'Performance',students:'Alunos',agenda:'Agenda',reports:'Relatórios',data:'Dados',settings:'Configurações'};
  const expected=[
    '1º · 05:30 · Janaina Macari · Ausência','2º · 05:30 · Alexandre Deboni · Presença',
    '3º · 06:30 · Sylvia Cardoso · Ausência','4º · 06:30 · Marina do Carmo Albuquerque · Presença',
    '5º · 07:30 · Lia Castro · Pendente'
  ];
  for(const width of [1366,390]){
    await resize(width,844);await start('kids3');await visible('.day-progress64>i>b');
    const issues=await inspect(labels=>{
      const errors=[...window.errors];
      for(const [name,label] of Object.entries(labels)){
        const icons=document.querySelectorAll('.dashboard-nav-item > svg[data-menu65="'+name+'"]');
        if(icons.length!==1) {errors.push('quantidade '+name);continue;}
        const icon=icons[0],r=icon.getBoundingClientRect(),button=icon.parentElement;
        if(button.getAttribute('aria-label')!==label||button.disabled||!icon.querySelector('path'))errors.push('botão '+name);
        if(r.width<19||r.height<18||r.width>34||r.height>30)errors.push('dimensões '+name);
        if(name==='performance'&&(r.width<r.height*1.19||icon.querySelectorAll('path').length!==7))errors.push('ciclista');
        if(getComputedStyle(icon).color!=='rgb(255, 255, 255)')errors.push('cor '+name);
      }
      return errors;
    },labels);
    A.deepEqual(issues,[],width+' px');
    const cells='.day-progress64>i>b';
    A.deepEqual(await inspect(sel=>[...document.querySelectorAll(sel)].map(e=>e.getAttribute('aria-label')),cells),expected);
    await shot('P65-menu-'+width);
    for(const index of [0,3,4]){
      const info=await inspect(({cells,index})=>{
        const el=document.querySelectorAll(cells)[index];
        el.focus();
        const tip=getComputedStyle(el,'::after');
        return [document.activeElement===el,tip.content,parseFloat(tip.width),el.parentElement.clientWidth];
      },{cells,index});
      A.equal(info[0],true);A.ok(info[1].includes(expected[index]),String(info));
      A.ok(info[2]>0&&info[2]<=info[3]+1);
      if(index===3)await shot('P65-detalhe-'+width);
    }
    for(const id of Object.keys(labels)){
      const icon='svg[data-menu65="'+id+'"]';
      await click('.dashboard-nav-item:has(>'+icon+')');
      await visible('.dashboard-nav-item[aria-current=page]>'+icon);
      await click('.dashboard-nav-item[aria-label="Hoje"]');await visible('.day-progress64');
    }
    A.deepEqual(await runJS('window.errors'),[]);
    console.log('PASS P65 • '+width+' px • Seis ícones, navegação, ordem e identificação de cada aluno.');
  }
}
run(check).catch(e=>{console.error(e.stack||e);process.exitCode=1});
