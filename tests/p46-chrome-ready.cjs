'use strict';
// Test infrastructure only. Drive the installed Chrome through a private pipe.
// No TCP debug port, real browser profile, account, application URL or new dependency.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process'),crypto=require('node:crypto');
const {pathToFileURL}=require('node:url');
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function validateReady(state,expected){
 if(!state?.complete)throw Error('Medicoes ainda incompletas; captura bloqueada.');
 if(state.error)throw Error('Erro nas medicoes: '+state.error);
 if(!Array.isArray(state.results)||state.results.length!==expected.length)throw Error('Quantidade de medicoes divergente; captura bloqueada.');
 const names=state.results.map(r=>r.name);
 if(new Set(names).size!==names.length||JSON.stringify([...names].sort())!==JSON.stringify([...expected].sort()))throw Error('Identificacao das medicoes divergente; captura bloqueada.');
 const failed=state.results.filter(r=>r.pass!==true||!Array.isArray(r.errors)||r.errors.length);
 if(failed.length)throw Error('Layout reprovado: '+failed.map(r=>r.name+': '+(r.errors||[]).join('; ')).join(' | '));
 return state.results;
}
async function captureReady({executable,file,pdfPath,logPath,expected,timeoutMs=45000}){
 if(fs.existsSync(pdfPath))throw Error('PDF anterior encontrado; recusado: '+pdfPath);
 const url=pathToFileURL(path.resolve(file)).href,profile=fs.mkdtempSync(path.join(os.tmpdir(),'dmp-p46-ready-'));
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
 try{
  const version=await send('Browser.getVersion');if(!/Chrom(?:e|ium)/i.test(version.product||''))throw Error('Navegador Chromium nao confirmado.');
  const target=await send('Target.createTarget',{url:'about:blank'}),attached=await send('Target.attachToTarget',{targetId:target.targetId,flatten:true}),session=attached.sessionId;
  await send('Page.enable',{},session);await send('Runtime.enable',{},session);
  await send('Network.enable',{},session);await send('Network.setBlockedURLs',{urls:['http://*','https://*','ws://*','wss://*']},session);
  const nav=await send('Page.navigate',{url},session);if(nav.errorText)throw Error('Falha no arquivo sintetico: '+nav.errorText);
  let state=null;
  while(Date.now()<deadline){
   let r;try{r=await send('Runtime.evaluate',{expression:'({href:location.href,state:window.__DMP_P46_LAYOUT_STATE||null})',returnByValue:true},session)}catch(e){if(!/context|navigat/i.test(e.message))throw e;await delay(100);continue;}
   if(r.exceptionDetails)throw Error('Falha JavaScript: '+(r.exceptionDetails.exception?.description||r.exceptionDetails.text));
   const value=r.result?.value;if(value?.href===url){state=value.state;if(state?.complete)break;}
   await delay(100);
  }
  if(!state?.complete)throw Error('As medicoes nao terminaram dentro do prazo. PDF e publicacao bloqueados.');
  const results=validateReady(state,expected);log('MEDICOES_CONCLUIDAS '+JSON.stringify(results)+'\n');
  const pdf=await send('Page.printToPDF',{printBackground:true,displayHeaderFooter:false,preferCSSPageSize:true},session,15000);
  const bytes=Buffer.from(pdf.data||'','base64');if(bytes.subarray(0,5).toString()!=='%PDF-'||!/%%EOF\s*$/.test(bytes.subarray(-1024).toString()))throw Error('PDF incompleto.');
  const doc=await require('pdf-lib').PDFDocument.load(bytes,{throwOnInvalidObject:true});if(!doc.getPageCount())throw Error('PDF sem paginas.');
  fs.writeFileSync(pdfPath,bytes);capture={bytes,metadata:{revision:'R2',pid:child.pid,product:version.product,elapsedMs:Date.now()-started,sha256:crypto.createHash('sha256').update(bytes).digest('hex'),logPath,results}};
 }finally{await shutdown();log('PROCESSO '+JSON.stringify({exited,exitCode,closing,pdfComplete:!!capture,elapsedMs:Date.now()-started})+'\n')}
 return capture;
}
module.exports={captureReady,validateReady};
