'use strict';
const fs=require('node:fs'),path=require('node:path');
module.exports=async function shutdown({child,send,delay,log,profile,out,rejectPending,getError,hasExited}){
  const pid=child.pid,from=Date.now();
  let proof='';
  function ended(){
   if(hasExited()||child.exitCode!=null||child.signalCode!=null){proof='evento de saida';return true}
   if(!pid)return false;
   try{process.kill(pid,0)}catch(e){if(e.code==='ESRCH'){proof='sistema operacional';return true}}
   return false;
  }
  try{
   if(!pid)throw Error('Chrome de teste nao iniciou: '+(getError()||'PID ausente'));
   if(!ended()){
    try{await send('Browser.close',{},undefined,10000)}catch(e){log('Browser.close: '+e.message+'\n')}
    if(!ended()&&child.stdio[3]?.writable)child.stdio[3].end();
   }
   const until=Date.now()+60000;
   while(!ended()&&Date.now()<until)await delay(100);
   if(!ended())throw Error('Chrome de teste sem confirmacao de saida. PID '+pid+'. Perfil preservado: '+profile);
   const receipt={pid,proof,ms:Date.now()-from,exitCode:child.exitCode,signal:child.signalCode,confirmed:true};
   log('\nP55 '+JSON.stringify(receipt)+'\n');
   if(child.signalCode||child.exitCode!=null&&child.exitCode!==0)throw Error('Chrome temporario encerrou com erro: '+(child.signalCode||child.exitCode));
   fs.writeFileSync(path.join(out,'encerramento.json'),JSON.stringify(receipt,null,2));
   console.log('PASS Chrome de teste encerrado. PID '+pid+' confirmado por '+proof+' em '+receipt.ms+' ms.');
   try{fs.rmSync(profile,{recursive:true,force:true,maxRetries:4,retryDelay:200})}catch{log('Perfil temporario preservado: '+profile+'\n')}
  }finally{
   rejectPending(Error('Captura encerrada'));
   for(const pipe of child.stdio)pipe?.destroy?.();
   child.unref();
  }
 }
