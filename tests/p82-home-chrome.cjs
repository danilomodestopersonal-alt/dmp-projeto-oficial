'use strict';
// Use the built site with fixture data and a fully intercepted network. No windows or messages leave Chrome.
const A=require('node:assert/strict');
const run=require('./p63-home.cjs');

function setup(){
  const students=window.__data['/api/data'].data,cal=window.__data['/api/google/calendar'];
  const event=(id,hour,ids)=>({
    id,summary:'Aula '+ids.map(i=>students[i].name).join(' e '),
    start:'2026-12-15T'+hour+':00:00-03:00',end:'2026-12-15T'+hour+':45:00-03:00',
    matchedStudentIds:ids.map(i=>students[i].id)
  });
  const first=event('ev0','05',[0,1]),second=event('ev1','06',[2,3,4]),
    twice=event('again','07',[1]),free=event('later','08',[1]);
  cal.events=[first,second,twice,free,...cal.events.filter(e=>e.id.startsWith('kids')||e.id==='e1')];
  for(let i=0;i<5;i++){
    const s=students[i];
    s.sessions=[];
    s.phone='(19) 98765-432'+i;
  }
  students[0].sessions=[{id:'miss0',source:'ABSENCE',absenceMode:'KEEP_OCCURRENCE',calendarEvent:first,
    date:'2026-12-15',workoutName:'Ausência',completedExercises:[]}];
  const presence={id:'at5',date:'2026-12-15',source:'ATTENDANCE',workoutName:'Presença',completedExercises:[],calendarEvent:first};
  students[1].sessions=[presence,{...presence,id:'at7',calendarEvent:twice,source:'FREE',
    workoutName:'Treino das sete',finishedAt:'2026-12-15T07:40:00-03:00',
    completedExercises:[{id:'row',name:'Remada baixa',sets:'3',reps:'12',load:'20 kg'}]}];
  students[2].sessions=[{id:'old',date:'2026-12-10',source:'ATTENDANCE',workoutName:'Presença',completedExercises:[]}];
  students[3].assessments=[];
  students[4].sessions=[{id:'emptyFree',date:'2026-12-15',calendarEvent:second,source:'FREE',
    workoutName:'Treino sem exercícios',completedExercises:[],finishedAt:'2026-12-15T06:45:00-03:00'}];
  const request=window.fetch;
  window.wa82=[];
  window.open=url=>{window.wa82.push(url);return null};
  window.fetch=async(url,...rest)=>{
    if(window.pause82&&String(url).includes('/api/google/calendar'))await new Promise(r=>window.resume82=r);
    return request(url,...rest);
  };
}

async function check({start,resize,visible,wait,runJS,inspect,mouse,touch,delay}){
  const rows='.calendar-today-panel .calendar-slot-student';
  async function begin(w=1536){
    await resize(w,864);await start('kids3');
    await wait('document.querySelectorAll("'+rows+'").length===7');
  }
  async function point(index,selector){
    return inspect(async ({index,selector,rows})=>{
      const row=index<0?document:document.querySelectorAll(rows)[index];
      const button=row.querySelector(selector);
      if(!button)throw Error('Falta '+selector+' em '+index);
      await document.fonts.ready;
      button.scrollIntoView({block:'center',behavior:'instant'});
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      const {x,y,width,height}=button.getBoundingClientRect();
      const px=x+width/2,py=y+height/2;
      const hit=document.elementFromPoint(px,py);
      if(!width||!height||hit?.closest('button')!==button)throw Error('Alvo inválido '+selector+' '+hit?.className);
      return [px,py];
    },{index,selector,rows});
  }
  async function hit(i,sel,expected,mobile=false){
    const coords=await point(i,sel);
    await (mobile?touch:mouse)(...coords);
    await visible(expected);
    A.deepEqual(await runJS('window.errors'),[],sel);
  }
  const name='.calendar-slot-student-name',last='.last52',assessment='.home-assessment-badge',
    done='.home-completed-workout',record='#history-record-',notebook='[data-notebook-head] h1';
  for(const width of [1238,1366,1536]){
    await begin(width);
    const before=await point(2,name);
    await runJS('window.pause82=true;window.dispatchEvent(new Event("focus"));true');
    await wait('!!window.resume82&&document.body.innerText.includes("Atualizando agenda")');
    const pos=()=>inspect(rows=>{
      const b=document.querySelectorAll(rows)[2].querySelector('.calendar-slot-student-name').getBoundingClientRect();
      return [b.x+b.width/2,b.y+b.height/2];
    },rows);
    const checkStable=async()=>A.ok((await pos()).every((x,i)=>Math.abs(x-before[i])<1),'Deslocamento ao sincronizar '+width);
    await checkStable();
    await runJS('window.pause82=false;window.resume82();true');
    await wait('!document.body.innerText.includes("Atualizando agenda")');
    await delay(80);await checkStable();
    await runJS('document.querySelectorAll("'+rows+'")[2].click();true');
    await visible('.calendar-today-panel');
    await mouse(...before);await visible(notebook);
    A.equal(await runJS('document.querySelector("[data-notebook-head] h1").textContent'),await runJS('window.__data["/api/data"].data[2].name'));
    console.log('PASS P82 • nome e sincronização em '+width+' px');
  }
  await begin();await hit(2,'.calendar-whatsapp-button','.calendar-today-panel');
  A.deepEqual(await runJS('window.wa82'),['https://wa.me/5519987654322']);
  await hit(2,assessment,'#assessment-record-a2-1');
  await wait('document.activeElement.id==="assessment-record-a2-1"');
  await begin();await hit(3,assessment,'.assessment-history-panel');
  A.equal(await runJS('document.querySelectorAll(".assessment-history-panel .assessment-card").length'),0);
  await begin();await hit(2,last,record+'old[open]');
  await begin();await hit(3,last,'.student-history-stack');
  A.equal(await runJS('document.querySelectorAll(".history-item").length'),0);
  for(const [index,id] of [[1,'at5'],[4,'emptyFree']]){
    await begin();await hit(index,done,record+id+'[open]');
    A.equal(await runJS('document.querySelectorAll(".history-item[open]").length'),1);
  }
  await begin();await hit(5,done,'.session-mode-banner');
  A.ok(await runJS('document.querySelector(".session-mode-banner").innerText.includes("Treino das sete")'));
  await begin();await hit(1,last,'.session-mode-banner');
  await begin();await hit(6,'.home-workouts-open','.student-history-stack');
  A.equal(await runJS('document.querySelectorAll(".history-item[open]").length'),0);
  await begin();await hit(6,'[data-home-presence]','[data-attendance-time="08:00"]');
  await begin();await hit(0,'.status-chip.absent','[aria-label="Corrigir ausência"]');
  await begin();await hit(-1,'.agendaTitle52','.cal52');
  await begin();await hit(-1,'.hour73','.cal52');
  await begin(390);await hit(3,name,notebook,true);
  await begin(390);await hit(1,done,record+'at5[open]',true);
  console.log('PASS P82 • avaliação, presença, WhatsApp simulado, correção, histórico, três horários do mesmo aluno e toque no celular.');
}
run(check,setup).catch(error=>{console.error(error);process.exitCode=1;});
