'use strict';
// P63 serves only local static files over a private pipe. All writes below go to synthetic memory.
const A=require('node:assert/strict'),run=require('./p63-home.cjs');
const scope=process.argv[3]||'all';
function setup(mode) {
  const db=window.__data,original=window.fetch,students=db['/api/data'].data,finance=db['/api/finance'];
  let locked=mode==='kids0'||mode==='kids1';const csrfToken='b'.repeat(64);
  const state=window.test90={locked,pinReads:0,pinWrites:0,feeCalls:[],scheduleCalls:[],unexpected:[],financeSaves:[],alerts:[]};
  window.alert=m=>state.alerts.push(m);
  for(const s of students.slice(0,12)) Object.assign(s,{
    financialActive:true,monthlyAmount:500,financeDueDay:5,trainingSchedule:'Ter 06:30, Qui 06:30',weeklyFrequency:'2x por semana',
    schedule86:{from:'2027-01-04',slots:[{day:2,start:'06:30',end:'07:30'},{day:4,start:'06:30',end:'07:30'}]}});
  for(const inv of finance.data.personalInvoices){
    inv.expectedAmount=500;inv.dueDay=5;
    if(inv.payments[0]?.amount===600)inv.payments[0].amount=500;
  }
  finance.data.expenses[0].name='Futebol de sábado';
  localStorage.setItem('dmp_oficial_v2_2026',JSON.stringify(students));
  localStorage.setItem('dmp_finance_v1',JSON.stringify(finance.data));
  const overlay={digest:'a'.repeat(64),students:1,visits:2,changes:1,rows:[],warnings:[],exceptions:[]};
  const fail=(message,status=409)=>{state.unexpected.push(message);return Response.json({ok:false,message},{status})};
  const reply=extra=>Response.json({ok:true,...extra});
  let approved;
  window.fetch=async (url,options={})=>{
    const path=new URL(url.url||url,location.href).pathname,method=options.method||'GET';
    if(path==='/api/finance/pin'&&method==='GET'){
      state.pinReads++;
      return reply({unlocked:!locked,until:locked?0:Date.now()+600000,csrfToken});
    }
    if(path==='/api/finance/pin'&&method==='POST'){
      state.pinWrites++;
      if(new Headers(options.headers).get('x-dmp-finance-csrf')!==csrfToken)return fail('Desbloqueio sem desafio',403);
      if(JSON.parse(options.body).pin!=='9127')return Response.json({message:'PIN inválido de teste'},{status:403});
      state.locked=locked=false;return reply({until:Date.now()+600000});
    }
    if(path==='/api/finance'&&method==='PUT'){
      const data=JSON.parse(options.body);state.financeSaves.push(data.expenses);
      finance.data=data;finance.updatedAt=new Date(Date.now()+1000*state.financeSaves.length).toISOString();
      return reply(finance);
    }
    if(path==='/api/data'&&method==='PUT')return fail('Gravação global do cadastro inesperada');
    const monthly=path==='/api/finance/pin/monthly';
    if(!monthly && path!=='/api/students/schedule')return original(url,options);
    if(method==='GET'&&!monthly)return reply({pending:null});
    if(method!=='POST')return fail(path+' '+method);
    const body=JSON.parse(options.body);
    if(!monthly&&body.action==='pull')return reply({count:0});
    const {action,command,fee}=body;
    (monthly?state.feeCalls:state.scheduleCalls).push(body);
    if(monthly){
      if(locked||new Headers(options.headers).get('x-dmp-finance-csrf')!==csrfToken)return fail('Financeiro não autorizado',403);
      if(fee?.from!=='2027-01'||fee?.amount!==620.5||!fee?.studentId||fee?.previous!==500||fee?.dueDay!==5)return fail('Dados da mensalidade inválidos');
    } else if(fee||JSON.stringify(command).match(/monthly|amount|fee/i))return fail('Valor encaminhado a horários');
    const student=students.find(s=>s.id===(monthly?fee.studentId:command?.studentId));
    if(!student||command&&(command.kind!=='student'||command.studentId!==student.id||command.from!=='2027-01-04'))return fail('Aluno ou vigência divergente');
    const signature=JSON.stringify([monthly,fee,command]);
    const feeView=monthly?{amount:620.5,old:500,from:'2027-01',updated:[],protected:[]}:undefined;
    const preview={...overlay,rows:command?[{day:2,start:'07:00',end:'08:00',before:[],after:[student.name],action:'create'}]:[]};
    if(action==='preview'){approved=signature;return reply({preview:command?preview:{digest:preview.digest},feeView});}
    if(action!=='execute'||!body.operationId||body.confirmed!==true||body.digest!==preview.digest||approved!==signature)return fail('Execução sem aprovação correspondente');
    approved=null;
    if(command) Object.assign(student,{schedule86:{from:command.from,slots:command.slots},trainingSchedule:'Ter 07:00, Qui 06:30'});
    if(monthly)Object.assign(student,{monthlyAmount:620.5,monthlyRates90:{base:500,changes:[{from:'2027-01',amount:620.5}]}});
    return reply({done:true,data:students});
  };
}
async function check(h){
  const {start,resize,wait,visible,click,inspect,runJS,shot,mouse,touch,delay}=h;
  const input=async(sel,val,index=0)=>inspect(([s,value,i])=>{
    const el=document.querySelectorAll(s)[i];
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el),'value').set.call(el,value);
    el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}));
  },[sel,val,index]);
  const hit=async(sel,label)=>{
    await visible(sel);
    const [x,y,width]=await inspect(async([s,text])=>{
      const el=[...document.querySelectorAll(s)].find(e=>e.getBoundingClientRect().height&&(!text||e.textContent.trim()===text));
      if(!el)throw Error('Controle indisponível '+[s,text]);
      el.scrollIntoView({block:'center',inline:'center',behavior:'instant'});
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      const box=el.getBoundingClientRect(),x=box.x+box.width/2,y=box.y+box.height/2;
      if(!el.contains(document.elementFromPoint(x,y)))throw Error('Controle encoberto '+[s,text]);
      return [x,y,innerWidth];
    },[sel,label]);
    await (width<1000?touch:mouse)(x,y);await delay(150);
  };
  const clean=async()=>{
    const data=await runJS('({unexpected:test90.unexpected,alerts:test90.alerts,errors:window.errors})');
    A.deepEqual(data,{unexpected:[],alerts:[],errors:[]});
  };
  const fits=async sel=>A.deepEqual(await inspect(s=>{
    const issues=[];if(document.documentElement.scrollWidth>innerWidth+1)issues.push('Página');
    for(const e of document.querySelectorAll(s)){
      const r=e.getBoundingClientRect();
      if(r.height>0&&(r.left< -1||r.right>innerWidth+1||e.scrollWidth>e.clientWidth+2))issues.push([e.outerHTML.slice(0,90),r.left,r.right,e.scrollWidth,e.clientWidth]);
    }
    return issues;
  },sel),[]);
  const edit='[data-edit86="profile"]',amount='[data-fee90] input[data-amount90]',month='[data-fee90] input[data-month90]';
  const preview='[data-action86="preview"]',execute='[data-action86="execute"]',ok='[data-success86]';
  async function student(width,scenario){
    const combined=scenario==='both',locked=scenario==='locked';
    await start(locked?'kids0':combined?'kids1':'kids2');
    await click('.dashboard-nav-item[aria-label="Alunos"]');
    await visible('.student-card-open');await click('.student-card-open');
    await hit(edit);await visible('[data-block86]');
    A.equal(await runJS('document.querySelector("[data-editor86] input[type=date]").value'),'2027-01-04');
    if(combined||locked)await input('[data-block86]','07:00');
    if(locked||combined){
      const pin='[data-fee90] input[type=password]',authorize='[data-fee90] button';
      await visible(pin);
      A.equal(await inspect(s=>!!document.querySelector(s+':enabled'),amount),false);
      A.doesNotMatch(await runJS('document.querySelector("[data-fee90]").innerText'),/500,00/);
      if(combined){
        await input(pin,'2222');await hit(authorize,'Desbloquear');await visible('[data-fee90] [role=alert]');
        A.equal(await inspect(s=>!!document.querySelector(s),amount),false);
        await input(pin,'9127');await hit(authorize,'Desbloquear');await visible(amount);
      }
    }
    if(!locked) {
      await visible(amount);
      A.equal(await inspect(s=>document.querySelector(s).value,amount),'');
      A.match(await runJS('document.querySelector("[data-fee90]").innerText'),/500,00/);
      if(!combined){
        await input(amount,'-12,345');await hit(preview);await visible('[data-editor86] [role=alert]');
        A.equal(await runJS('test90.feeCalls.length+test90.scheduleCalls.length'),0);
      }
      await input(amount,'620,50');await visible(month);await input(month,'2027-01');
      await fits('[data-editor86],[data-fee90],input[data-amount90],input[data-month90]');
    }
    await shot('editor-'+scenario+'-'+width);
    await hit(preview);
    await visible(execute);
    if(locked)A.equal(await runJS('!!document.querySelector("[data-fee-preview90]")'),false);
    else{
      await visible('[data-fee-preview90]');
      A.match(await runJS('document.querySelector("[data-fee-preview90]").innerText'),/620,50/);
      await fits('[data-editor86],[data-fee-preview90]');
    }
    await shot('previa-'+scenario+'-'+width);
    await hit(execute);await visible(ok);
    const logs=await runJS('test90');
    const calls=locked?logs.scheduleCalls:logs.feeCalls;
    A.equal((locked?logs.feeCalls:logs.scheduleCalls).length,0);
    if(!locked)A.ok(logs.pinReads>0);A.equal(logs.pinWrites,combined?2:0);
    A.deepEqual(calls.map(r=>r.action),['preview','execute']);
    A.equal(logs.financeSaves.length,0);
    for(const call of calls){
      if(combined||locked)A.deepEqual(call.command.slots,[{day:2,start:'07:00',end:'08:00'},{day:4,start:'06:30',end:'07:30'}]);
      else A.equal(call.command,undefined);
    }
    await hit(ok+' button');await visible(edit);
    if(combined||locked)A.match(await runJS('document.querySelector("[data-schedule86]").innerText'),/07:00/);
    if(!locked){
      const tabs='.student-profile-primary-tabs';
      if(await runJS('!!document.querySelector(".student-profile-primary-tabs summary")'))await hit(tabs+' summary');
      await hit(tabs+' button','Financeiro');
      await visible('.student-finance-summary-grid');
      await visible('[data-future-fee90]');
      A.match(await runJS('document.querySelector(".student-finance-summary-grid article strong").innerText'),/500,00/);
      A.match(await runJS('document.querySelector("[data-future-fee90]").innerText'),/01\/2027.*620,50/);
      const text=await runJS('document.querySelector(".student-finance-panel").innerText');
      A.match(text,/500,00/);A.match(text,/620,50/);A.match(text,/(?:jan(?:eiro)?\.?\s*(?:de|\/)?\s*2027|01\/2027|2027-01)/i);
      await fits('.student-finance-panel,.student-finance-summary-grid');
      await shot('mensalidade-'+scenario+'-'+width);
    }
    await clean();console.log('PASS P90',width,scenario);
  }
  async function icons(width){
    await start('kids3');await click('.dashboard-nav-item[aria-label="Financeiro"]');
    await visible('[data-summary78]');await click('[data-finance-tab] > nav button',4);
    const panel='[data-manage="expenses"]',picker='[data-icon-picker90]',form='form:has([data-icon-picker90])';
    const football=panel+' button[data-expense-icon90][aria-label*="Futebol de sábado"]';
    const choice=k=>picker+' button[data-choice90="'+k+'"]';
    const save=()=>hit(form+' button','Salvar');
    const row=key=>visible(football+'[data-expense-icon90="'+key+'"] svg');
    await row('Soccer90');
    await visible(panel+' [data-expense-icon90=Wifi] svg');
    await visible(panel+' [data-expense-icon90=CarShield90] svg');
    await visible(panel+' [data-expense-icon90=Paint90] svg');
    const before=await runJS('window.__data["/api/finance"].data.expenses.find(e=>e.id==="exp0")');
    await hit(football);await visible(choice('auto')+'[aria-pressed=true]');
    const choices=await inspect(s=>[...document.querySelectorAll(s+' button')].map(e=>({key:e.dataset.choice90,graphic:!!e.querySelector('svg path,svg rect,svg circle'),name:e.innerText.trim()})),picker);
    A.ok(choices.length>=16);A.equal(choices.length,new Set(choices.map(x=>x.key)).size);A.ok(choices.every(c=>c.graphic&&c.name));
    await fits(form+','+picker+','+picker+' button');
    await hit(choice('House90'));await visible(choice('House90')+'[aria-pressed=true]');await shot('icones-'+width);
    await save();await row('House90');
    await wait('window.__data["/api/finance"].data.expenseIcons90?.["bill:exp0"]==="House90"');
    const after=await runJS('window.__data["/api/finance"].data.expenses.find(e=>e.id==="exp0")');
    for(const key of ['payments','expectedAmount','name','dueDay','competence','kind'])A.deepEqual(after[key],before[key],key);
    await hit(football);await visible(choice('House90')+'[aria-pressed=true]');
    await hit(choice('auto'));await save();await row('Soccer90');
    await wait('!window.__data["/api/finance"].data.expenseIcons90?.["bill:exp0"]');
    await hit(panel+' button','Nova conta');
    await visible('[data-icon-create90] summary');
    await input(form+' input:not([type])','Viagem de teste');
    await input(form+' input[placeholder="0,00"]','310,75');
    await input(form+' input[type=number]','20');
    await hit('[data-icon-create90] summary');await visible(choice('auto')+'[aria-pressed=true]');
    await hit(choice('RoadBike90'));await visible(choice('RoadBike90')+'[aria-pressed=true]');
    await fits(form+','+picker+','+picker+' button');await shot('nova-conta-'+width);
    await save();
    await visible(panel+' button[data-expense-icon90="RoadBike90"][aria-label*="Viagem de teste"] svg');
    await wait('Object.values(window.__data["/api/finance"].data.expenseIcons90||{}).includes("RoadBike90")');
    await clean();console.log('PASS P90',width,'ícones da conta, modo automático, escolha e nova conta');
  }
  for(const width of (process.env.COMPACT_TESTS==='1'?[1024,320]:[1366,390])){
    await resize(width,850);
    const cases=scope==='all'?['fee','both','locked','icons']:scope==='student'?['fee','both','locked']:[scope];
    for(const scenario of cases)try{
      console.log('Início',width,scenario);
      if(scenario==='icons')await icons(width);else await student(width,scenario);
    }catch(e){
      await shot('erro-'+scenario+'-'+width);
      console.error(await runJS('JSON.stringify({errors:window.errors,logs:{...test90,financeSaves:test90.financeSaves.length},dialog:document.querySelector("dialog[open],form:has([data-icon-picker90])")?.innerText||document.body.innerText.slice(-750)})'));
      throw e;
    }
  }
}
run(check,setup).catch(e=>{console.error(e.stack||e);process.exitCode=1;});
