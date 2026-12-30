'use strict';
// Run the actual editor in a private Chromium profile. P63 serves the local
// build and denies remote traffic. Settings, dialogs and sharing stay in memory.
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const run=require('./p63-home.cjs');
const original=require('./p48-data.cjs').load('lib/retrospective/whatsapp.ts').annualCaption;

function setup(){
  const roster=window.__data['/api/data'].data;
  roster[0].name='Ana Teste';
  roster[1].name='Bruno Exemplo';
  const s=window.caption84={
    db:{ok:true,caption:null,revision:'none'},reads:0,writes:[],dialogs:[],accept:false,
    invalid:[],shares:[],assets:{},failure:''
  };
  window.confirm=message=>{s.dialogs.push(message);return s.accept};
  window.open=()=>{s.invalid.push('external window');return null};
  s.phone=()=>{
    Object.defineProperty(navigator,'userAgent',{value:navigator.userAgent+' Android'});
    Object.defineProperty(navigator,'canShare',{value:()=>true});
    Object.defineProperty(navigator,'share',{value:async payload=>{
      s.shares.push([payload.text,payload.files.length,payload.files[0].type,payload.files[0].size>0]);
    }});
  };
  const base=window.fetch.bind(window);
  window.fetch=async(input,options={})=>{
    const u=new URL(input.url||input,location.href);
    if(Object.hasOwn(s.assets,u.pathname))
      return new Response(Uint8Array.from(atob(s.assets[u.pathname]),ch=>ch.charCodeAt(0)));
    if(u.pathname==='/api/students/photo')
      return Response.json({ok:true,studentId:u.searchParams.get('studentId'),photo:null,revision:'none'});
    if(u.pathname!=='/api/settings/annual-caption')return base(input,options);
    const req=new Request(u,options);
    if(u.origin!==location.origin||u.search)s.invalid.push('unexpected destination');
    const fail=status=>Response.json({ok:false,error:'Falha simulada ao acessar o padrão.'},{status});
    if(req.method==='GET'){
      s.reads++;
      if(req.cache!=='no-store')s.invalid.push('cached preference');
      return s.failure==='GET'?fail(503):Response.json(s.db);
    }
    const body=req.body?await req.json():null;
    s.writes.push([req.method,body]);
    if(req.headers.get('x-dmp-caption-revision')!==s.db.revision)return fail(409);
    if(s.failure===req.method)return fail(503);
    if(req.method!=='PUT'&&req.method!=='DELETE'){s.invalid.push(req.method);return fail(400);}
    s.db={ok:true,caption:req.method==='DELETE'?null:body.caption,revision:crypto.randomUUID()};
    return Response.json(s.db);
  };
  s.button=label=>[...document.querySelectorAll('dialog[open] button')].find(b=>b.textContent.trim()===label);
  s.value=()=>document.querySelector('#annual-whatsapp')?.value;
  s.art=()=>[
    document.querySelector('[data-annual-art] textarea').value,
    document.querySelector('dialog[open] a[download]').href,
    document.querySelector('dialog[open] img').src
  ];
}
async function check({start,resize,visible,click,wait,runJS,inspect,shot,delay}){
  const assets={};
  for(const f of ['/fonts/dmp-evolution-inter.ttf','/logo-danilo.jpg'])
    assets[f]=fs.readFileSync(path.join(__dirname,'..','public',f)).toString('base64');
  // The private P63 server treats .mjs files as binary. Give Chromium the
  // same worker bytes as the compiled app, with the JS MIME type it needs.
  const media=path.join(__dirname,'..','.next','static','media');
  const workers=Object.fromEntries(fs.readdirSync(media).filter(f=>/^pdf\.worker\.min\..+\.mjs$/.test(f))
    .map(f=>['/_next/static/media/'+f,fs.readFileSync(path.join(media,f),'utf8')]));
  A.ok(Object.keys(workers).length,'PDF.js worker missing');
  const save='Salvar como padrão',restore='Restaurar original';
  const custom='Foi um ano de muita dedicação! 💪\n\nBoas festas e um ótimo 2027! 🥂';
  const personal='Bruno, que bom ter você por perto!\n\nFeliz 2027!';
  const textIs=value=>wait('caption84.value()==='+JSON.stringify(value));
  const change=async value=>{
    await inspect(v=>{
      const input=document.querySelector('#annual-whatsapp');
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(input,v);
      input.dispatchEvent(new Event('input',{bubbles:true}));
    },value);
    await delay(95);
  };
  const press=async(label,accept=false)=>{
    await wait('caption84.button('+JSON.stringify(label)+')?.disabled===false');
    await inspect(([name,yes])=>{caption84.accept=yes;caption84.button(name).click()},[label,accept]);
    await delay(120);
    await runJS('caption84.accept=false');
  };
  const ready=()=>wait('document.querySelector("dialog[open] img")?.naturalWidth>500 && !document.querySelector("button[data-annual-send]")?.disabled');
  async function open(){
    const reads=await runJS('caption84.reads');
    await click('summary[aria-label="Mais ações do aluno"]');
    await inspect(()=>[...document.querySelectorAll('[data-notebook-head] details[open] button')]
      .find(e=>e.textContent.trim()==='Retrospectiva 2026').click());
    await wait('caption84.reads>'+reads);
    await visible('#annual-whatsapp');
  }
  async function launch(width,name,db){
    await resize(width,900);
    await start('kids3');
    await inspect(([assets,db,workers])=>{
      caption84.assets=assets;
      if(db)caption84.db=db;
      if(innerWidth<700)caption84.phone();
      const sources=Object.fromEntries(Object.entries(workers).map(([key,source])=>
        [key,URL.createObjectURL(new Blob([source],{type:'text/javascript'}))]));
      window.Worker=class extends Worker{
        constructor(url,options){
          const u=new URL(url,location.href);
          super(u.origin===location.origin&&sources[u.pathname]||url,options);
        }
      };
    },[assets,db,workers]);
    await click('.dashboard-nav-item[aria-label="Alunos"]');
    await visible('.student-card-open');
    await inspect(n=>[...document.querySelectorAll('.student-card-open')].find(c=>c.textContent.includes(n)).click(),name);
    await visible('[data-notebook-head]');
    A.equal(await runJS('caption84.reads'),0,'premature GET');
    await open();
    await ready();
    A.equal(await runJS('document.querySelector("#annual-heading").textContent'),name);
  }
  async function layout(width){
    await resize(width,900);
    await runJS('document.querySelector("#annual-whatsapp").scrollIntoView({block:"center",behavior:"instant"})');
    await delay(100);
    const issues=await inspect(labels=>{
      const d=document.querySelector('dialog[open]'),errors=[];
      if(d.scrollWidth>d.clientWidth+1)errors.push('horizontal overflow');
      for(const b of labels.map(caption84.button)){
        if(!b){errors.push('missing action');continue}
        const r=b.getBoundingClientRect();
        if(r.left<0||r.right>innerWidth+1||r.width<45||r.height<20||b.scrollWidth>b.clientWidth+1||
          !b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)))errors.push(b.textContent);
      }
      return errors;
    },[save,restore]);
    await shot('caption84-'+width);
    A.deepEqual(issues,[],width+'px '+issues);
  }
  const clean=async()=>A.deepEqual(await runJS('[...caption84.invalid,...window.errors]'),[]);
  await launch(1366,'Ana Teste');
  await textIs(original);
  await runJS('caption84.initialArt=caption84.art();true');
  await change('   ');
  A.ok(await runJS('caption84.button("Salvar como padrão").disabled && document.querySelector("[data-annual-send]").disabled'));
  await change(custom);
  await layout(1366);
  await press(save,false);
  A.deepEqual(await runJS('[caption84.dialogs.length,caption84.writes.length]'),[1,0]);
  await press(save,true);
  await wait('caption84.db.caption!==null');
  A.deepEqual(await runJS('caption84.writes'),[['PUT',{caption:custom}]]);
  await delay(420);
  A.ok(await runJS('caption84.art().every((x,i)=>x===caption84.initialArt[i])'),'caption modified artwork or PDF');
  await clean();

  // New document, cleared browser storage and a different student. Only the
  // simulated server record from the desktop crosses the device boundary.
  const db=await runJS('caption84.db');
  await launch(390,'Bruno Exemplo',db);
  await textIs(custom);
  await layout(320);await layout(390);
  await change(personal);await ready();
  await click('button[data-annual-send]');
  A.deepEqual(await runJS('caption84.shares'),[[personal,1,'image/png',true]]);
  A.deepEqual(await runJS('caption84.writes'),[]);
  await press('Fechar');await open();await textIs(custom);
  await change(personal);
  await runJS('caption84.failure="PUT"');
  await press(save,true);
  await wait('caption84.writes.length===1');
  await wait('document.querySelector("dialog[open]").innerText.includes("Seu texto foi mantido")');
  await textIs(personal);
  A.deepEqual(await runJS('caption84.db'),db);
  await runJS('caption84.failure=""');
  await press(restore,false);
  A.equal(await runJS('caption84.writes.length'),1);
  await press(restore,true);
  await wait('caption84.db.caption===null');
  await textIs(original);
  A.deepEqual(await runJS('caption84.writes'),[['PUT',{caption:personal}],['DELETE',null]]);
  A.equal(await runJS('caption84.dialogs.length'),3);
  await press('Fechar');await open();await textIs(original);
  await change(custom);
  await runJS('caption84.db={ok:true,caption:"Alterado no outro aparelho",revision:crypto.randomUUID()};true');
  await press(save,true);
  await wait('!!caption84.button("Recarregar padrão")');
  A.ok(await runJS('caption84.button("Salvar como padrão").disabled && caption84.button("Restaurar original").disabled'));
  await textIs(custom);
  A.equal(await runJS('caption84.db.caption'),'Alterado no outro aparelho');
  await press('Fechar');
  await runJS('caption84.failure="GET"');
  await open();
  await wait('!!caption84.button("Usar original neste envio")');
  A.ok(await runJS('document.querySelector("[data-annual-send]").disabled'));
  await press('Usar original neste envio');
  await textIs(original);
  A.ok(await runJS('caption84.button("Salvar como padrão").disabled && caption84.button("Restaurar original").disabled'));
  await press('Fechar');await open();
  await wait('!!caption84.button("Usar original neste envio")');
  await runJS('caption84.failure=""');
  await press('Tentar novamente');
  await textIs('Alterado no outro aparelho');
  A.equal(await runJS('caption84.writes.length'),3);
  await clean();
  console.log('PASS P84 • Padrão entre dispositivos, edição individual, PNG, restauração, erros e conflito. 320, 390 e 1366 px.');
}
run(check,setup).catch(e=>{console.error(e.stack||e);process.exitCode=1;});
