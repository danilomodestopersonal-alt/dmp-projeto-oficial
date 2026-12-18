'use strict';
// Private CDP pipe as in P46. Intercept every page request, serving only the
// static build, local images and the in-memory fixture. No TCP server or API.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process'),A=require('node:assert/strict');
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const fixture=require('./p50-fixture.cjs');
const root=path.join(__dirname,'..'),out=path.resolve(process.argv[2]||fs.mkdtempSync(path.join(os.tmpdir(),'dmp-p63-bridge-')));
const logPath=path.join(out,'browser.log'),url='http://localhost/app';
function scenarios(mode) {
 const data=window.__data,cal=data['/api/google/calendar'],mock=window.fetch;
 data['/api/finance/pin']={unlocked:false};
 for(const ev of cal.events)ev.etag='local-test-63';
 window.confirm=()=>mode!=='cancel';
 window.calls63=[];window.returns63=[];
 window.recordDmpReturn63=address=>{
   window.returns63.push(address);
   throw Error('Protocolo externo bloqueado na simulação.');
 };
 window.fetch=async(input,opt={})=>{
   if(new URL(input.url||input,location.href).pathname!=='/api/google/event-students')return mock(input,opt);
   const body=JSON.parse(opt.body);
   window.calls63.push({method:opt.method,body});
   if(mode==='failed')return Response.json({confirmed:false,message:'Nenhuma alteração confirmada'});
   if(mode==='offline')return Response.json({message:'Erro simulado'},{status:409});
   if(mode==='remove')await new Promise(resolve=>window.approve63=resolve);
   const event=cal.events.find(e=>e.id===body.id);
   event.matchedStudentIds=body.ids;
   event.summary='Aula '+body.ids.map(id=>data['/api/data'].data.find(s=>s.id===id).name).join(' e ');
   return Response.json({confirmed:true});
 };
}
async function run(){
 const timeoutMs=300000;
 const executable=[process.env.DMP_CHROME_PATH,...['PROGRAMFILES','PROGRAMFILES(X86)','LOCALAPPDATA'].map(k=>process.env[k]&&path.join(process.env[k],'Google','Chrome','Application','chrome.exe')),'/usr/bin/google-chrome','/usr/bin/chromium'].find(x=>x&&fs.existsSync(x));
 A.ok(executable,'Chrome não encontrado.');
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'dmp-p63-chrome-'));
 const args=['--headless','--no-first-run','--no-default-browser-check','--enable-logging=stderr','--remote-debugging-pipe','--user-data-dir='+profile,...(process.platform==='linux'?['--no-sandbox','--disable-dev-shm-usage']:[]),'about:blank'];
 fs.mkdirSync(path.dirname(logPath),{recursive:true});fs.writeFileSync(logPath,JSON.stringify({revision:'P63',executable,args,startedAt:new Date().toISOString(),file:url})+'\n');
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
 async function respond({requestId,request},session){
  const u=new URL(request.url);
  const pathname=decodeURIComponent(u.pathname);
  const file=pathname==='/app'?'.next/server/app/app.html':pathname.startsWith('/_next/static/')?
     '.next/'+pathname.slice(7):/^\/[\w./-]+\.(png|jpg|webp|svg|ico)$/.test(pathname)?'public'+pathname:'';
  if(u.origin!=='http://localhost'||!file||file.includes('..')||file.includes('\\')||!fs.existsSync(path.join(root,file)))
    return send('Fetch.failRequest',{requestId,errorReason:'BlockedByClient'},session);
  const ext=path.extname(file),type={'.js':'text/javascript','.css':'text/css','.html':'text/html','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2'}[ext]||'application/octet-stream';
  // Intercept the external protocol in this private response only. The actual
  // app and all other navigation, including Next route handling, remain intact.
  let bytes=fs.readFileSync(path.join(root,file));
  if(ext==='.js'&&bytes.includes('dmp-widget://refresh')){
   bytes=Buffer.from(bytes.toString('utf8').replaceAll('window.location.assign("dmp-widget://refresh")','window.recordDmpReturn63("dmp-widget://refresh")'));
  }
  const body=bytes.toString('base64');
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
  let lastInit,revision=0;
  const resize=async (width,height,dpr=1)=>{
   await commands('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:dpr,mobile:width<1000});
   await runJS('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))');
  };
  const start=async (kind,mode)=>{
    if(lastInit)await commands('Page.removeScriptToEvaluateOnNewDocument',{identifier:lastInit});
    const source='window.fixture63='+(revision+1)+';('+fixture.toString()+')('+JSON.stringify(mode)+');('+require('./p51-fixture.cjs').toString()+')('+JSON.stringify(mode)+');';
    const enhanced=source+'('+require('./p52-fixture.cjs').toString()+')('+JSON.stringify(mode)+');';
    lastInit=(await commands('Page.addScriptToEvaluateOnNewDocument',{source:enhanced+'('+require('./p55-fixture.cjs').toString()+')('+JSON.stringify(mode)+');('+scenarios.toString()+')('+JSON.stringify(mode)+');'})).identifier;
    revision++;
    const query='?widget='+kind+'&date=2026-12-15'+(kind==='event'?'&id=ev0':'');
    await commands('Page.navigate',{url:url+query});
    await wait('window.fixture63==='+revision+' && location.pathname==="/app" && !location.search');
    await delay(90);
  };
  const click=async (selector,index=0)=>{
   await wait('document.querySelectorAll('+JSON.stringify(selector)+').length>'+index);
   await runJS('document.querySelectorAll('+JSON.stringify(selector)+')['+index+'].click()');
   await delay(135);
  };
  const visible=async selector=>wait('document.querySelector('+JSON.stringify(selector)+')?.getBoundingClientRect().width>0');
  await resize(390,844);
  await start('finance','pin');
  await visible('.finance-pin-input');
  A.equal(await runJS('window.attempts.filter(([key,method])=>key==="/api/finance/pin"&&method==="POST").length'),0);
  await start('kids-home','overview');
  await visible('main[data-m53=kids] .ds-menu63');
  await wait('document.body.innerText.includes("Painel do semestre")');
  A.equal(await runJS('!!document.querySelector(\'[aria-label="Seções da aula"]\')'),false);
  await start('performance','activity');
  await visible('main[data-m53=performance]');
  console.log('PASS Widget · Financeiro protegido, DS na visão geral e Performance.');
  const back='a[href="dmp-widget://refresh"]';
  const editor='[role=dialog][aria-labelledby=roster-title]';
  const button=async (text,scope=editor)=>{
    const code='Array.from(document.querySelectorAll('+JSON.stringify(scope+' button')+')).find(b=>b.textContent.trim()==='+JSON.stringify(text)+')';
    await wait('!!'+code);
    await runJS(code+'.click()');await delay(100);
  };
  const noReturn=async()=>{
    A.deepEqual(await runJS('window.returns63'),[]);
    A.equal(await runJS('!!document.querySelector('+JSON.stringify(back)+')'),false);
  };
  for(const mode of ['remove','add','cancel','failed','offline','unchanged']){
    await start('event',mode);await visible(editor);await noReturn();
    const removing=mode!=='add';
    if(mode!=='unchanged')await click(editor+' button[aria-pressed='+removing+']:has(strong)');
    await button('Salvar alunos');
    const calls=await runJS('window.calls63');
    A.equal(calls.length,mode==='cancel'?0:1,mode);
    if(calls.length){
      const {method,body}=calls[0];A.equal(method,'POST');A.equal(body.id,'ev0');A.equal(body.scope,'single');
      A.deepEqual(body.expected,['demo0','demo1']);A.equal(body.ids.length,mode==='unchanged'?2:removing?1:3);
    }
    if(mode==='remove'){
      await noReturn();
      await runJS('window.approve63()');
    }
    if(['add','remove'].includes(mode)){
      await visible(back);
      A.deepEqual(await runJS('window.returns63'),['dmp-widget://refresh']);
      A.equal(await runJS('!!document.querySelector("#roster-title")'),false);
      await button('Ficar na agenda','[role=status]');
      A.equal(await runJS('!!document.querySelector('+JSON.stringify(back)+')'),false);
    }else{
      if(['failed','offline'].includes(mode))await visible(editor+' [role=alert]');
      await noReturn();
    }
    A.deepEqual(await runJS('window.errors'),[]);
  }
  console.log('PASS Widget · incluir e remover após confirmação. Link de retorno disponível em caso de bloqueio. Cancelamento, conflito, ausência de confirmação e seleção inalterada sem retorno.');
 }finally{await shutdown()}
}
run().catch(e=>{console.error(e.stack?.slice(0,1800)||String(e));process.exitCode=1});
