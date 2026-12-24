'use strict';
const A=require('node:assert/strict'),run=require('./p63-home.cjs');

// O harness intercepta as requisições e fornece somente o build local e as respostas de teste.
function setup(){
  const mp=window.__data['/api/mercado-pago'];
  mp.movements.find(x=>x.status==='REVIEW').description='Crédito de teste 76';
  mp.movements.find(x=>x.status==='PROCESSED').detail='Débito de teste 76';
}
async function check({start,resize,visible,click,wait,inspect,runJS,shot}){
  const tabs='[data-finance-tab] > nav button';
  const panel='[data-finance-tab="mercado-pago"]';
  const toolbar=panel+' [class*=MercadoPagoTestPage_toolbar] button';
  const notice=panel+' [data-period-hold]';
  for(const width of [1366,390]){
    await resize(width,844);
    await start('kids3');
    await click('.dashboard-nav-item[aria-label="Financeiro"]');
    await visible('[data-finance-tab="summary"]');
    // A defasagem pode persistir mesmo quando ambos os relatórios já estão prontos.
    for(const count of [3,1,0]){
      await inspect(n=>{
        const mp=window.__data['/api/mercado-pago'];
        mp.pending=n===3;
        mp.reports.release.status=mp.pending?'processing':'available';
        if(n)mp.reconciliationHold={count:n,fingerprints:Array.from({length:n},(_,i)=>'em-espera-'+i)};
        else delete mp.reconciliationHold;
      },count);
      await click(tabs,1);
      await visible(panel);
      await wait('!!document.querySelector("#review-txn1")');
      const state=await inspect(sel=>{
        const bar=Array.from(document.querySelectorAll(sel.toolbar),el=>el.textContent.trim());
        const notes=Array.from(document.querySelectorAll(sel.notice),el=>{
          const rect=el.getBoundingClientRect();
          return {count:Number(el.dataset.periodHold),title:el.querySelector('strong')?.innerText,fits:rect.width>0&&rect.height>0&&rect.left>=-1&&rect.right<=innerWidth+1&&el.scrollWidth<=el.clientWidth+1};
        });
        return {bar,notes,text:document.querySelector(sel.panel).textContent};
      },{toolbar,notice,panel});
      const label=width+' px / '+count+' em espera';
      A.equal(state.notes.length,count?1:0,label);
      if(count){
        A.ok(state.notes[0].fits,'Aviso fora da tela em '+label);
        A.equal(state.notes[0].count,count,label);
        A.equal(state.notes[0].title,count===1?'1 movimentação em conferência':'3 movimentações em conferência',label);
        A.doesNotMatch(state.text,/em-espera-/);
      }
      A.equal(state.bar[1],'Revisar · 1',label);
      A.equal(state.bar[2],'Processadas · 1',label);
      A.match(state.text,/Crédito de teste 76/);
      A.match(state.text,/Débito de teste 76/);
      await click(toolbar,1);
      const review=await inspect(sel=>document.querySelector(sel).innerText,panel);
      A.match(review,/Crédito de teste 76/);
      A.doesNotMatch(review,/Débito de teste 76/);
      if(count===3){
        await inspect(sel=>{document.querySelector(sel).scrollIntoView({block:'center'});},notice);
        await shot('mercado76-'+width);
      }
      await click(toolbar,2);
      const processed=await inspect(sel=>document.querySelector(sel).textContent,panel);
      A.match(processed,/Débito de teste 76/);
      A.doesNotMatch(processed,/Crédito de teste 76/);
      await click(tabs,0);
      await visible('[data-finance-tab="summary"]');
      A.deepEqual(await runJS('window.errors'),[]);
    }
    console.log('PASS P76 • Mercado Pago '+width+' px • aviso com 3 e 1, sem aviso após alinhamento, revisão e processadas preservadas.');
  }
}
run(check,setup).catch(e=>{console.error(e.stack||e);process.exitCode=1});
