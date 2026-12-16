'use strict';
// Private CDP pipe as in P46. Intercept every page request, serving only the
// static build, local images and the in-memory fixture. No TCP server or API.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process'),A=require('node:assert/strict');
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const fixture=require('./p50-fixture.cjs');
const root=path.join(__dirname,'..'),out=path.resolve(process.argv[2]||fs.mkdtempSync(path.join(os.tmpdir(),'dmp-p56-layout-')));
const logPath=path.join(out,'browser.log'),url='http://localhost/app';
function scenarios(){
 const db=window.__data,original=window.fetch;
 const source=db["/api/google/calendar"];
 for(const ev of source.events)ev.etag="test-1";
 window.confirm=()=>true;
 window.track={reads:0,writes:0,queue:[],saved:[],mode:"ok",post:"ok"};
 window.fetch=async(url,opts={})=>{
  const key=new URL(url,location.href).pathname;
  const reply=(v,code=200)=>Response.json(v,{status:code});
  if(key==="/api/google/calendar"){
   track.reads++;
   const snapshot=structuredClone(source);
   if(track.mode==="hold")return new Promise(resolve=>track.queue.push((status=200)=>resolve(reply(snapshot,status))));
   if(track.mode==="offline")throw Error('offline');
   if(track.mode==="unauthorized")return reply({error:"not_connected"},401);
   if(track.mode==="google")return reply({error:"google_error"},502);
   return reply(snapshot);
  }
  if(key==="/api/google/event-students"){
   track.writes++;const p=JSON.parse(opts.body);track.saved.push(p);
   if(track.post==="fail")return reply({message:"Falha simulada"},409);
   if(track.post==="hold")await new Promise(res=>track.complete=res);
   const ev=source.events.find(e=>e.id===p.id);
   ev.summary="Aula "+p.ids.map(id=>db['/api/data'].data.find(s=>s.id===id).name).join(" e ");
   ev.matchedStudentIds=p.ids;
   return reply({confirmed:true})
  }
  return original(url,opts)
 };
}
async function run(){
 const timeoutMs=300000;
 const executable=[process.env.DMP_CHROME_PATH,...['PROGRAMFILES','PROGRAMFILES(X86)','LOCALAPPDATA'].map(k=>process.env[k]&&path.join(process.env[k],'Google','Chrome','Application','chrome.exe')),'/usr/bin/google-chrome','/usr/bin/chromium'].find(x=>x&&fs.existsSync(x));
 A.ok(executable,'Chrome não encontrado.');
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'dmp-p56-chrome-'));
 const args=['--headless','--no-first-run','--no-default-browser-check','--enable-logging=stderr','--remote-debugging-pipe','--user-data-dir='+profile,...(process.platform==='linux'?['--no-sandbox','--disable-dev-shm-usage']:[]),'about:blank'];
 fs.mkdirSync(path.dirname(logPath),{recursive:true});fs.writeFileSync(logPath,JSON.stringify({revision:'P56',executable,args,startedAt:new Date().toISOString(),file:url})+'\n');
 let logBytes=0;const log=s=>{if(logBytes<2e6){const b=Buffer.from(String(s)),part=b.subarray(0,2e6-logBytes);fs.appendFileSync(logPath,part);logBytes+=part.length;}};
 const child=cp.spawn(executable,args,{stdio:['ignore','ignore','pipe','pipe','pipe'],windowsHide:true});
 let exited=false,exitCode=null,launchError='',buffer=Buffer.alloc(0),sequence=0,closing=false;const pending=new Map(),started=Date.now(),deadline=started+timeoutMs;
 const rejectPending=e=>{for(const p of pending.values()){clearTimeout(p.timer);p.reject(e)}pending.clear()};
 child.on('error',e=>{launchError=e.message;rejectPending(e)});
 child.on('exit',code=>{exited=true;exitCode=code;rejectPending(Error('Chrome encerrou: '+code))});
 child.stderr.on('data',b=>log(b));
 child.stdio[3].on('error',e=>rejectPending(e));child.stdio[4].on('error',e=>rejectPending(e));
 child.stdio[4].on('data',chunk=>{
  buffer=Buffer.concat([buffer,chunk]);let end;
  while((end=buffer.indexOf(0))>=0){const raw=buffer.subarray(0,end);buffer=buffer.subarray(end+1);if(!raw.length)continue;
   let message;try{message=JSON.parse(raw.toString('utf8'))}catch(e){rejectPending(Error('Resposta Chrome invalida: '+e.message));return;}
   if(message.method==='Fetch.requestPaused'){respond(message.params,message.sessionId).catch(e=>{if(!closing)log(e.message)});continue;}
   const p=pending.get(message.id);if(!p)continue;pending.delete(message.id);clearTimeout(p.timer);
   if(message.error)p.reject(Error(message.error.message));else p.resolve(message.result||{});
  }
 });
 child.stdio[4].on('close',()=>rejectPending(Error('Canal Chrome encerrado')));
 const send=(method,params={},sessionId,timeout=Math.min(15000,Math.max(1,deadline-Date.now())))=>new Promise((resolve,reject)=>{
  if(exited||launchError){reject(Error(launchError||'Chrome ja encerrado'));return;}
  const id=++sequence,timer=setTimeout(()=>{pending.delete(id);reject(Error('Tempo limite Chrome: '+method))},timeout);pending.set(id,{resolve,reject,timer});
  child.stdio[3].write(JSON.stringify({id,method,params,...(sessionId?{sessionId}:{})})+'\0',e=>{if(e){pending.delete(id);clearTimeout(timer);reject(e)}});
 });
 async function shutdown(){
  closing=true;
  await require('./p55-close.cjs')({child,send,delay,log,profile,out,rejectPending,getError:()=>launchError,hasExited:()=>exited});
 }
 let capture;
 async function respond({requestId,request},session){
  const u=new URL(request.url);
  const pathname=decodeURIComponent(u.pathname);
  const file=pathname==='/app'?'.next/server/app/app.html':pathname.startsWith('/_next/static/')?
     '.next/'+pathname.slice(7):/^\/[\w./-]+\.(png|jpg|webp|svg|ico)$/.test(pathname)?'public'+pathname:'';
  if(u.origin!=='http://localhost'||!file||file.includes('..')||file.includes('\\')||!fs.existsSync(path.join(root,file)))
    return send('Fetch.failRequest',{requestId,errorReason:'BlockedByClient'},session);
  const ext=path.extname(file),type={'.js':'text/javascript','.css':'text/css','.html':'text/html','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2'}[ext]||'application/octet-stream';
  const body=fs.readFileSync(path.join(root,file)).toString('base64');
  return send('Fetch.fulfillRequest',{requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:type},{name:'Cache-Control',value:'no-store'}],body},session);
 }
 try{
  const version=await send('Browser.getVersion');if(!/Chrom(?:e|ium)/i.test(version.product||''))throw Error('Navegador Chromium nao confirmado.');
  const target=await send('Target.createTarget',{url:'about:blank'}),attached=await send('Target.attachToTarget',{targetId:target.targetId,flatten:true}),session=attached.sessionId;
  await send('Page.enable',{},session);await send('Runtime.enable',{},session);
  const commands=(name,params)=>send(name,params,session);
  await commands('Fetch.enable',{patterns:[{urlPattern:'*'}]});
  await commands('Emulation.setTimezoneOverride',{timezoneId:'America/Sao_Paulo'});
  const runJS=async expression=>{
   const result=await commands('Runtime.evaluate',{expression,userGesture:true,returnByValue:true,awaitPromise:true});
   if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description||result.exceptionDetails.text);
   return result.result.value;
  };
  const wait=async expression=>{
   const until=Date.now()+18000;
   do{try{if(await runJS(expression))return}catch(e){if(!/context|navigat/i.test(e.message))throw e}await delay(100)}while(Date.now()<until);
   throw Error('Elemento indisponível: '+expression+' '+await runJS('document.body.innerText.slice(0,240)'));
  };
  let lastInit,phase='';
  const resize=async (width,height,dpr=1)=>{
   await commands('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:dpr,mobile:width<1000});
   await runJS('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))');
  };
  const start=async mode=>{
    if(lastInit)await commands('Page.removeScriptToEvaluateOnNewDocument',{identifier:lastInit});
    const source='('+fixture.toString()+')('+JSON.stringify(mode)+');('+require('./p51-fixture.cjs').toString()+')('+JSON.stringify(mode)+');';
    const enhanced=source+'('+require('./p52-fixture.cjs').toString()+')('+JSON.stringify(mode)+');';
    lastInit=(await commands('Page.addScriptToEvaluateOnNewDocument',{source:enhanced+'('+require('./p55-fixture.cjs').toString()+')('+JSON.stringify(mode)+');('+scenarios.toString()+')();'})).identifier;
    await commands('Page.navigate',{url:url+'?test='+mode});
    await wait('location.search==="?test='+mode+'" && !!document.querySelector(".today-summary-card")');
    await delay(200);
  };
  const click=async (selector,index=0)=>{
   await wait('document.querySelectorAll('+JSON.stringify(selector)+').length>'+index);
   await runJS('document.querySelectorAll('+JSON.stringify(selector)+')['+index+'].click()');
   await delay(135);
  };
  const visible=async selector=>wait('document.querySelector('+JSON.stringify(selector)+')?.getBoundingClientRect().width>0');
  const body=()=>runJS('document.body.innerText');
  const menu=async label=>click('.dashboard-nav-item[aria-label="'+label+'"]');
  const readings=[];
  for(const width of [1366,390]){
   const mobile=width===390;
   await resize(width,mobile?844:800);await start('sync'+width);
   const grid=mobile?'.m53-week':'.week52';
   const has=v=>'document.querySelector("'+grid+'")?.textContent.includes("'+v+'")';
   const act=async script=>{await runJS('(()=>{'+script+';return true})()');await delay(135)};
   await wait('document.querySelector(".calendar-today-panel")?.textContent.includes("Lia Castro")');
   await delay(250);
   A.equal(await runJS('track.reads'),1,'A single 45-day Home read');
   await act('track.mode="hold"');await menu('Agenda');
   await visible(grid);
   A.ok(await runJS(has('Janaina')+' && document.body.innerText.includes("Atualizando agenda")'));
   A.equal(await runJS('track.queue.length'),1);
   await act('track.queue.shift()()');
   await wait('!document.body.innerText.includes("Atualizando agenda")');
   await act('track.mode="hold"');await click('[aria-label="Próximo período"]');
   await act('track.mode="ok"');await click('[aria-label="Período anterior"]');
   await wait(has('Janaina'));
   await act('track.queue.shift()(401)');
   A.ok(await runJS(has('Janaina')+' && !document.body.innerText.includes("expirada")'));
   // The server changes behind the open screen. Only the fresh response wins.
   await act('track.mode="hold";window.dispatchEvent(new Event("focus"));document.dispatchEvent(new Event("visibilitychange"))');
   A.equal(await runJS('track.queue.length'),1);
   await act('track.mode="ok";__data["/api/google/calendar"].events.find(e=>e.id==="pilates").summary="Revisão externa"');
   await click('[aria-label="Próximo período"]');await click('[aria-label="Período anterior"]');
   await wait(has('Revisão externa'));await act('track.queue.shift()()');A.ok(await runJS(has('Revisão externa')));
   for(const fail of ['offline','google']){
    await act('track.mode="'+fail+'";window.dispatchEvent(new Event("focus"))');
    await wait('document.body.innerText.includes("dados podem estar desatualizados")');
    await act('track.mode="ok";[...document.querySelectorAll("[role=alert] button")].find(b=>b.textContent.includes("Tentar novamente")).click()');
    await wait(has('Revisão externa')+'&&!document.body.innerText.includes("desatualizados")');
   }
   await act('[...document.querySelectorAll(".area52,.m53-event")].find(e=>(e.getAttribute("aria-label")+" "+e.textContent).includes("Janaina")).click()');
   await visible('#roster-title');
   await act('track.post="fail";[...document.querySelectorAll("button")].find(e=>e.textContent==="Retirar"||e.textContent.includes("Remover do horário")).click()');
   const save='const b=[...document.querySelectorAll("button")].find(e=>/^Salvar (alunos|alterações)/.test(e.textContent));b.click();b.click()';
   await act(save);A.deepEqual(await runJS('window.errors'),[]);await wait('document.body.innerText.includes("Falha simulada")');
   A.equal(await runJS('track.writes'),1);
   A.ok(await runJS(has('Janaina')+' && '+has('Alexandre')));
   await act('track.post="hold";'+save);
   A.equal(await runJS('track.writes'),2);
   A.equal(await runJS('track.saved[0].operationId===track.saved[1].operationId'),true);
   A.ok(await runJS('!!document.querySelector("#roster-title")'));
   await act('track.complete()');
   A.equal(await runJS('track.saved[1].id'),"ev0");
   const edited='[...document.querySelectorAll(".area52,.m53-event")].filter(el=>el.getAttribute("aria-label").includes("05:30")).map(el=>(el.closest(".event52")||el).textContent).find(v=>v.includes("Janaina")||v.includes("Alexandre"))';
   await wait('!document.querySelector("#roster-title") && !!('+edited+') && !('+edited+'.includes("Janaina") && '+edited+'.includes("Alexandre"))');
   const latest=await runJS('track.saved[1].ids[0]==="demo0"?"Janaina":"Alexandre"');
   A.ok(await runJS(edited+'.includes('+JSON.stringify(latest)+')'));
   await menu('Hoje');await wait('document.querySelector(".calendar-today-panel")?.textContent.includes("Lia Castro")');
   await menu('Agenda');await wait(has(latest));
   await act('track.mode="unauthorized";window.dispatchEvent(new Event("focus"))');
   await wait('document.body.innerText.includes("Conexão da agenda expirada")');
   A.ok(!(await runJS(has(latest))));
   A.deepEqual(await runJS('window.errors'),[]);
   readings.push({width,pass:true,...await runJS('({reads:track.reads,writes:track.writes})')});
   console.log('PASS P56 '+width+': first read, focus, stale 401 and success, changed device, offline, Google 502, retry, simultaneous clicks, failed save, confirmation, Home, Agenda, expired session.');
  }
  fs.writeFileSync(path.join(out,'medidas56.json'),JSON.stringify(readings));
  capture=true;
 }finally{await shutdown()}
}
run().catch(e=>{console.error(e.stack?.slice(0,1800)||String(e));process.exitCode=1});
