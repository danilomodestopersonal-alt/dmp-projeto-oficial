const React=require('react'),{createRoot}=require('react-dom/client');
const Annual=require('../components/retrospective/AnnualReview.tsx').default;
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
const fixed=Date.parse('2026-12-12T18:00:00.000Z');
const Original=Date;
window.Date=class extends Original {constructor(...args){super(...(args.length?args:[fixed]))}static now(){return fixed}};
const q=s=>document.querySelector(s);
const student={id:'fixture',name:'Marina Almeida',startDate:'2026-04-12',
 sessions:[{id:'s',date:'2026-05-22',source:'ATTENDANCE'}],
 assessments:[{id:'a',date:'2026-05-01',weight:70},{id:'b',date:'2026-10-01',weight:72}]};
const network=[],fetchFile=window.fetch.bind(window);
window.fetch=async (url,...args)=>{
 if(typeof url==='string'&&url.startsWith('blob:'))return fetchFile(url,...args);
 if(!Object.hasOwn(window.brandAssets,url))throw Error('Unexpected request '+url);
 network.push(url);
 return new Response(Uint8Array.from(atob(window.brandAssets[url]),v=>v.charCodeAt(0)));
};
async function wait(test,msg) {
 for(let i=0;i<350;i++){if(test())return;await delay(50)}
 throw Error(msg+' | '+(q('[role=status]')?.innerText||''));
}
async function run(){
 const images=require('./p49-browser.cjs')({q,assert,wait,delay,fetchFile}),png=[];
 const original=JSON.stringify(student),root=createRoot(q('#root'));
 root.render(React.createElement(Annual,{student}));
 await wait(()=>q('button'),'launch');
 assert(!network.length,'premature asset load');
 q('button').click();
 await wait(()=>q('dialog[open] img')?.naturalWidth>500&&q('a[download]'),'preview');
 const pdf=async()=>{
  const a=q('a[download]');
  assert(a.download==='Retrospectiva-2026-Marina-Almeida.pdf','filename');
  const raw=new Uint8Array(await (await fetchFile(a.href)).arrayBuffer());
  assert(String.fromCharCode(...raw.slice(0,5))==='%PDF-','export');
  const js=await import('pdfjs-dist/legacy/build/pdf.mjs');
  const task=js.getDocument({data:raw});
  try {
   const doc=await task.promise;
   assert(doc.numPages===1,'page count');
   const page=await doc.getPage(1),v=page.getViewport({scale:1});
   assert(v.height>v.width,'portrait');
   const actual=(await page.getTextContent()).items.map(x=>x.str||'').join(' ');
   assert(actual===q('img').alt,'preview and download differ');
   return actual;
  } finally {await task.destroy();}
 };
 const initial=await pdf();
 assert(initial.includes('Marina Almeida')&&initial.includes('70,0 kg')&&initial.includes('72,0 kg'),'student and comparisons');
 const checkLayout=()=>{
  const d=q('dialog');
  for(const el of [d,q('textarea'),q('img'),q('a[download]'),q('dialog button'),q('label')]){
   const b=el.getBoundingClientRect();
   assert(b.width>20&&b.height>10&&b.left>=-1&&b.right<=innerWidth+1,'bounds '+el.tagName+' '+JSON.stringify(b));
  }
  assert(d.scrollWidth<=d.clientWidth+1&&document.documentElement.scrollWidth<=innerWidth,'overflow');
 };
 checkLayout();
 if(innerWidth===390)await images.failure();
 png.push(await images.compare('initial'));
 if(innerWidth===390||innerWidth===1280){
  const previous=q('a[download]').href,t=q('textarea');
  const change=v=>{Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(t,v);t.dispatchEvent(new Event('input',{bubbles:true}))};
  const verifyCancelled=await images.invalidate(change);
  await delay(40);
  assert(!q('a[download]'),'stale export');
  change('Marina, parabéns pela sua dedicação!');
  q('input[type=checkbox]').click();
  await wait(()=>q('a[download]')&&q('a[download]').href!==previous,'edit');
  const updated=await pdf();
  verifyCancelled();
  assert(updated.includes('parabéns pela sua dedicação!')&&!updated.includes('70,0 kg')&&!updated.includes('substituída'),'message and privacy');
  checkLayout();
  png.push(await images.compare('edited'));
  change('   ');
  await wait(()=>q('[role=status]').textContent.includes('Escreva'),'empty text');
  assert(!q('a[download]'),'empty download');
  assert(images.btn().disabled,'PNG blocked for empty text');
  q('textarea+div button').click();
  await wait(()=>q('a[download]'),'reset');
  assert((await pdf()).includes('obrigado pela confiança'),'restored');
 }
 q('dialog button').click();
 await wait(()=>!q('dialog'),'close');
 assert(JSON.stringify(student)===original,'mutation');
 assert(network.length===2,'local assets');
 return png;
}
run().then(png=>window.done({pass:true,errors:[],png})).catch(e=>window.done({pass:false,errors:[String(e.stack||e).slice(0,650)]}));
