'use strict';
const A=require('node:assert/strict'),run=require('./p63-home.cjs');
function setup(mode){
  const original=window.fetch,students=window.__data['/api/data'].data;
  Object.assign(students[0],{trainingSchedule:'Qui 07:00',weeklyFrequency:'1x por semana',
    schedule86:{from:'2027-01-04',slots:[{day:4,start:'07:00',end:'08:00'}]}});
  // On reload the simulated server already has a completed job.
  let pending=mode==='kids0';
  const log=window.auto89={clicks:0,pulls:0,batches:0,unexpected:[]};
  document.addEventListener('click',()=>log.clicks++,true);
  window.fetch=async(url,options={})=>{
    const path=new URL(url.url||url,location.href).pathname;
    if(path==='/api/data'&&options.method==='PUT')log.unexpected.push('put');
    if(path!=='/api/students/schedule'||options.method!=='POST')return original(url,options);
    const body=JSON.parse(options.body),reply=extra=>Response.json({ok:true,count:0,...extra});
    if(Object.keys(body).length!==1)log.unexpected.push('extra fields');
    if(body.action==='pull'){
      log.pulls++;
      return reply(pending?{continue89:true}:{});
    }
    if(body.action==='agenda89'&&pending&&log.pulls){
      log.batches++;
      if(log.batches===1)return reply({agenda89:true,continue89:true});
      pending=false;
      return reply({warning:'Grade dos cadastros ativa.'});
    }
    log.unexpected.push(body.action);
    return reply({});
  };
}
async function check({start,resize,wait,delay,runJS}){
  for(const width of [1366,390]){
    await resize(width,850);
    for(const mode of ['kids0','kids1']){
      await start(mode);
      await wait(mode==='kids0'?'window.auto89.batches===2':'window.auto89.pulls>0');
      // Wait beyond the hook's two-second continuation interval.
      await delay(2350);
      const log=await runJS('window.auto89');
      A.ok(log.pulls>0);A.equal(log.batches,mode==='kids0'?2:0);
      A.equal(log.clicks,0);A.deepEqual(log.unexpected,[]);
      A.equal(await runJS('!!document.querySelector("[data-editor86]")'),false);
      A.deepEqual(await runJS('window.errors'),[]);
    }
    console.log('PASS P89 '+width+'px • início automático, continuação, parada e recarga sem cliques.');
  }
}
run(check,setup).catch(e=>{console.error(e.stack||e);process.exitCode=1;});
