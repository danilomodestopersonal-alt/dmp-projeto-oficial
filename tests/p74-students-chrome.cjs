'use strict';
// Build local, perfil descartável e dados sintéticos da suíte P63.
const A=require('node:assert/strict');
const run=require('./p63-home.cjs');
function setup(){
  const students=window.__data['/api/data'].data;
  const list=predicate=>students.filter(predicate).map(s=>s.name).sort();
  window.directory74={
    active:list(s=>s.status==='ACTIVE'),
    archived:list(s=>s.status==='ARCHIVED'),
    female:list(s=>s.status==='ACTIVE'&&s.gender==='FEMALE'),
    missing:list(s=>s.status==='ACTIVE'&&!s.assessments.length)
  };
}
async function check({start,resize,visible,click,wait,inspect,runJS,shot}){
  for(const width of [1366,390]){
    await resize(width,865);
    await start('kids3');
    await click('.dashboard-nav-item[aria-label="Alunos"]');
    await visible('[data-student-directory]');
    await visible('.student-card-open');
    const ref=await runJS('window.directory74');
    const rows=()=>inspect(()=>Array.from(document.querySelectorAll('.student-card-headline strong'),s=>s.textContent.trim()).sort());
    const match=async (key,pressed)=>{
      await visible(pressed+'[aria-pressed="true"]');
      A.deepEqual(await rows(),ref[key],key+' '+width);
    };
    await match('active','[data-status="ACTIVE"]');
    await shot('alunos74-'+width);
    const errors=await inspect(()=>{
      const failures=[];
      if(document.documentElement.scrollWidth>innerWidth+1)failures.push('página horizontal');
      for(const card of document.querySelectorAll('.students-directory .student-card')){
        const box=card.getBoundingClientRect();
        const buttons=Array.from(card.querySelectorAll('.compact-card-actions button'));
        if(buttons.length!==4)failures.push('faltam ações');
        for(const b of buttons){
          const r=b.getBoundingClientRect();
          if(!r.width||!r.height||r.left<Math.max(0,box.left)-1||r.right>Math.min(innerWidth,box.right)+1||
            r.top<box.top-1||r.bottom>box.bottom+1||b.scrollHeight>b.clientHeight+2||b.scrollWidth>b.clientWidth+2)
            failures.push([b.textContent,Math.round(r.left),Math.round(r.right),b.clientWidth,b.scrollWidth,b.clientHeight,b.scrollHeight]);
        }
      }
      return failures.slice(0,4);
    });
    A.deepEqual(errors,[],'Ações e largura em '+width+' px '+JSON.stringify(errors));
    await click('[data-status="ARCHIVED"]');
    await match('archived','[data-status="ARCHIVED"]');
    A.equal(await runJS('document.querySelector("[data-filter=FEMALE]").disabled'),true);
    await click('[data-status="ACTIVE"]');
    await match('active','[data-status="ACTIVE"]');
    await click('[data-filter="FEMALE"]');
    await match('female','[data-filter="FEMALE"]');
    await click('[data-filter="noAssessment"]');
    await match('missing','[data-filter="noAssessment"]');
    const target=ref.missing[0];
    A.ok(target);
    await inspect(name=>{
      const field=document.querySelector('[data-student-directory] input[type=search]');
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(field,name);
      field.dispatchEvent(new Event('input',{bubbles:true}));
    },target);
    await wait('document.querySelectorAll(".student-card-open").length===1');
    A.deepEqual(await rows(),[target]);
    await inspect(()=>Array.from(document.querySelectorAll('[data-student-directory] button')).find(b=>b.textContent.includes('Limpar')).click());
    await wait('!document.querySelector("[data-student-directory] input").value');
    A.equal(await runJS('document.querySelectorAll("[data-filter][aria-pressed=true]").length'),0);
    await match('active','[data-status="ACTIVE"]');
    await click('.student-card-open');
    await visible('nav[aria-label="Áreas do aluno"] button');
    await inspect(()=>Array.from(document.querySelectorAll('.student-profile-primary-tabs button')).find(b=>b.querySelector('strong')?.textContent==='Histórico').click());
    await visible('.student-history-stack');
    await visible('.student-history-toolbar');
    await visible('details.history-item');
    const layout=await inspect(()=>{
      const group=document.querySelector('#history74');
      const fields=[...group.querySelectorAll('#history74-filters input,#history74-filters select')];
      return {tops:fields.map(e=>Math.round(e.getBoundingClientRect().top)),
        count:group.querySelectorAll('details.history-item').length,
        overflow:group.scrollWidth-group.clientWidth,
        controls:group.querySelectorAll('.history74-band article[role=button]').length};
    });
    A.ok(layout.overflow<=1&&layout.count>0&&layout.tops.length===3,JSON.stringify(layout));
    if(width>=1000)A.ok(Math.max(...layout.tops)-Math.min(...layout.tops)<=2,'filtros alinhados');
    await inspect(()=>{
      const field=document.querySelector('#history74-filters input');
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(field,'zzsemresultado74');
      field.dispatchEvent(new Event('input',{bubbles:true}));
    });
    await wait('!document.querySelector("#history74 details.history-item")');
    await inspect(()=>{
      const field=document.querySelector('#history74-filters input');
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(field,'');
      field.dispatchEvent(new Event('input',{bubbles:true}));
    });
    await wait('document.querySelectorAll("#history74 details.history-item").length==='+layout.count);
    await click('details.history-item summary');
    await visible('details.history-item[open]');
    await shot('historico74-'+width);
    A.deepEqual(await runJS('window.errors'),[]);
    console.log('PASS P74 Alunos | status, sexo, filtro rápido, busca, limpar, ações e histórico em '+width+' px');
  }
}
run(check,setup).catch(error=>{console.error(error.stack||error);process.exitCode=1;});
