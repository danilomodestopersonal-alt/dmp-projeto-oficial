'use strict';
// Usa apenas alunos fictícios e o navegador isolado da suíte P63. A agenda
// simulada rejeita confirmações sem prévia e repetições com uma nova chave.
const A=require('node:assert/strict'),run=require('./p63-home.cjs');
function fixture() {
  const db=window.__data['/api/data'], original=window.fetch;
  for(const s of db.data)Object.assign(s,{
    trainingSchedule:'Seg, Qua 06:30',weeklyFrequency:'2x por semana',financialActive:false,
    schedule86:{from:'2027-01-04',slots:[{day:1,start:'06:30',end:'07:30'},{day:3,start:'06:30',end:'07:30'}]}
  });
  let pending=null,preview=null,fail=true;
  window.calls86=[];window.put86=[];
  const former='earlier-operation-86';
  let stale=true;
  window.restoreOld86=()=>{
    pending={operationId:former,command:{kind:'all',from:'2027-01-04'},needsReview:true,completed:4,
      preview:{...preview,digest:'0'.repeat(64)}};
  };
  let closed862=false,first862=true,conflict862=true;
  window.recover862=()=>{window.restoreOld86();pending.check862=true;};
  window.fetch=async(url,options={})=>{
    const path=new URL(url.url||url,location.href).pathname;
    if(path==='/api/data'&&options.method==='PUT'){
      db.data=JSON.parse(options.body);window.put86.push(db.data);return Response.json({ok:true,data:db.data});
    }
    if(path!=='/api/students/schedule')return original(url,options);
    if(options.method!=='POST')return Response.json({ok:true,pending});
    const body=JSON.parse(options.body),{command,operationId,digest}=body;
    window.calls86.push(body);
    if(pending?.check862){
      const rejected=message=>Response.json({ok:false,message},{status:409});
      if(body.replaceId!==former)return rejected('Fila incorreta');
      const checked=()=>Response.json({ok:true,check:{state:closed862?'closed':'open',
        label:'Teste <img src=x> 86',digest:'c'.repeat(64),from:pending.command.from}});
      if(body.action==='inspect')return checked();
      if(body.action==='finish'){
        if(closed862||!body.confirmed||digest!=='c'.repeat(64))return rejected('Conferência inválida');
        if(first862){
          first862=false;
          return new Promise(resolve=>{window.reject862=()=>resolve(rejected('Google Agenda · HTTP 400 de teste'));});
        }
        closed862=true;
        return checked();
      }
      if(!closed862)return rejected('Falta conferir a série das 9h.');
      if(body.action==='preview'&&conflict862){
        conflict862=false;
        return rejected('A versão da série mudou.');
      }
    }
    if(pending?.needsReview&&(body.replaceId!==former||body.command.from!==pending.command.from||operationId===former))
      return Response.json({ok:false,message:'Não reenviar fila antiga'},{status:409});
    if(body.action==='preview'){
      if(command.slots?.some(s=>s.start==='07:00'))return Response.json({ok:false,message:'Conflito com aula das 06:30.'},{status:409});
      preview={students:command.kind==='all'?19:1,visits:command.slots?.length||38,
        digest:'a'.repeat(64),changes:1,warnings:['Mantidas as aulas avulsas.','Terça às 07:30 terá 3 alunos.'],
        exceptions:['04/01 · aula cancelada'],
        rows:[{day:2,start:'07:30',end:'08:30',before:['Teste A'],after:['Teste A','Teste B','Teste D'],action:'update'},
          {day:3,start:'06:30',end:'07:30',before:['Teste C'],after:['Teste C'],action:'keep'}]};
      return Response.json({ok:true,preview});
    }
    if(body.action!=='execute'||body.confirmed!==true||!operationId||!preview||digest!==preview.digest||
      (pending&&!pending.needsReview&&operationId!==pending.operationId))return Response.json({ok:false,message:'Confirmação inválida'},{status:409});
    if(pending?.needsReview&&stale){
      stale=false;return Response.json({ok:false,message:'A agenda mudou, revise outra vez.'},{status:409});
    }
    if(fail){
      fail=false;pending={command,preview,digest,operationId,completed:1};
      return Response.json({ok:false,message:'Conexão interrompida'},{status:503});
    }
    pending=null;
    if(command.kind==='student'){
      const s=db.data.find(s=>s.id===command.studentId);
      s.schedule86={slots:command.slots,from:command.from};
      s.trainingSchedule=command.slots.map(x=>['','Seg','Ter','Qua','Qui','Sex','Sáb','Dom'][x.day]+' '+x.start).join(', ');
      s.weeklyFrequency=command.slots.length+'x por semana';
      s.profession='Servidor atualizado '+command.slots.length;
    }
    return Response.json({ok:true,done:true,data:db.data});
  };
}
async function check({start,resize,visible,click,wait,inspect,runJS,shot,delay,mouse,touch}){
  const startReview='[data-action86="preview"]',execute='[data-action86="execute"]',edit='[data-edit86="profile"]',
    row='[data-row86]',dismiss='[data-dismiss86]',success='[data-success86] button',batch='[data-sync86]';
  const enter=async(selector,value,index=0)=>inspect(([sel,v,i])=>{
    const input=document.querySelectorAll(sel)[i];
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input),'value').set.call(input,v);
    input.dispatchEvent(new Event(input.tagName==='SELECT'?'change':'input',{bubbles:true}));
  },[selector,value,index]);
  const fits=async()=>{
    const issue=await inspect(()=>{
      const d=document.querySelector('dialog[open]');
      if(document.documentElement.scrollWidth>innerWidth+1)return 'Página';
      if(d&&d.scrollWidth>d.clientWidth+1)return 'Painel';
      for(const e of document.querySelectorAll('[data-row86] input,[data-row86] select,[data-slot86],[data-sync86]')){
        const r=e.getBoundingClientRect();
        if(r.left<-1||r.right>innerWidth+1||!r.height)return e.outerHTML;
      }
      return '';
    });
    A.equal(issue,'');
  };
  for(const width of [1366,390]){
    const hit=async selector=>{
      await visible(selector);
      const pos=await inspect(async s=>{
        const e=document.querySelector(s);
        e.scrollIntoView({block:'center',behavior:'instant'});
        await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
        const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
        if(!e.contains(document.elementFromPoint(x,y)))throw Error('Ação encoberta '+s);
        return [x,y];
      },selector);
      await (width>999?mouse:touch)(...pos);
      await delay(180);
    };
    await resize(width,900);await start('kids3');
    await click('.dashboard-nav-item[aria-label="Alunos"]');await visible(batch);
    await fits();await hit(batch);await visible(startReview);
    A.equal(await runJS('document.querySelector("[data-editor86] input[type=date]").value'),'2027-01-04');
    await hit(startReview);await visible(execute);await fits();
    A.deepEqual(await runJS('window.calls86'),[{action:'preview',command:{kind:'all',from:'2027-01-04'}}]);
    const text=await runJS('document.querySelector("[data-preview86]").innerText');
    for(const word of ['Teste A','Teste B','aula cancelada','19 alunos','07:30','3 alunos'])A.ok(text.includes(word),word);
    await shot('p86-lote-'+width);
    await hit(execute);await visible('[data-editor86] [role=alert]');await click(dismiss);
    await hit(batch);await visible(execute);
    A.match(await runJS('document.querySelector("[data-preview86]").innerText'),/pendente/);
    await hit(execute);await visible(success);await click(success);
    A.deepEqual(await runJS('window.calls86[2]'),await runJS('window.calls86[1]'));
    await runJS('window.restoreOld86()');await hit(batch);await visible(startReview);await fits();
    A.match(await runJS('document.querySelector("[data-replan86]").innerText'),/4 etapas/);
    A.equal(await runJS('document.querySelector("[data-action86]").innerText'),'Revisar nova grade');
    A.equal(await runJS('document.querySelector("[data-editor86] input[type=date]")'),null);
    A.equal(await runJS('document.querySelector("[data-action86=execute]")'),null);
    await shot('p86-nova-grade-'+width);await hit(startReview);await visible(execute);
    A.deepEqual(await runJS('window.calls86.at(-1)'),{action:'preview',command:{kind:'all',from:'2027-01-04'},replaceId:'earlier-operation-86'});
    await hit(execute);await visible('[data-editor86] [role=alert]');await visible(startReview);
    A.equal(await runJS('document.querySelector("[data-action86]").innerText'),'Revisar nova grade');
    await hit(startReview);await visible(execute);await hit(execute);await visible(success);await click(success);
    const sent=await runJS('window.calls86.at(-1)');
    A.equal(sent.action,'execute');A.equal(sent.replaceId,'earlier-operation-86');A.equal(sent.digest,'a'.repeat(64));
    A.ok(sent.operationId && sent.operationId!==sent.replaceId);
    const check862='[data-action86="inspect"]',finish862='[data-action86="finish"]',alert='[data-editor86] [role=alert]';
    const start862=await runJS('window.recover862();window.calls86.length');
    await hit(batch);await visible(check862);await fits();
    A.equal(await runJS('document.querySelector("[data-action86]").innerText'),'Conferir aula das 9h');
    A.match(await runJS('document.querySelector("[data-replan86]").innerText'),/4 etapas salvas.*04\/01\/2027/);
    A.equal(await runJS('window.calls86.length'),start862);
    await hit(check862);await visible(finish862);await fits();
    A.deepEqual(await runJS('window.calls86.at(-1)'),{action:'inspect',replaceId:'earlier-operation-86'});
    const note862=await runJS('document.querySelector("[data-series862=open]").innerText');
    for(const word of ['Teste <img src=x> 86','10 cancelamentos','04/01/2027','não cria a aula das 9h30'])A.ok(note862.includes(word),word);
    A.equal(await runJS('document.querySelector("[data-series862] img")'),null);
    A.equal(await runJS('document.querySelector("[data-action86]").innerText'),'Encerrar só a série das 9h');
    if(width===390){await resize(320,710);await fits();await shot('p862-conferir-320');await resize(width,900);}
    await shot('p862-encerrar-'+width);
    await hit(finish862+':enabled');await visible(finish862+':disabled');
    await click(finish862);
    A.equal(await runJS('window.calls86.length'),start862+2);
    A.deepEqual(await runJS('window.calls86.at(-1)'),{action:'finish',replaceId:'earlier-operation-86',digest:'c'.repeat(64),confirmed:true});
    A.equal(await runJS('document.querySelector("[data-dismiss86]").disabled'),true);
    await runJS('window.reject862()');await visible(alert);await visible(check862);
    A.match(await runJS('document.querySelector("[data-editor86] [role=alert]").innerText'),/400.*captura/);
    A.equal(await runJS('document.querySelectorAll("[data-editor86] footer button").length'),1);
    await hit(check862);await hit(finish862+':enabled');await visible(startReview);
    A.match(await runJS('document.querySelector("[data-series862=closed]").innerText'),/Série das 9h conferida/);
    A.equal(await runJS('document.querySelector("[data-action86]").innerText'),'Revisar nova grade');
    await hit(startReview);await visible(alert);await visible(check862);
    await hit(check862);await visible(startReview);
    A.equal(await runJS('document.querySelector("[data-action86=finish]")'),null);
    await hit(startReview);await visible(execute);await fits();
    await hit(execute+':enabled');await visible(success);await click(success);
    const flow862=await inspect(i=>window.calls86.slice(i),start862);
    A.deepEqual(flow862.map(x=>x.action),['inspect','finish','inspect','finish','preview','inspect','preview','execute']);
    A.ok(flow862.every(x=>x.replaceId==='earlier-operation-86'));
    A.ok(flow862.at(-1).operationId!==flow862.at(-1).replaceId && flow862.at(-1).digest==='a'.repeat(64));
    console.log('PASS P86.2 '+width+'px • conferência isolada, falha, toque duplo, série encerrada e nova prévia.');
    const baseline=await runJS('window.calls86.length');
    await click('.student-card-open');await visible(edit);await visible('[data-slot86]');await fits();
    await hit(edit);await visible(row);await hit('[data-add86]');
    A.equal(await runJS('document.querySelector("[data-frequency86]").textContent'),'3x por semana');
    A.deepEqual(await runJS('Array.from(document.querySelector("[data-block86]").options,o=>o.value)'),
      ['','05:30','06:30','07:30','08:30','09:30','10:30','11:30','special']);
    await enter('[data-block86]','08:30',2);
    await hit(startReview);await visible(execute);
    A.deepEqual(await runJS('window.calls86.at(-1).command.slots[1]'),{day:2,start:'08:30',end:'09:30'});
    await click('[data-editor86] footer button');await visible(startReview);
    await enter('[data-block86]','special',2);await visible(row+' input[type=time]');
    await enter(row+' input[type=time]','07:00');
    A.equal(await runJS('document.querySelectorAll("[data-row86] input")[1].value'),'08:00');
    await enter(row+' input[type=time]','06:45',1);await click(startReview);
    A.equal(await runJS('window.calls86.length'),baseline+1);
    await visible('[data-editor86] [role=alert]');
    await enter(row+' input[type=time]','07:45',1);await hit(startReview);await visible('[data-editor86] [role=alert]');
    A.match(await runJS('document.querySelector("[data-editor86] [role=alert]").innerText'),/Conflito/);
    await enter(row+' input[type=time]','14:00');
    await enter(row+' input[type=time]','14:45',1);
    await fits();await shot('p86-editor-'+width);
    if(width===390){await resize(320,710);await fits();await shot('p86-editor-320');await resize(width,900);}
    await hit(startReview);await visible(execute);
    A.deepEqual(await runJS('window.calls86.at(-1).command.slots[1]'),{day:2,start:'14:00',end:'14:45'});
    await hit(execute);await visible(success);await click(success);await visible('[data-slot86="2"]');
    await fits();await shot('p86-perfil-'+width);
    A.match(await inspect(sel=>document.querySelector(sel).innerText,'[data-slot86="2"]'),/14:45/);
    await click('[data-notebook-head] summary[aria-label="Mais ações do aluno"]');
    await click('[data-notebook-head] details[open] button');await visible('[data-edit86=registration]');
    await enter('.modal form textarea[rows="4"]','Anotação em edição');
    await hit('[data-edit86=registration]');await visible(row);await click(row+' button',2);
    await hit(startReview);await visible(execute);await hit(execute);await visible(success);await click(success);
    A.equal(await inspect(sel=>document.querySelector(sel).value,'.modal form textarea[rows="4"]'),'Anotação em edição');
    const total=await runJS('window.calls86.length');
    await click('.modal form button.primary.full');await wait('window.put86.length===1');
    const saved=await runJS('window.put86[0].find(s=>s.id===window.calls86.at(-1).command.studentId)');
    A.equal(saved.notes,'Anotação em edição');A.equal(saved.profession,'Servidor atualizado 2');A.equal(saved.schedule86.slots.length,2);
    A.equal(saved.trainingSchedule,'Seg 06:30, Ter 14:00');A.equal(saved.weeklyFrequency,'2x por semana');
    A.equal(await runJS('window.calls86.length'),total);
    A.deepEqual(await runJS('window.errors'),[]);
    console.log('PASS P86 '+width+'px • blocos, conflito, troca da fila, prévia, retomada, perfil, edição de horários e preservação do cadastro.');
  }
}
run(check,fixture).catch(e=>{console.error(e.stack||e);process.exitCode=1;});
