'use strict';
// These exercise subprocess handling using synthetic Node processes, not Chrome.
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process');
const {PDFDocument}=require('pdf-lib'),{capturePdf}=require('./p44-pdf-process.cjs');
async function run(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'dmp-p44-driver-'));
 const doc=await PDFDocument.create();doc.addPage([595.28,841.89]);doc.setCreator('Synthetic process test; NOT Chrome');
 const fixture=path.join(dir,'fixture.pdf');fs.writeFileSync(fixture,await doc.save());
 const worker=path.join(dir,'worker.cjs');fs.writeFileSync(worker,`const fs=require('node:fs');const [mode,src,out]=process.argv.slice(2);if(mode==='complete'||mode==='complete-hang')fs.copyFileSync(src,out);if(mode==='partial')fs.writeFileSync(out,'%PDF-1.7 incomplete');if(mode==='error'){console.error('synthetic launch error');process.exit(3);}if(mode.endsWith('hang')||mode==='partial')setInterval(()=>{},1000);`);
 const innocent=cp.spawn(process.execPath,['-e','setInterval(()=>{},1000)'],{stdio:'ignore'});let innocentExited=false;innocent.on('exit',()=>{innocentExited=true;});
 let count=0;
 try{
  for(const mode of ['complete','complete-hang','missing-hang','partial','error']){
   const pdfPath=path.join(dir,mode+'.pdf'),logPath=path.join(dir,mode+'.log');
   const work=()=>capturePdf({executable:process.execPath,args:[worker,mode,fixture,pdfPath],pdfPath,logPath,timeoutMs:1800,pollMs:50,exitGraceMs:100});
   if(mode.startsWith('complete')){const r=await work();A.deepEqual(r.bytes,fs.readFileSync(fixture));A.equal(r.metadata.stoppedAfterPdf,mode==='complete-hang');}
   else await A.rejects(work);
   A.equal(innocentExited,false,'Unrelated process must be preserved');count++;console.log('PASS P44 PDF PROCESS '+mode);
  }
  await A.rejects(()=>capturePdf({executable:process.execPath,args:[],pdfPath:fixture,logPath:path.join(dir,'stale.log')}),/PDF anterior/);count++;
  await A.rejects(()=>capturePdf({executable:path.join(dir,'missing-executable'),args:[],pdfPath:path.join(dir,'missing.pdf'),logPath:path.join(dir,'spawn.log'),timeoutMs:1000,pollMs:50}),/ENOENT/);count++;
  console.log('PASS P44 PDF PROCESS: '+count+' cases; synthetic processes only; real Chrome still required.');
 }finally{innocent.kill();fs.rmSync(dir,{recursive:true,force:true,maxRetries:4,retryDelay:100});}
 return count;
}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1;});
module.exports={run};
