'use strict';
// Private CDP pipe as in P46. Intercept every page request, serving only the
// static build, local images and the in-memory fixture. No TCP server or API.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process'),A=require('node:assert/strict');
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const fixture=require('./p50-fixture.cjs');
const root=path.join(__dirname,'..'),out=path.resolve(process.argv[2]||fs.mkdtempSync(path.join(os.tmpdir(),'dmp-p52-layout-')));
const logPath=path.join(out,'browser.log'),url='http://fixture.local/app';
async function run(){
 const timeoutMs=300000;
 const executable=[process.env.DMP_CHROME_PATH,...['PROGRAMFILES','PROGRAMFILES(X86)','LOCALAPPDATA'].map(k=>process.env[k]&&path.join(process.env[k],'Google','Chrome','Application','chrome.exe')),'/usr/bin/google-chrome','/usr/bin/chromium'].find(x=>x&&fs.existsSync(x));
 A.ok(executable,'Chrome não encontrado.');
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'dmp-p52-chrome-'));
 const args=['--headless','--no-first-run','--no-default-browser-check','--enable-logging=stderr','--remote-debugging-pipe','--user-data-dir='+profile,...(process.platform==='linux'?['--no-sandbox','--disable-dev-shm-usage']:[]),'about:blank'];
 fs.mkdirSync(path.dirname(logPath),{recursive:true});fs.writeFileSync(logPath,JSON.stringify({revision:'P52',executable,args,startedAt:new Date().toISOString(),file:url})+'\n');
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
  const widths=[[1280,720],[1366,768],[1920,1080],[1890,900],[1024,576,1.25],[1093,614,1.25],[1536,864,1.25],[1512,720,1.25],[1000,675]];
  const inspect=(fn,arg)=>runJS('('+fn.toString()+')('+JSON.stringify(arg)+')');
  const key=async name=>{
    const code={Enter:13,Escape:27,Space:32}[name];
    for(const type of ['rawKeyDown','keyUp'])await commands('Input.dispatchKeyEvent',{type,key:name==='Space'?' ':name,code:name,windowsVirtualKeyCode:code});
    await delay(135);
  };
  try{

   const enter=async(s,value)=>{await visible(s);await inspect(([sel,val])=>{const el=document.querySelector(sel);Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el),'value').set.call(el,val);el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}));},[s,value]);await delay(130)};
   const hit=async(s,label)=>{
     const ok=await inspect(([sel,t])=>{const el=Array.from(document.querySelectorAll(sel)).find(x=>x.innerText.trim().includes(t));el?.click();return !!el},[s,label]);
     A.ok(ok,phase+" "+label);await delay(170);
   };
   const measure=async name=>{
     const info=await runJS('({w:innerWidth,h:innerHeight,over:document.documentElement.scrollWidth-document.documentElement.clientWidth,errors:window.errors,overflow:[...document.querySelectorAll(".sheet52,.cal52,.event52,.roster52,.meters52,.agenda-rail-day,.calendar-slot-student,.km52,.panel52,.kid52,.week52 .person52")].filter(e=>e.clientWidth>0&&e.scrollWidth-e.clientWidth>2).map(e=>e.className)})');
     measurements.push({name,...info});A.equal(info.over,0,name+" "+info.w);A.deepEqual(info.errors,[],name);A.deepEqual(info.overflow,[],name+" "+info.w);
   };
   const all=async(name)=>{phase=name;for(const args of widths){await resize(...args);await measure(name)}await resize(1890,900)};
   const shot=async name=>{const pic=await commands("Page.captureScreenshot",{format:"png",captureBeyondViewport:false});fs.writeFileSync(path.join(out,name+".png"),Buffer.from(pic.data,'base64'))};
   await resize(1890,900);await start('normal');await visible('.last52');
   A.doesNotMatch(await body(),/Corrigir ausência de outra data/);
   A.equal(await runJS('document.querySelectorAll(".agendaTitle52").length'),1);
   await all('Home');await shot('Home');
   phase='Clima';
   for(const dim of widths){
     await resize(...dim);
     const info=await runJS(`(()=>{
       const q=s=>document.querySelector(s);
       const a=q(".header-weather-main span"), b=q(".header-weather-meta span"),c=q(".header-weather-meta span:last-child");
       a.textContent="Parcialmente nublado com chuva";b.textContent="Chuva 100%";c.textContent="💨 123 km/h";
       const box=q(".header-weather").getBoundingClientRect(),x=a.getBoundingClientRect(),y=b.getBoundingClientRect();
       return {over:[a,b,c,q(".header-weather-main b")].filter(e=>{const z=e.getBoundingClientRect();return z.left<box.left-1||z.right>box.right+1||z.top<box.top-1||z.bottom>box.bottom+1||e.scrollWidth>e.clientWidth+2}).map(e=>e.textContent),overlap:x.bottom-y.top};
     })()`);
     A.deepEqual(info.over,[],"clima "+dim);A.ok(info.overlap<=1,JSON.stringify({dim,info}));
   }
   console.log('PASS Home, teclado, clima longo, chuva 100% e vento de tres digitos');
   await resize(1890,900);await menu('Performance');await visible('.month52');await all('Performance');await shot('Performance');
   A.match(await body(),/Treinos no ano/i);
   const month=await runJS('document.querySelector(".month52").innerText');
   await click('[aria-label="Mês anterior"]');A.notEqual(month,await runJS('document.querySelector(".month52").innerText'));
   await click('[aria-label="Mês anterior"]');A.match(await runJS('document.querySelector(".month52").innerText'),/^0 treinos/);
   await menu('Avaliações');await visible('.panel52');await all('Avaliacoes');await shot('Avaliacoes');
   for(const k of ['OK','SOON','EXPIRED','NONE','MONTH']){
    const b='.meters52 [data-kind='+k+']';await click(b);
    const result=await inspect(sel=>[document.querySelector(sel).getAttribute("aria-pressed"),+document.querySelector(sel+" strong").textContent,document.querySelectorAll(".panel52 tbody .n52").length],b);
    A.equal(result[0],'true');A.equal(result[1],result[2],k);await click(b);
   }
   await enter('.panel52 input[type=search]','Ana Costa');await hit('.panel52 .actions52 button','Histórico');await visible('.student-profile-page');
   const back=async()=>{await hit('button','Voltar');await visible('.panel52')};
   await back();A.equal(await runJS('document.querySelector(".panel52 input[type=search]").value'),'Ana Costa');
   await menu('Treinos');await visible('.meters52 [data-kind=ALERT]');await all('Treinos');await shot('Treinos');
   await click('.meters52 [data-kind=ALERT]');A.equal(await runJS('document.querySelectorAll(".panel52 tbody .n52").length'),2);
   A.match(await body(),/14 dias/);A.doesNotMatch(await body(),/13 dias/);
   await menu('Relatórios');await visible('.reports52');await all('Relatorios');await shot('Relatorios');
   const before=await runJS('document.querySelector(".meters52").innerText');
   await hit('.reports52 button','Com faltas');await enter('.reports52 input[type=search]','Ana Costa');await enter('.reports52 select[aria-label="Ordenar ranking"]','absences');
   A.equal(before,await runJS('document.querySelector(".meters52").innerText'));
   await click('.reports52 .n52');await visible('.student-profile-page');await back();
   A.equal(await runJS('document.querySelector(".reports52 input[type=search]").value'),'Ana Costa');
   await enter('.reports52 select[aria-label="Intervalo de comparação"]','pair');A.equal(await runJS('document.querySelector(".reports52 select").value'),'pair');
   console.log('PASS Performance, Avaliações, Treinos, Relatórios, filtros, retorno ao contexto e meses');
   await menu('Agenda');await visible('.week52');await all('Agenda');await shot('Semana');
   A.equal(await runJS('document.querySelectorAll(".day52:not(.corner52)").length'),6);
   A.equal(await runJS('document.querySelectorAll(".event52[data-next=true]").length'),1);
   A.ok(await runJS('Math.abs(document.querySelectorAll(".event52")[0].getBoundingClientRect().top-document.querySelector(".hour52").getBoundingClientRect().top-2)<1'));
   await hit('.cal52 button','Grade');A.equal(await runJS('document.querySelectorAll(".hour52").length'),48);
   await click('.cal52 button[aria-label="Tela cheia"]');await visible('.cal52 button[aria-label="Sair da tela cheia"]');await key("Escape");
   await hit('.cal52 button','Mais');await visible('#agenda-maintenance-options');
   A.match(await runJS('document.querySelector("#agenda-maintenance-options").innerText'),/Corrigir ausência de outra data/i);
   await hit('.cal52 button','Mais');
   await hit('.cal52 button','Grade');
   await click('.event52[data-kind=Personal] .area52');await visible('.roster52[open]');await shot('Participantes');
   const people=()=>runJS('document.querySelector(".roster52 h3").textContent');
   A.match(await people(),/\(2\)/);
   await hit('.roster52 button','Retirar');A.match(await people(),/\(1\)/);
   await enter('.roster52 input','Paulo Alves');await hit('.roster52 button','Adicionar');A.match(await people(),/\(2\)/);
   await hit('.roster52 button','Cancelar');await click('.event52[data-kind=Personal] .area52');A.doesNotMatch(await runJS('document.querySelector(".roster52").innerText.split("Adicionar aluno")[0]'),/Paulo Alves/);
   await key('Escape');
   const vacancy='.slot52 button[aria-label="Encaixe 2026-12-14 05:30"]';
   await runJS('document.querySelector('+JSON.stringify(vacancy)+').focus()');await key('Space');
   await visible('.modal input[type=date]');
   A.deepEqual(await runJS('[...document.querySelectorAll(".modal input:is([type=date],[type=time])")].map(e=>e.value)'),['2026-12-14','05:30','06:30']);
   await hit('.modal button','Fechar');
   await click('.event52 .person52');await visible('.student-profile-page');await hit('button','Voltar');await visible('.week52');
   console.log('PASS Agenda, Mais, contextos, painel, descarte, teclado e encaixe');
   await click('.sidebar-kids-special');await visible('[data-kids52] .kid52');
   const kids=async i=>click('[data-kids52]>nav button',i);
   for(let i=0;i<7;i++){
     await kids(i);await all("Kids-"+i);await shot("Kids-"+i);
     if(i===0){A.ok(await runJS('!!document.querySelector("[data-kids52] [data-home-kids-card]")'))}
     if(i===1){await hit('.kid52 button','Ver anteriores');await hit('.kid52 tbody button','Abrir');await visible('[data-kids52] [class*=lessonModal]');await shot('Aula');await click('#kids-tab-PLANEJAMENTO');await visible('#kids-panel-PLANEJAMENTO');await shot('Planejamento');await click('#kids-tab-REGISTROS');await visible('#kids-panel-REGISTROS');await shot('Registros');await click('[data-kids52] [class*=lessonModal] [class*=modalHead]>button');await wait('!document.querySelector("[data-kids52] [class*=modalBackdrop]")')}
     if(i===2){for(const label of ['1 vaga','Lotada','1 acima do limite'])A.ok((await body()).includes(label),label)}
     if(i===3){await enter('.kid52 input[type=search]','Amanda');await click('.kid52 tbody .n52');await visible('.kprofile52');await shot('Ficha');A.match(await body(),/Frequência/);await hit('.kid52 button','Editar cadastro');await visible('[data-kids52] [class*=modalBackdrop]');await shot('Cadastro');await click('[data-kids52] [class*=modalHead]>button');await wait('!document.querySelector("[data-kids52] [class*=modalBackdrop]")')}
     if(i===4){A.match(await body(),/Exportar imagem/);for(const s of ['Agendadas','Histórico','Antecipados','Outros professores','Pendentes']){await hit('.kid52 button',s);await measure('Kids '+s);await shot('Reposicoes-'+s.replace(/[^a-z]/gi,''))}}
     if(i===5)A.equal(await runJS('document.querySelectorAll(".kevent52").length'),2);
     if(i===6){await visible('iframe[title*="Kids"]');A.doesNotMatch(await runJS('document.querySelector("iframe[title*=Kids]").srcdoc'),/Objetivos e conteúdos/i)}
   }
   console.log('PASS Kids: sete abas, turma, chamada, ficha, reposições, ocupação e prévia.');
   for(const label of ['Dados','Configurações']){await menu(label);await measure(label);A.equal(await runJS('document.querySelectorAll(".panel52,.kid52,.week52").length'),0)}
   await menu('Hoje');await visible('.last52');
   for(const [w,h] of [[320,680],[390,844],[768,1024],[999,675],[1000,675]]){
    await resize(w,h);await delay(180);
    A.equal(await runJS('!!document.querySelector(".last52")'),true);A.equal(await runJS('!!document.querySelector("main[data-m53]")'),w<1000);await measure('limite');
   }
   A.deepEqual(await runJS('window.attempts.filter(([p,m])=>m!=="GET"&&/google|attendance|invoices|payments/.test(p))'),[]);
   capture=true;
   console.log("PASS P52 Chrome",measurements.length,"verificações de tela. Dados sintéticos.");
  }finally{fs.writeFileSync(path.join(out,"desktop52.json"),JSON.stringify({browser:version.product,phase,pass:!!capture,measurements},null,2))}
 }finally{await shutdown()}
}
run().catch(e=>{console.error(e.stack?.slice(0,1800)||String(e));process.exitCode=1});
