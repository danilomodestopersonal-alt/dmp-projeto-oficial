'use strict';
// Private CDP pipe as in P46. Intercept every page request, serving only the
// static build, local images and the in-memory fixture. No TCP server or API.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process'),A=require('node:assert/strict');
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const fixture=require('./p50-fixture.cjs');
const root=path.join(__dirname,'..'),out=path.resolve(process.argv[2]||fs.mkdtempSync(path.join(os.tmpdir(),'dmp-p55-layout-')));
const logPath=path.join(out,'browser.log'),url='http://fixture.local/app';
async function run(){
 const timeoutMs=300000;
 const executable=[process.env.DMP_CHROME_PATH,...['PROGRAMFILES','PROGRAMFILES(X86)','LOCALAPPDATA'].map(k=>process.env[k]&&path.join(process.env[k],'Google','Chrome','Application','chrome.exe')),'/usr/bin/google-chrome','/usr/bin/chromium'].find(x=>x&&fs.existsSync(x));
 A.ok(executable,'Chrome não encontrado.');
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'dmp-p55-chrome-'));
 const args=['--headless','--no-first-run','--no-default-browser-check','--enable-logging=stderr','--remote-debugging-pipe','--user-data-dir='+profile,...(process.platform==='linux'?['--no-sandbox','--disable-dev-shm-usage']:[]),'about:blank'];
 fs.mkdirSync(path.dirname(logPath),{recursive:true});fs.writeFileSync(logPath,JSON.stringify({revision:'P55',executable,args,startedAt:new Date().toISOString(),file:url})+'\n');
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
   await commands('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:dpr,mobile:width<1000});
   await runJS('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))');
  };
  const start=async mode=>{
    if(lastInit)await commands('Page.removeScriptToEvaluateOnNewDocument',{identifier:lastInit});
    const source='('+fixture.toString()+')('+JSON.stringify(mode)+');('+require('./p51-fixture.cjs').toString()+')('+JSON.stringify(mode)+');';
    const enhanced=source+'('+require('./p52-fixture.cjs').toString()+')('+JSON.stringify(mode)+');';
    lastInit=(await commands('Page.addScriptToEvaluateOnNewDocument',{source:enhanced+'('+require('./p55-fixture.cjs').toString()+')('+JSON.stringify(mode)+');'})).identifier;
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
   const waitUi=async()=>{await runJS('document.fonts.ready.then(()=>true)');await delay(190)};
   const cases=[[1000,768],[1093,720],[1280,720],[1366,840],[1536,864],[1920,1080],[320,730],[360,780],[390,844],[430,932],[768,900]];
   for(const [w,h] of cases){
     const phone=w<1000;
     phase='Home '+w;await resize(w,h);await start('test'+w);await waitUi();
     await shot('Home-'+w);await measure('Home');
     if(!phone){
       const home=await inspect(()=>{
         const rows=[...document.querySelectorAll('.calendar-slot-student')],out=[];
         for(const row of rows){
           const status=row.querySelector(':scope>.home-completed-workout,:scope>.status-chip.absent');
           if(!status)continue;
           const last=row.querySelector('.last52'),assessment=row.querySelector('.home-assessment-badge');
           const r=status.getBoundingClientRect(),s=getComputedStyle(status);
           out.push({status:status.textContent,x:r.x,w:r.width,h:r.height,round:s.borderRadius,align:[s.justifyContent,s.alignItems,s.textAlign],
             assessment:assessment.getBoundingClientRect().x,last:last.getBoundingClientRect().x,
             size:[last,status,assessment].map(e=>[e.clientWidth,e.scrollWidth,e.clientHeight,e.scrollHeight]),overflow:[last,status,assessment].some(e=>{
               // The absent button has a larger invisible hit area. Measure the actual text.
               const range=document.createRange();range.selectNodeContents(e);
               const t=range.getBoundingClientRect(),box=e.getBoundingClientRect();
               return t.left<box.left-1||t.right>box.right+1||t.top<box.top-1||t.bottom>box.bottom+1;
             }),
             bg:s.backgroundColor,fg:s.color});
         }
         return {rows:out,actions:rows.filter(e=>e.querySelector('.calendar-student-actions')).map(e=>e.innerText),next:!!document.querySelector('[data-lesson54=next]')};
       });
       measurements.push({name:phase,home});
       A.equal(home.rows.length,4,phase);
       for(const key of ['x','w','h','round','assessment','last'])A.equal(new Set(home.rows.map(r=>r[key])).size,1,phase+' '+key);
       for(const row of home.rows){A.equal(row.overflow,false,phase+JSON.stringify(row.size));A.deepEqual(row.align,['center','center','center']);}
       A.equal(new Set(home.rows.map(r=>r.bg)).size,2);
       A.equal(home.rows.filter(r=>r.status.includes('Ausente')).length,2);
       A.equal(home.rows.filter(r=>r.status.includes('finalizado')).length,2);
       A.ok(home.next); A.ok(home.actions.length>=2);
       for(const label of ['Registrar','Histórico','Presença','Ausência'])A.ok(home.actions.some(t=>t.toLowerCase().includes(label.toLowerCase())),label+' '+JSON.stringify(home.actions));
     }
     phase='Performance '+w;await menu('Performance');await visible('[class*=activityCalendar]');await waitUi();await shot('Perf-'+w);
     await measure('Performance');
     const perf=await inspect(()=>{
       const q=s=>document.querySelector(s),style=s=>getComputedStyle(q(s)),all=s=>Array.from(document.querySelectorAll(s));
       const calendar=q('[class*=activityCalendar]');
       const symbols=all('.desk-sports .spin55,[class*=calendarDayActivities] .spin55').map(svg=>({
         card:!!svg.closest('.desk-sports'),today:!!svg.closest('[class*=calendarToday]'),line:getComputedStyle(svg.querySelector('path')).stroke,
         size:svg.getBoundingClientRect().width,shape:svg.innerHTML
       }));
       return {bg:getComputedStyle(calendar).backgroundColor,today:style('[class*=calendarToday]').backgroundColor,
        edge:style('[class*=calendarToday]').borderTopColor,ink:style('[class*=calendarToday] [class*=calendarDayNumber]').color,
        day:style('[class*=calendarDay__]:not([class*=calendarDayActive])').backgroundColor,active:style('[class*=calendarDayActive]:not([class*=calendarToday])').backgroundColor,
        month:q('[class*=calendarHead] strong').textContent,year:q('[class*=calendarHead] span').textContent,
        total:q('.month52')?.textContent,accent:q('.month52')&&style('.month52').color,icons:symbols,
        cards:all('.desk-sports article').map(e=>[getComputedStyle(e).backgroundColor,e.innerText]),
        dayCount:all('[class*=calendarDay__]').length,spin:all('button[aria-label^="Spinning em "]').length,
        separate:!!q('.desk-sports article:nth-child(1) [class*=dmpActivityEmoji]')};
     });
     measurements.push({name:phase,perf});A.equal(perf.dayCount,31);A.equal(perf.spin,2);A.equal(perf.month,'Dezembro');A.equal(String(perf.year),'2026');
     A.equal(perf.cards.length,4);A.ok(perf.separate);A.match(perf.cards[2][1],/Spinning\s+2 treinos/);
     A.equal(perf.icons.length,3);A.equal(new Set(perf.icons.map(i=>i.shape)).size,1);
     for(const i of perf.icons){
       A.ok(i.size>=11,phase+' tamanho '+i.size);
       A.equal(i.line,!phone&&(i.today||i.card)?'rgb(23, 72, 59)':'rgb(255, 255, 255)',phase);
     }
     if(!phone){
       A.equal(perf.bg,'rgb(18, 60, 50)');A.equal(perf.active,'rgb(40, 87, 71)');A.equal(perf.day,'rgb(32, 71, 62)');
       A.equal(perf.today,'rgb(216, 237, 170)');A.equal(perf.edge,'rgb(184, 218, 99)');A.equal(perf.ink,'rgb(23, 72, 59)');
       A.equal(perf.total,'6 treinos no mês');A.equal(perf.accent,'rgb(208, 239, 128)');
       for(const [color] of perf.cards)A.equal(color,'rgb(255, 255, 255)');
     }
     if([390,1366].includes(w)){
       await click('[class*=calendarWeekRow]:has([class*=calendarToday])');await visible('[class*=calendarWeekSummaryHead]');
       const summary=await runJS('document.querySelector("[class*=calendarWeekSummary__]").innerText');
       A.match(summary,/3\s+atividades/);A.match(summary,/Spinning/);
       await shot('Resumo-'+w);await click('button[aria-label="Fechar resumo da semana"]');
       await click('[class*=calendarHead] button',1);A.match(await body(),/Janeiro/);
       await click('[class*=calendarHead] button',0);A.match(await body(),/Dezembro/);
       A.equal(await runJS('document.querySelectorAll("[class*=calendarDayActivities] .spin55").length'),2);
     }
     phase='Agenda '+w;await menu('Agenda');await visible(phone?'.m53-week':'.week52');await waitUi();
     await shot('Agenda-'+w);await measure('Agenda');
     if(!phone){A.equal(await runJS('document.querySelectorAll(".week55").length'),0);console.log('PASS '+phase);continue}
     const grid=await inspect(()=>{
       const area=document.querySelector('.week55 .m53-week'),head=area.firstElementChild;
       const cols=[...head.querySelectorAll('button')],button=[...area.querySelectorAll('.m53-event')];
       const names=[...area.querySelectorAll('.name55')].map(e=>{
         const s=getComputedStyle(e);return {text:e.textContent,name:e.title,font:parseFloat(s.fontSize),fits:e.scrollWidth<=e.clientWidth+1&&e.clientHeight<=parseFloat(s.lineHeight)+1};
       });
       const left=area.getBoundingClientRect().left,offset=head.firstElementChild.getBoundingClientRect().width;
       return {days:cols.length,first:cols[0].textContent,last:cols[6].textContent,step:cols[1].getBoundingClientRect().width,
         today:head.querySelector('[aria-current]').getBoundingClientRect().left-left-offset,
         scroll:area.scrollLeft,total:area.scrollWidth,viewport:area.clientWidth,bar:document.querySelector('.pan55').offsetWidth,
         names,counts:button.map(e=>e.querySelectorAll('.name55').length),absent:area.querySelectorAll('.m53-event em').length,
         labels:button.map(e=>e.ariaLabel),kinds:[...new Set(button.map(e=>e.dataset.kind))]};
     });
     measurements.push({name:phase,grid});A.equal(grid.days,7);A.match(grid.first,/Seg14/);A.match(grid.last,/Dom20/);
     A.ok(Math.abs(grid.today-3)<2&&grid.step>=127&&grid.bar>150&&grid.scroll>0&&grid.total>grid.viewport);
     for(const count of [1,2,3,4])A.ok(grid.counts.includes(count),phase+' '+count);
     A.ok(grid.absent>=2);A.deepEqual(grid.kinds.sort(),['appointment','kids','personal']);
     A.ok(grid.labels.some(t=>/Dia inteiro.*Congresso/.test(t)));A.ok(grid.labels.some(t=>t.includes('Pilates')));
     A.ok(grid.labels.some(t=>t.includes('Adriana Cristina de Albuquerque Monteiro')));
     A.ok(grid.names.length>=25);for(const n of grid.names){A.ok(n.fits&&n.font>=12,JSON.stringify(n));if(n.name.length<=16)A.equal(n.text,n.name);}
     A.ok(grid.names.some(n=>n.name.startsWith('Adriana')&&n.text.startsWith('Adriana')&&n.name!==n.text));
     const pan=async value=>{await enter('.pan55',String(value));await delay(50)};
     await pan(0);
     const check=()=>inspect(()=>{
       const area=document.querySelector('.m53-week'),head=area.firstElementChild,times=area.querySelectorAll('time');
       const r=area.getBoundingClientRect(),cols=head.querySelectorAll('button'),last=cols[6].getBoundingClientRect();
       return {x:area.scrollLeft,y:area.scrollTop,top:head.getBoundingClientRect().top-r.top,
         hours:[...times].every(e=>Math.abs(e.getBoundingClientRect().left-r.left)<1),
         end:Math.abs(last.right-r.left-area.clientWidth),aligned:[...cols].every((e,i)=>Math.abs(e.getBoundingClientRect().left-times[0].nextElementSibling.children[i].getBoundingClientRect().left)<1)};
     });
     const monday=await check();A.equal(monday.x,0);A.ok(monday.hours&&monday.aligned);
     if(w===390){
       await shot('Segunda-'+w);await commands('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
       for(let j=0;j<=9;j++){
         await commands('Input.dispatchTouchEvent',{type:j?'touchMove':'touchStart',touchPoints:[{x:315-j*23,y:451}]});await delay(35);
       }
       await commands('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await delay(650);
       const afterTouch=await check();A.ok(afterTouch.x>64&&afterTouch.hours);measurements.push({name:'Deslize por toque',afterTouch});
       await commands('Emulation.setTouchEmulationEnabled',{enabled:false});
     }
     await pan(grid.total);await runJS('document.querySelector(".m53-week").scrollTop=250');await delay(180);
     const sunday=await check();A.ok(sunday.y>0&&Math.abs(sunday.top)<1&&sunday.end<2&&sunday.hours&&sunday.aligned,phase+JSON.stringify(sunday));
     measurements.push({name:'Bordas '+w,monday,sunday});await shot('Domingo-'+w);
     await runJS('document.querySelector(".m53-week").scrollTop=0');
     if([320,390,768].includes(w)){
       await click('button[aria-label="Próximo período"]');await visible('button[aria-label="Abrir 22/12/2026"]');A.equal((await check()).x,0);
       await click('button[aria-label="Período anterior"]');await visible('button[aria-current="date"]');A.ok((await check()).x>0);
       await click('button[aria-label="Período anterior"]');await visible('button[aria-label="Abrir 08/12/2026"]');
       await click('button[aria-label="Próximo período"]');await visible('button[aria-current="date"]');
       await click('[aria-controls="agenda-mobile-new"]');await visible('#agenda-mobile-new');await click('[aria-controls="agenda-mobile-new"]');
       await click('.m53-event:has(.name55[title="Janaina Macari"])');await wait('document.body.innerText.includes("Alunos do horário")');await shot('Aula-'+w);
       A.match(await body(),/Alunos do horário/);A.match(await body(),/Alexandre Deboni/);
     }
     A.deepEqual(await runJS('window.errors'),[]);console.log('PASS '+phase);
   }
   capture=true;
  }finally{fs.writeFileSync(path.join(out,"medidas55.json"),JSON.stringify({browser:version.product,phase,pass:!!capture,measurements},null,2))}
 }finally{await shutdown()}
}
run().catch(e=>{console.error(e.stack?.slice(0,1800)||String(e));process.exitCode=1});
