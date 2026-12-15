'use strict';
// Private CDP pipe as in P46. Intercept every page request, serving only the
// static build, local images and the in-memory fixture. No TCP server or API.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process'),A=require('node:assert/strict');
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const fixture=require('./p50-fixture.cjs');
const root=path.join(__dirname,'..'),out=path.resolve(process.argv[2]||fs.mkdtempSync(path.join(os.tmpdir(),'dmp-p54-layout-')));
const logPath=path.join(out,'browser.log'),url='http://fixture.local/app';
async function run(){
 const timeoutMs=300000;
 const executable=[process.env.DMP_CHROME_PATH,...['PROGRAMFILES','PROGRAMFILES(X86)','LOCALAPPDATA'].map(k=>process.env[k]&&path.join(process.env[k],'Google','Chrome','Application','chrome.exe')),'/usr/bin/google-chrome','/usr/bin/chromium'].find(x=>x&&fs.existsSync(x));
 A.ok(executable,'Chrome não encontrado.');
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'dmp-p54-chrome-'));
 const args=['--headless','--no-first-run','--no-default-browser-check','--enable-logging=stderr','--remote-debugging-pipe','--user-data-dir='+profile,...(process.platform==='linux'?['--no-sandbox','--disable-dev-shm-usage']:[]),'about:blank'];
 fs.mkdirSync(path.dirname(logPath),{recursive:true});fs.writeFileSync(logPath,JSON.stringify({revision:'P54',executable,args,startedAt:new Date().toISOString(),file:url})+'\n');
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
   await commands('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:dpr,mobile:false});
   await runJS('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))');
  };
  const start=async mode=>{
    if(lastInit)await commands('Page.removeScriptToEvaluateOnNewDocument',{identifier:lastInit});
    const source='('+fixture.toString()+')('+JSON.stringify(mode)+');('+require('./p51-fixture.cjs').toString()+')('+JSON.stringify(mode)+');';
    const enhanced=source+'('+require('./p52-fixture.cjs').toString()+')('+JSON.stringify(mode)+');';
    lastInit=(await commands('Page.addScriptToEvaluateOnNewDocument',{source:enhanced+'('+require('./p54-fixture.cjs').toString()+')('+JSON.stringify(mode)+');'})).identifier;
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

   const shot=async name=>{const pic=await commands("Page.captureScreenshot",{format:"png",captureBeyondViewport:false});fs.writeFileSync(path.join(out,name+".png"),Buffer.from(pic.data,'base64'))};

   const readTable=()=>runJS(`[...document.querySelectorAll(".pending54 tbody tr")].map(tr=>[...tr.cells].map((td,i)=>i?td.innerText.trim():td.innerText.trim().split("\\n").pop()))`);
   const card='[data-home-metric=workouts]';
   const pdf=async(name,rows,period)=>{
     const prior=(await send("Target.getTargets")).targetInfos.map(t=>t.targetId);
     await click('.printBar54 button');await wait('window.target54?.printed54===true');
     const page=(await send("Target.getTargets")).targetInfos.find(t=>t.type==="page"&&!prior.includes(t.targetId));
     A.ok(page);
     const handle=await send('Target.attachToTarget',{targetId:page.targetId,flatten:true});
     A.deepEqual(await runJS(`[...window.target54.document.querySelectorAll('.sheetPrint54 tbody tr')].map(tr=>[...tr.cells].map(td=>td.textContent.trim()))`),rows);
     const {data}=await send('Page.printToPDF',{printBackground:true,displayHeaderFooter:false,preferCSSPageSize:true},handle.sessionId);
     await runJS('if(!window.target54.closed)window.target54.dispatchEvent(new Event("afterprint"))');
     await wait('!document.querySelector(".printBar54 button").disabled');
     const bytes=Buffer.from(data,"base64");fs.writeFileSync(path.join(out,name+'.pdf'),bytes);
     const doc=await require('pdf-lib').PDFDocument.load(bytes);
     const parser=new (require("pdf-parse").PDFParse)({data:new Uint8Array(bytes)});
     try{
       const pages=(await parser.getText()).pages,flat=s=>s.normalize('NFKC').replace(/\s/g,'').toLowerCase();
       A.equal(doc.getPageCount(),pages.length);
       for(const [idx,p] of pages.entries()){
         const {width,height}=doc.getPage(idx).getSize();A.ok(Math.abs(width-595)<2&&Math.abs(height-842)<2);
         const txt=flat(p.text);
         A.ok(txt.includes("alunogeradascompresençafaltascomconsumoarepor"),p.text.slice(0,250));
         A.doesNotMatch(txt,/imprimirlista|outrosprofessores|editarcadastro|exportarimagem|configurações/);
         A.ok(rows.some(r=>txt.includes(flat(r.join("")))),"Página sem registros");
       }
       const text=flat(pages.map(p=>p.text).join(''));
       A.ok(text.includes("reposiçõespendentes")&&text.includes("15/12/2026")&&text.includes(flat(period)),text.slice(0,180));
       for(const r of rows)A.equal(text.split(flat(r.join(""))).length,2,r.join(" "));
       if(rows.length>70)A.ok(pages.length>=2);
       measurements.push({name,rows:rows.length,pages:pages.length});
       console.log("PASS A4",name,rows.length,"linhas",pages.length,"páginas");
     }finally{await parser.destroy()}
   };
   await resize(1536,864);await start('3');await visible('.last52');await delay(150);
   await shot('Home');await resize(1000,700);await delay(180);await shot('Home1000');
   await resize(390,844);await delay(300);await shot('Celular');
   A.ok(await runJS('!!document.querySelector("main[data-m53] .performance-today-card")&&!document.querySelector("[data-home-metric=workouts],[data-lesson54]")'));
   await resize(1536,864);await delay(240);
   {
    phase="Resumo e aulas";
    for(const size of widths){
      await resize(...size);await delay(100);
      const info=await inspect(()=>{
       const q=s=>document.querySelector(s),box=e=>e.getBoundingClientRect();
       const a=q(".agenda-rail-day"),r=[...a.children].map(box).sort((a,b)=>a.x-b.x);
       const m=[...document.querySelectorAll(".today-summary-card [data-home-metric]")];
       const fits=e=>e.scrollWidth<=e.clientWidth+1&&e.scrollHeight<=e.clientHeight+1;
       return {row:r.length===3&&r.every(b=>Math.abs(b.y+b.height/2-r[1].y-r[1].height/2)<2)&&r[0].right<=r[1].left&&r[1].right<=r[2].left&&fits(a),
        date:a.querySelector("strong").textContent, cards:m.map(e=>Math.round(box(e).top)),overflow:[...m,...q(".lines54").children].filter(e=>!fits(e)).map(e=>[e.innerText,e.clientWidth,e.scrollWidth,e.clientHeight,e.scrollHeight]),
        next:q('[data-lesson54=next]')?.textContent.includes("Próxima aula"),progress:!!q(".today-summary-card i b")&&!!q(".today-kids-inline")};
      });
      console.log(size[0],JSON.stringify(info));
      A.ok(info.row&&info.date==="Ter., 15 dez."&&info.progress&&info.next&&info.cards.length===5&&new Set(info.cards).size===1);
      A.deepEqual(info.overflow,[],String(size));await measure('Resumo e lateral');
    }
    await resize(1536,864);
    const lessons=await inspect(()=>[...document.querySelectorAll('.central-row[data-lesson54]')].map(e=>[e.dataset.lesson54,getComputedStyle(e).backgroundColor,getComputedStyle(e).borderTopColor,getComputedStyle(e).opacity,e.innerText]));
    A.deepEqual(lessons.slice(0,3).map(x=>x[0]),['ended','next','future']);
    A.equal(lessons[0][1],"rgb(237, 242, 237)");A.equal(lessons[0][3],"1");
    A.equal(lessons[1][2],"rgb(167, 198, 91)");A.equal(lessons[1][1],"rgb(255, 255, 255)");A.equal(lessons[2][1],lessons[1][1]);
    for(const l of lessons)A.doesNotMatch(l[4],/Agendado|Horário passou/);
    for(const label of ["Registro pendente","Ausente","Presença","Ausência","Histórico","Registrar","Avaliação","Última presença"])A.ok(lessons[0][4].includes(label),label);
    A.equal(await runJS('document.querySelectorAll("[data-lesson54=ended] .calendar-whatsapp-button").length'),2);
    for(const key of ['programmed','attended','absent','remaining','workouts']){
      const sel='[data-home-metric='+key+']';
      await click(sel);await visible('.desk-details[data-period=day]');
      A.ok(await runJS('document.querySelector(".desk-details").previousElementSibling.matches(".today-summary-card")'));
      if(key==="workouts"){await shot("Treinos");A.match(await body(),/Spinning/)}
      await click(sel);await wait('!document.querySelector(".desk-details")');
    }
   }
   await menu('Agenda');await visible('.week52');await delay(230);await shot('Semana');
   {
    phase="Agenda";
    await hit('.cal52 button','Grade');
    for(const [w,h] of [[1000,675],[1536,864]]){
     await resize(w,h);await delay(140);
     const grid=await inspect(()=>{
      const root=document.querySelector('.week52'),q=s=>root.querySelector(s),box=e=>e.getBoundingClientRect();
      const cells=[...root.querySelectorAll('.day52')],bg=e=>getComputedStyle(e).backgroundColor;
      const y=cells.map(e=>box(e).y);root.scrollTop=root.scrollHeight;root.scrollLeft=root.scrollWidth;
      return {frozen:root.scrollTop>100&&cells.every((e,i)=>Math.abs(box(e).y-y[i])<1),
        aligned:cells.slice(1).every(e=>{const col=[...e.parentElement.querySelectorAll('.slot52')][0];return Math.abs(box(e).x-box(col).x)<1&&Math.abs(box(e).width-box(col).width)<1}),
        colors:cells.map(bg),counts:cells.slice(1).every(e=>/eventos/.test(e.innerText)),today:q('.day52[data-today=true]').innerText};
     });
     A.ok(grid.frozen&&grid.aligned&&grid.counts&&grid.today.includes("Hoje"),JSON.stringify(grid));
     A.equal(grid.colors.filter(c=>c==="rgb(23, 72, 59)").length,6);A.equal(grid.colors.filter(c=>c==="rgb(185, 215, 107)").length,1);
     measurements.push({name:'Semana',w,...grid});
    }
    await resize(1536,864);
   }
   phase="Kids";
   await click('.sidebar-kids-special');await visible('[data-kids52] .kid52');await click('[data-kids52]>nav button',4);
   await visible('.kid52 table');await delay(250);
   await shot('Kids');await resize(1000,700);await delay(180);await shot('Kids1000');await resize(1536,864);
   {
    const rows=await readTable();A.equal(rows.length,104);A.equal(new Set(rows.map(r=>r[0])).size,104);
    A.equal(rows.reduce((n,r)=>n+Number(r[4]),0),182);
    const data=await inspect(()=>{
     const box=document.querySelector('.pending54'),th=box.querySelector('th'),y=th.getBoundingClientRect().top;
     box.scrollTop=box.scrollHeight;
     return {scroll:box.scrollTop,delta:th.getBoundingClientRect().top-y,columns:[...box.querySelectorAll('th,tbody tr:first-child td')].map(e=>[getComputedStyle(e).textAlign,getComputedStyle(e).borderLeftWidth])};
    });
    A.ok(data.scroll>500&&Math.abs(data.delta)<1,JSON.stringify(data));
    data.columns.forEach(([a,b],i)=>{A.equal(a,i%5?'center':'left');if(i%5)A.equal(b,'1px')});
    await pdf('Lista',rows,'01/07/2026 a 31/12/2026');
    await enter('.kid52 input[type=search]','Silva');
    const search=await readTable();A.equal(search.length,84);A.deepEqual(search,rows.filter(r=>r[0].includes('Silva')));
    await hit('.kid52 button','2 ou mais');
    const subset=await readTable();A.deepEqual(subset,search.filter(r=>Number(r[4])>=2));
    await runJS('document.querySelector(".pending54").scrollTop=800');
    await pdf('Filtrada',subset,'2 ou mais');
    await hit('.kid52 button','Este mês');const month=await readTable();A.equal(month.length,24);
    await pdf('Mes',month,'dezembro de 2026');
    await enter('.kid52 input[type=search]','Sem correspondência');
    A.equal((await readTable()).length,0);A.ok(await runJS('document.querySelector(".printBar54 button").disabled'));
    await enter('.kid52 input[type=search]','Silva');
    await click('.pending54 .n52');await wait('!!document.querySelector("[role=dialog]")||document.body.innerText.includes("Origem do saldo")');
    console.log("PASS Kids, filtros e detalhe");
    phase="Volume de treinos";
    const heights=[];
    for(const n of [0,1,2,3,5]){
      await start(String(n));await visible('.lines54');
      await wait('document.querySelector("[data-home-metric=workouts] b").innerText==="'+n+'"');
      const info=await inspect(()=>{const el=document.querySelector('[data-home-metric=workouts]');return {text:el.innerText,height:el.getBoundingClientRect().height,summary:el.closest('section').getBoundingClientRect().height}});
      heights.push(info.height+'|'+info.summary);
      A.match(info.text,n===0?/Nenhum treino/:/Speed · 50 km/);
      if(n>=2)A.match(info.text,/Musculação · 45 min/);
      if(n>2)A.ok(info.text.includes("+"+(n-2)+(n===3?" treino":" treinos")));
      await click(card);await visible('.workouts54');A.equal(await runJS('document.querySelectorAll(".workouts54>button:not(.secondary)").length'),n);
      const text=await runJS('document.querySelector(".workouts54").innerText');
      if(n>=3)A.match(text,/Spinning[\s\S]*Velocity[\s\S]*36 min/);
      if(n===5){
       const past=await runJS('document.querySelector(".central-row[data-lesson54=ended]").innerText');
       A.doesNotMatch(past,/Registro pendente/);A.match(past,/Ausente/);
       A.ok(await runJS('!!document.querySelector(".central-row[data-lesson54=ended] .home-completed-workout")'));
       A.match(text,/MTB[\s\S]*21,5 km/);A.match(text,/Pilates/)}
      A.doesNotMatch(text,/undefined|NaN/);
      A.deepEqual(await runJS('window.errors'),[]);measurements.push({name:"Meus treinos",n,...info});
    }
    A.equal(new Set(heights).size,1);console.log("PASS Volume",heights);
   }
   capture=true;
  }finally{fs.writeFileSync(path.join(out,"desktop54.json"),JSON.stringify({browser:version.product,phase,pass:!!capture,measurements},null,2))}
 }finally{await shutdown()}
}
run().catch(e=>{console.error(e.stack?.slice(0,1800)||String(e));process.exitCode=1});
