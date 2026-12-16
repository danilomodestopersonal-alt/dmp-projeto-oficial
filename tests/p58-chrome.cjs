'use strict';
// Private CDP pipe as in P46. Intercept every page request, serving only the
// static build, local images and the in-memory fixture. No TCP server or API.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process'),A=require('node:assert/strict');
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const fixture=require('./p50-fixture.cjs');
const reference=!!process.argv[3],root=reference?path.resolve(process.argv[3]):path.join(__dirname,'..'),out=path.resolve(process.argv[2]||fs.mkdtempSync(path.join(os.tmpdir(),'dmp-p58-layout-')));
const logPath=path.join(out,'browser.log'),url='http://localhost/app';
function scenarios(mode){
 const db=window.__data,original=window.fetch,cal=db['/api/google/calendar'];
 const today='2026-12-15',kids=cal.events.find(e=>e.id==='kids1');
 const n=Number(mode.match(/^kids(\d+)$/)?.[1]||0);
 const starters=cal.events.filter(e=>e.id!=='kids1');
 cal.events=starters.concat(Array.from({length:n},(_,i)=>({
   ...kids,id:'kids'+(i+1),summary:'Tênis Kids Bola '+(i%2?'Vermelha':'Laranja')+(n>3?' · Turma de iniciação esportiva de nome muito longo':''),
   start:today+'T'+(15+i)+':00:00-03:00',end:today+'T'+(16+i)+':00:00-03:00'
 })).reverse());
 if(mode==='normal58')cal.events=starters.concat(kids);
 if(n)window.fetch=async(url,options)=>{const u=new URL(url.url||url,location.href);return u.pathname==='/api/google/appointment'?Response.json({event:cal.events.find(e=>e.id===u.searchParams.get('id')),canEdit:false,reason:'Teste local',parentEtag:''}):original(url,options)};
 if(mode==='blank58'){cal.events=[];db['/api/data'].data=[];db['/api/kids'].data.classes=[];db['/api/kids'].data.lessons=[];db['/api/performance'].data.activities=[]}
 if(mode==='jan'||mode==='wed'){
   const D=Date,t=D.parse((mode==='jan'?'2027-01-01':'2026-12-02')+'T08:35:00Z');
   window.Date=class extends D {constructor(...args){super(...(args.length?args:[t]))}static now(){return t}};
 }
 if(mode==='offline'||mode==='expired'){
   localStorage.setItem('dmp_calendar_daily_sync','2026-12-14T20:42:00Z');
   window.fetch=async(url,options={})=>{
     if(new URL(url.url||url,location.href).pathname==='/api/google/calendar'&&!window.recover58){
       await new Promise(done=>{window.finish58=done});
       return Response.json({error:mode==='expired'?'reauth_required':'failed'},{status:mode==='expired'?401:503});
     }
     return original(url,options);
   }
 }
}
async function run(){
 const timeoutMs=300000;
 const executable=[process.env.DMP_CHROME_PATH,...['PROGRAMFILES','PROGRAMFILES(X86)','LOCALAPPDATA'].map(k=>process.env[k]&&path.join(process.env[k],'Google','Chrome','Application','chrome.exe')),'/usr/bin/google-chrome','/usr/bin/chromium'].find(x=>x&&fs.existsSync(x));
 A.ok(executable,'Chrome não encontrado.');
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'dmp-p58-chrome-'));
 const args=['--headless','--no-first-run','--no-default-browser-check','--enable-logging=stderr','--remote-debugging-pipe','--user-data-dir='+profile,...(process.platform==='linux'?['--no-sandbox','--disable-dev-shm-usage']:[]),'about:blank'];
 fs.mkdirSync(path.dirname(logPath),{recursive:true});fs.writeFileSync(logPath,JSON.stringify({revision:'P58',executable,args,startedAt:new Date().toISOString(),file:url})+'\n');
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
    lastInit=(await commands('Page.addScriptToEvaluateOnNewDocument',{source:enhanced+'('+require('./p55-fixture.cjs').toString()+')('+JSON.stringify(mode)+');('+scenarios.toString()+')('+JSON.stringify(mode)+');'})).identifier;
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
  const inspect=(fn,arg)=>runJS('('+fn.toString()+')('+JSON.stringify(arg)+')');
  const shot=async name=>fs.writeFileSync(path.join(out,name+'.png'),Buffer.from((await commands('Page.captureScreenshot',{format:'png'})).data,'base64'));
  const qval=(s,k='innerText')=>runJS('document.querySelector('+JSON.stringify(s)+')?.'+k);
  const save=(name)=>fs.writeFileSync(path.join(out,name+'.json'),JSON.stringify(readings,null,2));
  const widths=[[1000,675],[1024,768],[1093,614,1.25],[1280,720],[1366,768],[1440,900],[1512,720,1.25],[1536,864,1.25],[1600,900],[1920,1080]];
  const collect=()=>inspect(()=>{
    const all=s=>Array.from(document.querySelectorAll(s)),q=s=>all(s)[0],box=e=>e.getBoundingClientRect();
    const b=s=>box(q(s)),r=e=>e?Array.from([box(e).x,box(e).y,box(e).width,box(e).height]).map(Math.round):[];
    const overlap=a=>a.slice(1).some((x,i)=>box(a[i]).right>box(x).left+1);
    const bar=q('.agenda-rail-day'), kids=all('.today-kids-inline-row');
    const order=[...bar.children].sort((a,b)=>box(a).left-box(b).left);
    const metrics=all('.today-summary-card [data-home-metric]'),month=all('.month-closing-today-card [data-home-metric]');
    const list=q('.today-kids-inline'),vertical=!!list&&getComputedStyle(list).display==='grid';
    const check=['.today-heading h1','.today-tools','.header-weather','.today-summary-card','.highlight-lines','.home-card-title-toggle','.mini-month-nav strong','.agenda-rail-day','.month-closing-today-card','.today-kids-inline','[data-home-metric]'];
    const errors=all(check.join(',')).filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.className+' '+e.scrollWidth+'/'+e.clientWidth);
    const inner=all('.agenda-rail-group article').map(e=>[e.dataset.eventId,r(e),e.innerText]);
    const test=(value,desc)=>{if(!value)errors.push(desc)};
    test(document.documentElement.scrollWidth<=innerWidth+1,'page overflow');
    test(order.length===3&&!overlap(order)&&order.every(el=>Math.abs((box(el).top+box(el).bottom)-(box(bar).top+box(bar).bottom))<4),'today bar');
    test(b('.today-heading h1').right<=b('.header-weather').left+1&&Math.abs(b('.today-heading h1').top+b('.today-heading h1').bottom-b('.header-weather').top-b('.header-weather').bottom)<4,'date');
    test(!overlap(metrics)&&!overlap([...q('.mini-month-nav').children]),'overlap');
    test(metrics.length===5&&month.length===6,'metrics');
    test(metrics.every(el=>el.scrollHeight<=el.clientHeight+1),'metric height');
    test(b('[data-home-metric=workouts]').width>=174&&b('.today-summary-card i').width>=47,'workouts or progress');
    test(!kids.length||kids.every(el=>box(el).width>0&&box(el).height>0&&box(el).right<=box(list).right+1&&box(el).bottom<=box(list).bottom+2),'kids visible');
    if(vertical){
      test(kids.every((el,i)=>!i||box(kids[i-1]).bottom<=box(el).top+1),'stacking');
      test(kids.every(el=>el.innerText.match(/Laranja|Vermelha/))&&box(list).left>=box(metrics[4]).right,'Kids category');
      test(box(list).bottom<=b('.today-summary-card').bottom,'kids height');
    }
    return {width:innerWidth,vertical,kids:kids.map(x=>x.querySelector('b').textContent),
      bar:r(bar),total:r(q('.today-summary-card')),train:r(metrics[4]),progress:r(q('.today-summary-card i')),
      month:r(q('.month-closing-today-card')),totals:month.map(e=>e.innerText),day:metrics.map(e=>e.innerText),
      inner,marks:all('.mini-month-days button').map(e=>[e.innerText,e.className]),errors:errors.concat(window.errors)};
  });
  for(const count of [3,0,1,5]){
   await resize(1366,768);await start('kids'+count);await visible('.calendar-slot-student');
   if(count)await visible('.today-kids-inline-row');
   for(const size of (count===3?widths:widths.filter(v=>[1000,1024,1366,1536,1920].includes(v[0])))){
     await resize(...size); await delay(135);
     const d=await collect();readings.push({...d,size,count});save('layout58');
     console.log('Home',size.join('x'),count,d.vertical,d.total,d.errors);
     A.deepEqual(d.errors,[],JSON.stringify(size));
     A.deepEqual(d.kids,Array.from({length:count},(_,i)=>(15+i)+'h00'));
     if(!reference)A.equal(d.vertical,count>0&&count<=3&&size[0]>=1366);
     if([1024,1366,1920].includes(size[0])&&count===3||count!==3&&size[0]===1366)await shot('Home'+size[0]+'k'+count);
     if(count===3&&[1366,1920].includes(size[0])){
       await runJS('document.querySelector(".month-closing-today-card").scrollIntoView({block:"center"})');await delay(250);await shot('Month'+size[0]);
       await runJS('window.scrollTo(0,0)');await delay(220);
     }
   }
  }
  await resize(390,844);await start('kids3');await visible('.calendar-slot-student');await delay(350);await shot('Mobile');
  A.equal(await runJS('document.querySelectorAll(".date58,.glyph58,.caption58,.updated58,.period58,.group58").length'),0);
  await resize(1366,768);await start('blank58');await visible('.agenda-rail-encaixe');await delay(300);
  const blank=await collect();save('layout58');fs.writeFileSync(path.join(out,'empty.json'),JSON.stringify(blank));await shot('Empty');
  if(reference)return;
  A.deepEqual(blank.errors,[]);A.ok(blank.totals.every(t=>/^0\b/.test(t)),JSON.stringify(blank.totals));
  const fit=async()=>{
    await click('.agenda-rail-encaixe');await visible('.modal input[type=date]');
    A.equal(await qval('.modal input[type=date]','value'),'2026-12-15');
  };
  await fit();
  for(const [mode,day,weekday,mon,year]of [['wed','2','Quarta-feira','DEZ','2026'],['jan','1','Sexta-feira','JAN','2027']]){
    await start(mode);
    for(const w of [1000,1024,1366]){
      await resize(w,768);await delay(140);
      A.equal(await qval('.date58 em'),day);
      A.ok((await qval('.date58','textContent')).includes(weekday),await qval('.date58','textContent'));
      A.equal(await qval('.period58','textContent'),mon+year);
      A.equal(await qval('.date58 small'),year);
      A.ok(await inspect(()=>document.querySelector('.date58').getBoundingClientRect().right<=document.querySelector('.header-weather').getBoundingClientRect().left));
      if(w===1366)await shot(mode);
    }
  }
  await start('kids3');await visible('.updated58');
  A.match(await qval('.updated58'),/05:35/);
  for(let i=0;i<11;i++){
    await click('[data-home-metric]',i);await visible('#desk-home-details');
    A.equal(await runJS('document.querySelectorAll("[data-home-metric]")['+i+'].getAttribute("aria-expanded")'),'true');
    await click('[data-home-metric]',i);await wait('!document.getElementById("desk-home-details")');
  }
  console.log('PASS 11 metrics, empty period and turn of year');
  const heading=async text=>A.equal(await qval('.caption58','textContent'),text);
  await heading('Dezembro / 2026');
  await click('.mini-month-nav button',1);await heading('Janeiro / 2027');
  A.equal(await qval('.period58','textContent'),'DEZ2026');await shot('January');
  await click('.mini-month-nav button');await heading('Dezembro / 2026');
  for(let i=0;i<3;i++)await click('.mini-month-nav button');
  await heading('Setembro / 2026');
  A.equal(await runJS('document.querySelector(".caption58").scrollWidth<=document.querySelector(".caption58").clientWidth+1'),true);
  await click('.mini-month-today');await visible('.week52');await click('.dashboard-logo-card a');await visible('.today-summary-card');
  await start('kids3');await click('.mini-month-agenda');await visible('.week52');await click('.dashboard-logo-card a');await visible('.today-summary-card');
  await start('kids3');await click('.mini-month-days button.event-day');await visible('.mini-month-event-detail');
  await start('kids3');await fit();await shot('Encaixe');
  for(const [s,dest]of [['[data-kind=personal] time','#roster-title'],['[data-kind=appointment] time','#appointment-title'],['[data-kind=personal] button[title]','.student-profile-primary-tabs']]){
   await start('kids3');await click('.agenda-rail-group '+s);await visible(dest);if(dest==='.student-profile-primary-tabs'){await click('.dashboard-logo-card a');await visible('.today-summary-card')}A.deepEqual(await runJS('window.errors'),[]);
  }
  await start('normal58');await click('.today-kids-inline-row');await visible('[aria-label="Seções da aula"]');
  console.log('PASS October/September, December/January, Today, Agenda, calendar markers, rail and Kids actions');
  for(const mode of ['offline','expired']){
    await start(mode);await wait('typeof window.finish58==="function"');
    A.equal(await runJS('!!document.querySelector(".updated58")'),false);
    await runJS('window.finish58();true');
    await wait('document.body.innerText.includes('+JSON.stringify(mode==='expired'?'Conexão da agenda expirada':'Não foi possível atualizar a Agenda')+')');
    A.equal(await runJS('!!document.querySelector(".updated58")'),false);
    await shot(mode);
    if(mode==='offline'){
      await runJS('window.recover58=true;Array.from(document.querySelectorAll("button")).find(e=>e.textContent.includes("Tentar novamente")).click();true');
      await visible('.updated58');A.match(await qval('.updated58'),/05:35/);
    }
    A.deepEqual(await runJS('window.errors'),[]);
  }
  console.log('PASS P58 Chrome: 25 desktop combinations + mobile, stale sync, failure, retry and expired connection');
  capture=true;
 }finally{await shutdown()}
}
run().catch(e=>{console.error(e.stack?.slice(0,1800)||String(e));process.exitCode=1});
