'use strict';
const A=require('node:assert/strict');
const {student,example,review,load}=require('./p48-data.cjs');
const {recipient,annualCaption,openAnnualChat}=load('lib/retrospective/whatsapp.ts');
const start='Obrigado pela confiança no meu trabalho em 2026.';
for(const record of [student(),student([1]),example(),student([3,0,2]),student(Array(12).fill(4))]){
  const annual=review({...record,name:'Ana Silva'});
  A.equal(annual.name,'Ana Silva');
  A.equal(annual.message.slice(0,start.length),start);
  A.doesNotMatch(annual.message,/Ana Silva|Ana,/);
  A.ok(annual.message.endsWith('Que 2027 traga saúde, boas surpresas e muitos motivos para celebrar!'));
}
A.deepEqual(annualCaption.split('\n\n'),[
  'Preparei pra você uma retrospectiva dos seus treinos de 2026! 💪',
  'Te desejo uma excelente virada de ano! 🥂',
  'Muito obrigado pela confiança no meu trabalho durante todo este ano!',
  'Um grande abraço!'
]);
const number='5519987654321';
for(const value of [number,'19 98765 4321','(19) 98765-4321','+55 (19) 98765-4321']){
  A.deepEqual(recipient(value),{number,label:'(19) 98765-4321'});
}
for(const bad of [undefined,'','000','sem telefone','99876-1234','123?text=teste','19 99999-9999','(19) 98765-4321 / 19 92123-4567']){
  A.equal(recipient(bad),null,bad);
}
const image=new Blob([new Uint8Array([137,80,78,71])],{type:'image/png'});
const events=[];
let deny=false,block=false,hold;
const fakeTab=()=>({
  opener:'tab',closed:false,
  location:{replace(link){events.push(['navigate',link]);}},
  close(){this.closed=true;events.push(['close']);}
});
const stubs={
  window:{open(url,mode){events.push(['open',url,mode]);return block?null:fakeTab();}},
  navigator:{clipboard:{async write(items){
    A.equal(items.length,1);
    A.equal(items[0].image,image);
    events.push(['copy']);
    if(deny)throw Error('copy denied');
    if(hold)await hold;
  }}},
  ClipboardItem:class {constructor(input){this.image=input['image/png'];}}
};
const backup=new Map();
async function run(){
  for(const [key,value] of Object.entries(stubs)){
    backup.set(key,Object.getOwnPropertyDescriptor(globalThis,key));
    Object.defineProperty(globalThis,key,{value,configurable:true});
  }
  const send=(signal=new AbortController().signal)=>openAnnualChat(number,annualCaption,image,signal);
  await send();
  A.deepEqual(events.map(e=>e[0]),['copy','open','navigate']);
  A.equal(events[2][1],'https://wa.me/'+number+'?text='+encodeURIComponent(annualCaption));
  events.length=0;
  for(const [to,caption,png] of [['',annualCaption,image],[number,'   ',image],[number,annualCaption,new Blob([])]]){
    await A.rejects(()=>openAnnualChat(to,caption,png,new AbortController().signal));
  }
  const aborted=new AbortController();aborted.abort();
  await A.rejects(send(aborted.signal));A.equal(events.length,0);
  deny=true;
  await A.rejects(send(),/copiada/);
  A.deepEqual(events.map(e=>e[0]),['copy','open','close']);
  deny=false;block=true;events.length=0;
  await A.rejects(send(),/aba/);
  A.deepEqual(events.map(e=>e[0]),['copy','open']);
  block=false;events.length=0;
  const pending=new AbortController();
  let finish;
  hold=new Promise(resolve=>{finish=resolve;});
  const stale=send(pending.signal);
  pending.abort();finish();
  await A.rejects(stale);
  A.deepEqual(events.map(e=>e[0]),['copy','open','close']);
  console.log('PASS P81 • Retrospectiva, texto, contato, imagem, navegador bloqueado e cancelamento. Sem envio externo.');
}
run().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{
  for(const [key,prior] of backup){
    if(prior)Object.defineProperty(globalThis,key,prior);else delete globalThis[key];
  }
});
