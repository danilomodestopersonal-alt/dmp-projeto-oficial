'use strict';
// Test infrastructure only. Capture a fresh PDF without relying on inherited
// stdout/stderr handles closing. Never reuse a PDF from an earlier attempt.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto');
const {PDFDocument}=require('pdf-lib');
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
async function capturePdf({executable,args,pdfPath,logPath,timeoutMs=90000,pollMs=300,exitGraceMs=1500}){
 if(fs.existsSync(pdfPath))throw Error('PDF anterior encontrado; recusado: '+pdfPath);
 fs.mkdirSync(path.dirname(logPath),{recursive:true});
 fs.writeFileSync(logPath,JSON.stringify({executable,args,startedAt:new Date().toISOString()})+'\n');
 let logged=0;const append=s=>{if(logged<2e6){const b=Buffer.from(String(s));const part=b.subarray(0,2e6-logged);fs.appendFileSync(logPath,part);logged+=part.length;}};
 const child=cp.spawn(executable,args,{windowsHide:true,stdio:['ignore','pipe','pipe']});
 const state={pid:child.pid||null,exited:false,exitCode:null,signal:null,error:null};
 child.on('error',e=>{state.error=e.message;append('SPAWN ERROR: '+e.message+'\n');});
 child.on('exit',(code,signal)=>{state.exited=true;state.exitCode=code;state.signal=signal;state.exitedAt=Date.now();});
 child.stdout.on('data',b=>append(b));child.stderr.on('data',b=>append(b));
 const started=Date.now();let bytes,previousHash='',lastPdfError='',stoppedAfterPdf=false,cleanupError='';
 async function stopOwnedChild(){
  if(state.exited||state.error||!child.pid)return;
  if(process.platform==='win32'){
   // Only the process created above and its descendants; never /IM chrome.exe.
   const killer=cp.spawn(path.join(process.env.SystemRoot||'C:\\Windows','System32','taskkill.exe'),['/PID',String(child.pid),'/T','/F'],{windowsHide:true,stdio:'ignore'});
   await new Promise(resolve=>{let done=false;const finish=()=>{if(done)return;done=true;clearTimeout(timer);resolve();};const timer=setTimeout(()=>{killer.kill();finish();},5000);killer.on('error',finish);killer.on('exit',finish);});
  }else child.kill('SIGTERM');
  const until=Date.now()+2000;while(!state.exited&&Date.now()<until)await delay(50);
  if(!state.exited){child.kill('SIGKILL');await delay(200);}
  if(!state.exited)cleanupError='O processo temporario nao confirmou encerramento; perfil preservado.';
 }
 try{
  while(Date.now()-started<timeoutMs){
   if(state.error)throw Error(state.error);
   if(state.exited&&state.exitCode!==0)throw Error('Chrome encerrou com codigo '+state.exitCode+' antes de concluir a captura.');
   try{
    if(fs.existsSync(pdfPath)){
     const candidate=fs.readFileSync(pdfPath),digest=sha(candidate);
     if(candidate.subarray(0,5).toString()==='%PDF-'&&/%%EOF\s*$/.test(candidate.subarray(-1024).toString())&&digest===previousHash){
      const doc=await PDFDocument.load(candidate,{throwOnInvalidObject:true});
      if(doc.getPageCount()>0){bytes=candidate;break;}
     }
     previousHash=digest;
    }
   }catch(e){lastPdfError=e.message;}
   if(state.exited&&Date.now()-state.exitedAt>exitGraceMs)throw Error('Chrome encerrou sem PDF completo. '+lastPdfError);
   await delay(pollMs);
  }
  if(!bytes)throw Error('Chrome nao produziu PDF completo em '+Math.round(timeoutMs/1000)+' segundos. '+lastPdfError);
  const until=Date.now()+exitGraceMs;while(!state.exited&&Date.now()<until)await delay(50);
  if(state.exited&&state.exitCode!==0)throw Error('Chrome encerrou com erro apos a captura: '+state.exitCode);
  stoppedAfterPdf=!state.exited;
 }finally{
  await stopOwnedChild();
  child.stdout.destroy();child.stderr.destroy();child.unref();
  append('\nPROCESSO: '+JSON.stringify({...state,elapsedMs:Date.now()-started,pdfComplete:!!bytes,stoppedAfterPdf,cleanupError})+'\n');
 }
 if(cleanupError)throw Error(cleanupError+' Log: '+logPath);
 if(sha(fs.readFileSync(pdfPath))!==sha(bytes))throw Error('PDF mudou durante o encerramento; captura recusada.');
 return {bytes,metadata:{pid:state.pid,elapsedMs:Date.now()-started,exitCode:state.exitCode,stoppedAfterPdf,sha256:sha(bytes),logPath}};
}
module.exports={capturePdf};
