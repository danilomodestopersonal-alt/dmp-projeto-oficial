'use strict';
// Chrome isolado da P63. Os únicos eventos adicionais existem em memória.
const A=require('node:assert/strict');
const run=require('./p63-home.cjs');

function setup(){
  const db=window.__data,students=db['/api/data'].data;
  const events=db['/api/google/calendar'].events,date='2026-12-15';
  const time=h=>date+'T'+String(h).padStart(2,'0')+':30:00-03:00';
  for(let h=8;h<=18;h++){
    const person=students[h-2];
    events.push({id:'day72-'+h,start:time(h),end:time(h+1),
      summary:'Aula '+person.name,matchedStudentIds:[person.id]});
  }
  students[17].sessions.unshift({id:'free72',date,source:'FREE',
    completedExercises:[],workoutName:'Treino livre',finishedAt:time(19)});
}

async function check({resize,start,visible,wait,inspect,click,shot,runJS}){
  const sample=()=>inspect(()=>{
    const q=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
    const box=e=>e.getBoundingClientRect(),top=s=>box(q(s)).top;
    const summary=box(q('.today-summary-card')),desktop=!!q('main[data-desk=today]');
    const rows=all('.calendar-slot-student');
    const blocked=e=>{
      const r=box(e);
      return !r.width||!r.height||!e.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
    };
    const controls=all('.today-summary-card [data-home-metric],.kids64 .today-kids-inline-row');
    return {desktop,errors:[...window.errors],overflow:document.documentElement.scrollWidth>innerWidth+1,
      first:box(rows[0]).top,last:box(rows.at(-1)).top,summary:summary.top,bottom:summary.bottom,
      month:top('.month-closing-today-card'),
      kids:all(desktop?'.kids64 .today-kids-inline-row':'.kids-grid63 button').length,
      firstLabel:q('.day-progress64>i>b').getAttribute('aria-label'),
      fixed:desktop?[top('.header-clock'),summary.top,top('.day-progress64'),
        top('.dashboard-nav-item[aria-label="Hoje"]'),top('.agenda-rail-encaixe')]:[],
      blocked:desktop?controls.filter(blocked).map(e=>e.getAttribute('aria-label')):[]};
  });
  const scroll=selector=>inspect(async sel=>{
    const target=[...document.querySelectorAll(sel)].at(-1);
    target.scrollIntoView({block:'center',behavior:'instant'});
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())));
  },selector);
  for(const [w,h,n] of [[1366,768,0],[1000,700,3],[1536,864,5],[390,844,3]]){
    const desktop=w>=1000,label=w+' px • '+n+' turmas';
    await resize(w,h);
    await start('kids'+n);
    await visible('.day-progress64>i>b');
    await visible('.month-closing-today-card');
    await wait('document.querySelectorAll(".calendar-slot-student").length>=12');
    if(desktop)await visible('.agenda-rail-encaixe');
    const initial=await sample();
    A.equal(initial.desktop,desktop,label);
    A.equal(initial.kids,n,label);
    A.match(initial.firstLabel,/^1º · Sem horário · .+ · Presença$/,label);
    A.ok(initial.last>h,label+' • a agenda precisa exceder a tela');
    if(desktop)A.ok(initial.summary>=0&&initial.bottom<h/2,label+' • espaço para a agenda');
    await scroll('.calendar-slot-student');
    const after=await sample();
    A.ok(after.first<initial.first&&after.last>0&&after.last<h,label+' • última aula acessível');
    if(desktop)A.ok(after.last>after.bottom,label+' • última aula abaixo do resumo');
    else A.ok(after.summary<initial.summary,label+' • rolagem normal no celular');
    if(w===1366||w===1536)await shot('P72-Agenda-'+w);
    await scroll('.month-closing-today-card');
    const month=await sample();
    for(const state of [initial,after,month]){
      A.deepEqual(state.errors,[],label);
      A.equal(state.overflow,false,label+' • rolagem horizontal');
      A.deepEqual(state.blocked,[],label+' • comandos sobrepostos');
      A.equal(state.kids,n,label);
      A.ok(state.fixed.every((y,i)=>Math.abs(y-initial.fixed[i])<2),label+' • comandos e resumo fixos '+JSON.stringify(state.fixed));
    }
    if(desktop){
      A.ok(month.month>=month.bottom-1&&month.month<h,label+' • conteúdo após a agenda acessível');
      await click('.today-summary-card [data-home-metric=programmed]');
      await visible('#desk-home-details[data-period=day] .panel-head');
      const revealed=await inspect(async()=>{
        const close=document.querySelector('#desk-home-details .panel-head button');
        for(let i=0;i<25;i++){
          const r=close.getBoundingClientRect();
          if(close.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)))return true;
          await new Promise(done=>setTimeout(done,50));
        }
        return false;
      });
      A.ok(revealed,label+' • detalhes do resumo acessíveis após rolar');
      await click('#desk-home-details .panel-head button');
      await wait('!document.getElementById("desk-home-details")');
    }
    A.deepEqual(await runJS('window.errors'),[],label);
    console.log('PASS P72 • '+label+' • '+(desktop?'comandos e resumo fixos, agenda e detalhes acessíveis':'rolagem original no celular'));
  }
}
run(check,setup).catch(error=>{console.error(error.stack||error);process.exitCode=1});
