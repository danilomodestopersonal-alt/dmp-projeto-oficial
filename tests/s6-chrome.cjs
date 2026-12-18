'use strict';
const A=require('node:assert/strict'),run=require('./p63-home.cjs');
function setup(){
 const original=window.fetch,interval=window.setInterval,now=Date.now;
 window.s6={calls:[],mode:'ok',offset:0,ticks:[]};
 Date.now=()=>now()+s6.offset;
 window.setInterval=function(fn,ms,...args){
  if(ms===5000){s6.ticks.push(fn);return -1234;}
  return interval.call(window,fn,ms,...args);
 };
 window.fetch=async(url,opts={})=>{
  if(new URL(url.url||url,location.href).pathname!=='/api/spotify/player')return original(url,opts);
  s6.calls.push(opts.method||'GET');
  if(s6.mode==='limit')return Response.json({error:'busy'},{status:429,headers:{'Retry-After':'67'}});
  if(s6.mode==='offline')return Response.json({error:'temporary'},{status:503});
  if(s6.mode==='auth')return Response.json({connected:false},{status:401});
  if(opts.method==='POST')return Response.json({ok:true});
  return Response.json({connected:true,active:true,isPlaying:false,track:{name:'Faixa S6',artist:'Teste',image:''}});
 };
}
async function check({resize,start,visible,click,runJS,wait,delay}){
 await resize(1366,844);await start('kids3');await visible('.spotify-controls button');
 const tick=async(mode,offset)=>{await runJS('s6.mode="'+mode+'";s6.offset='+offset+';s6.ticks.forEach(fn=>fn());true');await delay(180)};
 const count=()=>runJS('s6.calls.length');
 const track=()=>runJS('document.querySelector(".spotify-track strong")?.textContent');
 A.equal(await track(),'Faixa S6');
 const before=await count();await tick('limit',0);A.equal(await count(),before+1);
 await tick('ok',50000);await click('.spotify-controls button',2);A.equal(await count(),before+1);A.equal(await track(),'Faixa S6');
 await tick('offline',71000);A.equal(await count(),before+2);A.equal(await track(),'Faixa S6');
 await tick('ok',81000);A.equal(await count(),before+2);
 await tick('ok',104000);A.equal(await count(),before+3);
 await click('.spotify-controls button',2);await wait('s6.calls.includes("POST")');
 A.deepEqual(await runJS('s6.calls.slice(-2)'),['POST','GET']);
 await tick('auth',110000);await visible('.spotify-connect');const last=await count();await tick('ok',200000);A.equal(await count(),last);
 console.log('PASS Spotify Home: preserves track, honours 67s Retry-After, recovers, sends single control and stops polling after 401');
}
run(check,setup).catch(e=>{console.error(e.stack||e);process.exitCode=1});
