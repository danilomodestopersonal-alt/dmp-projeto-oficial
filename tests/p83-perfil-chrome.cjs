'use strict';
// Chromium executa o build com rede interceptada e alunos sintéticos.
const A=require('node:assert/strict');
const run=require('./p63-home.cjs');

function fixture(){
  const students=window.__data['/api/data'].data,calendar=window.__data['/api/google/calendar'];
  const s=students[0];
  Object.assign(s,{name:'Rafael Martins',trainingSchedule:'Seg, Qua e Sex às 07:00',weeklyFrequency:'',
    phone:'11900000000',birthDate:'1988-02-10',startDate:'2024-04-08',restrictions:'',injuries:'',notes:''});
  s.sessions=[];
  for(const [i,total] of [7,9,8,11,8,6].entries()){
    for(let j=1;j<=total;j++)s.sessions.push({id:'dmp83-'+i+'-'+j,
      date:'2026-'+String(i+7).padStart(2,'0')+'-'+String(j).padStart(2,'0'),
      source:'ATTENDANCE',completedExercises:[],workoutName:'Treino realizado'});
  }
  for(const day of [7,8])s.sessions.push({id:'a83-'+day,date:'2026-12-0'+day,
    source:'ABSENCE',workoutName:'Ausência',completedExercises:[],notes:'Teste de ausência '+day});
  s.sessions.push({id:'future',date:'2026-12-30',source:'ATTENDANCE',workoutName:'Treino futuro',completedExercises:[]});
  Object.assign(students[1],{name:'Nome longo para verificar a tela do celular e '+('X'.repeat(46)),
    phone:'',trainingSchedule:'Seg 07:30 / Qua 08:00',weeklyFrequency:'Quinzenal',sessions:[],assessments:[],
    restrictions:'Exemplo de cuidado específico',injuries:'Observação de teste',notes:'Lembrete de teste'});
  calendar.events=[...calendar.events.filter(e=>!e.matchedStudentIds?.some(id=>id===s.id||id===students[1].id)),
    {id:'agenda83',summary:'Aula Rafael Martins',matchedStudentIds:[s.id],start:'2026-12-16T06:30:00-03:00',end:'2026-12-16T07:30:00-03:00'}];
  const original=window.fetch;
  window.fetch=async (url,opts)=>{
    const u=new URL(url.url||url,location.href);
    if(u.pathname==='/api/students/photo'&&u.searchParams.has('studentId'))
      return Response.json({ok:true,photo:null,studentId:u.searchParams.get('studentId'),revision:'none'});
    return original(url,opts);
  };
}
async function check({start,resize,visible,click,wait,inspect,runJS,shot,touch,delay}){
  const phone='[data-profile83]',nav=phone+' nav',back='[data-back83]',chart='[data-trend82]';
  const tap=async selector=>{
    const xy=await inspect(async s=>{
      const e=document.querySelector(s);
      if(!e)throw Error('Falta '+s);
      e.scrollIntoView({block:'center',behavior:'instant'});
      await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
      const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
      if(!e.contains(document.elementFromPoint(x,y)))throw Error('Botão encoberto '+s);
      return [x,y];
    },selector);
    await touch(...xy);
    await delay(160);
  };
  async function open(name){
    await visible('.student-card-open');
    await inspect(prefix=>[...document.querySelectorAll('.student-card-open')].find(el=>el.textContent.includes(prefix)).click(),name);
    await visible(chart);
    await wait('!!document.querySelector("button[data-student-photo]:not(:disabled)")');
    await delay(100);
  }
  const overview=async()=>{await tap(nav+' >button');await visible(chart)};
  await resize(390,900);await start('kids3');await click('.dashboard-nav-item[aria-label="Alunos"]');
  await open('Rafael');
  for(const width of [390,320,430,768]){
    await resize(width,920);
    const result=await inspect(()=>{
      const p=document.querySelector('[data-profile83]');
      const all=s=>[...p.querySelectorAll(s)];
      const y=e=>Math.round(e.getBoundingClientRect().top);
      const aligned=list=>Math.max(...list.map(y))-Math.min(...list.map(y))<=1;
      const contact=p.querySelector('a[aria-label="WhatsApp"]').parentElement.children;
      return {scroll:document.documentElement.scrollWidth-innerWidth,
        actions:aligned([...contact])&&contact.length===3,
        tabs:aligned(all('nav>button,nav summary'))&&p.querySelector('nav summary').offsetWidth>=56,
        metricWidth:p.querySelector('[data-trend82] button>b').offsetWidth,
        cards:aligned(all('[data-card82]'))&&all('[data-card82]').length===3,
        months:all('[data-period] [title]').map(e=>Number(e.querySelector('b').innerText)),
        chart:p.querySelector('[data-trend82]').innerText,
        initials:p.querySelector('[data-student-photo]').innerText.trim(),
        schedule:p.querySelector('[data-schedule83]').innerText,
        appointment:p.querySelector('[data-next83]').innerText};
    });
    await shot('perfil83-'+width);
    A.ok(result.scroll<=1&&result.actions&&result.tabs&&result.cards&&result.metricWidth>=130,width+'px '+JSON.stringify(result));
    A.match(result.chart,/75% de presença/);A.match(result.chart,/2 ausências em 8 aulas/);
    A.deepEqual(result.months,[7,9,8,11,8,6]);A.equal(result.initials,'RM');
    A.match(result.schedule,/Seg, Qua e Sex.*07:00/);A.match(result.appointment,/16 dez.*06:30/i);
  }
  await resize(320,800);
  for(const n of [12,3,6]){
    await inspect(v=>{const e=document.querySelector('[data-trend82] select');e.value=String(v);e.dispatchEvent(new Event('change',{bubbles:true}));},n);
    await wait('document.querySelectorAll("[data-period] [title]").length==='+n);
    A.ok(await runJS('document.documentElement.scrollWidth<=innerWidth+1'));
  }
  await resize(390,900);
  await tap('[data-consultation82] button[data-missing=true]');
  A.ok(await runJS('document.body.innerText.includes("Teste de ausência 8")'));
  await tap('[data-consultation82] button[data-missing=false]');
  await visible('#history-record-dmp83-5-6[open]');await overview();
  await tap('[data-consultation82] h2 button');await visible('#history74');await overview();
  const selected=()=>runJS('document.querySelector("[data-profile83] nav button[aria-current] strong")?.textContent');
  for(const [key,label] of [['workouts','Treinos'],['assessments','Avaliações'],['finance','Financeiro']]){
    await tap('[data-card82='+key+']');A.equal(await selected(),label);await overview();
  }
  for(const [i,label] of ['Linha do tempo','Avaliações','Financeiro','Arquivos'].entries()){
    await tap('[data-more83] summary');await tap('[data-more83] button:nth-child('+(i+1)+')');
    A.equal(await selected(),label);A.equal(await runJS('document.querySelector("[data-more83]").open'),false);await overview();
  }
  await tap(back);await open('Nome longo');
  await resize(320,880);
  const empty=await inspect(()=>({text:document.querySelector('[data-profile83]').innerText,
    overflow:document.documentElement.scrollWidth-innerWidth,wa:!!document.querySelector('[data-profile83] a[aria-label="WhatsApp"]')}));
  A.equal(empty.wa,false);A.ok(empty.overflow<=1);
  for(const text of ['Seg 07:30 / Qua 08:00','Sem registros no mês','Nenhuma sessão registrada','Exemplo de cuidado específico','Lembrete de teste'])
    A.ok(empty.text.includes(text),text);
  await shot('perfil83-longo');
  await tap(back);await open('Rafael');await tap('[data-next83]');await visible('.agenda-period-panel');
  A.deepEqual(await runJS('window.errors'),[]);
  console.log('PASS P83 Caderno móvel • quatro larguras, atalhos, abas, cartões, frequência, agenda, ausência e estado vazio.');
}
run(check,fixture).catch(e=>{console.error(e.stack||e);process.exitCode=1});
