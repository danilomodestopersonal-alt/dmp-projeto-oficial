'use strict';
// Private CDP pipe as in P46. Intercept every page request, serving only the
// static build, local images and the in-memory fixture. No TCP server or API.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process'),A=require('node:assert/strict');
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const fixture=require('./p50-fixture.cjs');
const root=path.join(__dirname,'..'),out=path.resolve(process.argv[2]||fs.mkdtempSync(path.join(os.tmpdir(),'dmp-p63-layout-')));
const logPath=path.join(out,'browser.log'),url='http://localhost/app';
function scenarios(mode){
 const db=window.__data,cal=db['/api/google/calendar'],students=db['/api/data'].data;
 const today='2026-12-15',kids=cal.events.find(e=>e.id==='kids1');
 const count=Number(mode.slice(4));
 const others=cal.events.filter(e=>e.id!=='kids1');
 cal.events=others.concat(Array.from({length:count},(_,i)=>({
   ...kids,id:'kids'+(i+1),summary:'Tênis Kids Bola '+['Amarela','Laranja','Vermelha','Verde'][i%4],
   start:today+'T'+(15+i)+':00:00-03:00',end:today+'T'+(16+i)+':00:00-03:00'
 })).reverse());
 students[3].phone='';
 students[3].name='Marina do Carmo Albuquerque';
 students[3].sessions[0].source='PLANNED';
 db['/api/students/attendance-correction']={studentName:students[0].name,date:today,revision:'case63',eventEtag:'ev0',parentEtag:'parent',googleAction:'ALREADY_PRESENT'};
 window.open=url=>{window.opened63=url};
}
async function run(extension,extra){
 const timeoutMs=300000;
 const executable=[process.env.DMP_CHROME_PATH,...['PROGRAMFILES','PROGRAMFILES(X86)','LOCALAPPDATA'].map(k=>process.env[k]&&path.join(process.env[k],'Google','Chrome','Application','chrome.exe')),'/usr/bin/google-chrome','/usr/bin/chromium'].find(x=>x&&fs.existsSync(x));
 A.ok(executable,'Chrome não encontrado.');
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'dmp-p63-chrome-'));
 const args=['--headless','--no-first-run','--no-default-browser-check','--enable-logging=stderr','--remote-debugging-pipe','--user-data-dir='+profile,...(process.platform==='linux'?['--no-sandbox','--disable-dev-shm-usage']:[]),'about:blank'];
 fs.mkdirSync(path.dirname(logPath),{recursive:true});fs.writeFileSync(logPath,JSON.stringify({revision:extension?'P64':'P63',executable,args,startedAt:new Date().toISOString(),file:url})+'\n');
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
  let lastInit,revision=0;
  const resize=async (width,height,dpr=1)=>{
   await commands('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:dpr,mobile:width<1000});
   await runJS('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))');
  };
  const start=async mode=>{
    if(lastInit)await commands('Page.removeScriptToEvaluateOnNewDocument',{identifier:lastInit});
    const source='('+fixture.toString()+')('+JSON.stringify(mode)+');('+require('./p51-fixture.cjs').toString()+')('+JSON.stringify(mode)+');';
    const enhanced=source+'('+require('./p52-fixture.cjs').toString()+')('+JSON.stringify(mode)+');';
    const configure=extra?'('+extra.toString()+')('+JSON.stringify(mode)+');':'';
    lastInit=(await commands('Page.addScriptToEvaluateOnNewDocument',{source:enhanced+'('+require('./p55-fixture.cjs').toString()+')('+JSON.stringify(mode)+');('+scenarios.toString()+')('+JSON.stringify(mode)+');'+configure})).identifier;
    const query='?test='+mode+'&r='+(++revision);
    await commands('Page.navigate',{url:url+query});
    await wait('location.search==="'+query+'" && !!document.querySelector(".today-summary-card")');
    await delay(200);
  };
  const click=async (selector,index=0)=>{
   await wait('document.querySelectorAll('+JSON.stringify(selector)+').length>'+index);
   await runJS('document.querySelectorAll('+JSON.stringify(selector)+')['+index+'].click()');
   await delay(135);
  };
  const visible=async selector=>wait('document.querySelector('+JSON.stringify(selector)+')?.getBoundingClientRect().width>0');
  const inspect=(fn,arg)=>runJS('('+fn.toString()+')('+JSON.stringify(arg)+')');
  const shot=async name=>fs.writeFileSync(path.join(out,name+'.png'),Buffer.from((await commands('Page.captureScreenshot',{format:'png'})).data,'base64'));
  const mouse=async (x,y)=>{
    await commands('Input.dispatchMouseEvent',{type:'mouseMoved',x,y});
    await commands('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',buttons:1,clickCount:1});
    await commands('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',buttons:0,clickCount:1});
  };
  const touch=async (x,y)=>{
    await commands('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
    try{
      await commands('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
      await commands('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }finally{
      await commands('Emulation.setTouchEmulationEnabled',{enabled:false});
    }
  };
  if(extension)return await extension({start,resize,visible,click,wait,runJS,delay,inspect,shot,mouse,touch});
  const inspectHome=()=>inspect(()=>{
    const all=s=>Array.from(document.querySelectorAll(s)),q=s=>all(s)[0],box=e=>e.getBoundingClientRect();
    const errors=[...window.errors],check=(v,label)=>{if(!v)errors.push(label)};
    const header=q('.ds-menu63'),kids=all('.kids-grid63 button'),rows=all('.calendar-slot-student');
    check(document.documentElement.scrollWidth<=innerWidth+1,'rolagem horizontal');
    check(header?.naturalWidth>0 && header.parentElement.ariaLabel==='Aulas Kids' && !header.parentElement.innerText.trim(),'marca DS');
    check(!all('.last52').some(n=>box(n).height),'última presença visível');
    check(rows.some(row=>!row.querySelector('.calendar-whatsapp-button')),'aluno sem telefone');
    check(rows.some(row=>row.querySelector('.home-completed-workout')),'treino finalizado');
    check(rows.some(row=>row.querySelector('button.status-chip.absent')),'correção de ausência');
    check(rows.some(row=>row.querySelectorAll('button.compact-action').length===4),'ações de presença');
    for(const row of rows){
      const name=row.querySelector('.calendar-slot-student-name'),wa=row.querySelector('.calendar-whatsapp-button');
      if(wa)check(box(wa).right<=box(name).left && Math.abs(box(wa).top-box(name).top)<=7,'posição do WhatsApp');
      const status=row.querySelector(':scope >.status-chip');
      if(!status){
        const actions=[...row.querySelectorAll('button.compact-action')];
        check(actions.every(e=>box(e).height>=35&&Math.abs(box(e).top-box(actions[0]).top)<2),'ações em uma linha');
        continue;
      }
      check(box(row).height<=46 && box(status).height===23,'altura da linha ou da etiqueta');
      check(box(name).right<=box(status).left && box(status).right<=box(row).right+1,'sobreposição de etiquetas');
      check(getComputedStyle(name).whiteSpace==='nowrap' && status.scrollWidth<=status.clientWidth+1,'texto fora da linha');
    }
    const badge=q('.kids-heading63 span');
    check(kids.length ? badge?.innerText===String(kids.length) : !q('.kids-summary63'),'contador de turmas');
    check(kids.every(e=>box(e).height>=44 && e.scrollWidth<=e.clientWidth+1),'cartão fora dos limites');
    check(new Set(kids.map(e=>getComputedStyle(e).borderLeftColor)).size===Math.min(4,kids.length),'cores de turma');
    return {errors,hours:kids.map(e=>e.querySelector('b').innerText)};
  });
  for(const [width,count] of [[320,3],[360,4],[390,0],[412,1],[768,2],[390,3]]){
    await resize(width,960);
    await start('kids'+count);await visible('.calendar-slot-student>.status-chip');
    await wait('document.querySelector(".ds-menu63")?.complete');
    const result=await inspectHome();
    A.deepEqual(result.errors,[],JSON.stringify({width,count,result}));
    A.deepEqual(result.hours,Array.from({length:count},(_,i)=>(15+i)+':00'));
    if([320,360,390].includes(width))await shot('Home'+width+'k'+count);
  }
  await click('.calendar-whatsapp-button');
  A.match(await runJS('window.opened63'),/^https:\/\/wa\.me\/55\d+$/);
  await click('.calendar-slot-student>button.status-chip.absent');
  await visible('[role=dialog][aria-label="Corrigir ausência"]');
  await click('[role=dialog][aria-label="Corrigir ausência"] button.text-button');
  await click('.kids-grid63 button',1);await visible('[aria-label="Seções da aula"]');
  A.match(await runJS('document.body.innerText'),/16:00 · Bola Laranja/i);
  await start('kids3');await click('.dashboard-nav-item[aria-label="Aulas Kids"]');
  await visible('.dashboard-nav-item[aria-current=page] .ds-menu63');
  A.notEqual(await runJS('getComputedStyle(document.querySelector(".ds-menu63")).filter'),'none');
  await start('kids3');await click('.home-completed-workout');await visible('.student-profile-primary-tabs');
  await resize(1366,768);await start('kids3');await visible('.today-kids-inline-row');await visible('.last52');
  for(const [w,h] of [[1366,768],[1000,680],[1536,860]]){
    await resize(w,h);
    await visible('main[data-desk] .dashboard-nav .ds-menu63');
    await wait('document.querySelector(".ds-menu63")?.naturalWidth>0');
    const result=await inspect(()=>{
      const q=s=>document.querySelector(s);
      const ds=q('.ds-menu63'),button=ds.parentElement,prev=button.previousElementSibling;
      const box=ds.getBoundingClientRect(),first=prev.getBoundingClientRect(),mid=button.getBoundingClientRect();
      return [document.querySelectorAll('.dashboard-sidebar .ds-menu63').length,
        document.querySelectorAll('.kids-summary63,.sidebar-kids-special,.dashboard-sidebar img[src="/logo-ctds.png"]').length,
        prev.ariaLabel,button.ariaLabel,button.nextElementSibling.ariaLabel,ds.getAttribute('src'),
        box.top>first.bottom && box.bottom<=mid.bottom && box.width>=30 && box.height>=20,
        getComputedStyle(ds).filter,getComputedStyle(button).backgroundColor];
    });
    A.deepEqual(result,[1,0,'Performance','Aulas Kids','Alunos','/ds-menu63.svg',true,'none','rgba(0, 0, 0, 0)']);
    if(w===1366)await shot('Desktop1366');
  }
  await click('.dashboard-nav-item[aria-label="Aulas Kids"]');
  await visible('main[data-desk=kids] .dashboard-nav-item[aria-current=page] .ds-menu63');
  A.notEqual(await runJS('getComputedStyle(document.querySelector(".ds-menu63")).filter'),'none');
  await click('.dashboard-nav-item[aria-label="Hoje"]');
  await visible('.today-kids-inline-row');
  A.deepEqual(await runJS('window.errors'),[]);
  console.log('PASS P63 · Home, marca DS, WhatsApp, histórico, correção, turmas e chamada. 320 a 1536 px. Menu do computador e do celular.');
 }finally{await shutdown()}
}
module.exports=run;
if(require.main===module)run().catch(e=>{console.error(e.stack?.slice(0,1800)||String(e));process.exitCode=1});
