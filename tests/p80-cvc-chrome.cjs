'use strict';
// Separate page loads at two viewport sizes. The only state passed between
// the fixtures is the synthetic server response, never browser storage.
const A=require('node:assert/strict'),run=require('./p63-home.cjs');
function setup(){
  const db=window.__data,ledger=db['/api/finance'].data,mp=db['/api/mercado-pago'];
  ledger.competences['2026-08']={status:'OPEN'};
  const card={name:'Cartão CVC',kind:'CARD',dueDay:16,expectedAmount:800};
  ledger.expenses.push(
    {...card,id:'bill-a',competence:'2026-08',payments:[{id:'part-a',amount:140,date:'2026-08-10'}]},
    {...card,id:'bill-b',name:'Cartao CVC',competence:'2026-12',payments:[]}
  );
  localStorage.setItem('dmp_finance_v1',JSON.stringify(ledger));
  window.preview80={...mp.movements[1],kind:'OUT',suggestedTarget:'EXPENSE',suggestedTargetName:'Cartão CVC',description:'Exemplo de PIX',amount:35};
  mp.movements=[];mp.counts.review=0;
  window.preference80=null;window.cvcPosts=[];window.cvcReads=0;
  const original=window.fetch;
  window.fetch=async (url,opts={})=>{
    if(new URL(url.url||url,location.href).pathname!=='/api/finance/cvc-suggestions') return original(url,opts);
    if(opts.method==='POST'){
      window.preference80=JSON.parse(opts.body);window.cvcPosts.push(window.preference80);
    }else {window.cvcReads++; if(window.offline80)throw Error("Offline");}
    return Response.json({ok:true,preference:window.preference80});
  };
}
async function check({start,resize,visible,click,wait,runJS,inspect,shot}){
  const tabs='[data-finance-tab] > nav button';
  const more='[data-manage="expenses"] [aria-label^="Mais ações de Cart"][aria-label$="CVC"]';
  const toggle='[data-manage="expenses"] [data-cvc-toggle]';
  const hide='Ocultar nas sugestões do Mercado Pago',show='Mostrar novamente';
  let preference=null;
  async function device(width,previous=false){
    await resize(width,844);await start('kids3');
    await inspect(({preference,previous})=>{
      window.preference80=preference;
      if(previous)localStorage.setItem('dmp.hideCvcAug68','bill-a');
    },{preference,previous});
    await click('.dashboard-nav-item[aria-label="Financeiro"]');
    await visible('[data-summary78]');
    await wait('document.querySelector("[data-header78]").innerText.includes("Nuvem ativa")');
  }
  async function menu(label,save,width){
    await click(tabs,4);
    await visible(more);await click(more);
    A.equal(await runJS('!!document.querySelector("[data-manage] [data-cvc-toggle]")'),false,'Dezembro usa o menu normal');
    await click(more);
    await runJS(`(()=>{const sel=document.querySelector('[data-header78] select');sel.value='2026-08';sel.dispatchEvent(new Event('change',{bubbles:true}));})()`);
    await wait(`document.querySelector('[data-header78] select').value==='2026-08' && document.querySelector('[data-manage] table').textContent.includes('660,00')`);
    const numbers=()=>runJS(`document.querySelector('[data-manage] table').innerText`);
    const before=await numbers();
    A.match(before,/800,00/);A.match(before,/660,00/);
    await click(more);
    await wait('document.querySelector("[data-manage] [data-cvc-toggle]")?.disabled===false');
    const actual=await inspect(sel=>{
      const button=document.querySelector(sel);
      button.scrollIntoView({block:'center',behavior:'instant'});
      const r=button.getBoundingClientRect();
      return {label:button.innerText.trim().replace(/\s+/g,' '),fits:r.left>=-1&&r.right<=innerWidth+1&&r.width>0&&button.scrollWidth<=button.clientWidth+1};
    },toggle);
    A.deepEqual(actual,{label,fits:true});
    await shot('cvc-'+width+'-'+(save?'alterar':'conferir'));
    if(!save)return;
    await click(toggle);
    await wait('window.cvcPosts.length===1 && !!document.querySelector("[data-cvc-notice]")');
    A.equal(await numbers(),before);
    preference=await runJS('window.preference80');
    A.deepEqual(preference,{expenseId:'bill-a',hidden:label===hide});
    A.deepEqual(await runJS('window.errors'),[]);
    A.equal(await runJS("window.__data['/api/mercado-pago'].movements.length"),0);
  }
  async function options(hidden){
    await runJS(`(()=>{const mp=window.__data['/api/mercado-pago'];mp.movements=[window.preview80];mp.counts.review=1;})()`);
    await click(tabs,1);
    await wait("window.cvcReads>0 && !!document.querySelector('#review-txn1 option[value=bill-b]')");
    if(await runJS('innerWidth<1000')) await click('[aria-controls="review-txn1"]');
    await wait("document.querySelector('#review-txn1 select:has(option[value=bill-b])').getBoundingClientRect().width>0");
    const selection=()=>runJS("document.querySelector('#review-txn1 select:has(option[value=bill-b])').value");
    A.equal(await selection(),hidden?'':'bill-a','Sugestão por nome aprendida respeita a preferência');
    if(hidden){
      A.equal(await runJS("localStorage.getItem('dmp.hideCvcAug68')"),'bill-a');
      await click(tabs,0);
      await runJS("window.offline80=true");
      await click(tabs,1);
      await wait("document.querySelector('#review-txn1')?.textContent.includes('Sem conexão')");
      A.equal(await selection(),'');
      A.equal(await runJS("!!document.querySelector('#review-txn1 option[value=bill-a]')"),false);
      await runJS("window.offline80=false;window.dispatchEvent(new Event('online'))");
      await wait("!document.querySelector('#review-txn1').textContent.includes('Sem conexão')");
      A.equal(await selection(),'');
    } else {
      A.equal(await runJS("localStorage.getItem('dmp.hideCvcAug68')"),null);
    }
    const values=await runJS("[...document.querySelector('#review-txn1 select:has(option[value=bill-b])').options].map(o=>o.value)");
    A.ok(values.includes('bill-b')&&values.includes('exp3'));
    A.equal(values.includes('bill-a'),!hidden);
    await runJS(`(()=>{const s=document.querySelector('#review-txn1 select:has(option[value=bill-b])');s.value='bill-b';s.dispatchEvent(new Event('change',{bubbles:true}));})()`);
    await wait(`[...document.querySelectorAll('#review-txn1 button')].some(b=>b.textContent==='Adicionar mais contas')`);
    await runJS(`[...document.querySelectorAll('#review-txn1 button')].find(b=>b.textContent==='Adicionar mais contas').click()`);
    await wait(`!!document.querySelector('#review-txn1 input[placeholder="Descrição ou competência"]')`);
    const choices=await runJS(`[...document.querySelectorAll('#review-txn1 label:has(input[type=checkbox])')].map(l=>l.textContent).join(' ')`);
    A.match(choices,/Cartao CVC · 2026-12/);
    A.equal(choices.includes('Cartão CVC · 2026-08'),!hidden);
    A.deepEqual(await runJS('window.cvcPosts'),[]);
    A.deepEqual(await runJS('window.errors'),[]);
    await runJS("window.__data['/api/mercado-pago'].movements=[];window.__data['/api/mercado-pago'].counts.review=0");
  }
  await device(390); await menu(hide,true,390);
  await device(1440); await options(true); await menu(show,true,1440);
  await device(390,true); await options(false); await menu(hide,false,390);
  console.log('PASS P80 • CVC, celular → computador → celular, sem pendências, agosto preservado, opções simples e divididas.');
}
run(check,setup).catch(e=>{console.error(e.stack||e);process.exitCode=1;});
