const React=require('react'),{createRoot}=require('react-dom/client');
const Annual=require('../components/retrospective/AnnualReview.tsx').default;
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
const fixed=Date.parse('2026-12-12T18:00:00.000Z');
const Original=Date;
window.Date=class extends Original {constructor(...args){super(...(args.length?args:[fixed]))}static now(){return fixed}};
const q=s=>document.querySelector(s);
const student={id:'fixture',name:'Marina Almeida',phone:'(19) 98765-4321',startDate:'2026-04-12',
 sessions:[{id:'s',date:'2026-05-22',source:'ATTENDANCE'}],
 assessments:[{id:'a',date:'2026-05-01',weight:70},{id:'b',date:'2026-10-01',weight:72}]};
const network=[],fetchFile=window.fetch.bind(window);
window.fetch=async (url,...args)=>{
 if(url==='/api/settings/annual-caption'&&args[0]?.method==='GET')
  return Response.json({ok:true,caption:null,revision:'none'});
 if(typeof url==='string'&&url.startsWith('blob:'))return fetchFile(url,...args);
 if(!Object.hasOwn(window.brandAssets,url))throw Error('Unexpected request '+url);
 network.push(url);
 return new Response(Uint8Array.from(atob(window.brandAssets[url]),v=>v.charCodeAt(0)));
};
async function wait(test,msg) {
 for(let i=0;i<350;i++){if(test())return;await delay(50)}
 throw Error(msg+' | '+(q('[role=status]')?.innerText||''));
}
const dedication='Obrigado pela confiança no meu trabalho em 2026.';
const approvedText=[
 'Preparei pra você uma retrospectiva dos seus treinos de 2026! 💪',
 'Te desejo uma excelente virada de ano! 🥂',
 'Muito obrigado pela confiança no meu trabalho durante todo este ano!',
 'Um grande abraço!'
].join('\n\n');
const send=()=>q('button[data-annual-send]');
const ready=()=>send()&&!send().disabled;
const input=(element,value)=>{
 Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(element,value);
 element.dispatchEvent(new Event('input',{bubbles:true}));
};

// All transfers in this fixture stay inside the disposable iframe, including on failure.
function transfers(){
 const tabs=[],destinations=[],copies=[],downloads=[],shares=[];
 let deny=false,pending=false,earlyNavigation=false;
 document.addEventListener('click',event=>{
  const a=event.target.closest('a');
  if(!a)return;
  event.preventDefault();
  if(a.download)downloads.push(a.href);
  else destinations.push(a.href);
 },true);
 window.open=(url='',target='_blank')=>{
  const tab={url,target,opener:window,closed:false,close(){this.closed=true},
   location:{replace(value){if(pending)earlyNavigation=true;destinations.push(value)}}};
  tabs.push(tab);
  return tab;
 };
 window.ClipboardItem=class {
  constructor(values){this.values=values;this.types=Object.keys(values)}
  static supports(type){return type==='image/png'}
  async getType(type){return this.values[type]}
 };
 Object.defineProperty(navigator,'clipboard',{value:{async write(items){
  copies.push(items);
  pending=true;
  await delay(25);
  pending=false;
  if(deny)throw new DOMException('Clipboard blocked by fixture','NotAllowedError');
 }}});
 if(innerWidth===390)Object.defineProperty(navigator,'userAgent',{value:navigator.userAgent+' Android'});
 Object.defineProperty(navigator,'share',{value:async payload=>{shares.push(payload)}});
 Object.defineProperty(navigator,'canShare',{value:payload=>payload.files?.length===1&&!!payload.text});

 async function compareCurrentPng(sent){
  const expected=new Uint8Array(await (await fetchFile(downloads.at(-1))).arrayBuffer());
  const actual=new Uint8Array(await sent.arrayBuffer());
  assert(sent.type==='image/png'&&actual.length===expected.length&&actual.every((b,i)=>b===expected[i]),'sent image differs from current PNG');
 }
 async function mobile(text){
  const before=counts(),n=shares.length;
  send().click();
  await wait(()=>shares.length>n,'mobile share');
  const payload=shares.at(-1);
  assert(counts()===before&&shares.length===n+1&&payload.text===text&&payload.files.length===1,'mobile payload');
  assert(payload.files[0].name==='Retrospectiva-2026-Marina-Almeida.png','mobile filename');
  await compareCurrentPng(payload.files[0]);
  await wait(ready,'sharing still busy');
 }

 async function success(text){
  await wait(ready,'send not ready');
  const count=destinations.length,opened=tabs.length,writes=copies.length,files=downloads.length;
  send().click();
  await wait(()=>destinations.length>count,'WhatsApp navigation');
  const tab=tabs.at(-1),items=copies.at(-1);
  assert(tabs.length===opened+1&&tab.target==='_blank'&&(!tab.url||tab.url==='about:blank')&&tab.opener===null,'isolated blank tab');
  const target=new URL(destinations.at(-1));
  assert(!earlyNavigation&&destinations.length===count+1&&target.origin==='https://wa.me'&&target.pathname==='/5519987654321','wrong or premature navigation');
  assert(target.searchParams.size===1&&target.searchParams.get('text')===text&&!target.hash,'message or extra URL data');
  assert(copies.length===writes+1&&items.length===1&&items[0].types.join(',')==='image/png','clipboard content');
  assert(downloads.length===files&&files>0,'send must not start a download');
  await compareCurrentPng(await items[0].getType('image/png'));
 }
 async function failure(){
  await wait(ready,'retry not ready');
  const count=destinations.length,opened=tabs.length,writes=copies.length,files=downloads.length;
  deny=true;
  try{
   send().click();
   await wait(()=>tabs.length>opened&&tabs.at(-1).closed,'rejected clipboard must close blank tab');
   assert(copies.length===writes+1&&tabs.length===opened+1&&!tabs.at(-1).url?.startsWith('https:'),'rejected clipboard');
   assert(destinations.length===count&&downloads.length===files,'failed copy caused navigation or download');
  }finally{deny=false}
 }
 const counts=()=>[tabs.length,copies.length,destinations.length,downloads.length].join('/');
 return {success,failure,counts,mobile,shared:()=>shares.length};
}
async function run(){
 const transfer=transfers();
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
 const art=q('details[data-annual-art]'),downloads=q('details[data-annual-downloads]');
 const t=q('textarea[aria-label="Mensagem final"]'),chat=q('textarea[aria-label="Mensagem do WhatsApp"]');
 assert(art&&!art.open&&art.contains(t)&&downloads&&!downloads.open&&downloads.contains(q('a[download]'))&&downloads.contains(images.btn()),'secondary actions must be collapsed');
 assert(initial.replace(/\s+/g,' ').includes(dedication)&&!initial.includes('Marina,')&&t.value.startsWith(dedication),'dedication without greeting');
 assert(chat.value===approvedText&&chat.offsetWidth>0&&send().offsetWidth>0&&document.querySelectorAll('button[data-annual-send]').length===1,'default WhatsApp editor and send action');
 await wait(ready,'initial image not ready');
 assert(transfer.counts()==='0/0/0/0'&&!transfer.shared(),'unexpected transfer on opening');
 art.querySelector('summary').click();
 downloads.querySelector('summary').click();
 assert(art.open&&downloads.open,'expand secondary actions');
 const checkLayout=()=>{
  const d=q('dialog');
  for(const el of [d,t,chat,send(),q('img'),q('a[download]'),q('dialog button'),q('label')]){
   const b=el.getBoundingClientRect();
   assert(b.width>20&&b.height>10&&b.left>=-1&&b.right<=innerWidth+1,'bounds '+el.tagName+' '+JSON.stringify(b));
  }
  assert(d.scrollWidth<=d.clientWidth+1&&document.documentElement.scrollWidth<=innerWidth,'overflow');
 };
 checkLayout();
 if(innerWidth===390)await images.failure();
 png.push(await images.compare('initial'));
 if(innerWidth===390)await transfer.mobile(approvedText);
 const custom='Feliz 2027! 💪\n\nSaúde & força + dedicação 🥂';
 if(innerWidth===1280){
  await transfer.success(approvedText);
  await transfer.failure();
  const previous=q('a[download]').href,before=t.value;
  input(chat,'   ');
  await wait(()=>send().disabled,'blank WhatsApp text must block sending');
  input(chat,custom);
  await delay(450);
  assert(chat.value===custom&&t.value===before&&q('a[download]')?.href===previous&&await pdf()===initial,'WhatsApp edit changed the artwork');
 }
 if(innerWidth===390||innerWidth===1280){
  const previous=q('a[download]').href;
  const change=v=>input(t,v);
  const verifyCancelled=await images.invalidate(change);
  await delay(40);
  assert(!q('a[download]'),'stale export');
  assert(!ready(),'stale image can be sent');
  change('Marina, parabéns pela sua dedicação!');
  q('input[type=checkbox]').click();
  await wait(()=>q('a[download]')&&q('a[download]').href!==previous,'edit');
  const updated=await pdf();
  verifyCancelled();
  assert(updated.includes('parabéns pela sua dedicação!')&&!updated.includes('70,0 kg')&&!updated.includes('substituída'),'message and privacy');
  assert(chat.value===(innerWidth===1280?custom:approvedText),'dedication changed WhatsApp text');
  await wait(ready,'edited image not ready');
  checkLayout();
  png.push(await images.compare('edited'));
  if(innerWidth===1280)await transfer.success(custom);
  if(innerWidth===390)await transfer.mobile(approvedText);
  change('   ');
  await wait(()=>Array.from(document.querySelectorAll('[role=status]')).some(el=>el.textContent.includes('Escreva')),'empty text');
  assert(!q('a[download]'),'empty download');
  assert(images.btn().disabled,'PNG blocked for empty text');
  assert(!ready(),'empty dedication can be sent');
  art.querySelector('textarea+div button').click();
  await wait(()=>q('a[download]'),'reset');
  assert((await pdf()).replace(/\s+/g,' ').includes(dedication),'restored');
 }
 q('dialog button').click();
 await wait(()=>!q('dialog'),'close');
 if(innerWidth===1280){
  const before=transfer.counts(),oldButton=q('#root button');
  root.render(React.createElement(Annual,{key:'missing',student:{...student,id:'missing',phone:''}}));
  await wait(()=>!oldButton.isConnected&&q('#root button'),'student without phone');
  q('#root button').click();
  await wait(()=>q('dialog[open] img')?.naturalWidth>500&&q('a[download]'),'preview without phone');
  assert(send()?.disabled&&q('textarea[aria-label="Mensagem do WhatsApp"]').value===approvedText,'invalid recipient or stale text');
  send().click();
  assert(transfer.counts()===before,'transfer without phone');
  q('dialog button').click();
  await wait(()=>!q('dialog'),'close without phone');
 }
 assert(transfer.shared()===(innerWidth===390?2:0),'unexpected native sharing');
 assert(JSON.stringify(student)===original,'mutation');
 assert(network.length===2,'local assets');
 return png;
}
run().then(png=>window.done({pass:true,errors:[],png})).catch(e=>window.done({pass:false,errors:[String(e.stack||e).slice(0,650)]}));
