'use strict';
const A=require('node:assert/strict'),run=require('./p63-home.cjs');
function setup(mode){
 const note=(id,title,dueDate='',dueTime='')=>({id,title,dueDate,dueTime,done:false,priority:4,text:''});
 const db=window.__data['/api/notes'];
 db.data=mode==='kids0'?[]:[
   note('later','Repor bolas de tênis','2026-12-16','09:00'),
   note('inbox','Comprar elásticos'),
   note('early','Confirmar avaliação','2026-12-15','16:30'),
   note('other','Enviar treino','2026-12-15','18:00'),
   {...note('done','Concluída'),done:true}
 ];
 if(mode==='kids1') db.data.push(
   {...note('urgent','Organizar o material com um título longo para caber no celular','2026-12-12','09:45'),priority:1},
   note('future','Planejar o mês','2027-01-11','10:00'),
   note('fifth','Lembrete longo sem data para não cortar o texto'),
   note('extra','Revisar horários','2026-12-15'),
   note('extra2','Revisar agenda','2026-12-15')
 );
 const mock=window.fetch;
 window.fetch=async(input,opts={})=>{
   const url=new URL(input.url||input,location.href);
   if(mode==='kids2'&&url.pathname==='/api/notes')return Response.json({ok:true});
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
async function check({resize,start,visible,click,wait,inspect,shot,touch,runJS,delay}){
 const change=async(selector,value)=>inspect(([selector,value])=>{
    const box=document.querySelector(selector);
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(box,value);
    box.dispatchEvent(new Event('input',{bubbles:true}));
    box.dispatchEvent(new Event('change',{bubbles:true}));
 },[selector,value]);
 const tap=async s=>{
   const xy=await inspect(s=>{
     const el=document.querySelector(s);
     el.scrollIntoView({block:'center',behavior:'instant'});
     const b=el.getBoundingClientRect();
     return [b.x+b.width/2,b.y+b.height/2];
   },s);
   await touch(...xy);await delay(280);
 };
 const view=async name=>{
   await inspect(async()=>{
     await document.fonts.ready;
     document.querySelector('[data-r83]').scrollIntoView({block:'end',behavior:'instant'});
     window.scrollBy({top:18,behavior:'instant'});
   });
   await delay(180);
   await shot(name);
   return await inspect(()=>{
     const p=document.querySelector('[data-r83]');
     return [Math.round(p.getBoundingClientRect().height), ...Array.from(p.querySelectorAll('h3'),x=>x.firstChild.nextSibling.textContent)];
   });
 };
 const checkWidth=async width=>{
   await resize(width,844);await delay(160);
   const errors=await inspect(()=>{
     const panel=document.querySelector('[data-r83]'),errors=[...window.errors];
     for (const node of [panel,...panel.querySelectorAll('header,h2,li,button,a,footer,.r83-row')]){
       if(node.clientWidth>0 && node.scrollWidth>node.clientWidth+1)errors.push([node.className,node.scrollWidth,node.clientWidth]);
     }
     if(document.documentElement.scrollWidth>innerWidth+1)errors.push('scroll');
     return errors;
   });
   if(errors.length)await view('erro-'+width);
   A.deepEqual(errors,[],String(width));
 };
 await resize(390,844);await start('kids0');await visible('.r83-foot a');
 await wait('document.querySelector(".r83-foot").innerText.includes("Tudo em dia")');
 const empty=await view('vazio');
 A.ok(empty[0]<=155);
 for(const width of [320,360,390,430,768,999])await checkWidth(width);
 await resize(390,844);await start('kids3');await visible('.r83-row');
 const full=await view('tarefas');
 A.equal(await runJS('document.querySelectorAll(".r83-row").length'),4);
 A.deepEqual(full.slice(1),['Hoje','Amanhã','Sem data']);
 for(const width of [320,360,390,430,768,999])await checkWidth(width);
 await resize(390,844);await tap('.r83-head button');
 await visible('#desk-compose input');
 await shot('adicionar');
 A.ok(await runJS('document.activeElement===document.querySelector("#desk-compose input")'));
 await change('#desk-compose input','Lembrete novo');await tap('#desk-compose .todoist-add-button');
 await wait('document.querySelector("[data-r83]").innerText.includes("Lembrete novo")');
 await tap('.r83-more');await visible('.r83-tools');await tap('.r83-tools button');await visible('.todoist-edit-modal input[type=date]');
 await change('.todoist-edit-modal input[type=date]','2026-12-16');await click('.todoist-edit-modal .note-modal-actions .primary');
 await wait('document.querySelector("[data-tone=next]").innerText.includes("Confirmar avaliação")');
 await tap('.r83-check');await wait('document.querySelectorAll(".r83-row").length===4');
 await start('kids1');await visible('.r83-expand');await view('muitos');
 await tap('.r83-expand');await wait('document.querySelectorAll("[data-tone=today] li").length===4');
 for(const width of [320,360,390,430,768,999])await checkWidth(width);
 await resize(1280,900);await visible('[data-tasks79]');A.ok(await runJS('!document.querySelector("[data-r83]")'));
 A.deepEqual(await runJS('window.errors'),[]);
 await resize(390,844);await start('kids2');await visible('[data-r83] .todoist-error');
 A.equal(await runJS('document.querySelector(".r83-foot").innerText.includes("Tudo em dia")'),false);
 A.deepEqual(await runJS('window.errors'),[]);
 console.log('PASS P83 • Lembretes, larguras, toque, criação, edição, conclusão, expansão e volta ao desktop.');
}
run(check,setup).catch(e=>{console.error(e.stack||e);process.exitCode=1});
