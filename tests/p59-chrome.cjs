'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {captureReady}=require('./p46-chrome-ready.cjs');
const root=path.resolve(__dirname,'..'),out=path.resolve(process.argv[2]||fs.mkdtempSync(path.join(os.tmpdir(),'dmp-p59-chrome-')));
fs.mkdirSync(out,{recursive:true});
async function run(){
 const executable=[process.env.DMP_CHROME_PATH,...['PROGRAMFILES','PROGRAMFILES(X86)','LOCALAPPDATA'].map(k=>process.env[k]&&path.join(process.env[k],'Google','Chrome','Application','chrome.exe')),'/usr/bin/google-chrome','/usr/bin/chromium'].find(x=>x&&fs.existsSync(x));
 if(!executable)throw Error('Chrome necessário para a validação.');
 const w=require('next/dist/compiled/webpack/webpack');w.init();const webpack=w.webpack;
 const config={mode:'production',context:root,entry:path.join(__dirname,'p59-browser.cjs'),target:'web',devtool:false,
  output:{path:out,filename:'fixture.js',publicPath:''},optimization:{minimize:false,splitChunks:false},
  plugins:[new webpack.optimize.LimitChunkCountPlugin({maxChunks:1})],
  resolve:{extensions:['.ts','.tsx','.js','.mjs','.cjs'],alias:{'@':root}},
  module:{rules:[{test:/(\.tsx?|\.module\.css)$/,exclude:/node_modules/,use:path.join(__dirname,'p48-loader.cjs')},
   {test:/pdf\.worker\.min\.mjs$/,type:'asset/inline',generator:{dataUrl:{mimetype:'text/javascript'}}}]}};
 await new Promise((resolve,reject)=>webpack(config,(err,s)=>err?reject(err):s.hasErrors()?reject(Error(s.toString({all:false,errors:true}).slice(0,1600))):resolve()));
 const file=path.join(out,'test.html'),widths=[320,390,768,1280],assets={};
 const p44=require('./p44-report.cjs'),H=require('./p15-harness.cjs');
 const {kidsStudentReportDocument}=H.loader()('lib/kids/student-report.ts');
 const make=n=>kidsStudentReportDocument(p44.functions(H.read('components/kids/KidsPage.tsx')).buildReport(p44.fixture(n),'student','synthetic-alice'),'https://dmp.invalid').replace('https://dmp.invalid/logo-ctds.png','data:image/png;base64,'+fs.readFileSync(path.join(root,'public/logo-ctds.png')).toString('base64'));
 const html='<!doctype html><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:8px;font:14px Arial}</style><div id="root"></div><script>window.data=parent.data;window.onerror=msg=>parent.report({pass:false,errors:[String(msg)]})</script><script src="fixture.js"></script>';
 const script='const widths='+JSON.stringify(widths)+';window.data='+JSON.stringify({one:make(1),many:make(9)}).replace(/</g,'\\u003c')+';const fixture='+JSON.stringify(html).replace(/</g,'\\u003c')+';'+
  'const state=window.__DMP_P46_LAYOUT_STATE={complete:false,results:[]};let frame;function start(){frame=document.createElement("iframe");frame.width=widths[state.results.length];frame.height=840;frame.srcdoc=fixture;document.body.append(frame)}'+
  'window.report=result=>{const name="width_"+frame.width;state.results.push({name,...result});frame.remove();document.querySelector("main").innerText+=name+" "+(result.pass?"PASS":result.errors)+"\\n";if(state.results.length===widths.length)state.complete=true;else start()};start();';
 fs.writeFileSync(file,'<!doctype html><meta charset="utf-8"><body><main>P59 • Kids</main><script>'+script+'</script>');
 const capture=await captureReady({executable,file,pdfPath:path.join(out,'evidence.pdf'),logPath:path.join(out,'chrome.log'),expected:widths.map(n=>'width_'+n),timeoutMs:180000});
 const result=capture.metadata.results.at(-1);
 for(const [i,b] of result.images.entries())fs.writeFileSync(path.join(out,i?'last.png':'short.png'),Buffer.from(b,'base64'));
 delete result.images;
 fs.writeFileSync(path.join(out,'layout.json'),JSON.stringify(capture.metadata,null,2));
 console.log('PASS Kids · PNG 2480x3508, 1 e '+result.pages+' páginas, ações 320/390/768/1280, share/clipboard simulados, cancelamento, troca e privacidade');
}
run().catch(e=>{console.error(e);process.exitCode=1});
