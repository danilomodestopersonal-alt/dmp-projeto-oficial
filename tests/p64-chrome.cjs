'use strict';
// Os cenários da P63 rodam também em separado. Aqui usamos o mesmo Chrome
// isolado, as respostas simuladas e o mesmo relógio local para conferir a P64.
const A=require('node:assert/strict'),run=require('./p63-home.cjs');
function setup(mode){
  if(mode==='kids1')window.__data['/api/performance'].data.activities=[];
}
async function check({start,resize,visible,click,wait,runJS,delay,inspect,shot}){
  const home=()=>inspect(()=>{
    const q=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
    const rect=e=>e.getBoundingClientRect(),style=e=>getComputedStyle(e);
    const issues=[...window.errors],assert=(pass,msg)=>{if(!pass)issues.push(msg)};
    const track=q('.day-progress64'),cells=all('.day-progress64>i>b');
    assert(document.documentElement.scrollWidth<=innerWidth+1,'página excede a tela');
    assert(track.firstChild.getAttribute('aria-valuemax')==='5'&&track.firstChild.getAttribute('aria-valuenow')==='4','total e registros');
    assert(track.firstChild.textContent==='4 de 5 com registro'&&track.children[1].textContent==='80%','legenda');
    assert(cells.map(x=>x.dataset.status).join(' ')==='absent attended absent attended pending','situação por aluno');
    assert(style(cells.find(e=>e.dataset.status==='absent')).backgroundImage.includes('gradient')&&new Set(cells.map(e=>style(e).backgroundColor)).size===3,'cores da barra');
    const first=rect(q('[data-home-metric=programmed]')),last=rect(q('[data-home-metric=remaining]')),progress=rect(track);
    const left=innerWidth>=1000?rect(q('.today-summary-card>div>strong')).left:first.left;
    assert(Math.abs(left-progress.left)<2&&Math.abs(last.right-progress.right)<2&&progress.top>=last.bottom-1,'posição da barra sob o resumo');
    for(const el of all('.today-summary-card,.summary-metrics64,.day-progress64,.kids64,.header-weather,.agenda-rail-day')){
      if(rect(el).width)assert(el.scrollWidth<=el.clientWidth+2&&el.scrollHeight<=el.clientHeight+2,'conteúdo cortado '+el.className);
    }
    for(const id of ['assessments-overview','workouts-overview','finance']){
      const icon=q('.dashboard-nav-item>svg[data-menu64="'+id+'"]');
      assert(icon&&rect(icon).width>0&&style(icon).color==='rgb(255, 255, 255)',id);
      if(id==='assessments-overview')assert(rect(icon).width>=30&&rect(icon).width>2*rect(icon).height,'BIA horizontal');
    }
    if(innerWidth>=1000){
      const t=q('.header-clock time'),w=q('.header-weather-icon'),btn=q('.agenda-rail-encaixe');
      assert(/^\d{2}:\d{2}$/.test(t.dateTime)&&t.ariaLabel===t.dateTime,'horário sem segundos');
      assert(all('.clock64 path').length===4&&all('.clock64 circle').length===2,'relógio digital');
      assert(parseFloat(style(w).fontSize)>=24&&style(q('.header-weather')).justifyContent==='center','previsão');
      assert(style(btn).backgroundColor==='rgba(0, 0, 0, 0)'&&rect(btn).height>=28,'Encaixe discreto e clicável');
      assert(!!q('.summary-title64 br')&&rect(q('.summary-title64')).height>23,'título compacto');
      if(q('.kids64')){
        const rows=all('.kids64 .today-kids-inline-row');
        assert(style(q('.kids64-title>span')).maskImage.includes('ds-menu63.svg'),'DS Kids');
        assert(rows.every(e=>parseFloat(style(e).borderLeftWidth)>=3&&e.tabIndex===0),'turmas');
        assert(new Set(rows.map(e=>style(e).backgroundColor)).size===Math.min(rows.length,4),'tons das turmas');
      }
    }else{
      const strip=q('.empty-training64');
      assert(strip.textContent==='Nenhum treino pessoal registrado hoje.'&&rect(strip).height<34,'mensagem em uma linha');
    }
    return issues;
  });
  await resize(1366,800);
  for(const count of [3,0,5]){
    await start('kids'+count);
    await visible('.day-progress64');
    await visible('.header-weather-icon');
    await visible('.agenda-rail-encaixe');
    for(const width of count===3?[1000,1180,1280,1366,1536,1920]:[1000,1280,1366]){
      await resize(width,800);await delay(140);
      A.equal(await runJS('document.querySelectorAll(".kids64 .today-kids-inline-row").length'),count);
      A.deepEqual(await home(),[],'Home '+width+' com '+count+' turmas');
      if(count===3&&[1000,1280,1366].includes(width))await shot('Resumo'+width);
    }
    if(count===3){
      await click('.today-kids-inline-row',1);await visible('[aria-label="Seções da aula"]');
      A.match(await runJS('document.body.innerText'),/16:00 · Bola Laranja/i);
    }
  }
  console.log('PASS P64 • Resumo do dia, barra, Kids, DS, atalhos, relógio, previsão e Encaixe.');
  await resize(390,844);await start('kids1');await visible('.empty-training64');
  for(const w of [320,360,390,412,768]){
    await resize(w,844);await delay(100);A.deepEqual(await home(),[],'Celular '+w);
    if(w===390||w===320)await shot('Celular'+w);
  }
  for(const width of [390,1366]){
    await resize(width,844);await start('kids1');
    for(const id of ['assessments-overview','workouts-overview']){
      const target='[data-menu64="'+id+'"]';
      await click('.dashboard-nav-item:has(>'+target+')');
      await visible('.dashboard-nav-item[aria-current=page]>'+target);
      await click('.dashboard-nav-item[aria-label="Hoje"]');await visible('.day-progress64');
    }
    A.deepEqual(await runJS('window.errors'),[]);
  }
  console.log('PASS P64 • Treino vazio, barra no celular e navegação Avaliações e Treinos.');
  for(const width of [390,1366]){
    const tabs='[data-finance-tab] > nav button';
    const disclosure='[data-finance-tab="summary"] > details[data-prior-planning]:last-child';
    await resize(width,width<1000?844:768);
    await start('kids3');
    await click('.dashboard-nav-item[aria-label="Financeiro"]');
    await visible(disclosure+' > summary');
    const position=await inspect(sel=>{
      const box=document.querySelector(sel),recent=document.querySelector('[data-recent]');
      const label=box.querySelector('summary'),rect=label.getBoundingClientRect();
      return [!box.open,document.querySelectorAll('[data-prior-planning]').length,
        label.textContent,!!recent&&recent.getBoundingClientRect().bottom<=rect.top+1,
        rect.left>=0&&rect.right<=innerWidth+1];
    },disclosure);
    A.deepEqual(position,[true,1,'Pendências e inclusões manuais',true,true],'Controle no fim do Resumo em '+width);
    await click(disclosure+' > summary');
    await visible(disclosure+'[open] fieldset textarea');
    await visible(disclosure+'[open] details summary');
    await click(tabs,1);
    await visible('[data-finance-tab="mercado-pago"]');
    A.equal(await runJS('document.querySelectorAll("[data-prior-planning]").length'),0);
    A.equal(await runJS('document.body.innerText.includes("Adicionar pendência anterior")'),false);
    await click(tabs,0);
    await visible(disclosure+' > summary');
    await click(disclosure+' > summary');
    await visible(disclosure+'[open] fieldset textarea');
    A.deepEqual(await runJS('window.errors'),[]);
    A.equal(await runJS('window.attempts.some(([url])=>url==="/api/finance/prior-planning")'),false);
    console.log('PASS P64 • Financeiro '+width+' • Resumo, pendências no rodapé, Mercado Pago e retorno sem lançamentos.');
  }
}
run(check,setup).catch(e=>{console.error(e.stack||e);process.exitCode=1});
