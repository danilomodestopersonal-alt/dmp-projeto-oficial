'use strict';
// Private CDP pipe as in P46. Intercept every page request, serving only the
// static build, local images and the in-memory fixture. No TCP server or API.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process'),A=require('node:assert/strict');
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const fixture=require('./p50-fixture.cjs');
const root=path.join(__dirname,'..'),out=path.resolve(process.argv[2]||fs.mkdtempSync(path.join(os.tmpdir(),'dmp-p50-layout-')));
const logPath=path.join(out,'browser.log'),url='http://fixture.local/app';
async function run(){
 const timeoutMs=300000;
 const executable=[process.env.DMP_CHROME_PATH,...['PROGRAMFILES','PROGRAMFILES(X86)','LOCALAPPDATA'].map(k=>process.env[k]&&path.join(process.env[k],'Google','Chrome','Application','chrome.exe')),'/usr/bin/google-chrome','/usr/bin/chromium'].find(x=>x&&fs.existsSync(x));
 A.ok(executable,'Chrome não encontrado.');
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'dmp-p50-chrome-'));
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
    const source='('+fixture.toString()+')('+JSON.stringify(mode)+');';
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
  const visible=async selector=>wait('document.querySelector('+JSON.stringify(selector)+')?.offsetWidth>0');
  const body=()=>runJS('document.body.innerText');
  const menu=async label=>click('.dashboard-nav-item[aria-label="'+label+'"]');
  const measurements=[];
  const widths=[[1280,720],[1366,768],[1920,1080],[1890,900],[1024,576,1.25],[1093,614,1.25],[1536,864,1.25],[1512,720,1.25],[1000,675]];
  async function measure(page){
   phase=page;
   for(const [width,height,zoom] of widths){
    await resize(width,height,zoom);
    const m=await runJS('('+function inspect(){
      const rect=el=>el.getBoundingClientRect(),sidebar=document.querySelector('.dashboard-sidebar');
      const slots=[...document.querySelectorAll('.calendar-multi-row:has(.calendar-slot-student)')];
      const people=[...document.querySelectorAll('.compact-student-card')];
      const bad=[];
      for(const el of document.querySelectorAll('.calendar-slot-student,.compact-student-card,.desk-ledger,.student-profile-primary-tabs,.desk-sports,.desk-sync,.desk-grid-labels,.desk-shortcuts,.student-file-row,.workout-slot-actions,.today-summary-card,[data-home-kids-card] li,.today-heading')){
       const r=rect(el);
       if(r.width&&(r.right>innerWidth+2||r.left<60||el.scrollWidth>el.clientWidth+3))bad.push([el.className,r.left,r.right,el.scrollWidth,el.clientWidth]);
      }
      return {w:innerWidth,overflow:document.documentElement.scrollWidth-innerWidth,rail:sidebar.offsetWidth,errors:window.errors,slots:slots.length,third:slots[2]?rect(slots[2]).bottom:null,rows:people.filter(e=>rect(e).bottom<=innerHeight&&rect(e).top>=0).length,bad};
    }+')()');
    measurements.push({page,width,height,zoom:zoom||1,...m});
    A.equal(width,m.w);A.ok(m.rail>=64&&m.rail<=82);A.deepEqual(m.errors,[]);
    A.ok(m.overflow<=1,page+' '+width+' overflow '+m.overflow);
    A.deepEqual(m.bad,[],page+' '+width+': '+JSON.stringify(m.bad));
    if(page==='home'&&width===1890){A.ok(m.slots>=3&&m.third>0&&m.third<=900);console.log('PASS Home 1890x900: terceiro horário até '+m.third+'px');}
    if(page==='students'&&width===1920)A.ok(m.rows>=8,'Alunos visíveis '+m.rows);
   }
   await resize(1890,900);
   console.log('PASS '+page+' em '+widths.length+' áreas úteis');
  }
  try{
   await resize(1890,900);await start('normal');await visible('.calendar-slot-student');
   await wait('document.querySelectorAll("[data-home-kids-card] li").length===5');
   await measure('home');
   A.equal(await runJS('document.querySelectorAll(".calendar-slot-student").length'),6);
   A.equal(await runJS('document.querySelectorAll(".today-summary-card [role=button]").length>=4'),true);
   A.ok(await runJS('document.querySelector(".home-right-rail .mini-month")!==null'));
   await runJS('document.querySelector(".dashboard-nav-item").focus()');
   A.equal(await runJS('getComputedStyle(document.querySelector(".dashboard-nav-item>span")).opacity'),'1');
   await click('[aria-controls="desk-compose"]');
   await runJS('(()=>{const el=document.querySelector("#desk-compose input");Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(el,"Rascunho de teste");el.dispatchEvent(new Event("input",{bubbles:true}))})()');
   await click('[aria-controls="desk-compose"]');await click('[aria-controls="desk-compose"]');
   A.equal(await runJS('document.querySelector("#desk-compose input").value'),'Rascunho de teste');
   await menu('Financeiro');await visible('[data-finance-tab="summary"] .desk-income');
   const financeTabs='nav[class*="FinanceiroPage_tabs"] button';
   for(const [index,name]of ['summary','mercado-pago','personal','ds','expenses','extras','closing','reports'].entries()){
    if(index)await click(financeTabs,index);
    await visible('[data-finance-tab="'+name+'"]');
    if(index===1){
      await visible('.desk-sync');
      await wait('document.querySelector(".desk-sync").innerText.includes("1 para revisar")');
      for(let i=0;i<4;i++){await click('.desk-shortcuts button',i);A.equal(await runJS('document.querySelectorAll(".desk-shortcuts button")[ '+i+'].getAttribute("aria-pressed")'),'true');}
      await click('.desk-sync button');
      A.equal(await runJS('document.querySelectorAll("[class*=MercadoPagoTestPage_toolbar] button").length'),5);
    }
    if(index===2){A.match(await body(),/Parcial/i);A.match(await body(),/Cancelar cobrança/);}
    if(index===4){A.match(await body(),/Confirmar pagamento/);A.match(await body(),/Editar/);}
    if(index===5)A.equal((await body()).match(/Café da manhã/g)?.length,2);
    await measure('finance/'+name);
   }
   await menu('Performance');await visible('.desk-sports');await measure('performance');
   A.match(await body(),/157,9 km no total/);A.match(await body(),/6h 20min no total/);A.match(await body(),/6h 00min no total/);
   await click('[class*="PerformancePage_calendarHead"] button',1);A.match(await body(),/Janeiro de 2027 · 0 atividades/);
   await click('[class*="PerformancePage_calendarHead"] button',0);A.match(await body(),/21 atividades/);
   for(const index of [1,2,3,4,0]){await click('nav[class*=PerformancePage_tabs] button',index);A.equal(await runJS('!!document.querySelector(".desk-sports")'),index===0);}
   await menu('Alunos');await visible('.desk-columns');await runJS('scrollTo(0,0)');await measure('students');
   await click('.student-filters button',1);A.equal(await runJS('document.querySelectorAll(".student-card-open").length'),2);
   await click('.student-filters button',0);
   await runJS('document.querySelectorAll(".student-card-open")[1].click()');await visible('.student-profile-command');
   for(const [i,key] of ['summary','timeline','workouts','history','assessments','finance','files'].entries()){
    if(i)await click('.student-profile-primary-tabs button',i);
    if(!i){
      await click('.student-profile-command-contact summary');A.equal(await runJS('document.querySelectorAll(".student-profile-command-contact details button").length'),4);await click('.student-profile-command-contact summary');
      A.match(await body(),/Vencido/i);A.match(await body(),/Desde: 15\/10\/2024/);
    }
    if(i===2){await click('.workout-slot-actions details summary');A.match(await body(),/Arquivar/);A.match(await body(),/Limpar treino/);}
    if(i===5){await click('.student-finance-month summary');await visible('.student-payment-history .text-button');}
    if(i===6)await visible('.student-file-row');
    await measure('student/'+key);
   }
   await click('.topbar button');await visible('.student-filters');
   for(const [width,height] of [[999,675],[768,1024],[390,844],[320,680],[1000,675]]){
    await resize(width,height);await delay(150);
    A.equal(await runJS('!!document.querySelector("[data-desk]")'),width>=1000);
    A.equal(await runJS('!!document.querySelector(".desk-columns")'),width>=1000);
   }
   await resize(1366,768);
   for(const mode of ['empty','wait','error','old','unknown','negative','absence','tennis']){
    console.log('Simulando '+mode);await start(mode);
    if(mode==='absence'){await wait('document.body.innerText.includes("Ausente")');await click('.calendar-slot-student-name');await visible('.student-profile-command');A.match(await body(),/Ausente/);continue;}
    if(mode==='empty'){await visible('.agenda-rail-encaixe');await click('.agenda-rail-encaixe');A.match(await body(),/encaixe/i);await start('empty');}
    if(['error','wait','empty','tennis'].includes(mode)){
      await menu('Performance');await delay(300);const text=await body();
      if(mode==='error'){A.match(text,/Não foi possível carregar/);A.doesNotMatch(text,/0 treinos|0 atividades/);}
      if(mode==='wait')A.match(text,/Carregando Performance/);
      if(mode==='empty')A.match(text,/Sem registro no mês/);
      if(mode==='tennis'){A.match(text,/2h 15min no total/);A.match(text,/23 atividades/);continue;}
    }
    // Block only the in-memory balance response. The income table can
    // mount before the two async balances have a value.
    if(mode==='negative'){
      await runJS('('+function holdMock(){
        const mock=window.fetch;
        const pending=new Promise(resolve=>{window.releaseBalance=()=>resolve(true)});
        window.fetch=async(input,opts)=>{
          if(new URL(input.url||input,location.href).pathname==='/api/mercado-pago'){
            window.balanceRequested=true;
            await pending;
          }
          return mock(input,opts);
        };
      }+')()');
    }
    await menu('Financeiro');await visible('.desk-income');
    if(mode==='negative'){
      const read=()=>runJS('Array.from(document.querySelectorAll("[data-tone]"),e=>[e.dataset.tone,e.querySelector("strong").innerText])');
      await wait('window.balanceRequested && document.querySelectorAll("[data-tone] strong").length===3');
      const initial=await read();
      A.deepEqual(initial.map(x=>x[0]),['out','neutral','neutral']);
      A.match(initial[2][1],/Aguardando saldo MP/);
      await runJS('window.releaseBalance()');
      await wait('document.querySelectorAll("[data-tone] strong").length===3 && [...document.querySelectorAll("[data-tone] strong")].every(e=>e.textContent.includes("R$"))');
      const final=await read();
      A.equal(await runJS('document.querySelectorAll("[data-tone=out]").length'),2);
      A.deepEqual(final.map(x=>x[0]),['out','in','out']);
      A.deepEqual(final.map(x=>x[1].replace(/\s/g,'')),['-R$19.740,00','R$5.800,00','-R$13.940,00']);
      A.deepEqual(await runJS('window.errors'),[]);
      console.log('PASS saldos sinteticos: estado pendente, resposta, 3 valores e 2 negativos.');
      continue;
    }
    await click(financeTabs,1);await visible('.desk-sync');await delay(250);
    const panel=await runJS('document.querySelector(".desk-sync").innerText');
    A.match(panel,({old:/Dados anteriores/,unknown:/Aguardando/,wait:/Buscando/,error:/Falha/,empty:/Nenhuma pendência/})[mode]);
    if(mode!=='empty')A.doesNotMatch(panel,/Nenhuma pendência|Sem pendências/i);
   }
   A.equal(measurements.length,18*widths.length);capture=true;
   console.log('PASS P50 Chrome '+measurements.length+' medições, transições, filtros, estados e navegação. Dados sintéticos.');
  }finally{fs.writeFileSync(path.join(out,'desktop.json'),JSON.stringify({browser:version.product,phase,pass:!!capture,measurements},null,2))}
 }finally{await shutdown()}
}
run().catch(e=>{console.error(e.message.slice(0,680),e.stack.split('\n').filter(x=>x.includes('p50-chrome.cjs')).join('\n'));process.exitCode=1});
