'use strict';
const A=require('node:assert/strict'),run=require('./p63-home.cjs');
function setup(mode){
 const note=(id,title,dueDate='',dueTime='')=>({id,title,dueDate,dueTime,done:false,priority:2,text:''});
 const db=window.__data['/api/notes'];
 db.data=mode==='kids0'?[]:[
   note('later','Organizar a próxima semana','2026-12-18'),
   note('inbox','Conferir o material'),
   note('early','Confirmar nova avaliação','2026-12-15','10:00'),
   note('late','Revisar horários','2026-12-14','09:00')
 ];
 const mock=window.fetch;
 window.fetch=async(input,opts={})=>{
   const url=new URL(input.url||input,location.href);
   if(url.pathname!=='/api/notes'||!opts.method||opts.method==='GET')return mock(input,opts);
   const body=JSON.parse(opts.body||'{}'),id=url.searchParams.get('id');
   if(opts.method==='POST'){
     const data={...note('new',body.title),...body};
     db.data.unshift(data);
     return Response.json({ok:true,data});
   }
   if(opts.method==='PATCH'){
     const data={...db.data.find(x=>x.id===id),...body};
     db.data=db.data.map(x=>x.id===id?data:x).filter(x=>!x.done);
     return Response.json({ok:true,data});
   }
   throw Error('Operação não prevista no Todoist simulado');
 };
}
async function check({resize,start,visible,click,wait,inspect,shot,runJS,delay}){
 const panel='[data-tasks79]',list=panel+' li[data-due]',compose='[aria-controls="desk-compose"]';
 const change=async(selector,value)=>inspect(([selector,value])=>{
    const box=document.querySelector(selector);
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(box,value);
    box.dispatchEvent(new Event('input',{bubbles:true}));
    box.dispatchEvent(new Event('change',{bubbles:true}));
 },[selector,value]);
 await resize(1536,900);await start('kids3');await visible(list+'[data-due=inbox]');
 for(const width of [1000,1024,1280,1536,1920]){
   await resize(width,900);await delay(180);
   const errors=await inspect(async()=>{
     await document.fonts.ready;
     const q=s=>document.querySelector(s),board=q('[data-tasks79]'),errors=[...window.errors];
     board.scrollIntoView({block:'center',behavior:'instant'});
     const left=q('.todoist-widget-head').getBoundingClientRect(),right=q('.todoist-panel-head').getBoundingClientRect();
     if(Math.abs(left.top-right.top)>2||left.right>right.left)errors.push('Cabeçalhos');
     if(document.documentElement.scrollWidth>innerWidth+1||board.scrollWidth>board.clientWidth+1)errors.push('Largura do painel');
     for(const el of board.querySelectorAll('li,button,a,h2')){
       if(el.clientWidth>0&&el.scrollWidth>el.clientWidth+2)errors.push('Corte em '+el.tagName+' '+el.innerText);
     }
     const rows=[...board.querySelectorAll('li[data-due]')];
     if(rows.map(el=>el.dataset.due).join(',')!=='late,today,future,inbox')errors.push('Ordem');
     if(new Set(rows.map(el=>getComputedStyle(el.querySelector('button span span')).color)).size!==4)errors.push('Cores');
     return errors;
   });
   if(errors.length||width===1536||width===1000)await shot('home79-'+width);
   A.deepEqual(errors,[],String(width));
 }
 await click('[data-due=inbox] button[aria-label^="Editar "]');
 const date='.todoist-edit-modal input[type=date]';
 await visible(date);await change(date,'2026-12-15');
 await click('.todoist-edit-modal .note-modal-actions .primary');
 await wait('document.querySelector(".todoist-panel-head")?.innerText.includes("Entrada em dia")');
 A.deepEqual(await runJS('Array.from(document.querySelectorAll("li[data-due]"),e=>e.dataset.due)'),['late','today','today','future']);
 await click('[data-due=late] button[aria-label^="Concluir "]');
 A.equal(await runJS('document.querySelectorAll("li[data-due]").length'),3);
 await click('.todoist-widget-add');await visible('#desk-compose input');
 await change('#desk-compose input','Recado novo');await click(compose);await click(compose);
 A.equal(await runJS('document.querySelector("#desk-compose input").value'),'Recado novo');
 await click('#desk-compose .todoist-add-button');await visible('[data-due=inbox]');
 A.equal(await runJS('document.querySelector("[data-due=inbox] strong").innerText'),'Recado novo');
 A.deepEqual(await runJS('window.errors'),[]);
 await start('kids0');await visible(panel);
 A.equal(await runJS('document.querySelectorAll("li[data-due]").length'),0);
 A.ok(await runJS('document.querySelector(".todoist-panel-head").innerText.includes("Entrada em dia")'));
 await resize(390,844);await start('kids3');await visible('.todoist-inbox-widget');
 A.equal(await runJS('!!document.querySelector("[data-tasks79]")'),false);
 A.equal(await runJS('document.querySelectorAll(".todoist-task-row").length'),4);
 A.deepEqual(await runJS('window.errors'),[]);
 console.log('PASS P79 • Home desktop e celular, edição, reclassificação, conclusão, criação e painel vazio.');
}
run(check,setup).catch(e=>{console.error(e.stack||e);process.exitCode=1});
