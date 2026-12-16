'use strict';
// Private CDP pipe as in P46. Intercept every page request, serving only the
// static build, local images and the in-memory fixture. No TCP server or API.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process'),A=require('node:assert/strict');
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const fixture=require('./p50-fixture.cjs');
const root=path.join(__dirname,'..'),out=path.resolve(process.argv[2]||fs.mkdtempSync(path.join(os.tmpdir(),'dmp-p57-layout-')));
const logPath=path.join(out,'browser.log'),url='http://localhost/app';
function scenarios(mode){
 const db=window.__data,original=window.fetch,source=db['/api/google/calendar'],day='2026-12-17';
 const people=db['/api/data'].data;
 const a=db['/api/performance'].data,ride=a.activities.find(x=>x.id==='road');
 a.activities=Array.from({length:14},(_,i)=>({...ride,id:'session'+i,externalId:'ext'+i,date:'2026-12-'+(10+i%6),
   title:i===1?'Mountain bike':i>4?'Velocity':'Pedal',distanceKm:i===4?47.9:i<4?40:0,
   cyclingKind:i===1?'MTB':'SPEED',durationMinutes:i===13?42:45}));
 a.activities.push({...a.activities[3],id:"duplicate",title:"Velocity",cyclingKindSource:"MANUAL",cyclingKind:"SPEED"},
  {...a.activities[13],id:'old',externalId:'prev',date:'2026-11-30'});
 if(mode==="empty"){a.activities=[];source.events=[];for(const s of people)s.sessions=[]}
 else{
   source.events=source.events.filter(e=>!e.start.startsWith(day));
   const event=source.events.find(e=>e.id==='ev2');
   for(let i=8;i<=22;i++){
    const hour=n=>day.replace('-17','-15')+'T'+String(n).padStart(2,'0')+':00:00-03:00';
    source.events.push({...event,id:"class-"+i,start:hour(i),end:hour(i+1)});
   }
   people[5].name="Lia Castro de Oliveira da Cunha e Albuquerque";
   for(const e of source.events.filter(x=>x.id==='ev2'||x.id.startsWith("class-")))e.summary="Aula "+people[5].name;
 }
 window.track={writes:[],reads:0};
 window.fetch=async(url,opts={})=>{
   const u=new URL(url,location.href),p=u.pathname,q=u.searchParams;
   if(p==='/api/google/calendar'){
    track.reads++;
    const events=structuredClone(source.events);
    if(track.busy)events.push({id:'other',summary:'Ocupação externa',start:day+'T06:30:00-03:00',end:day+'T07:30:00-03:00'});
    return Response.json({...source,events,range:{date:q.get('date'),days:Number(q.get('days'))}})
   }
   if(p==='/api/google/events'&&opts.method==='POST'){
     const params=JSON.parse(opts.body);
     track.writes.push(params);await new Promise(r=>setTimeout(r,180));
     const e={...params,id:'new57',etag:'test',matchedStudentIds:['demo0']};
     source.events.push(e);return Response.json({event:e})
   }
   return original(url,opts)
 }
}
async function run(){
 const timeoutMs=300000;
 const executable=[process.env.DMP_CHROME_PATH,...['PROGRAMFILES','PROGRAMFILES(X86)','LOCALAPPDATA'].map(k=>process.env[k]&&path.join(process.env[k],'Google','Chrome','Application','chrome.exe')),'/usr/bin/google-chrome','/usr/bin/chromium'].find(x=>x&&fs.existsSync(x));
 A.ok(executable,'Chrome não encontrado.');
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'dmp-p57-chrome-'));
 const args=['--headless','--no-first-run','--no-default-browser-check','--enable-logging=stderr','--remote-debugging-pipe','--user-data-dir='+profile,...(process.platform==='linux'?['--no-sandbox','--disable-dev-shm-usage']:[]),'about:blank'];
 fs.mkdirSync(path.dirname(logPath),{recursive:true});fs.writeFileSync(logPath,JSON.stringify({revision:'P57',executable,args,startedAt:new Date().toISOString(),file:url})+'\n');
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
  const enter=async(sel,v)=>{await inspect(([sel,v])=>{const el=document.querySelector(sel);
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el),'value').set.call(el,v);
    el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));},[sel,v]);await delay(125)};
  for(const width of [390,360,430,1366,0]){
    const empty=!width,mobile=width<1000;
    await resize(width||390,mobile?844:800);
    await start(empty?'empty':'fixture'+width);
    const measure=async()=>inspect(()=>{
     const all=s=>Array.from(document.querySelectorAll(s)),q=s=>all(s)[0],b=e=>e.getBoundingClientRect();
     const month=q('.month-closing-today-card'),cal=q('.calendar-today-panel'),train=q('.performance-today-card');
     const items=all('.calendar-slot-student'),badges=all('.home-assessment-badge').filter(e=>e.offsetHeight>0);
     return {month:all('.month-closing-today-card').length,labels:month?.innerText,
      values:all('[data-sport57]').map(e=>[e.dataset.sport57,e.querySelector('b').textContent,e.innerText]),
      order:[q('.today-summary-card'),train,cal,month].map(e=>e?b(e).top:null),
      bottom:cal?b(cal).bottom:null,rows:items.length,groups:[...new Set(all('.calendar-slot-students').map(x=>x.children.length))],
      hidden:badges.length,spin:!!q('[data-sport57=spinning] .velocity57'),stationary:!!q('.performance-today-card .velocity57'),
      actions:items.some(e=>['Histórico','Registrar','Presença','Ausência'].every(t=>e.innerText.includes(t))),
      absent:items.some(e=>e.innerText.includes("Ausente")),long:items.some(e=>e.innerText.includes("Albuquerque")),
      aligned:items.every(e=>{const name=e.querySelector('.calendar-slot-student-name'),end=e.querySelector('.last52');return name&&end&&b(name).right<=b(end).left+1&&b(end).right<=b(e).right+1&&name.scrollWidth<=name.clientWidth+1}),
      over:document.documentElement.scrollWidth-innerWidth,menu:all('nav.dashboard-nav button').map(e=>e.ariaLabel)};
    });
    await delay(500);
    const home=await measure();readings.push({width,home});console.log('Home',width,JSON.stringify(home));
    A.equal(home.month,1);A.ok(home.over<=0);A.ok(home.spin);
    A.deepEqual(home.values.map(r=>r[1]),empty?['0','0']:['5','9']);
    if(!empty){A.match(home.values[0][2],/207,9 km/);A.match(home.values[1][2],/6h\s*42min/)}
    if(mobile){
      A.ok(home.order.every((v,i,r)=>v!==null&&(!i||v>r[i-1]))&&home.order[3]>=home.bottom-1);
      A.equal(home.hidden,0);A.equal(home.menu.length,11);
      if(empty){await shot('Empty');continue}
      A.ok(home.aligned&&home.absent&&home.actions&&home.long&&home.stationary);
      for(const n of [1,2,3])A.ok(home.groups.includes(n));
      if(width===390){
        await runJS('document.querySelector(".month-closing-today-card").scrollIntoView({block:"center"})');await delay(300);await shot('Month');
      }
      // Test the real navigation, both directions, after the view has settled.
      for(const label of ['Relatórios','Hoje']){
        await menu(label);
        await wait("document.querySelector('nav.dashboard-nav [aria-current=page]')?.ariaLabel==="+JSON.stringify(label));
        if(label==='Hoje')await visible('.today-summary-card');
        await runJS('document.fonts.ready.then(()=>true)');
        await delay(450);
        const measureNav=()=>inspect(()=>{
          const nav=document.querySelector('nav.dashboard-nav'),b=nav.querySelector('[aria-current=page]');
          const r=b.getBoundingClientRect(),n=nav.getBoundingClientRect();
          return {label:b.ariaLabel,left:r.left,right:r.right,offset:nav.scrollLeft,
             width:innerWidth,start:n.left,end:n.right,snap:getComputedStyle(nav).scrollSnapType}
        });
        const state=await measureNav();
        console.log("P57 menu",JSON.stringify(state));
        await shot((label==='Hoje'?'Home':'Relatorios')+width);
        readings[readings.length-1][label]=state;
        const checkBar=v=>{
          const why="P57 menu "+JSON.stringify(v);
          A.equal(v.label,label,why);
          if(label==='Relatórios')A.ok(v.offset>0,why);
          A.ok(v.right<=v.width&&v.left>=0,why);
          // The viewport check stays exact. scrollLeft rounds CSS pixels.
          A.ok(v.left>=v.start-0.51&&v.right<=v.end+0.51,why);
          A.equal(v.snap,'none',why);
        };
        checkBar(state);
        await delay(160);checkBar(await measureNav());
      }
    }else A.ok(home.hidden>0);
    await menu('Performance');await visible('.desk-sports article');await delay(360);
    const metrics=await inspect(()=>Array.from(document.querySelectorAll('.desk-sports article'),e=>e.innerText));console.log(metrics);
    A.match(metrics[0],/5 treinos/);A.match(metrics[0],/207,9 km/);A.match(metrics[2],/9 treinos/);A.match(metrics[2],/6h\s*42min/);
    await menu('Agenda');await visible(mobile?'.m53-week':'.week52');
    await runJS('window.scrollTo(0,0)');await delay(500);
    const scroll=()=>inspect(()=>{
     const area=document.querySelector('.m53-week,.week52'),head=area.querySelector('.head57,.day52'),
      r=e=>e.getBoundingClientRect(),cols=area.querySelectorAll('.day57'),hs=area.querySelectorAll('.head57>div');
     return {y:scrollY,inner:area.scrollHeight-area.clientHeight,top:r(head).top,align:[...cols].every((e,i)=>Math.abs(r(e).left-r(hs[i]).left)<1),fits:area.querySelectorAll('.head57 button+button').length,
         end:r(area).bottom,visible:[...hs].filter(e=>r(e).left>=r(area).left-1&&r(e).right<r(area).right+1).length};
    });
    const s=await scroll();if(mobile){A.equal(s.fits,7);A.equal(s.visible,2)}
    if(mobile){
      await commands('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
      for(let j=0;j<=10;j++){await commands('Input.dispatchTouchEvent',{type:j?'touchMove':'touchStart',touchPoints:[{x:102,y:612-j*44}]});await delay(45)}
      await commands('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await commands('Emulation.setTouchEmulationEnabled',{enabled:false});
    }else await commands('Input.dispatchMouseEvent',{type:'mouseWheel',x:450,y:410,deltaX:0,deltaY:490});
    await delay(500);const a=await scroll();console.log('Scroll',width,s,a);
    A.ok(a.y>120&&a.inner===0&&a.align&&Math.abs(a.top)<=1.5);A.ok(await inspect(()=>{const el=document.querySelector('.head57,.corner52');const r=el.getBoundingClientRect();
       return el.contains(document.elementFromPoint(Math.max(0,r.left)+28,r.top+17))}),'header covered');await shot('Scrolled'+width);
    await runJS('scrollTo(0,document.documentElement.scrollHeight)');await delay(260);
    A.ok((await scroll()).end<= (mobile?845:801));
    if(width===390){
      const fit='.head57 button[aria-label="Encaixe em 17/12/2026"]',time='.modal input[type=time]';
      await runJS('scrollTo(0,0);document.querySelector(".head57>div:nth-child(4)").scrollIntoView({inline:"center",block:"nearest"})');
      await delay(450);await click(fit); await visible(time);
      A.equal(await runJS('document.querySelector(".modal input[readonly]").value'),'17/12/2026');
      await enter(time,"06:30");await enter('.modal input[type=search]','janaina');await shot('Encaixe');
      A.equal(await runJS('document.querySelector(".modal select").options.length'),2);
      await enter('.modal select','demo0');
      const save='document.querySelector(".modal form").requestSubmit()';
      await runJS('track.busy=true;'+save);await delay(350);
      console.log('slot', (await body()).slice(-480));A.match(await body(),/Conflito em 17\/12/);A.equal(await runJS('track.writes.length'),0);
      await runJS('track.busy=false;'+save+';'+save);await delay(580);
      A.equal(await runJS('track.writes.length'),1);
      const rec=await runJS('track.writes[0]');A.match(rec.start,/^2026-12-17T06:30/);A.match(rec.summary,/Janaina/);
      await wait('!document.querySelector(".modal")');await click(fit);await enter(time,'06:30');A.match(await body(),/Horário ocupado/);
      await shot('Ocupado');await click('.modal [role=status] button');await visible('#roster-title');
      A.equal(await runJS('track.writes.length'),1);
    }
    A.deepEqual(await runJS('window.errors'),[]);
    console.log('PASS P57 '+width);
  }
  fs.writeFileSync(path.join(out,'medidas57.json'),JSON.stringify(readings));
  capture=true;
 }finally{await shutdown()}
}
run().catch(e=>{console.error(e.stack?.slice(0,1800)||String(e));process.exitCode=1});
