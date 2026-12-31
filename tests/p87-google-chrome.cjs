'use strict';
const A=require('node:assert/strict'), run=require('./p63-home.cjs');
function setup(){
  const store=window.__data['/api/data'];
  const original=window.fetch;
  const prepare=(list,time)=>{
    for(const s of list)Object.assign(s,{trainingSchedule:'Ter '+time,weeklyFrequency:'1x por semana',
      schedule86:{from:'2026-12-01',slots:[{day:2,start:time,end:time==='07:30'?'08:30':'09:00'}]}});
  };
  prepare(store.data,'07:30');
  window.read87=0;
  window.written87=0;
  window.fetch=async(url,options={})=>{
    const path=new URL(url.url||url,location.href).pathname;
    if(path==='/api/data'&&options.method==='PUT')window.written87++;
    if(path==='/api/students/schedule'&&options.method==='POST'){
      const body=JSON.parse(options.body);
      if(body.action!=='pull')throw Error('Unexpected outbound edit');
      window.read87++;
      if(window.sync87==='move'){
        const next=structuredClone(store.data);
        prepare(next,'08:00');store.data=next;
        return Response.json({ok:true,count:next.length,data:next});
      }
      if(window.sync87==='review')return Response.json({ok:true,count:0,warning:'Confira a série em dúvida.'});
      return Response.json({ok:true,count:0});
    }
    return original(url,options);
  };
}
async function check({start,resize,click,visible,wait,runJS}){
  for(const width of [1366,390]){
    await resize(width,850);await start('kids0');
    await click('.dashboard-nav-item[aria-label="Alunos"]');await visible('[data-sync86]');
    await click('.student-card-open');await visible('[data-slot86]');
    const text='document.querySelector("[data-slot86]").innerText';
    await wait('window.read87>0');A.match(await runJS(text),/07:30/);
    await runJS('window.sync87="move";window.dispatchEvent(new Event("online"));true');
    await wait(text+'.includes("08:00")');
    await runJS('window.sync87="review";window.dispatchEvent(new Event("online"));true');
    await wait('document.body.innerText.includes("Confira a série em dúvida.")');
    A.match(await runJS(text),/08:00/);
    A.equal(await runJS('window.written87'),0);A.deepEqual(await runJS('window.errors'),[]);
    console.log('PASS P87 '+width+'px • retorno do Google, aviso de conflito e nenhuma gravação do cliente.');
  }
}
run(check,setup).catch(e=>{console.error(e.stack||e);process.exitCode=1;});
