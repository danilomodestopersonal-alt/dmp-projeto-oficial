'use strict';
// Synthetic students only. P63 serves the local build with all network traffic intercepted.
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const run=require('./p63-home.cjs');

function setup(){
  const students=window.__data['/api/data'].data;
  const record=(id,date,leanMass,bodyFatPercent,weight)=>({
    id,date,leanMass,bodyFatPercent,weight,measurements:{},photos:[],notes:'PRIVADO85'
  });
  Object.assign(students[0],{name:'Ana Modelo',assessments:[
    record('a2','2026-11-05',48.2,30.9,69.8),record('a1','2026-03-01',50.9,36.9,80.7)
  ]});
  Object.assign(students[1],{name:'Bruno Modelo',assessments:[record('b1','2026-10-14',55.4,22.1,76.3)]});
  Object.assign(students[2],{name:'Carla Modelo',assessments:[]});
  const s=window.review85={assets:{},shares:[],invalid:[]};
  window.open=()=>{s.invalid.push('external window');return null};
  Object.defineProperty(navigator,'userAgent',{value:navigator.userAgent+' Android'});
  Object.defineProperty(navigator,'canShare',{value:()=>true});
  Object.defineProperty(navigator,'share',{value:async payload=>{s.shares.push(payload)}});
  const base=window.fetch.bind(window);
  window.fetch=async(input,options={})=>{
    const u=new URL(input.url||input,location.href);
    if(Object.hasOwn(s.assets,u.pathname))
      return new Response(Uint8Array.from(atob(s.assets[u.pathname]),ch=>ch.charCodeAt(0)));
    if(u.pathname==='/api/students/photo')
      return Response.json({ok:true,studentId:u.searchParams.get('studentId'),photo:null,revision:'none'});
    if(u.pathname==='/api/settings/annual-caption'){
      if(new Request(u,options).method!=='GET')s.invalid.push('caption write');
      return Response.json({ok:true,caption:null,revision:'none'});
    }
    return base(input,options);
  };
}

async function check({start,resize,visible,click,wait,runJS,inspect}){
  await resize(390,900);
  await start('kids3');
  // P63 serves .mjs as binary. Load the compiled worker with its JavaScript MIME type.
  const assets={},workers={},media=path.join(__dirname,'..','.next','static','media');
  for(const f of ['/fonts/dmp-evolution-inter.ttf','/logo-danilo.jpg'])
    assets[f]=fs.readFileSync(path.join(__dirname,'..','public',f)).toString('base64');
  for(const f of fs.readdirSync(media).filter(f=>/^pdf\.worker\.min\..+\.mjs$/.test(f)))
    workers['/_next/static/media/'+f]=fs.readFileSync(path.join(media,f),'utf8');
  A.ok(Object.keys(workers).length,'PDF.js worker missing');
  await inspect(([assets,workers])=>{
    review85.assets=assets;
    const sources=Object.fromEntries(Object.entries(workers).map(([key,source])=>
      [key,URL.createObjectURL(new Blob([source],{type:'text/javascript'}))]));
    window.Worker=class extends Worker{
      constructor(url,options){
        const u=new URL(url,location.href);
        super(u.origin===location.origin&&sources[u.pathname]||url,options);
      }
    };
  },[assets,workers]);

  const checkbox='dialog[open] input[type=checkbox]';
  async function open(name){
    await visible('.student-card-open');
    await inspect(n=>[...document.querySelectorAll('.student-card-open')].find(c=>c.textContent.includes(n)).click(),name);
    await visible('[data-notebook-head]');
    await click('summary[aria-label="Mais ações do aluno"]');
    await inspect(()=>[...document.querySelectorAll('[data-notebook-head] details[open] button')]
      .find(b=>b.textContent.trim()==='Retrospectiva 2026').click());
    await visible('#annual-whatsapp');
    A.equal(await runJS('document.querySelector("#annual-heading").textContent'),name);
  }
  async function close(){
    await inspect(()=>[...document.querySelectorAll('dialog[open] button')].find(b=>b.textContent==='Fechar').click());
    await wait('!document.querySelector("#annual-heading")');
    await click('[data-back83]');
  }
  async function preview(name,expected,hidden=false){
    await wait('document.querySelector("dialog[open] img")?.naturalWidth>500 && document.querySelector("[data-annual-send]")?.disabled===false');
    const state=await inspect(selector=>{
      const dialog=document.querySelector('dialog[open]'),input=document.querySelector(selector);
      return {alt:dialog.querySelector('img').alt.replace(/\s+/g,' '),
        choice:input?.closest('label').textContent||'',checked:!!input?.checked,
        overflow:dialog.scrollWidth>dialog.clientWidth+1};
    },checkbox);
    A.ok(state.alt.includes(name)&&!state.overflow,name);
    A.doesNotMatch(state.alt,/PRIVADO85|undefined|NaN|�/);
    A.equal(state.checked,!hidden&&expected>0);
    if(expected===2)A.match(state.choice,/Incluir avaliações.*01\/03\/2026.*05\/11\/2026/);
    else if(expected===1)A.match(state.choice,/Incluir avaliação.*14\/10\/2026/);
    else A.equal(state.choice,'');
    if(hidden||!expected)A.doesNotMatch(state.alt,/avaliaç|kg|Gordura corporal|14\/10|01\/03|05\/11/i);
    else if(expected===1){
      for(const t of ['Sua avaliação','14/10/2026','55,4 kg','22,1%','76,3 kg'])A.ok(state.alt.includes(t),t);
      A.doesNotMatch(state.alt,/Diferença|pontos percentuais|01\/03|05\/11|80,7 kg|Ana Modelo/i);
    }else{
      for(const t of ['Suas avaliações','50,9 kg','48,2 kg','36,9%','30,9%','80,7 kg','69,8 kg','6 pontos percentuais'])
        A.ok(state.alt.includes(t),t);
      for(const date of ['01/03','05/11'])A.equal(state.alt.split(date).length-1,3,date);
    }
  }
  async function share(label,name){
    const count=await runJS('review85.shares.length');
    await click('button[data-annual-send]');
    A.equal(await runJS('review85.shares.length'),count+1);
    const result=await inspect(async()=>{
      const {files,text}=review85.shares.at(-1),file=files[0];
      const bitmap=await createImageBitmap(file);
      const size=[bitmap.width,bitmap.height],c=document.createElement('canvas');
      // Six green bars must be visible in the assessment band, even after the image is reduced.
      c.width=595;c.height=842;
      const ctx=c.getContext('2d');
      ctx.drawImage(bitmap,0,0,c.width,c.height);bitmap.close();
      const data=ctx.getImageData(0,600,c.width,65).data;
      let sixColumns=0,consecutive=0;
      for(let y=0;y<65;y++){
        let bars=0,width=0;
        for(let x=0;x<c.width;x++){
          const i=(y*c.width+x)*4;
          width=data[i+1]>data[i]+20&&data[i+1]<145&&data[i+2]<145?width+1:0;
          if(width===20)bars++;
        }
        consecutive=bars===6?consecutive+1:0;
        sixColumns=Math.max(sixColumns,consecutive);
      }
      const png=await new Promise((resolve,reject)=>{
        const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.onerror=reject;r.readAsDataURL(file);
      });
      return {ok:files.length===1&&file.type==='image/png'&&text===document.querySelector('#annual-whatsapp').value.trim(),
        filename:file.name,png,size,sixColumns};
    });
    A.ok(result.ok&&result.filename.includes(name.replace(' ','-')),label+' handoff');
    A.deepEqual(result.size,[2480,3508]);
    A.equal(result.sixColumns>3,label==='duas',label+' chart');
    if(process.argv[2])fs.writeFileSync(path.join(process.argv[2],label+'.png'),Buffer.from(result.png,'base64'));
  }
  await click('.dashboard-nav-item[aria-label="Alunos"]');
  for(const [name,n,label] of [['Ana Modelo',2,'duas'],['Bruno Modelo',1,'uma'],['Carla Modelo',0,'zero']]){
    await open(name);await preview(name,n);await share(label,name);
    if(n){
      await click(checkbox);await preview(name,n,true);
      if(n===2)await share('oculta',name);
      await click(checkbox);await preview(name,n);
    }
    await close();
  }
  A.deepEqual(await runJS('[...review85.invalid,...window.errors]'),[]);
  console.log('PASS P85 • Retrospectiva no celular, troca de alunos, duas avaliações, uma ou nenhuma, privacidade e PNG local.');
}
run(check,setup).catch(e=>{console.error(e.stack||e);process.exitCode=1});
