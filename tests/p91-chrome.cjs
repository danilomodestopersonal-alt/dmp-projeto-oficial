'use strict';
// Real application markup, browser controls and client requests, isolated by the
// P63 local pipe. The synthetic cloud is carried across reloads via window.name.
// Every fixture load clears both browser storage areas and resets the clock.
const A=require('node:assert/strict'),run=require('./p63-home.cjs');
const dec='2026-12',jan='2027-01',feb='2027-02';
function setup() {
  const finance=window.__data['/api/finance'],original=window.fetch;
  const carried=window.name.startsWith('cloud91:')?JSON.parse(window.name.slice(8)):null;
  window.name='';
  if(carried)Object.assign(finance,carried.server);
  if(carried?.rollover){
    const Original=Date,now=Original.parse('2027-01-04T15:00:00Z');
    window.Date=class extends Original {
      constructor(...parts){super(...(parts.length?parts:[now]));}
      static now(){return now;}
    };
  }
  const state=window.test91={reloaded:!!carried,reads:0,writes:0,failed:0,failNext:false,alerts:[],unexpected:[],prompts:[]};
  window.alert=m=>state.alerts.push(String(m));
  window.confirm=m=>{state.prompts.push(String(m));return /excluir/i.test(m)};
  window.fetch=async(url,options={})=>{
    const path=new URL(url.url||url,location.href).pathname,method=options.method||'GET';
    if(path==='/api/finance'&&method==='GET') {
      state.reads++;
      return Response.json({ok:true,...finance});
    }
    if(path==='/api/finance'&&method==='PUT') {
      const expected=new Headers(options.headers).get('X-DMP-Expected-Updated-At');
      if(expected!==finance.updatedAt){
        state.unexpected.push('Revisão desatualizada');
        return Response.json({error:'Conflito de revisão.'},{status:409});
      }
      if(state.failNext){
        state.failed++;state.failNext=false;
        return Response.json({error:'Indisponibilidade de teste.'},{status:503});
      }
      finance.updatedAt=new Date(Date.parse(finance.updatedAt)+1000).toISOString();
      finance.data=JSON.parse(options.body);state.writes++;
      return Response.json({ok:true,updatedAt:finance.updatedAt});
    }
    if((path==='/api/data'||path.startsWith('/api/finance'))&&method!=='GET')state.unexpected.push([path,method]);
    return original(url,options);
  };
}
async function check({start,resize,wait,visible,click,inspect,runJS,shot,mouse,touch,delay}) {
  const panel='[data-manage="expenses"]',header='[data-header78]',picker=header+' select[aria-label="Competência"]';
  const form='form:has(input[placeholder="0,00"])';
  const cash=form+' input[placeholder="0,00"]',scope=form+' select:has(option[value="CURRENT_AND_FUTURE"])';
  const cloud=()=>runJS('window.__data["/api/finance"].data');
  const row=name=>panel+' tbody tr:has(button[aria-label="Mais ações de '+name+'"])';
  const quote=JSON.stringify;
  const input=async(sel,value,index=0)=>{
    await visible(sel);
    await inspect(([s,val,i])=>{
      const el=document.querySelectorAll(s)[i];
      if(!el||el.disabled||el.readOnly)throw Error('Campo indisponível '+s);
      Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el),'value').set.call(el,val);
      el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}));
      if(el.value!==val)throw Error('Valor inválido no controle '+s);
    },[sel,value,index]);await delay(60);
  };
  const hit=async(sel,label)=>{
    await visible(sel);
    const [x,y,w]=await inspect(async([s,name])=>{
      const el=[...document.querySelectorAll(s)].find(e=>e.getBoundingClientRect().height&&!e.disabled&&(!name||e.textContent.trim()===name));
      if(!el)throw Error('Botão indisponível '+[s,name]);
      el.scrollIntoView({block:'center',inline:'center',behavior:'instant'});
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      const box=el.getBoundingClientRect(),x=box.x+box.width/2,y=box.y+box.height/2;
      if(!el.contains(document.elementFromPoint(x,y)))throw Error('Botão encoberto '+[s,name]);
      return [x,y,innerWidth];
    },[sel,label]);
    await (w<1000?touch:mouse)(x,y);await delay(150);
  };
  const fits=async sel=>A.deepEqual(await inspect(s=>{
    const issues=[];if(document.documentElement.scrollWidth>innerWidth+1)issues.push('Página');
    for(const e of document.querySelectorAll(s)){
      const r=e.getBoundingClientRect();
      if(r.height>0&&(r.left< -1||r.right>innerWidth+1||e.scrollWidth>e.clientWidth+2))issues.push([e.outerHTML.slice(0,90),r.left,r.right,e.scrollWidth,e.clientWidth]);
    }
    return issues;
  },sel),[]);
  async function clean(){
    const s=await runJS('test91');
    A.ok(s.reads);A.deepEqual(s.unexpected,[]);A.deepEqual(s.alerts,[]);A.deepEqual(await runJS('window.errors'),[]);
  }
  async function open(reload=false,rollover=false) {
    if(reload)await inspect(rollover=>{window.name='cloud91:'+JSON.stringify({server:window.__data['/api/finance'],rollover});},rollover);
    await start('kids3');
    A.equal(await runJS('test91.reloaded'),reload);
    await click('.dashboard-nav-item[aria-label="Financeiro"]');
    await visible('[data-nav78]');await click('[data-nav78] button',4);await visible(panel);
    await wait('document.querySelector("[data-header78]")?.innerText.includes("Nuvem ativa")');
    await delay(550);
    await clean();
  }
  const change=async month=>{
    await input(picker,month);
    await wait('document.querySelector('+quote(picker)+')?.value==='+quote(month));
    await visible(panel);
    await delay(120);
  };
  const planned=async()=>{
    await visible('[data-planning91]');
    await fits([panel,header,'[data-planning91]'].join(','));
    A.deepEqual(await inspect(s=>[...document.querySelectorAll(s+' button:enabled')].map(e=>e.textContent.trim())
        .filter(t=>/^(Pagar|Marcar como paga|Registrar pagamento)$/i.test(t)),panel),[]);
  };
  const noChange=async(count,snapshot)=>{
    await delay(600);
    A.equal(await runJS('test91.writes'),count,'Mudar o seletor gravou dados');
    A.deepEqual(await cloud(),snapshot);
  };
  const price=async(name,expected)=>{
    await visible(row(name));
    const text=await inspect(sel=>document.querySelector(sel).innerText,row(name));
    A.ok(text.includes(expected),text+' deve incluir '+expected);
  };
  const edit=async name=>{
    const sel=row(name);
    await visible(sel);
    const direct=await inspect(s=>[...document.querySelectorAll(s+' button')].some(b=>b.textContent.trim()==='Editar'),sel);
    if(direct)await hit(sel+' button','Editar');
    else{await hit(sel+' button[aria-label^="Mais ações de"]');await hit(sel+' button','Editar conta');}
    await visible(cash);
  };
  const submit=()=>hit(form+' button','Salvar');
  const writes=()=>runJS('test91.writes');
  const saved=async count=>{
    await wait('test91.writes>'+Number(count));
    await wait('/salv[ao]s?.*nuvem/i.test(document.querySelector("[data-status91]")?.innerText||"")');
    await delay(550);
    A.equal(await writes(),count+1,'Cada edição deve gerar uma única gravação');
    await clean();
  };
  function untouched(base,data){
    for(const key of ['currentCompetence','competences','personalInvoices','dsKids','dsReceipts','dsReturns','dsOpeningBalances','extraExpenses','rankingByCompetence','eventsByCompetence'])A.deepEqual(data[key],base[key],key);
    A.deepEqual(data.expenses.filter(e=>e.competence<=dec),base.expenses.filter(e=>e.competence<=dec));
    A.ok(!data.expenses.some(e=>e.competence>dec&&e.payments.length));
  }
  async function scenario(width){
    await resize(width,850);await open();
    const base=await cloud(),count=await writes();
    A.equal(base.currentCompetence,dec);A.equal(base.competences[jan],undefined);
    await price('Internet','370,00');
    await change(feb);await price('Seguro do carro','10 de 10');
    await change(jan);await price('Seguro do carro','9 de 10');
    await noChange(count,base);
    await planned();await shot('planejamento-'+width);
    await edit('Internet');await input(cash,'402,75');await input(scope,'CURRENT');
    await fits([form,cash,scope].join(','));await shot('editar-'+width);
    await runJS('test91.failNext=true');await submit();
    await wait('test91.failed===1');await visible('[data-status91] button');
    A.deepEqual(await cloud(),base);A.equal(await writes(),count);
    await shot('recuperar-'+width);
    await hit('[data-status91] button','Tentar novamente');await saved(count);
    await price('Internet','402,75');
    untouched(base,await cloud());
    await hit(panel+' button','Nova conta');
    await input(form+' input:not([type])','Viagem de teste');
    await input(cash,'113,80');await input(form+' input[type=number]','20');
    await input(form+' select:has(option[value="VARIABLE"])','VARIABLE');
    await submit();await saved(count+1);await price('Viagem de teste','113,80');
    await edit('Academia');await hit(form+' button','Excluir despesa');await saved(count+2);
    A.ok(await runJS('test91.prompts.some(p=>/excluir.*Academia/i.test(p))'));
    A.equal(await inspect(s=>!!document.querySelector(s),row('Academia')),false);
    await edit('Curso');await input(cash,'469,95');await input(scope,'CURRENT_AND_FUTURE');
    await submit();await saved(count+3);await price('Curso','469,95');
    const snapshot=await cloud();
    untouched(base,snapshot);
    await change(feb);await price('Internet','370,00');await price('Academia','430,00');
    A.equal(await inspect(s=>!!document.querySelector(s),row('Viagem de teste')),false);
    await price('Curso','469,95');await noChange(count+4,snapshot);
    await open(true);await change(jan);await planned();
    await price('Internet','402,75');await price('Viagem de teste','113,80');
    A.equal(await inspect(s=>!!document.querySelector(s),row('Academia')),false);
    await shot('reaberto-'+width);
    await change(dec);await price('Internet','370,00');await price('Academia','430,00');
    await price('Curso','450,00');await clean();
    await open(true,true);
    A.equal(await inspect(s=>document.querySelector(s).value,picker),jan);
    await price('Curso','469,95');await price('Internet','402,75');
    await price('Seguro do carro','9 de 10');await price('Viagem de teste','113,80');
    A.equal(await inspect(s=>!!document.querySelector(s),row('Academia')),false);
    const janData=await cloud(),actual=janData.expenses.filter(e=>e.competence===jan);
    A.equal(janData.competences[jan].status,'OPEN');
    A.equal(actual.filter(e=>e.name==='Internet').length,1);
    A.equal(actual.filter(e=>e.name==='Viagem de teste').length,1);
    A.ok(actual.every(e=>!e.payments.length));
    A.deepEqual(janData.expenses.filter(e=>e.competence===dec),base.expenses.filter(e=>e.competence===dec));
    A.ok(await inspect(s=>[...document.querySelectorAll(s+' button:enabled')].some(b=>b.textContent.trim()==='Pagar'),panel));
    await clean();
    console.log('PASS P91',width,'navegação sem gravação, falha e nova tentativa, edição, inclusão, exclusão, reabertura, virada e dezembro preservado.');
  }
  for(const width of process.env.COMPACT_TESTS==='1'?[1024,320]:[1366,390]){
    try{await scenario(width);}catch(error){
      await shot('erro-'+width);
      console.error(await runJS('JSON.stringify({state:test91,errors:window.errors,body:document.body.innerText.slice(-920)})').catch(()=>''));throw error;
    }
  }
}
run(check,setup).catch(error=>{console.error(error.stack||error);process.exitCode=1;});
