'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{captureReady,validateReady}=require('./p46-chrome-ready.cjs');
async function run(executable,out){
 fs.mkdirSync(out,{recursive:true});
 const good={complete:true,results:[{name:'delayed',pass:true,errors:[]}]};
 for(const bad of [null,{complete:false,results:[]},{...good,results:[]},{...good,results:[{name:'wrong',pass:true,errors:[]}]},{...good,results:[{name:'delayed',pass:false,errors:['overflow']}]},{...good,results:[good.results[0],good.results[0]]}])A.throws(()=>validateReady(bad,['delayed']));
 async function capture(name,script,expected,timeoutMs=10000){const file=path.join(out,name+'.html'),pdfPath=path.join(out,name+'.pdf');fs.writeFileSync(file,'<!doctype html><html><meta charset="utf-8"><body><h1>Titulo inicial sem medicoes</h1><script>'+script+'</script></body></html>');return captureReady({executable,file,pdfPath,logPath:path.join(out,name+'.log'),expected,timeoutMs});}
 const start=Date.now();const delayed=await capture('delayed',`window.__DMP_P46_LAYOUT_STATE={complete:false,results:[]};setTimeout(()=>{document.body.append('DELAYED_MEASUREMENTS_COMPLETE');window.__DMP_P46_LAYOUT_STATE=${JSON.stringify(good)}},1200)`,['delayed']);A.ok(Date.now()-start>=1200);A.equal(delayed.metadata.results[0].name,'delayed');
 const parser=new(require('pdf-parse').PDFParse)({data:new Uint8Array(delayed.bytes)});try{A.match((await parser.getText()).text,/DELAYED_MEASUREMENTS_COMPLETE/)}finally{await parser.destroy()}
 await A.rejects(capture('failed',`window.__DMP_P46_LAYOUT_STATE={complete:true,results:[{name:'bad',pass:false,errors:['synthetic overflow']}]}`,['bad']),/Layout reprovado/);A.ok(!fs.existsSync(path.join(out,'failed.pdf')));
 await A.rejects(capture('incomplete','window.__DMP_P46_LAYOUT_STATE={complete:false,results:[]}', ['missing'],2000),/nao terminaram|Tempo limite/);A.ok(!fs.existsSync(path.join(out,'incomplete.pdf')));
 fs.writeFileSync(path.join(out,'P46_EXECUTOR.json'),JSON.stringify({pass:true,delayedCaptureAfterReady:true,rejectsIncomplete:true,rejectsFailedLayout:true,syntheticOnly:true,product:delayed.metadata.product},null,2));
 console.log('PASS P46 R2 executor: captura espera medicoes atrasadas; erro, caso ausente e resultado incompleto impedem PDF.');
}
module.exports={run};
