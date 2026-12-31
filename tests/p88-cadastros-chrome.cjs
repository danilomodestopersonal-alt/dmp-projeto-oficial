'use strict';
// Browser test with a local calendar stub and synthetic students.
const A=require('node:assert/strict'), run=require('./p63-home.cjs');
function fixture(){
  const db=window.__data['/api/data'], original=window.fetch;
  const rows=[];
  for(const [action,n] of [['keep',23],['create',5],['update',5],['close',2]])
    for(let i=0;i<n;i++){
      const idx=rows.length;
      rows.push({day:1+idx%5, start:String(6+Math.floor(idx/5)).padStart(2,'0')+':00',end:'13:00',
        before:action==='create'?[]:['Pessoa Teste'],after:action==='close'?[]:['Pessoa Teste'],action});
    }
  const preview={rows,students:24,visits:51,changes:12,warnings:['Teste D permanece sem horário fixo.'],
    exceptions:['04/01','06/01','07/01'].map(x=>x+'/2027 · 13:30 · cancelamento mantido'),
    manualName:'Teste S',digest:'a'.repeat(64)};
  let pending={cadastros88:true,operationId:'grade-test-88-2027',command:{kind:'all',from:'2027-01-04'},preview};
  window.calls88=[];window.reads88=0;
  window.fetch=async(url,options={})=>{
    const path=new URL(url.url||url,location.href).pathname;
    if(path!=='/api/students/schedule')return original(url,options);
    if(options.method!=='POST'){window.reads88++;return Response.json({ok:true,pending});}
    const body=JSON.parse(options.body);
    if(body.action==='pull')return Response.json({ok:true,count:0});
    window.calls88.push(body);
    if(body.action!=='apply88'||!pending||body.operationId!==pending.operationId||body.digest!==pending.preview.digest||body.confirmed!==true)
      return Response.json({ok:false,message:'Pedido inesperado'},{status:409});
    if(window.calls88.length===1){
      for(const s of db.data)Object.assign(s,{trainingSchedule:'Seg 08:00',weeklyFrequency:'1x por semana',schedule86:{slots:[{day:1,start:'08:00',end:'09:00'}],from:'2027-01-04'}});
      pending={...pending,partial88:true,issues88:['Quinta 07:30 · <em>verificar</em>'],preview:{...preview,digest:'b'.repeat(64)}};
      return Response.json({ok:true,done:false,pending,data:db.data});
    }
    if(window.calls88.length===2){
      pending={...pending,issues88:['Sexta 11:00 · alteração pendente'],preview:{...preview,digest:'c'.repeat(64)}};
      return Response.json({ok:false,message:'Resposta interrompida'},{status:503});
    }
    pending=null;
    return Response.json({ok:true,done:true,data:db.data});
  };
}
async function check({start,resize,click,visible,runJS,wait,shot}){
  const action='[data-action86=apply88]', btn='document.querySelector("[data-action86]")',
        edit='[data-edit86=profile]',dismiss='[data-dismiss86]',batch='[data-sync86]',
        dialog='document.querySelector("[data-editor86]")', people='.dashboard-nav-item[aria-label="Alunos"]';
  for(const width of [1366,390]){
    await resize(width,840);await start('kids0');await click(people);await visible(batch);
    await click('.student-card-open');await visible(edit);await click(edit);
    await wait(dialog+'.innerText.includes("Alunos → Sincronizar horários")');
    A.equal(await runJS(btn),null);
    await click(dismiss);await click(width<1000?"[data-back83]":people);await visible(batch);await click(batch);
    await visible(action+':enabled');
    const view=await runJS(dialog+'.innerText');
    for(const part of ['04/01/2027','24 alunos','51 treinos','33 horários','23 mantidos','5 novos','5 a ajustar','2 a encerrar','cópia de segurança','Teste S','Teste D','07/01/2027'])A.ok(view.includes(part),part);
    A.doesNotMatch(view,/Voltar|Retomar|Etapas concluídas/);
    A.equal(await runJS(dialog+'.querySelectorAll("footer button").length'),1);
    A.equal(await runJS(btn+'.innerText'),'Aplicar grade dos cadastros');
    A.equal(await runJS('window.calls88.length'),0);
    const fit=async()=>A.ok(await runJS(dialog+'.scrollWidth<='+dialog+'.clientWidth+1'));
    await fit();await shot('p88-grade-'+width);
    if(width===390){await resize(320,690);await fit();await resize(width,840);}
    await runJS(btn+'.click();'+btn+'.click();true');
    await visible('[data-issues88]');await visible(action+':enabled');
    A.equal(await runJS('window.calls88.length'),1);
    A.equal(await runJS(btn+'.innerText'),'Concluir horários pendentes');
    A.match(await runJS(dialog+'.innerText'),/Cadastros salvos.*|Quinta 07:30/);
    A.match(await runJS(dialog+'.innerText'),/Quinta 07:30 · <em>verificar<\/em>/);
    A.equal(await runJS('document.querySelector("[data-issues88] em,[data-success86]")'),null);
    await fit();await shot('p88-pendente-'+width);
    const before=await runJS('window.reads88');
    await click(action);await visible('[data-editor86] [role=alert]');
    A.equal(await runJS('window.reads88'),before+1);
    A.match(await runJS(dialog+'.innerText'),/Sexta 11:00/);
    await click(dismiss);await click('.student-card-open');await visible(edit);await click(edit);
    await visible('[data-row86]');await visible('[data-action86=preview]');
    A.equal(await runJS('document.querySelector("[data-block86]").value'),'08:00');
    await click(dismiss);await click(width<1000?"[data-back83]":people);await visible(batch);await click(batch);
    await visible(action+':enabled');await click(action);await visible('[data-success86]');
    A.deepEqual(await runJS('window.calls88'),['a','b','c'].map(c=>({action:'apply88',operationId:'grade-test-88-2027',digest:c.repeat(64),confirmed:true})));
    A.deepEqual(await runJS('window.errors'),[]);
    console.log('PASS P88 · '+width+'px · prévia, clique duplo, parcial, nova consulta, edição de aluno e conclusão.');
  }
}
run(check,fixture).catch(e=>{console.error(e.stack||e);process.exitCode=1;});
