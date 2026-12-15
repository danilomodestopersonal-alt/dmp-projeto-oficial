'use strict';
// Executable Chrome measurements against real React components and production CSS.
// P45 before/after, four exact iframe viewports, synthetic records, no endpoint.
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process'),{pathToFileURL}=require('node:url');
const React=require('react'),{renderToStaticMarkup:render}=require('react-dom/server'),{PDFParse}=require('pdf-parse'),ts=require('typescript');
const H=require('./p46-harness.cjs'),{captureReady}=require('./p46-chrome-ready.cjs');
function moduleCss(text,prefix){const globals=[];return text.replace(/:global\(([^)]+)\)/g,(_,s)=>'GLOBALTOKEN'+(globals.push(s)-1)).replace(/\.([A-Za-z][\w-]*)/g,'.'+prefix+'$1').replace(/GLOBALTOKEN(\d+)/g,(_,i)=>globals[Number(i)]);}
function documents(out){
 const original=H.components(true),current=H.components(),noop=()=>{};
 const source=H.read('components/DmpApp.tsx');const ast=ts.createSourceFile('app.tsx',source,99,true,4);let nav;
 function visit(n){if(ts.isJsxElement(n)&&n.openingElement.getText(ast).includes('className="student-profile-primary-tabs"'))nav=n.getText(ast);ts.forEachChild(n,visit)}visit(ast);A.ok(nav);
 const Tabs=H.compile('function Tabs(){return ('+nav+');}',{wideWorkspace:false,tab:'summary',setTab:noop,tabLabel:current.tabLabel},'Tabs');
 const load=H.loader(),theme=load('components/visual-modules/common.ts').commonCss('alunos')+load('components/visual-modules/alunos.ts').alunosCss;
 const image='data:image/jpeg;base64,'+fs.readFileSync(path.join(H.root,'public/logo-danilo.jpg')).toString('base64');
 const fontCss="@font-face{font-family:DMPHomeInter;src:url(data:font/woff2;base64,"+fs.readFileSync(path.join(H.root,'public/fonts/dmp-home-inter-latin.woff2')).toString('base64')+") format('woff2');font-weight:100 900;font-display:swap}";
 const oldCss=fontCss+H.old('app/globals.css')+moduleCss(H.old('components/students/StudentNotebook.module.css'),'nb_')+moduleCss(H.old('components/navigation/LogoPresentation.module.css'),'logo_');
 const newCss=fontCss+H.read('app/globals.css')+moduleCss(H.read('components/students/StudentNotebook.module.css'),'nb_')+moduleCss(H.read('components/navigation/PageNavigation.module.css'),'nav_');
 const cases=[];
 for(const width of [320,390,768,1280])for(const variant of ['standard','long','missing'])for(const before of [true,false]){
  const student=H.fixture();if(variant==='long')student.name='Aluno Sintético com Nome Completo Muito Longo '+ 'Sobrenome'.repeat(12);if(variant==='missing'){student.startDate='';student.phone='';}
  const C=before?original:current,identity=render(React.createElement(C.StudentProfileIdentity,{student,onEdit:noop,onRegisterWorkout:noop,onRegisterAttendance:noop}));
  const header=render(React.createElement(C.Header,{title:before?student.name:'Caderno do aluno',back:noop}));
  const body=header+(before?render(React.createElement(H.EvolutionReport,{students:[student],initialStudent:student.id})):'' )+'<section class="content student-profile-page nb_notebook"><section class="student-profile-command"><div class="student-profile-command-main">'+identity+render(React.createElement(Tabs))+'</div></section></section>';
  const html='<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+(before?oldCss:newCss)+'</style><body><div data-dmp-module="alunos"><style>'+theme+'</style><main class="app-page">'+body.replaceAll('/logo-danilo.jpg',image)+'</main></div></body></html>';
  const name=(before?'before':'after')+'_'+variant+'_'+width;
  fs.writeFileSync(path.join(out,name+'.html'),html);cases.push({name,width,height:1400,before,variant,student,html});
 }
 // Header used by workout/session screens also retains arbitrary long titles.
 for(const width of [320,1280]){
  const name='equivalent_header_'+width;
  const body=render(React.createElement(H.Nav.default,{title:'Treino do Aluno Sintético com Nome Completo Longo',back:noop,titleClassName:'workout-student-header-title'}))+render(React.createElement(H.Nav.BackLink,{href:'/app?home=1',children:'Voltar ao DMP'}));
  const html='<!doctype html><html><meta charset="utf-8"><style>'+newCss+'</style><body>'+body.replaceAll('/logo-danilo.jpg',image)+'</body></html>';
  cases.push({name,width,height:900,headerOnly:true,html});fs.writeFileSync(path.join(out,name+'.html'),html);
 }
 const script=`const cases=${JSON.stringify(cases).replace(/</g,'\\u003c')}; const results=[]; window.__DMP_P46_LAYOUT_STATE={complete:false,results:[]};
 function check(frame,test){
 const d=frame.contentDocument,w=frame.contentWindow,errors=[],rect=e=>e.getBoundingClientRect();
 const ok=(v,m)=>{if(!v)errors.push(m)};ok(w.innerWidth===test.width,'viewport');
 const header=d.querySelector('.topbar'),hr=rect(header),img=header.querySelector('img');
 const record={name:test.name,width:test.width,variant:test.variant,before:test.before,headerOnly:test.headerOnly,headerHeight:hr.height,logoWidth:rect(img).width,pass:true};
 if(!test.before){
 ok(d.documentElement.scrollWidth<=test.width+1,'horizontal overflow');
 ok(hr.height<=80,'compact header');ok(rect(img).width<=(test.width<=600?76:104)+1,'small logo');
 const back=header.querySelector('button');ok(back&&rect(back).height>=(test.width<=600?44:36),'back target');ok(back.getAttribute('type')==='button','button not submit');
 for(const el of header.querySelectorAll('button,strong,a')){const r=rect(el);ok(r.left>=-1&&r.right<=test.width+1,'header bounds');ok(el.scrollWidth<=el.clientWidth+1,'header text wrap');}
 if(test.headerOnly){const link=d.querySelector('body>a');ok(link.getAttribute('href')==='/app?home=1','link destination');ok(w.getComputedStyle(back).borderRadius===w.getComputedStyle(link).borderRadius,'consistent back style');}
 }
 if(!test.headerOnly){
 const card=d.querySelector('.student-profile-command'),name=d.querySelector('.student-profile-identity-content h1');record.cardTop=rect(card).top;
 if(!test.before){
 ok(name.textContent===test.student.name,'complete student name');ok(name.scrollWidth<=name.clientWidth+1&&name.scrollHeight<=name.clientHeight+1,'name not clipped');
 ok(!header.textContent.includes(test.student.name),'no duplicate name');
 const labels=[...d.querySelectorAll('.student-profile-command-contact button')].map(e=>e.textContent);
 for(const label of ['Registrar treino','Registrar presença','Editar cadastro','Relatório de Evolução'])ok(labels.includes(label),'action '+label);
 ok(d.querySelectorAll('.student-profile-primary-tabs button').length===7,'seven original tabs');
 const active=d.querySelector('.student-profile-primary-tabs button.active');ok(w.getComputedStyle(active.querySelector('strong')).color===w.getComputedStyle(active).color,'selected tab readable foreground');
 const date=d.querySelector('.nb_startDate'),tenure=date.parentElement.querySelector('strong');ok(rect(date).top>=rect(tenure).bottom-1,'date below tenure');
 ok(date.textContent===(test.variant==='missing'?'Data de início não cadastrada':'Desde: 01/05/2025'),'registered date');
 for(const el of d.querySelectorAll('.student-profile-command button,.student-profile-command a')){const r=rect(el);ok(r.width>20&&r.height>=30,'action visible');ok(r.left>=0&&r.right<=test.width+1,'action bounds');ok(el.scrollWidth<=el.clientWidth+1,'action text overflow');}
 }
 }
 record.errors=errors;record.pass=errors.length===0;results.push(record);window.__DMP_P46_LAYOUT_STATE={complete:false,results};
 if(results.length===cases.length){
 for(const after of results.filter(x=>!x.before&&!x.headerOnly)){const before=results.find(x=>x.before&&x.width===after.width&&x.variant===after.variant);if(!(after.cardTop<before.cardTop&&after.headerHeight<before.headerHeight)){after.pass=false;after.errors.push('content must move up');}}
 const main=document.querySelector('main');for(const r of results){const p=document.createElement('p');p.textContent=r.name+': '+(r.pass?'PASS':'FAIL '+r.errors.join('; '))+' | header '+r.headerHeight.toFixed(1)+' | card '+(r.cardTop??0).toFixed(1);main.append(p);}
 const h=document.createElement('h2');h.textContent=results.every(r=>r.pass)?'P46_LAYOUT_OK':'P46_LAYOUT_FAILED';main.append(h);window.__DMP_P46_LAYOUT_STATE={complete:true,results};
 }
 }
 for(const test of cases){const frame=document.createElement('iframe');frame.width=test.width;frame.height=test.height;frame.style.border='0';frame.onload=async()=>{try{await frame.contentDocument.fonts.ready;check(frame,test)}catch(e){window.__DMP_P46_LAYOUT_STATE={complete:true,results,error:test.name+' '+e.message};document.querySelector('main').append('P46_LAYOUT_FAILED '+test.name+' '+e.message)}};frame.srcdoc=test.html;document.body.append(frame);}`;
 const file=path.join(out,'layout.html');fs.writeFileSync(file,'<!doctype html><html><meta charset="utf-8"><style>@media print{iframe{display:none}}body{font:12px Arial}main{padding:10px}</style><body><main><h1>P46 — Chrome: componentes reais antes/depois</h1></main><script>'+script+'</script></body></html>');return{file,cases:cases.map(c=>c.name)};
}
function chromePath(){
 const candidates=[process.env.DMP_CHROME_PATH,...['PROGRAMFILES','PROGRAMFILES(X86)','LOCALAPPDATA'].map(k=>process.env[k]&&path.join(process.env[k],'Google','Chrome','Application','chrome.exe')),'/usr/bin/google-chrome','/usr/bin/chromium'];
 for(const file of candidates.filter(Boolean)){if(!fs.existsSync(file))continue;if(process.platform==='win32'||cp.spawnSync(file,['--version'],{timeout:10000}).status===0)return file;}
 throw Error('Chrome indisponível. A validação visual é obrigatória; commit e push bloqueados.');
}
async function run(){
 const out=path.resolve(process.argv[2]||fs.mkdtempSync(path.join(os.tmpdir(),'dmp-p46-layout-')));fs.mkdirSync(out,{recursive:true});
 const {file,cases}=documents(out);
 if(process.argv.includes('--generate-only')){console.log('HTML sintético gerado; NÃO constitui PASS do Chrome.');return;}
 const executable=chromePath(),pdfPath=path.join(out,'layout.pdf');
 await require('./p46-chrome-ready-test.cjs').run(executable,path.join(out,'EXECUTOR'));
 const capture=await captureReady({executable,file,pdfPath,logPath:path.join(out,'chrome.log'),expected:cases});
 const parser=new PDFParse({data:new Uint8Array(capture.bytes)});let text;try{text=(await parser.getText()).text;}finally{await parser.destroy();}
 A.match(text,/P46_LAYOUT_OK/,'Chrome must complete measurements before printing');A.doesNotMatch(text,/FAIL/);
 for(const name of cases)A.match(text,new RegExp(name+':\\s*PASS'));
 fs.writeFileSync(path.join(out,'P46_LAYOUT.json'),JSON.stringify({pass:true,revision:'R2',syntheticOnly:true,cases,executable,capture:capture.metadata},null,2));
 console.log('PASS P46 Chrome R2: 26 medicoes concluidas ANTES do PDF; 320/390/768/1280px; nomes, datas, acoes e navegacao preservados.');
}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1;});
module.exports={documents};
