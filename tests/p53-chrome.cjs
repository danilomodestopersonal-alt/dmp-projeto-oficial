'use strict';
// Private CDP pipe as in P46. Intercept every page request, serving only the
// static build, local images and the in-memory fixture. No TCP server or API.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process'),A=require('node:assert/strict');
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const fixture=require('./p50-fixture.cjs');
const root=path.resolve(__dirname,'..'),out=path.resolve(process.argv[2]||fs.mkdtempSync(path.join(os.tmpdir(),'dmp-p53-layout-')));
const logPath=path.join(out,'browser.log'),url='http://fixture.local/app';
async function run(){
 const timeoutMs=480000;
 const executable=[process.env.DMP_CHROME_PATH,...['PROGRAMFILES','PROGRAMFILES(X86)','LOCALAPPDATA'].map(k=>process.env[k]&&path.join(process.env[k],'Google','Chrome','Application','chrome.exe')),'/usr/bin/google-chrome','/usr/bin/chromium'].find(x=>x&&fs.existsSync(x));
 A.ok(executable,'Chrome não encontrado.');
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'dmp-p53-chrome-'));
 const args=['--hide-scrollbars','--headless','--no-first-run','--no-default-browser-check','--enable-logging=stderr','--remote-debugging-pipe','--user-data-dir='+profile,...(process.platform==='linux'?['--no-sandbox','--disable-dev-shm-usage']:[]),'about:blank'];
 fs.mkdirSync(path.dirname(logPath),{recursive:true});fs.writeFileSync(logPath,JSON.stringify({revision:'P53',executable,args,startedAt:new Date().toISOString(),file:url})+'\n');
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
   await commands('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:dpr,mobile:true});
   await runJS('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))');
  };
  const start=async mode=>{
    if(lastInit)await commands('Page.removeScriptToEvaluateOnNewDocument',{identifier:lastInit});
    const source='('+fixture.toString()+')('+JSON.stringify(mode)+');('+require('./p51-fixture.cjs').toString()+')('+JSON.stringify(mode)+');';
    const enhanced=source+'('+require('./p52-fixture.cjs').toString()+')('+JSON.stringify(mode)+');';
    lastInit=(await commands('Page.addScriptToEvaluateOnNewDocument',{source:enhanced})).identifier;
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
  const inspect=(fn,arg)=>runJS('('+fn.toString()+')('+JSON.stringify(arg)+')');
  const key=async name=>{
    const code={Enter:13,Escape:27,Space:32}[name];
    for(const type of ['rawKeyDown','keyUp'])await commands('Input.dispatchKeyEvent',{type,key:name==='Space'?' ':name,code:name,windowsVirtualKeyCode:code});
    await delay(135);
  };
  try{

   const enter=async(s,value)=>{await visible(s);await inspect(([sel,val])=>{const el=document.querySelector(sel);Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el),'value').set.call(el,val);el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}));},[s,value]);await delay(130)};
   const hit=async(s,label)=>{
     if(s===".dashboard-nav-item"&&await runJS('document.querySelector('+JSON.stringify(s+'[aria-label="'+label+'"]')+')?.hidden'))await click(".m53-more");const ok=await inspect(([sel,t])=>{const el=Array.from(document.querySelectorAll(sel)).find(x=>x.ariaLabel===t||x.innerText.trim().includes(t));el?.click();return !!el},[s,label]);
     A.ok(ok,phase+" "+label);await delay(170);
   };
   const shot=async name=>{const pic=await commands("Page.captureScreenshot",{format:"png",captureBeyondViewport:false});fs.writeFileSync(path.join(out,name+".png"),Buffer.from(pic.data,'base64'))};

 await commands("Emulation.setUserAgentOverride",{userAgent:"Mozilla/5.0 (Linux; Android 15; SM-S938B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36"});
 await resize(390,844);await start('normal'); const sizes=[320,360,390,412,430];
 const audit=async name=>{
  phase=name;await delay(185);
  for(const w of sizes){
   await resize(w,844);
   const r=await inspect(()=>{
    const d=document.documentElement;
    const main=document.querySelector('main');
    const visible=[...main.querySelectorAll('*')].filter(e=>e instanceof HTMLElement&&e.offsetWidth&&e.offsetHeight&&!e.closest('[aria-hidden=true], details:not([open])>*:not(summary),option,svg,.mini-month,.sheet52 thead,[class*="FinanceiroPage_reportTable__"] thead'));
    const label=e=>e.localName+'.'+String(e.className).replace(/__\w{5}/g,'').slice(0,46)+' '+e.textContent.slice(0,17)+' '+e.clientWidth+'/'+e.scrollWidth;
    const beyond=visible.filter(e=>e.getBoundingClientRect().right>d.clientWidth+1||e.getBoundingClientRect().left< -1).map(label);
    const clip=visible.filter(e=>e.clientWidth>0&&e.scrollWidth>e.clientWidth+3&&e.tagName!=='INPUT'&&e.tagName!=='SELECT'&&e.tagName!=='TEXTAREA'&&!e.className.includes('srOnly')).map(label);
    const scroller=document.querySelector('.m53-childbody');
    const footer=scroller?.nextElementSibling;
    const safeFooter=!!scroller && scroller.clientHeight>0 && scroller.getBoundingClientRect().bottom<=footer.getBoundingClientRect().top+1 && footer.getBoundingClientRect().bottom<=innerHeight+1;
    const count=sel=>main.querySelectorAll(sel).length;
    const columns=sel=>{const el=main.querySelector(sel);return el?getComputedStyle(el).gridTemplateColumns.split(' ').length:0};
    const currency=visible.filter(e=>e.clientWidth>0&&/R\$\s*\d/.test(e.innerText)&&e.childElementCount===0&&e.scrollWidth>e.clientWidth+2).map(label);
    return {safeFooter,view:main.dataset.m53,width:d.clientWidth,over:d.scrollWidth-d.clientWidth,height:d.scrollHeight,beyond:[...new Set(beyond)].slice(0,9),clip:[...new Set(clip)].slice(0,10),currency,errors:window.errors,
     sports:count('.desk-sports article'),nav:count('.dashboard-nav button:not([hidden])'),indicators:columns('.today-summary-card .highlight-lines'),days:count('.m53-week>.m53-days>button'),events:count('.m53-event'),summary:columns('.meters52'),reports:columns('.report-metric-grid'),notebook:count('.student-profile-primary-tabs button')};
   });
   measurements.push({name,w,...r});
   if(r.over||r.clip.length||r.beyond.length||r.errors.length||r.currency.length)console.log(name,w,r.over,[...r.clip,...r.beyond,...r.currency].join(';'),r.errors);
   if(w===390||w===320){await runJS('window.scrollTo(0,0)');await shot(name+'-'+w)}
  }
  fs.writeFileSync(path.join(out,'mobile.json'),JSON.stringify(measurements,null,1))
 };
 await audit("Home");
 for (const key of ["programmed","attended","absent","remaining","sessions","assessments","kids","cycling","strength"]){
  await click('[data-home-metric="'+key+'"]');
  await visible('.m53-details .home-exact-detail');
  A.ok(await runJS("document.querySelector('.m53-details').previousElementSibling.contains(document.querySelector('[data-home-metric=\""+key+"\"]'))"),key);
  await click('.m53-details .panel-head button');
  A.equal(await runJS("!!document.querySelector('.m53-details')"),false);
 }
 await click('[aria-controls="desk-compose"]');await visible('#desk-compose input');await audit("Todoist");
 await click('[aria-controls="desk-compose"]');A.ok(await runJS("document.querySelector('#desk-compose').hidden"));
 for(let [label,id] of [['Alunos','Students'],['Financeiro','Fin'],['Performance','Perf'],['Agenda','Agenda'],['Aulas Kids','Kids'],['Avaliações','Assess'],['Treinos','Training'],['Relatórios','Reports']]){
  await hit('.dashboard-nav-item',label);await audit(id);
  if(id==='Students'){await enter('.student-toolbar input','Ana Costa');await visible('.student-card-open');await enter('.student-toolbar input','')}
  if(id==='Agenda'){
   const select='select[aria-label="Visualização da agenda"]';
   await click('button[aria-label="Próximo período"]');await click('button[aria-label="Período anterior"]');
   for(let mode of ['day','month','year','list','week']){await enter(select,mode);await audit("Agenda-"+mode)}
   await click('.m53-google summary');await audit("Google");await click('.m53-google summary');
   await click('[aria-controls="agenda-mobile-new"]');await visible('#agenda-mobile-new');await click('[aria-controls="agenda-mobile-new"]');
   await click('.m53-event');await audit("Lesson");A.match(await body(),/Alunos do horário/);A.match(await body(),/Salvar alunos/);
  }
  if(id==='Assess'||id==='Training'){
   await click('.meters52 button');await visible('.meters52 button[aria-pressed="true"]');await click('.meters52 button[aria-pressed="true"]');
   await enter('.sheet52 input','Ana Costa');A.equal(await runJS("document.querySelectorAll('.sheet52 tbody tr').length"),1);await enter('.sheet52 input','')
  }
  for(const [index,sel] of Object.entries({Kids:'[class*="KidsPage_tabs"]',Perf:'[class*="PerformancePage_tabs"]',Fin:'[class*="FinanceiroPage_tabs"]'})){
   if(id!==index)continue;
   const len=await runJS('document.querySelectorAll('+JSON.stringify(sel+' button')+').length');
   A.equal(len,({Kids:7,Perf:5,Fin:8})[id]);
   for(let i=1;i<len;i++){
    await click(sel+' button',i);await audit(id+i);
    if(id==='Kids'&&i===2){await click('.m53-group summary');await visible('.m53-group details[open]');await click('.m53-group summary')}
    if(id==='Kids'&&i===3){await click('[class*="KidsPage_kidsRoster__"] button');await visible('[class*="KidsPage_formGrid"]');await audit('Child');
     A.ok(await runJS("(()=>{const p=document.querySelector('.m53-childbody');p.scrollTop=p.scrollHeight;return p.scrollTop>0&&p.scrollHeight-p.scrollTop-p.clientHeight<=1})()"));
     await hit('[class*="KidsPage_modalActions"] button','Cancelar')}
   }
  }
 }
 await hit('.dashboard-nav-item','Hoje');await click('.calendar-slot-student-name');await audit('Student')
 for(let i=1;i<7;i++){await click('.student-profile-primary-tabs button',i);await audit('Student'+i)}

 A.equal(measurements.length,210);
 for (const r of measurements) {
   const msg=r.name+' '+r.w;
   A.equal(r.width,r.w,msg);A.equal(r.over,0,msg);
   for(const k of ['clip','beyond','errors','currency'])A.deepEqual(r[k],[],msg+' '+k);
   if(!r.name.startsWith('Student')||r.name==='Students')A.equal(r.nav,6,msg);
   if(r.name==='Child')A.ok(r.safeFooter,msg+' footer');
   if(r.name==='Home')A.equal(r.indicators,2,msg);
   if(r.name==='Agenda'||r.name==='Agenda-week'){A.equal(r.days,7,msg);A.ok(r.events>=7,msg)}
   if(r.name==='Student')A.equal(r.notebook,7,msg);
   if(r.name==='Assess'||r.name==='Training')A.equal(r.summary,2,msg);
   if(r.name==='Reports')A.equal(r.reports,2,msg);
   if(r.name==='Perf')A.equal(r.sports,4,msg);
 }
 console.log('PASS P53: 42 states x 5 phone widths, interactive checks, no horizontal overflow, currency and navigation');
  }catch(err){console.error('P53 state: '+phase);throw err}
 }finally{await shutdown()}
}
run().catch(e=>{console.error(e.stack);process.exitCode=1})
