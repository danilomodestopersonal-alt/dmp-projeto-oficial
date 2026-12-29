'use strict';
// Compiled site, simulated records and private in-memory photo API. No student files or network.
const A=require('node:assert/strict'), run=require('./p63-home.cjs');
function setup82(){
  const roster=window.__data['/api/data'].data;
  for(const [i,s] of roster.entries()){
    s.name=i===0?'AAA Perfil de Teste':i===1?'AAB Teste de Nome Longo do Aluno e Sobrenome de Exemplo':s.name;
    if(i===1){s.restrictions='Restrições de teste';s.injuries='Atenção específica';s.notes='Anotação especial';}
    if(i===0){
      s.trainingSchedule='Segundas e Quartas 7h30';
      s.sessions=['2026-07-01','2026-10-02','2026-12-01','2026-12-02','2026-12-05','2026-12-06','2026-12-30']
        .map((date,j)=>({id:'reg82'+j,date,source:j===5?'ABSENCE':'ATTENDANCE',workoutName:j===5?'Ausência':'Treino A',completedExercises:[]}));
    }
  }
  const original=window.fetch.bind(window),db=new Map();window.operations82=[];
  window.fetch=async(url,opts={})=>{
    const u=new URL(url.url||url,location.href);
    if(u.pathname!=='/api/students/photo')return original(url,opts);
    const req=new Request(u.toString(),opts),studentId=u.searchParams.get('studentId');
    const old=db.get(studentId)||{ok:true,studentId,photo:null,revision:'none'};
    if(req.method==='GET')return Response.json(old);
    if(!roster.find(s=>s.id===studentId)||req.headers.get('x-dmp-photo-revision')!==old.revision)
      return Response.json({ok:false},{status:409});
    const next={...old,revision:crypto.randomUUID(),photo:null};
    if(req.method==='PUT'){
      const blob=await req.blob(),img=await createImageBitmap(blob);
      if(blob.type!=='image/jpeg'||img.width!==320||img.height!==320)throw Error('Invalid thumbnail');
      next.photo=await new Promise(r=>{const reader=new FileReader();reader.onload=()=>r(reader.result);reader.readAsDataURL(blob)});
    }else if(req.method!=='DELETE')throw Error('Unexpected operation');
    window.operations82.push([studentId,req.method]);
    db.set(studentId,next);return Response.json(next);
  };
  window.upload82=async()=>{
    const input=document.querySelector('input[data-photo-file]'),dt=new DataTransfer(),can=document.createElement('canvas');
    can.width=600;can.height=400;const c=can.getContext('2d');
    c.fillStyle='#275f45';c.fillRect(0,0,600,400);c.fillStyle='#b0ef71';c.fillRect(10,110,270,180);
    const blob=await new Promise(r=>can.toBlob(r,'image/png'));
    dt.items.add(new File([blob],'imagem-ficticia.png',{type:'image/png'}));
    input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));
  };
}
async function check({start,resize,visible,click,wait,inspect,runJS,shot,delay}){
 const nav='.dashboard-nav-item[aria-label="Alunos"]', photo='button[data-student-photo]';
 const byName=async text=>{
   await wait('[...document.querySelectorAll("dialog[open] button")].some(b=>b.textContent.trim()==='+JSON.stringify(text)+'&& !b.disabled)');
   await inspect(s=>[...document.querySelectorAll('dialog[open] button')].find(b=>b.textContent.trim()===s).click(),text);
   await delay(140);
 };
 async function open(name){
   if(await runJS('!!document.querySelector("[data-notebook-head]")&&innerWidth<1000'))await click('.app-page .topbar button');
   if(!await runJS('!!document.querySelector(".student-card-open")'))await click(nav);
   await visible('.student-card-open');
   await inspect(prefix=>{
     const e=[...document.querySelectorAll('.student-card-open')].find(el=>el.textContent.includes(prefix));
     if(!e)throw Error('Aluno não encontrado '+prefix);e.click();
   },name);
   await visible(photo);
   await wait('!!document.querySelector("button[data-student-photo]:not(:disabled)")');
 }
 for(const width of [1536,1024,390]){
   await resize(width,900);await start('kids3');
   await open('AAA Perfil');
   const desktop=width>=1000;
   if(desktop){
     await visible('[data-profile82]');await visible('[data-trend82]');
     const view=await inspect(()=>({
       tabs:document.querySelectorAll('[data-profile82] nav button').length,
       cards:[...document.querySelectorAll('[data-card82]')].map(e=>e.dataset.card82),
       months:[...document.querySelectorAll('[data-trend82] [title]')].filter(e=>/^2026-/.test(e.title)).length,
       text:document.querySelector('[data-trend82]').innerText,
       width:document.documentElement.scrollWidth<=innerWidth+1
     }));
     A.equal(view.tabs,7);A.deepEqual(view.cards,['workouts','assessments','finance']);
     A.equal(view.months,6);A.match(view.text,/75% de presença/);A.match(view.text,/1 ausência em 4 aulas/);A.ok(view.width);
     await runJS('(()=>{const s=document.querySelector("[data-trend82] select");s.value="12";s.dispatchEvent(new Event("change",{bubbles:true}))})()');
     await wait('document.querySelectorAll(\'[data-trend82] [title*="treino(s)"]\').length===12');
     await visible('[data-consultation82]');
     A.equal(await runJS('document.querySelector("[data-consultation82] time")?.dateTime'),'2026-12-06');
     A.equal(await runJS('[...document.querySelectorAll("[data-consultation82] time")].some(t=>t.dateTime==="2026-12-30")'),false);
   }
   await shot('p82-perfil-'+width);
   await runJS('window.upload82()');
   await visible('canvas[data-photo-crop]');
   await byName('Cancelar');A.deepEqual(await runJS('window.operations82'),[]);
   await runJS('window.upload82()');await visible('canvas[data-photo-crop]');
   await runJS('(()=>{const s=document.querySelector("dialog[open] input[type=range]");Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(s,"1.8");s.dispatchEvent(new Event("input",{bubbles:true}))})()');
   await byName('Salvar foto');await visible(photo+' img');
   A.deepEqual(await runJS('window.operations82'),[['demo0','PUT']]);
   await open('AAB Teste');
   A.equal(await runJS('!!document.querySelector("button[data-student-photo] img")'),false);
   if(desktop){
      A.equal(await runJS('document.querySelector("[data-profile82]").innerText.includes("Atenção específica")'),true);
      A.equal(await runJS('document.documentElement.scrollWidth<=innerWidth+1'),true);
   }
   await open('AAA Perfil');await visible(photo+' img');await click(photo);
   await byName('Remover foto');await byName('Confirmar remoção');
   await wait('!document.querySelector("button[data-student-photo] img")');
   A.deepEqual(await runJS('window.operations82'),[['demo0','PUT'],['demo0','DELETE']]);
   A.deepEqual(await runJS('window.errors'),[]);
   console.log('PASS P82 perfil '+width+' px • foto, cancelamento, remoção, isolamento por aluno'+(desktop?', painel e frequência':''));
 }
}
run(check,setup82).catch(e=>{console.error(e.stack||e);process.exitCode=1});
