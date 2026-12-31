'use strict';
const assert=require('node:assert/strict');
const run=require('./p63-home.cjs');

// This browser reads only the local build and a synthetic calendar. Even the
// POST below is handled by this fixture, never by the application or Google.
function setup(){
 const data=window.__data,students=data['/api/data'].data,calendar=data['/api/google/calendar'];
 const stamp=t=>'2026-12-15T'+t+':00-03:00';
 const event=(id,start,end,ids)=>({id,summary:'Aula · '+ids.map(i=>students[i].name).join(' · '),start:stamp(start),end:stamp(end)});
 calendar.events=[event('a','07:30','08:30',[0,1,2]),event('b','07:30','08:30',[3]),
   event('c','08:00','08:30',[4]),event('d','08:30','09:30',[5]),event('e','09:00','10:00',[6])];
 window.now87=Date.parse(stamp('08:45'));
 window.Date.now=()=>window.now87;
 window.saved87=[];
 const original=window.fetch;
 window.fetch=async(url,options={})=>{
   const u=new URL(url.url||url,location.href);
   if(u.pathname==='/api/google/calendar'&&u.searchParams.get('days')==='1')
     return Response.json({ok:true,events:calendar.events,range:{date:u.searchParams.get('date'),days:1}});
   if(u.pathname==='/api/appointments')return Response.json({ok:true,data:{schema:1,series:[]}});
   if(u.pathname==='/api/google/events'&&options.method==='POST'){
     const body=JSON.parse(options.body);
     window.saved87.push(body);
     return Response.json({ok:true,event:{id:'added87',...body}});
   }
   return original(url,options);
 };
}
async function check({start,resize,click,visible,wait,runJS,inspect,shot}){
 for(const width of [1536,1000]){
  await resize(width,844);
  await start('kids0');
  await click('.dashboard-nav-item[aria-label="Agenda"]');
  await visible('.event52[data-start87="08:00"]');
  await shot('P87-'+width);
  const checkCards=()=>inspect(async()=>{
    await document.fonts.ready;
    const cards=[...document.querySelectorAll('[data-day87="2026-12-15"] .event52[data-kind="Personal"]')];
    const boxes=cards.map(c=>c.getBoundingClientRect());
    return {
      starts:cards.map(c=>c.querySelector('time').textContent),
      states:cards.map(c=>c.dataset.state87),
      sizes:cards.map(c=>c.querySelectorAll('.person52').length),
      colors:cards.map(c=>getComputedStyle(c).backgroundColor),
      aligned:boxes.every((b,i)=>Math.abs(b.width-boxes[0].width)<1&&Math.abs(b.left-boxes[0].left)<1&&(!i||b.top>boxes[i-1].bottom)),
      unclipped:cards.every(c=>c.scrollWidth<=c.clientWidth+1&&c.scrollHeight<=c.clientHeight+1)&&document.documentElement.scrollWidth<=innerWidth+1,
      errors:window.errors
    };
  });
  const before=await checkCards();
  assert.deepEqual(before.errors,[]);
  assert.deepEqual(before.starts,['07:30','08:00','08:30','09:00']);
  assert.deepEqual(before.states,['past','running','running','next']);
  assert.deepEqual(before.sizes,[4,1,1,1]);
  assert.equal(new Set(before.colors).size,3);
  assert.equal(before.aligned&&before.unclipped,true,JSON.stringify(before));
  await runJS('window.now87+=15*60*1000;window.dispatchEvent(new Event("focus"));true');
  await wait('document.querySelector(".event52[data-start87=\\"08:00\\"]")?.dataset.state87==="past"');
  assert.deepEqual((await checkCards()).states,['past','past','running','running']);
  await click('.day52 button[aria-label="Encaixe em 15/12/2026"]');
  const time='.modal select[aria-label="Início"]',student='.modal select:not([aria-label="Início"])';
  await visible(time);
  assert.equal(await inspect(selector=>document.querySelector(selector).options.length,time),46);
  assert.equal(await runJS('document.querySelectorAll(".modal input[type=time]").length'),0);
  await visible('.modal [role=status] button');
  const choose=(selector,value)=>inspect(([q,v])=>{const select=document.querySelector(q);select.value=v;select.dispatchEvent(new Event('change',{bubbles:true}));},[selector,value]);
  await choose(time,'07:30');
  await wait('document.querySelectorAll(".modal [role=status] button").length===2');
  await choose(time,'09:30');
  await visible('.modal input[type=search]');
  for(let id=7;id<11;id++)await choose(student,'demo'+id);
  await wait('document.querySelectorAll(".modal .selected-students button").length===4');
  await shot('P87-encaixe-'+width);
  await click('.modal .primary.full');
  await wait('window.saved87.length===1');
  const saved=await runJS('window.saved87[0]');
  assert.equal(saved.start,'2026-12-15T09:30:00-03:00');
  assert.equal(Date.parse(saved.end)-Date.parse(saved.start),3600000);
  assert.equal(saved.summary.split(' · ').length,5);
  assert.deepEqual(await runJS('window.errors'),[]);
 }
 console.log('PASS P87 • Semana por início, quatro alunos, aulas simultâneas, cores após 60 minutos e encaixe de 1 hora no Chrome.');
}
run(check,setup).catch(error=>{console.error(error);process.exitCode=1;});
