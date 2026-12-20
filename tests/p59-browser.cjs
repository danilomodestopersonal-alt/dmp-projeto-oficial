const React=require('react'),{createRoot}=require('react-dom/client');
const {flushSync}=require('react-dom');
const {pages59}=require('../lib/kids/png59');
const Action=require('../components/kids/KidsImage59').default;
const styles=require('../components/kids/KidsImage59.module.css').default;
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const assert=(a,x)=>{if(!a)throw Error(x)};
const wait=async(fn,msg)=>{for(let i=0;i<500;i++){if(fn())return;await pause(20)}throw Error(msg+' '+document.body.innerText.slice(-225))};
const label=x=>[...document.querySelectorAll('button')].find(b=>b.innerText===x);
const click=async x=>{await wait(()=>label(x)&&!label(x).disabled,x);label(x).click();await pause(15)};
async function check(){
 const root=createRoot(document.querySelector('#root'));
 const {one,many}=window.data;
 const prevent=()=>{throw Error('Unexpected network')};
 window.fetch=prevent;
 let downloads=0,shares=0,clips=0,deny=false;
 HTMLAnchorElement.prototype.click=function(){assert(this.download.endsWith('.png'),'unexpected destination');downloads++};
 const fake=(key,value)=>Object.defineProperty(navigator,key,{configurable:true,value});
 fake('clipboard',{write:async files=>{if(deny)throw Error('denied');assert((await files[0].getType('image/png')).size>10000,'not a PNG');clips++}});
 fake('share',async({files,text})=>{assert(text.includes('first')&&text.includes('2º semestre'),'mobile text');shares++;assert(files[0].type==='image/png','native share');throw new DOMException('Cancelled','AbortError')});
 fake('canShare',({files})=>!!files.length);
 const render=(key='first')=>flushSync(()=>root.render(React.createElement('div',{className:styles.actions},React.createElement('select'),React.createElement('select'),React.createElement('button',null,'Imprimir / PDF'),React.createElement('button',null,'Compartilhar'),React.createElement(Action,{key,semester:"2º semestre",title:key,period:'2º semestre',html:key==='first'?one:many,contacts:[{label:'Exemplo',phone:'(11) 99999-0000'}]}))));
 render();
 assert(document.documentElement.scrollWidth<=innerWidth,'action overflow');
 if(innerWidth<700)assert(label('Imprimir / PDF').offsetTop===label('Compartilhar').offsetTop&&label('Baixar imagem').offsetTop===label('Enviar pelo WhatsApp').offsetTop&&label('Imprimir / PDF').offsetTop<label('Baixar imagem').offsetTop,'mobile rows');
 if(innerWidth===1280){
  const [short,long]=await Promise.all([one,many].map(h=>pages59(h,new AbortController().signal)));
  assert(short.length===1&&long.length>1,'pagination '+long.length);
  for(const f of [...short,...long]){
   const bm=await createImageBitmap(f);assert(bm.width===2480&&bm.height===3508,'A4');
   const c=document.createElement('canvas');c.width=248;c.height=351;
   let ctx=c.getContext('2d');ctx.drawImage(bm,0,0,248,351);bm.close();
   const ink=(y,h)=>ctx.getImageData(0,y,248,h).data.filter((n,i)=>i%4!==3&&n<208).length;
   assert(ink(0,56)>130&&ink(56,285)>30&&ink(343,8)===0,'header / body / bottom');
  }
  const encode=f=>new Promise(ok=>{const rd=new FileReader;rd.onload=()=>ok(rd.result.split(',')[1]);rd.readAsDataURL(f)});
  window.images=await Promise.all([short[0],long.at(-1)].map(encode));
  await click('Enviar pelo WhatsApp');await click('Copiar imagem');
  await wait(()=>document.body.innerText.includes('Ctrl+V'),'clipboard');
  const link=()=>document.querySelector('a[target="_blank"]').href;
  const select=document.querySelector('section select');
  assert(select.value==='1','responsible preselection');
  const url=new URL(link());
  assert(url.origin==='https://wa.me'&&url.pathname==='/5511999990000','responsible');
  assert(url.searchParams.get('text').includes('first')&&url.searchParams.get('text').includes('2º semestre'),'message');
  select.value='';select.dispatchEvent(new Event('change',{bubbles:true}));await pause(30);
  assert(!document.querySelector('a[href^="https://wa.me/"]'),'no stale recipient');
  select.value='1';select.dispatchEvent(new Event('change',{bubbles:true}));await pause(30);
  assert(link()===url.href,'responsible restored');
  deny=true;await click('Copiar imagem');assert(document.body.innerText.includes('Não cole')&&clips===1,'denied');
  await click('Fechar');await click('Baixar imagem');await wait(()=>downloads===1,'download');
  render('other');assert(!label('Copiar imagem')&&!document.querySelector('img'),'reset');
  label('Baixar imagem').click();await pause(1);render('first');await pause(200);
  assert(downloads===1&&!document.querySelector('img'),'stale generation');
  return {pages:long.length,clips,downloads,reset:true};
 }
 if(innerWidth===390){
  fake('userAgent','Android Test');
  await click('Enviar pelo WhatsApp');
  assert(shares===0,'confirm native share');await click('Compartilhar imagens');
  await wait(()=>shares===1&&!document.querySelector('section'),'cancel');
  assert(downloads===0,'unexpected download');
  fake('canShare',()=>false);
  await click('Enviar pelo WhatsApp');await click('Compartilhar imagens');await wait(()=>label('Baixar página 1'),'fallback');
  assert(shares===1&&downloads===0,'no double share');
 }
 return {shares,downloads};
}
check().then(async data=>parent.report({pass:true,errors:[],...data,images:window.images})).catch(err=>parent.report({pass:false,errors:[String(err.stack||err).slice(0,520)]}));
