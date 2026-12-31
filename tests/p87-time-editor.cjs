'use strict';
// Exercise the real editor and the actual event-time request contract with
// isolated React hooks, synthetic data and no network.
const A=require('node:assert/strict'),H=require('./p42-harness.cjs');
const date='2027-01-12T',at=t=>date+t+':00-03:00';
const base={id:'demo-instance',etag:'v1',summary:'Teste',start:at('06:30'),end:at('07:00'),recurringEventId:'demo-series'};
const ok=()=>Response.json({confirmed:true});
function open(event={},reply=ok){
  const hooks=H.hooks(),calls=[];
  let saved=0;
  const load=H.loader({react:hooks,'./CalendarTimeEditor.module.css':{__esModule:true,default:{}}},async(path,init)=>{
    calls.push({path,method:init.method,command:JSON.parse(init.body)});
    return reply(calls.length);
  });
  const Editor=load('components/calendar/CalendarTimeEditor.tsx').default;
  const render=()=>hooks.render(Editor,{event:{...base,...event},onClose(){},onSaved(){saved++}});
  const elements=type=>H.walk(render()).filter(node=>node.type===type);
  const start=()=>elements('select').find(e=>e.props['data-start87']!==undefined);
  const scope=()=>elements('select').at(-1);
  const submit=()=>elements('button').find(b=>b.props.type==='submit');
  const save=()=>elements('form')[0].props.onSubmit({preventDefault(){}});
  return {calls,get saved(){return saved},elements,start,scope,submit,save,copy:()=>H.text(render())};
}
const choose=(node,value)=>node.props.onChange({target:{value}});
async function test(){
  const team={matchedStudentIds:['one','two','three','four']};
  const group=open(team);
  A.equal(group.elements('input').length,0);
  A.equal(group.start().props.value,'06:30');
  A.equal(group.submit().props.disabled,true);
  A.match(group.copy(),/Só esta aula.*horário fixo/);
  const choices=H.walk(group.start()).filter(e=>e.type==='option').map(e=>e.props.value);
  A.equal(choices.length,46);
  A.deepEqual(choices.slice(13,20),['06:30','07:00','07:30','08:00','08:30','09:00','09:30']);
  choose(group.scope(),'following');
  A.match(group.copy(),/todo o grupo.*cadastro dele/);
  choose(group.start(),'07:00');
  A.equal(group.submit().props.disabled,false);
  await Promise.all([group.save(),group.save()]);
  A.equal(group.calls.length,1);
  const {path,method,command}=group.calls[0];
  A.equal(path,'/api/google/event-time');
  A.equal(method,'POST');
  A.ok(command.operationId);
  A.deepEqual(command,{id:base.id,etag:'v1',scope:'following',start:at('07:00'),end:at('08:00'),operationId:command.operationId});
  A.equal(group.saved,1);
  const single=open({matchedStudentId:'one',start:at('06:45'),recurringEventId:undefined});
  A.equal(single.start().props.value,'06:45');
  A.doesNotMatch(single.copy(),/Esta aula e as próximas/);
  choose(single.start(),'22:30');await single.save();
  A.equal(single.calls[0].command.scope,'single');
  A.equal(single.calls[0].command.end,at('23:30'));
  const lost=open(team,n=>{if(n===1)throw Error('simulated');return ok()});
  choose(lost.start(),'08:30');await lost.save();
  A.equal(lost.start().props.disabled,true);A.equal(lost.scope().props.disabled,true);
  A.match(lost.copy(),/Retomar alteração/);
  await lost.save();A.equal(lost.saved,1);A.deepEqual(lost.calls[0],lost.calls[1]);
  const legacy={...command,start:at('07:15'),end:at('07:45'),operationId:'demo-original-0001'};
  const blocked=()=>Response.json({resume:legacy,pending:true},{status:409});
  const pending=open(team,n=>n===1?blocked():ok());
  choose(pending.start(),'09:00');await pending.save();
  A.equal(pending.start().props.value,'07:15');A.equal(pending.scope().props.value,'following');
  await pending.save();A.deepEqual(pending.calls[1].command,legacy);A.equal(pending.saved,1);
  const cancelled=open(team,n=>n===1?blocked():Response.json({cancelled:true}));
  choose(cancelled.start(),'09:00');await cancelled.save();
  await cancelled.elements('button').find(b=>H.text(b)==='Cancelar alteração pendente').props.onClick();
  A.deepEqual(cancelled.calls[1].command,{...legacy,cancel:true});
  for(const event of [{},{matchedStudentIds:[]},{...team,summary:'Tênis Kids Bola Verde'},{...team,kidsLesson:{category:'RED'}}]){
    const appointment=open(event);
    A.equal(appointment.start(),undefined);A.equal(appointment.elements('input').length,2);
    choose(appointment.elements('input')[0],'08:15');choose(appointment.elements('input')[1],'08:50');
    await appointment.save();
    A.equal(appointment.calls[0].command.start,at('08:15'));A.equal(appointment.calls[0].command.end,at('08:50'));
  }
  console.log('PASS P87 • início do Personal, grupo inteiro ou aula avulsa, duração, reenvio, retomada e demais eventos preservados.');
}
test().catch(error=>{console.error(error);process.exitCode=1;});
