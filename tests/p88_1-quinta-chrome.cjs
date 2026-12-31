'use strict';
// No network. The browser uses a suspended fake response so rapid taps are deterministic.
const A=require('node:assert/strict'), run=require('./p63-home.cjs');
function fixture(){
  const original=window.fetch, data=window.__data['/api/data'].data;
  const rows=['07:30','11:30'].map((start,i)=>({day:4,start,end:i?'12:00':'08:00',
    action:'close',before:['Aluno de teste '+(i+1)],after:[]}));
  const cancelled881=Array.from({length:14},(_,i)=>new Date(Date.UTC(2026,7,27+i*7)).toISOString().slice(0,10));
  const preview={students:24,visits:51,changes:12,rows,warnings:['Aviso antigo'],manualName:'Fora da grade',
    exceptions:['Teste'],digest:'a'.repeat(64)};
  let pending={command:{kind:'all',from:'2027-01-04'},operationId:'quinta-fixture-881',preview,
    cadastros88:true,partial88:true,repair881:true,issues88:[],cancelled881};
  window.calls881=[];
  window.reads881=0;
  window.fetch=async(url,options={})=>{
    if(new URL(url.url||url,location.href).pathname!=='/api/students/schedule')return original(url,options);
    if(options.method!=='POST'){window.reads881++;return Response.json({ok:true,pending});}
    const body=JSON.parse(options.body);
    if(body.action==='pull')return Response.json({ok:true,count:0});
    window.calls881.push(body);
    if(body.action!=='fix881'||body.operationId!==pending.operationId||body.digest!==pending.preview.digest||body.confirmed!==true)
      return Response.json({ok:false,message:'Pedido inesperado'},{status:409});
    if(window.calls881.length===1){
      await new Promise(resolve=>{window.release881=resolve;});
      pending={...pending,issues88:['Aula <em>alterada</em>'],preview:{...preview,digest:'b'.repeat(64)}};
      return Response.json({ok:true,done:false,pending,data});
    }
    if(window.calls881.length===2){
      pending={...pending,issues88:[],preview:{...preview,digest:'c'.repeat(64)}};
      return Response.json({ok:false,message:'Resposta interrompida'},{status:503});
    }
    if(innerWidth===320){
      // A stale GET after a dropped response must never offer the old generic action.
      pending={...pending,repair881:undefined};
      return Response.json({ok:false,message:'Resultado incerto'},{status:503});
    }
    pending=null;
    return Response.json({ok:true,done:true,data});
  };
}
async function check({start,resize,click,visible,runJS,wait,shot}){
  const action='[data-action86=fix881]',btn='document.querySelector("[data-action86]")',
    dialog='document.querySelector("[data-editor86]")', batch='[data-sync86]';
  const fit=async()=>A.ok(await runJS(dialog+'.scrollWidth<='+dialog+'.clientWidth+1'));
  for(const width of [1366,390,320]){
    await resize(width,width===320?690:840);await start('kids0');
    await click('.dashboard-nav-item[aria-label="Alunos"]');await visible(batch);await click(batch);
    await visible(action+':enabled');await visible('[data-repair881]');
    const view=await runJS(dialog+'.innerText');
    for(const part of ['Aulas de quinta-feira','24 cadastros salvos','07:00','10:00','07:30','11:30',
      '04/01/2027','Aluno de teste 1','Aluno de teste 2','cópia de segurança','14 cancelamentos de 2026'])
      A.ok(view.includes(part),part);
    A.doesNotMatch(view,/Retomar|Concluir horários pendentes|Aplicar grade|Aviso antigo|Fora da grade/);
    A.equal(await runJS(dialog+'.querySelectorAll("footer button").length'),1);
    A.equal(await runJS(btn+'.innerText'),'Corrigir quinta-feira');
    A.equal(await runJS('window.calls881.length'),0);
    await fit();await shot('p88-1-quinta-'+width);
    await click('[data-repair881] summary');await visible('[data-repair881] time');await fit();
    A.equal(await runJS(dialog+'.querySelectorAll("time").length'),14);
    A.match(await runJS(dialog+'.innerText'),/27\/08\/2026/);
    await click('[data-repair881] summary');
    await runJS(btn+'.click();'+btn+'.click();true');
    await visible(action+':disabled');await visible('[data-dismiss86]:disabled');
    await wait(dialog+'.innerText.includes("Aguarde a confirmação")');
    A.equal(await runJS('window.calls881.length'),1);
    await runJS('window.release881();true');
    await visible('[data-repair881] [role=alert]');await visible(action+':enabled');
    A.equal(await runJS('document.querySelector("[data-repair881] em,[data-success86]")'),null);
    A.match(await runJS(dialog+'.innerText'),/Aula <em>alterada<\/em>/);
    const n=await runJS('window.reads881');
    await click(action);await visible('[data-editor86] footer [role=alert]');await visible(action+':enabled');
    A.equal(await runJS('window.reads881'),n+1);
    A.match(await runJS(dialog+'.innerText'),/Resposta interrompida/);
    A.equal(await runJS('window.calls881.length'),2);
    await click(action);
    if(width===320){
      await wait(dialog+'.innerText.includes("Não foi possível confirmar o resultado")');
      A.equal(await runJS('document.querySelector("[data-action86],[data-success86]")'),null);
    }else{
      await visible('[data-success86]');
      A.match(await runJS(dialog+'.innerText'),/Horários sincronizados/);
      A.equal(await runJS(btn),null);
      await click('[data-success86] button');
      await wait('!'+dialog);
    }
    A.deepEqual(await runJS('window.calls881'),['a','b','c'].map(c=>({action:'fix881',
      operationId:'quinta-fixture-881',digest:c.repeat(64),confirmed:true})));
    A.deepEqual(await runJS('window.errors'),[]);
    console.log('PASS P88.1 · '+width+'px · quinta, datas, clique duplo, pendência e confirmação segura.');
  }
}
run(check,fixture).catch(e=>{console.error(e.stack||e);process.exitCode=1;});
