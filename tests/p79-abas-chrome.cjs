'use strict';
// A aba acesa e a existência do destino não bastam. Um painel anterior pode ficar acima dele.
const A=require('node:assert/strict'), run=require('./p63-home.cjs');
const names=['summary','mercado-pago','personal','ds','expenses','extras','closing','reports'];
const order=[2,4,0,1,3,5,6,7], edges=names.map((_,i)=>order.filter(j=>i!==j));
const route=[];
function visit(i){while(edges[i].length)visit(edges[i].shift());route.push(i)}
visit(0);
route.reverse();
A.equal(route.length,57);
A.equal(new Set(route.slice(1).map((v,i)=>route[i]+'-'+v)).size,56);
A.deepEqual(route.slice(0,3),[0,2,4]);
async function check({start,resize,visible,click,wait,inspect,runJS}){
 const nav='[data-finance-tab] > nav button';
 const finance='.dashboard-nav-item[aria-label="Financeiro"]';
 for(const width of [1512,390]){
  await resize(width,844);
  await start('kids3');
  await click(finance);
  await visible('[data-summary78]');
  await wait('document.querySelector("[data-header78]").innerText.includes("Nuvem ativa")');
  for(const [step,i] of route.entries()){
   if(step)await click(nav,i);
   await visible('[data-finance-tab="'+names[i]+'"]');
   const actual=await inspect(()=>{
    const el=document.querySelector('[data-finance-tab]'),menu=el.querySelector(':scope > nav');
    const pages=Array.from(el.children).filter(c=>!c.matches('nav,[data-prior-planning]'));
    const labels={'Mercado Pago':'mercado-pago','Gastos extras':'extras'};
    const page=pages[0]?.getBoundingClientRect();
    return {
     active:[...menu.querySelectorAll('button')].flatMap((b,k)=>b.getAttribute('aria-current')==='page'?[k]:[]),
     panels:pages.map(c=>c.dataset.manage||c.dataset.insight||(c.hasAttribute('data-summary78')?'summary':labels[c.querySelector('h2')?.innerText]||'unknown')),
     atTop:!!page&&page.top<menu.getBoundingClientRect().bottom+60&&page.height>0,
     planning:el.querySelectorAll('[data-prior-planning]').length,
     fits:document.documentElement.scrollWidth<=innerWidth+1,
     errors:window.errors
    };
   },null);
   A.deepEqual(actual,{active:[i],panels:[names[i]],atTop:true,planning:Number(i===0),fits:true,errors:[]},
     width+' px, troca '+step+' para '+names[i]+' • '+JSON.stringify(actual));
  }
  console.log('PASS P79 • 56 trocas sem recarregar, só o painel correto na tela em '+width+' px.');
 }
 // A resposta atrasada da nuvem não pode sobrepor uma escolha manual.
 await start('kids3');
 await runJS(`(()=>{
   const original=window.fetch;
   history.replaceState({...history.state,dmpFinanceQuery:{tab:'summary',filter:'ALL',competence:'2026-12'}},'',location.href);
   const lock=new Promise(resolve=>{window.release79=resolve});
   window.fetch=async (url,opts={})=>{
    if(new URL(url.url||url,location.href).pathname==='/api/finance'&&(!opts.method||opts.method==='GET')){
     window.waiting79=true;await lock;
    }
    return original(url,opts);
   };
 })()`);
 await click(finance);await wait('window.waiting79');
 await click(nav,2);await click(nav,4);await runJS('window.release79()');
 await wait('document.querySelector("[data-header78]").innerText.includes("Nuvem ativa") && history.state?.dmpFinanceQuery?.tab==="expenses"');
 await visible('[data-manage="expenses"]');
 A.equal(await runJS('document.querySelectorAll("[data-manage],[data-summary78]").length'),1);
 A.deepEqual(await runJS('window.errors'),[]);
 console.log('PASS P79 • Escolha manual preservada com carga atrasada.');
}
run(check).catch(e=>{console.error(e.stack||e);process.exitCode=1});
