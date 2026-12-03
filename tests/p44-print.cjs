'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process'),{pathToFileURL}=require('node:url');
const {PDFDocument}=require('pdf-lib'),{PDFParse}=require('pdf-parse');
const {capturePdf}=require('./p44-pdf-process.cjs');
const root=path.resolve(__dirname,'..');
function chromePath(){
 const candidates=[process.env.DMP_CHROME_PATH,...['PROGRAMFILES','PROGRAMFILES(X86)','LOCALAPPDATA'].map(k=>process.env[k]&&path.join(process.env[k],'Google','Chrome','Application','chrome.exe')),
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/google-chrome','/usr/bin/chromium'];
 for(const f of candidates.filter(Boolean)){if(!fs.existsSync(f))continue;if(process.platform==='win32')return f;const r=cp.spawnSync(f,['--version'],{timeout:15000,encoding:'utf8'});if(r.status===0)return f;}
 throw Error('Chrome não encontrado. A validação A4 não foi executada; push bloqueado. Informe ao Work, sem instalar nada por conta própria.');
}
(async()=>{
 const out=path.resolve(process.argv[2]||fs.mkdtempSync(path.join(os.tmpdir(),'dmp-p44-print-')));fs.mkdirSync(out,{recursive:true});
 require('./p44-report.cjs').run(out);
 await require('./p44-pdf-process-test.cjs').run();
 const chrome=chromePath(),version=process.platform==='win32'?'Google Chrome instalado no Windows':cp.spawnSync(chrome,['--version'],{encoding:'utf8'}).stdout.trim(),results=[];
 const image='data:image/png;base64,'+fs.readFileSync(path.join(root,'public/logo-ctds.png')).toString('base64');
 for(const name of ['alice','empty','two_groups','many_records','long_text','consumed','before']){
  const htmlPath=path.join(out,name+'.html'),pdfPath=path.join(out,name+'.pdf');
  const html=fs.readFileSync(htmlPath,'utf8').replaceAll('http://127.0.0.1:3444/logo-ctds.png',image);fs.writeFileSync(htmlPath,html);
  const profile=fs.mkdtempSync(path.join(os.tmpdir(),'dmp-p44-chrome-'));
  // Exact minimal invocation confirmed with Chrome 158 on the user's Windows:
  // both the basic document and the complete, unchanged Alice HTML passed.
  const args=['--headless','--no-first-run','--no-default-browser-check','--enable-logging=stderr','--no-pdf-header-footer','--user-data-dir='+profile,'--print-to-pdf='+pdfPath,pathToFileURL(htmlPath).href];
  const chromeLog=path.join(out,name+'-chrome.log');let capture;
  console.log('Gerando PDF Chrome: '+name+' (limite de 30 segundos)...');
  try{capture=await capturePdf({executable:chrome,args,pdfPath,logPath:chromeLog,timeoutMs:30000});}
  catch(e){console.error('Diagnostico Chrome: '+chromeLog);if(fs.existsSync(chromeLog))console.error(fs.readFileSync(chromeLog,'utf8').split('\n').slice(-35).join('\n'));throw e;}
  finally{if(capture)try{fs.rmSync(profile,{recursive:true,force:true,maxRetries:4,retryDelay:200});}catch{console.log('Perfil temporário de teste preservado: '+profile);}else console.log('Perfil temporário de diagnostico preservado: '+profile);}
  const bytes=capture.bytes,doc=await PDFDocument.load(bytes),pages=doc.getPageCount();
  A.match(doc.getCreator()||'',/Chrom(?:e|ium)/i,'PDF must be produced by Chrome');
  const parser=new PDFParse({data:new Uint8Array(bytes)});let text;try{text=(await parser.getText()).text.normalize('NFKC').replace(/\s+/g,' ').trim();}finally{await parser.destroy();}
  if(name!=='before'){
   for(const page of doc.getPages()){const s=page.getSize();A.ok(Math.abs(s.width-595.28)<2&&Math.abs(s.height-841.89)<2,'A4 portrait');}
   A.doesNotMatch(text,/Objetivos e conteúdos|OBJETIVO_NAO|CONTEUDO_NAO|Histórico da criança/i);
   A.match(text,/Professor Danilo Modesto/);A.match(text,/\bTurmas\b/i);
   if(['alice','empty','consumed'].includes(name)){A.equal(pages,1,name+' must fit one page');A.doesNotMatch(text,/excede uma página/);}
   if(pages>1)A.match(text,/excede uma página A4/,'Overflow must be disclosed');
   if(name==='many_records'){A.ok(pages>1);A.match(text,/excede uma página A4/);A.match(text,/Turma Laranja 12/);A.equal((text.match(/Reposição individual realizada/g)||[]).length,36,'Every replacement preserved');A.equal((text.match(/Aula regular cancelada/g)||[]).length,36,'Every due event preserved');}
   if(name==='consumed')A.match(text,/Reposição consumida/);
   // No blank trailing pages: each extracted page must have real report text.
   const pageParser=new PDFParse({data:new Uint8Array(bytes)});try{const extracted=await pageParser.getText();for(const p of extracted.pages)A.ok(p.text.trim().length>20,'Blank PDF page');}finally{await pageParser.destroy();}
  }
  results.push({name,pages,pass:true,bytes:bytes.length,creator:doc.getCreator()||null,capture:capture.metadata});console.log('PASS CHROME '+name+': '+pages+' page(s)');
 }
 fs.writeFileSync(path.join(out,'P44_IMPRESSAO.json'),JSON.stringify({pass:true,revision:'R3',chrome:version,results,syntheticOnly:true},null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
