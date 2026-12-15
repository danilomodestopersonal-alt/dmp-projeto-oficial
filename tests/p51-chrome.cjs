'use strict';
// Private CDP pipe as in P46. Intercept every page request, serving only the
// static build, local images and the in-memory fixture. No TCP server or API.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process'),A=require('node:assert/strict');
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const fixture=require('./p50-fixture.cjs');
const root=path.join(__dirname,'..'),out=path.resolve(process.argv[2]||fs.mkdtempSync(path.join(os.tmpdir(),'dmp-p51-layout-')));
const logPath=path.join(out,'browser.log'),url='http://fixture.local/app';
async function run(){
 const timeoutMs=300000;
 const executable=[process.env.DMP_CHROME_PATH,...['PROGRAMFILES','PROGRAMFILES(X86)','LOCALAPPDATA'].map(k=>process.env[k]&&path.join(process.env[k],'Google','Chrome','Application','chrome.exe')),'/usr/bin/google-chrome','/usr/bin/chromium'].find(x=>x&&fs.existsSync(x));
 A.ok(executable,'Chrome não encontrado.');
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'dmp-p51-chrome-'));
 const args=['--headless','--no-first-run','--no-default-browser-check','--enable-logging=stderr','--remote-debugging-pipe','--user-data-dir='+profile,...(process.platform==='linux'?['--no-sandbox','--disable-dev-shm-usage']:[]),'about:blank'];
 fs.mkdirSync(path.dirname(logPath),{recursive:true});fs.writeFileSync(logPath,JSON.stringify({revision:'R2',executable,args,startedAt:new Date().toISOString(),file:url})+'\n');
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
  if(!exited&&!launchError)try{await send('Browser.close',{},undefined,2500)}catch(e){log('Fechamento: '+e.message+'\n')}
  const until=Date.now()+2500;while(!exited&&!launchError&&Date.now()<until)await delay(50);
  if(!exited&&!launchError&&child.pid){
   if(process.platform==='win32'){
    const k=cp.spawn(path.join(process.env.SystemRoot||'C:\\Windows','System32','taskkill.exe'),['/PID',String(child.pid),'/T','/F'],{stdio:'ignore',windowsHide:true});
    await new Promise(resolve=>{const t=setTimeout(()=>{k.kill();resolve()},5000);const done=()=>{clearTimeout(t);resolve()};k.once('error',done);k.once('exit',done)});
   }else child.kill('SIGTERM');
   const stop=Date.now()+2000;while(!exited&&Date.now()<stop)await delay(50);
   if(!exited){child.kill('SIGKILL');await delay(200)}
  }
  rejectPending(Error('Captura encerrada'));for(const pipe of child.stdio)pipe?.destroy?.();child.unref();
  if(exited||launchError){try{fs.rmSync(profile,{recursive:true,force:true,maxRetries:4,retryDelay:200})}catch{log('Perfil temporario preservado: '+profile+'\n')}}
  else throw Error('Chrome temporario nao confirmou encerramento; perfil preservado: '+profile);
 }
 let capture;
 async function respond({requestId,request},session){
  const u=new URL(request.url);
  const pathname=decodeURIComponent(u.pathname);
  const file=pathname==='/app'?'.next/server/app/app.html':pathname.startsWith('/_next/static/')?
     '.next/'+pathname.slice(7):/^\/[\w./-]+\.(png|jpg|webp|svg|ico)$/.test(pathname)?'public'+pathname:'';
  if(u.origin!=='http://fixture.local'||!file||file.includes('..')||file.includes('\\')||!fs.existsSync(path.join(root,file)))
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
   const result=await commands('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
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
   await commands('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:dpr,mobile:false});
   await runJS('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))');
  };
  const start=async mode=>{
    if(lastInit)await commands('Page.removeScriptToEvaluateOnNewDocument',{identifier:lastInit});
    const source='('+fixture.toString()+')('+JSON.stringify(mode)+');('+require('./p51-fixture.cjs').toString()+')('+JSON.stringify(mode)+');';
    lastInit=(await commands('Page.addScriptToEvaluateOnNewDocument',{source})).identifier;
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
  const measurements=[];
  const widths=[[1280,720],[1366,768],[1920,1080],[1890,900],[1024,576,1.25],[1093,614,1.25],[1536,864,1.25],[1512,720,1.25],[1000,675]];
  const inspect=(fn,arg)=>runJS('('+fn.toString()+')('+JSON.stringify(arg)+')');
  const key=async name=>{
    const code={Enter:13,Escape:27,Space:32}[name];
    for(const type of ['rawKeyDown','keyUp'])await commands('Input.dispatchKeyEvent',{type,key:name==='Space'?' ':name,code:name,windowsVirtualKeyCode:code});
    await delay(135);
  };
  try{
   phase='home';
   await resize(1890,900);await start('normal');
   await visible('.today-tools .spotify-controls');await visible('.header-weather-main b');await visible('.lines54');
   await wait('document.querySelector(".dashboard-sidebar-logo").naturalWidth>0');
   for(const [width,height,dpr=1] of widths){
    await resize(width,height,dpr);await delay(140);
    const result=await inspect(()=>{
     const q=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],box=e=>e.getBoundingClientRect(),rect=s=>box(q(s)),errors=[];
     const check=(b,reason)=>{if(!b)errors.push(reason)};
     const inside=(a,b)=>a.left>=b.left-1&&a.top>=b.top-1&&a.right<=b.right+1&&a.bottom<=b.bottom+1;
     const top=rect('.dashboard-topbar'),weather=rect('.header-weather'),clock=rect('.header-clock'),music=rect('.spotify-shortcut'),rail=rect('.home-right-rail');
     check(document.documentElement.scrollWidth<=innerWidth+1,'overflow');
     check(top.height<=76&&top.right<=rail.left+1,'top');
     check(weather.height===clock.height&&Math.abs(weather.top-clock.top)<1&&music.height===clock.height,'height');
     check(all('.today-tools>a[aria-label]').length===3,'shortcuts');
     check(all('.header-weather-main b,.header-weather-main span,.header-weather-meta span,.header-weather-icon').every(e=>inside(box(e),weather)),'weather');
     check(all('.today-tools>*').every(e=>inside(box(e),top)),'tools');
     check(all('.spotify-controls button').length===3&&all('.spotify-controls button').every(e=>{
      const r=box(e);return inside(r,music)&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===e;
     }),'playback');
     check(q('.spotify-shortcut a[href^="https://open.spotify.com/"]')&&!q('.home-right-rail .spotify-shortcut'),'spotify');
     check(rect('.home-right-rail .mini-month').y<=15&&q('.rail-resize-handle')&&q('.agenda-rail-encaixe'),'calendar');
     const logo=rect('.dashboard-sidebar-logo'),card=rect('.dashboard-logo-card');
     check(q('.dashboard-sidebar-logo').src.endsWith('dmp-symbol.svg')&&Math.abs((logo.left+logo.right)-(card.left+card.right))<3&&Math.abs((logo.top+logo.bottom)-(card.top+card.bottom))<3&&logo.height/card.height>.80&&logo.height/card.height<.90,'symbol');
     const tasks=rect('.desk-tasks'),left=rect('.todoist-widget-head'),right=rect('.todoist-panel-head');
     check(Math.abs(left.top-right.top)<2&&left.right<right.left&&left.width/tasks.width>.30&&left.width/tasks.width<.43,'tasks');
     check(rect('[data-home-metric=workouts]').height<=84&&!q('.performance-today-card')&&rect('[data-home-metric=workouts]').bottom<=tasks.top,'training');
     check(all('.home-card-title-toggle').every(el=>getComputedStyle(el).whiteSpace==='nowrap'&&el.scrollWidth<=el.clientWidth+1),'titles');
     check(all('[data-home-metric]').length===11&&all('[data-home-metric]').every(el=>el.scrollWidth<=el.clientWidth+1&&el.getAttribute('aria-expanded')==='false'),'metrics');
     return {width:innerWidth,bar:top.height,agenda:rect('.agenda-rail-scroll').height,workout:rect('[data-home-metric=workouts]').height,errors:[...errors,...window.errors]};
    });
    measurements.push({...result,height,dpr});
    A.deepEqual(result.errors,[],'Width '+width+' '+JSON.stringify(result));
   }
   phase='rail';
   await resize(1890,900);await delay(160);
   const point=await inspect(()=>{
    const r=document.querySelector('.rail-resize-handle').getBoundingClientRect();
    const x=r.x+r.width/2,y=r.y+r.height/2;
    return {x,y,hit:document.elementFromPoint(x,y)?.classList.contains('rail-resize-handle')};
   });
   A.ok(point.hit,'Rail handle is clipped');
   for(const size of [430,330]){
    const x=1890-size,y=point.y;
    await commands('Input.dispatchMouseEvent',{type:'mousePressed',x:point.x,y,button:'left',buttons:1,clickCount:1});
    await commands('Input.dispatchMouseEvent',{type:'mouseMoved',x,y,button:'left',buttons:1});
    await commands('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',buttons:0,clickCount:1});
    await delay(140);
    A.equal(await runJS('Math.round(document.querySelector(".home-right-rail").getBoundingClientRect().width)'),size);
    point.x=await runJS('document.querySelector(".rail-resize-handle").getBoundingClientRect().left+3');
   }
   await click('.header-weather');await visible('.weather-page');
   await click('.dashboard-logo-card a');await visible('.today-kids-inline-row');
   await click('.today-kids-inline-row');await visible('[aria-label="Seções da aula"]');
   A.deepEqual(await runJS('window.errors'),[]);
   await key('Escape');await click('.dashboard-logo-card a');await visible('.header-weather-main b');
   phase='keyboard';
   await resize(1366,768);
   const active='[data-home-metric][aria-expanded=true]',panel='#desk-home-details';
   for(const [idx,name] of ['programmed','attended','absent','remaining','sessions','assessments','kids','cycling','strength','pilates'].entries()){
    const sel='[data-home-metric="'+name+'"]';
    const startY=await inspect(s=>{const e=document.querySelector(s);e.scrollIntoView({block:'center'});e.focus({preventScroll:true});return scrollY},sel);
    if(idx%3===0)await click(sel);else await key(idx%3===1?'Enter':'Space');
    await visible(panel);
    const r=await inspect(id=>{
      const p=document.querySelector('#desk-home-details'),e=document.querySelector('[data-home-metric="'+id+'"]'),box=e.closest('section').getBoundingClientRect();
      return {offset:p.getBoundingClientRect().top-box.bottom,parent:e.getAttribute('aria-controls')===p.id,panels:document.querySelectorAll('.home-exact-detail').length,opened:document.querySelectorAll('[data-home-metric][aria-expanded=true]').length,y:scrollY};
    },name);
    A.ok(r.offset>=0&&r.offset<=15&&r.parent&&r.panels===1&&r.opened===1,name+' '+JSON.stringify(r));
    if(idx<4)A.ok(Math.abs(r.y-startY)<2,'scroll jump: '+name);
    if(idx===4){
     const closed=await inspect(()=>{
      const e=document.querySelector('.home-exact-detail');e.scrollTop=e.scrollHeight;
      return {head:e.querySelector('.panel-head button').getBoundingClientRect().top-e.getBoundingClientRect().top,scroll:e.scrollTop};
     });
     A.ok(closed.head>=0&&closed.head<45&&closed.scroll>0,JSON.stringify(closed));
     await click(panel+' .panel-head button');
    }else if(idx%3===2)await key('Escape');
    else if(idx%3===1)await click(sel);
    else continue;
    A.equal(await runJS('document.querySelector("#desk-home-details")===null&&document.activeElement.dataset.homeMetric==="'+name+'"'),true,name+' focus');
   }
   await key('Escape');
   await click('.today-summary-card .home-card-title-toggle');await visible('.desk-details .today-summary-detail');
   await click('.month-closing-today-card .home-card-title-toggle');await visible('.desk-details .month-closing-detail');
   A.equal(await runJS('!!document.querySelector(".today-summary-detail")'),false);await key('Escape');
   await click('.todoist-widget-add');await visible('#desk-compose input');
   await click('[aria-controls="desk-compose"]');
   phase='controls';
   for(const i of [0,1,2,1])await click('.spotify-controls button',i);
   A.deepEqual(await runJS('window.playerActions'),['previous','play','next','pause']);
   await click('[data-home-metric=workouts]');await click('.workouts54 button');await wait('document.body.innerText.includes("Pedalada matinal") && !document.querySelector(".today-heading")');
   await click('.dashboard-logo-card a');await visible('.today-heading');
   phase='summary';await menu('Performance');await visible('.desk-sports');
   const cards=()=>runJS('Array.from(document.querySelectorAll(".desk-sports article"),e=>e.innerText.replace(/\\s+/g," ").trim())');
   const december=await cards();
   A.equal(december.length,4);A.match(december[0],/Ciclismo 2 treinos 70 km/);A.match(december[1],/Musculação 1 treino 1h 00min/);
   A.match(december[2],/Spinning 1 treino 0h 43min/);A.match(december[3],/Tênis 1 treino 1h 15min/);
   await visible('button[aria-label^="Spinning em "][aria-label$="Velocity"] svg');
   await visible('button[aria-label^="Ciclismo em "]');
   const change='[class*="PerformancePage_calendarHead"] button';
   await click(change,0);A.match((await cards())[2],/Spinning 1 treino 0h 36min/);await click(change,1);A.deepEqual(await cards(),december);
   await click('button[aria-label^="Spinning em "][aria-label$="Velocity"]');A.match(await body(),/Velocity/);
   await start('mixed');await menu('Performance');await visible('.desk-sports');
   A.match((await cards())[2],/Spinning 2 treinos 1h 15min/);await visible('.desk-unresolved button');
   A.equal(await runJS('document.querySelectorAll("button[aria-label^=\\"Spinning em \\"]").length'),2);
   phase='states';await resize(1000,675);
   for(const mode of ['long','empty','denied','pending']){
    await start(mode);await visible('.header-weather');
    if(mode==='long'){await click('[aria-controls="desk-compose"]');await visible('#desk-compose');A.equal(await runJS('document.querySelectorAll(".lines54>span").length'),2);}
    if(mode==='empty'){await visible('.spotify-connect');A.match(await body(),/Nenhum treino/);}
    if(mode==='denied')A.match(await body(),/Permita a localização/);
    if(mode==='pending')A.match(await body(),/Carregando clima/);
    A.equal(await runJS('document.documentElement.scrollWidth<=innerWidth+1&&document.querySelector(".header-weather").scrollHeight<=48&&window.errors.length===0'),true,mode);
   }
   phase='mobile';
   for(const [w,h]of [[999,675],[768,1024],[390,844],[320,680],[1000,675]]){
    await resize(w,h);await delay(200);
    A.equal(await runJS('!!document.querySelector(".today-tools .spotify-shortcut")'),w>=1000);
    A.equal(await runJS('!!document.querySelector(".desk-tasks")'),w>=1000);
    A.equal(await runJS('document.querySelector(".dashboard-sidebar-logo").src.endsWith("dmp-symbol.svg")'),w>=1000);
   }
   capture=true;
   console.log('PASS P51 Chrome: 9 desktop sizes including 125%, metrics, Esc and focus, player, weather, tasks, activity detail, indoor calendar, previous month, 999/1000 and mobile.');
  }finally{fs.writeFileSync(path.join(out,'desktop.json'),JSON.stringify({browser:version.product,phase,pass:!!capture,measurements},null,2))}
 }finally{await shutdown()}
}
run().catch(e=>{console.error(e.stack?.slice(0,1800)||String(e));process.exitCode=1});
