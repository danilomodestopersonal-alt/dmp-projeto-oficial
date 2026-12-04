'use strict';
// Real React components and current production CSS; synthetic data only.
// Browser measurements use fixed iframe viewports, independent of Chrome's
// minimum window width. The proven P44 minimal PDF executor is reused unchanged.
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process'),{pathToFileURL}=require('node:url');
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server'),{PDFParse}=require('pdf-parse');
const H=require('./p15-harness.cjs'),{fixture}=require('./p45-receipt-harness.cjs'),{capturePdf}=require('./p44-pdf-process.cjs');
function documents(out){
 const styles=new Proxy({},{get:(_,k)=>'p45_'+String(k)});
 const load=H.loader({'./OtherReceipts.module.css':{__esModule:true,default:styles}});
 const Summary=load('components/financeiro/OtherReceiptsSummary.tsx').default,Editor=load('components/financeiro/OtherReceiptEditor.tsx').default;
 const data=fixture();data.otherReceipts[0].description='Recebimento com descrição longa e todos os detalhes preservados, sem cortes nem reticências. '.repeat(3);
 data.otherReceipts[0].note='Observação complementar\nSegunda linha preservada.';
 data.otherReceipts.push({...data.otherReceipts[0],id:'synthetic-longword',date:'2026-12-02',description:'X'.repeat(200),amount:10000,note:''});
 const total=data.otherReceipts.reduce((n,r)=>n+r.amount,0),editing={data,disabled:false,onSaving:()=>{},onSaved:()=>{}};
 const summary=renderToStaticMarkup(React.createElement(Summary,{receipts:data.otherReceipts,total,editing}));
 const editor=renderToStaticMarkup(React.createElement(Editor,{receipt:data.otherReceipts[0],editing,onClose:()=>{}}));
 const css=H.read('app/globals.css')+'\n'+H.read('components/financeiro/OtherReceipts.module.css').replace(/\.([A-Za-z][\w-]*)/g,'.p45_$1');
 const page=body=>'<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+css+'\nbody{padding:12px}</style><body>'+body+'</body></html>';
 const cases=[['desktop',1120,900,summary,false],['mobile',390,844,summary,false],['small_mobile',320,700,summary,false],['editor_mobile',390,844,editor,true],['editor_desktop',1120,900,editor,true]];
 const payload=cases.map(([name,width,height,body,dialog])=>{const html=page(body);fs.writeFileSync(path.join(out,name+'.html'),html);return {name,width,height,dialog,html};});
 // No endpoint, persistence or browser account is used by this document.
 const script=`const cases=${JSON.stringify(payload).replace(/</g,'\\u003c')};
 const results=[];
 function check(frame,test){
  const d=frame.contentDocument,w=frame.contentWindow,errors=[];
  const ok=(value,message)=>{if(!value)errors.push(message)};
  const rect=e=>e.getBoundingClientRect();
  ok(w.innerWidth===test.width,'viewport');
  ok(d.documentElement.scrollWidth<=test.width+1,'horizontal overflow');
  if(!test.dialog){
   const rows=[...d.querySelectorAll('.p45_row')];ok(rows.length===3,'all records');
   ok(d.body.textContent.includes('Recebimento sem descrição'),'missing description fallback');
   ok(d.body.textContent.includes('X'.repeat(200)),'long text');
   ok(d.body.textContent.includes('10.145,40'),'unchanged total');
   rows.forEach(row=>{const text=row.querySelector('.p45_text'),amount=row.querySelector('.p45_amount'),button=row.querySelector('button');
    const t=rect(text),a=rect(amount),b=rect(button),r=rect(row);
    ok(t.right<=a.left+1,'amount overlaps description');
    ok(Math.abs(a.right-(test.width<=600?r.right:b.left-16))<2,'amount right alignment');
    ok(b.width>=40&&b.height>=24&&!button.disabled,'edit action visible');
    ok(text.scrollWidth<=text.clientWidth+1,'long text overflow');
    ok(w.getComputedStyle(text.querySelector('strong')).fontSize==='14px','readable font');
    if(test.width<=600)ok(a.bottom<=b.top+1,'mobile button overlap');
   });
  }else{
   const form=d.querySelector('form'),r=rect(form);ok(r.left>=0&&r.right<=test.width+1,'dialog width');
   ok(d.querySelectorAll('input').length===1&&d.querySelectorAll('textarea').length===1,'only descriptive fields');
   ok(d.body.textContent.includes('Valor e data vinculados'),'financial restriction visible');
   for(const e of d.querySelectorAll('input,textarea,button')){const b=rect(e);ok(b.left>=r.left&&b.right<=r.right+1,'field overflow');}
   ok(d.querySelector('form').getAttribute('aria-modal')==='true','accessible dialog');
  }
  const p=document.createElement('p');p.textContent=test.name+': '+(errors.length?'FAIL '+errors.join('; '):'PASS');document.querySelector('main').append(p);
  results.push({name:test.name,pass:!errors.length});
  if(results.length===cases.length){const h=document.createElement('h2');h.textContent=results.every(r=>r.pass)?'P45_LAYOUT_OK':'P45_LAYOUT_FAILED';document.querySelector('main').append(h);}
 }
 for(const test of cases){const frame=document.createElement('iframe');frame.width=test.width;frame.height=test.height;frame.style.border='0';frame.onload=()=>{try{check(frame,test)}catch(e){document.querySelector('main').append('P45_LAYOUT_FAILED '+test.name+' '+e.message)}};frame.srcdoc=test.html;document.body.append(frame);}`;
 const html='<!doctype html><html><meta charset="utf-8"><style>@media print{iframe{display:none}}body{font:14px Arial}main{padding:20px}</style><body><main><h1>P45 — Medições reais no Chrome</h1><p>Dados sintéticos; componentes e CSS de produção.</p></main><script>'+script+'</script></body></html>';
 const file=path.join(out,'layout.html');fs.writeFileSync(file,html);return {file,cases:cases.map(c=>c[0])};
}
function chromePath(){
 const candidates=[process.env.DMP_CHROME_PATH,...['PROGRAMFILES','PROGRAMFILES(X86)','LOCALAPPDATA'].map(k=>process.env[k]&&path.join(process.env[k],'Google','Chrome','Application','chrome.exe')),'/usr/bin/google-chrome','/usr/bin/chromium'];
 for(const file of candidates.filter(Boolean)){if(!fs.existsSync(file))continue;if(process.platform==='win32'||cp.spawnSync(file,['--version'],{timeout:10000}).status===0)return file;}
 throw Error('Chrome indisponível. A validação visual é obrigatória; commit e push bloqueados.');
}
async function run(){
 const out=path.resolve(process.argv[2]||fs.mkdtempSync(path.join(os.tmpdir(),'dmp-p45-layout-')));fs.mkdirSync(out,{recursive:true});
 const {file,cases}=documents(out);
 if(process.argv.includes('--generate-only')){console.log('HTML sintético gerado; NÃO constitui PASS do Chrome.');return;}
 const executable=chromePath(),profile=fs.mkdtempSync(path.join(os.tmpdir(),'dmp-p45-chrome-')),pdfPath=path.join(out,'layout.pdf');let capture;
 try{
  capture=await capturePdf({executable,args:['--headless','--no-first-run','--no-default-browser-check','--enable-logging=stderr','--no-pdf-header-footer','--user-data-dir='+profile,'--print-to-pdf='+pdfPath,pathToFileURL(file).href],pdfPath,logPath:path.join(out,'chrome.log'),timeoutMs:30000});
  const parser=new PDFParse({data:new Uint8Array(capture.bytes)});let text;try{text=(await parser.getText()).text;}finally{await parser.destroy();}
  A.match(text,/P45_LAYOUT_OK/,'Chrome must execute all real layout measurements');A.doesNotMatch(text,/FAIL/);
  for(const name of cases)A.match(text,new RegExp(name+':\\s*PASS'));
  fs.writeFileSync(path.join(out,'P45_LAYOUT.json'),JSON.stringify({pass:true,syntheticOnly:true,cases,executable,capture:capture.metadata},null,2));
  console.log('PASS P45 Chrome: desktop, 390px/320px, long/missing description, total, buttons, financial restriction and responsive editor.');
 }finally{if(capture)try{fs.rmSync(profile,{recursive:true,force:true,maxRetries:4,retryDelay:200});}catch{}else console.log('Perfil temporário preservado para diagnóstico: '+profile);}
}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1;});
module.exports={documents};
