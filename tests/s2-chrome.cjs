'use strict';
const A=require('node:assert/strict'),run=require('./p63-home.cjs');
function setup(){
 const fetchBase=window.fetch;
 window.rosterWrites=[];window.rosterReject=false;
 const canonical=v=>JSON.stringify((function order(x){if(Array.isArray(x))return x.map(order);if(x&&typeof x==='object')return Object.fromEntries(Object.keys(x).sort().map(k=>[k,order(x[k])]));return x})(JSON.parse(JSON.stringify(v))));
 window.fetch=async(url,options={})=>{
  if(new URL(url.url||url,location.href).pathname==='/api/data'&&options.method==='PUT'){
   const base=window.__data['/api/data'].data;
   const revision=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(canonical(base)))), b=>b.toString(16).padStart(2,'0')).join('');
   const headers=new Headers(options.headers),incoming=JSON.parse(options.body);
   window.rosterWrites.push({expected:headers.get('X-DMP-Roster-Revision'),actual:revision,names:incoming.map(s=>s.name)});
   if(window.rosterReject||headers.get('X-DMP-Roster-Revision')!==revision)return Response.json({ok:false,error:'Conflito simulado'},{status:409});
   window.__data['/api/data'].data=incoming;
   return Response.json({ok:true});
  }
  return fetchBase(url,options);
 };
}
async function check({start,resize,visible,click,wait,runJS,delay,inspect}){
 await resize(1366,844);await start('kids3');await delay(1000);
 A.equal(await runJS('window.rosterWrites.length'),0,'hydration does not write');
 await runJS('(()=>{const c=new BroadcastChannel("dmp_students_sync");c.postMessage({type:"refresh"});c.close()})()');await delay(600);
 A.equal(await runJS('window.rosterWrites.length'),0,'refresh does not write');
 await click('.dashboard-nav-item[aria-label="Alunos"]');await visible('[data-student-directory] .student-toolbar button.primary');
 async function add(name){
  await click('[data-student-directory] .student-toolbar button.primary');await visible('.modal form input');
  await inspect(name=>{const input=document.querySelector('.modal form input');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,name);input.dispatchEvent(new Event('input',{bubbles:true}));},name);
  await click('.modal form button.primary');
 }
 await add('S2 Cadastro Sintético');
 await wait('window.rosterWrites.length===1 && window.__data["/api/data"].data.some(s=>s.name==="S2 Cadastro Sintético")');
 A.equal(await runJS('window.rosterWrites[0].expected===window.rosterWrites[0].actual'),true);
 await runJS('window.rosterReject=true');await add('S2 Conflito Sintético');
 await wait('document.body.innerText.includes("Conflito simulado")');
 A.equal(await runJS('window.__data["/api/data"].data.some(s=>s.name==="S2 Conflito Sintético")'),false);
 A.equal(await runJS('JSON.parse(localStorage.getItem("dmp_oficial_v2_2026")).some(s=>s.name==="S2 Conflito Sintético")'),false);
 await runJS('window.rosterReject=false');await click('main button');
 await wait('window.rosterWrites.length===3 && window.__data["/api/data"].data.some(s=>s.name==="S2 Conflito Sintético")');
 A.deepEqual(await runJS('window.errors'),[]);
 console.log('PASS S2 Chrome • leitura e refresh sem PUT; cadastro condicionado; conflito explícito; cache confirmado; retry conserva edição.');
}
run(check,setup).catch(e=>{console.error(e.stack||e);process.exitCode=1});
