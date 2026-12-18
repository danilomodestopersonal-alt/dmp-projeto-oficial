'use strict';
const A=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {renderToStaticMarkup}=require('react-dom/server');
const {loader,read}=require('./p15-harness.cjs');
const {files}=require('./p64-approved-files.json');
const {DayProgress64}=loader()('components/home/DayProgress64.tsx');

// Uma ausência também conclui o registro daquele aluno.
A.equal(DayProgress64({segments:[]}),null);
for(const [total,attended,remaining,absent,marked,percent] of [
  [10,0,10,0,0,0],
  [10,0,9,1,1,10],
  [10,4,5,1,5,50],
  [3,1,1,1,2,67],
  [8,1,7,0,1,13],
  [6,4,0,2,6,100],
  [3,0,0,3,3,100],
  [5,5,0,0,5,100]
]){
  const bar=DayProgress64({segments:Array.from({length:total},(_,i)=>({
    id:'s'+i,name:'Teste '+i,time:'08:30',status:i<absent?'absent':i<marked?'attended':'pending'
  }))});
  const props=bar.props.children[0].props, html=renderToStaticMarkup(bar);
  A.equal(props.role,'progressbar');
  A.equal(props['aria-valuemin'],0);
  A.equal(props['aria-valuemax'],total);
  A.equal(props['aria-valuenow'],marked);
  A.equal(props['aria-valuetext'],`${marked} de ${total} com registro, ${attended} atendidos, ${absent} ausentes, ${remaining} pendentes`);
  A.ok(html.includes(`>${marked} de ${total} com registro<`),html);
  A.ok(html.includes(`>${percent}%<`),html);
  const segments=Array.from(html.matchAll(/data-status="([^"]+)"/g),m=>m[1]);
  A.deepEqual(segments,[...Array(absent).fill('absent'),...Array(attended).fill('attended'),...Array(remaining).fill('pending')]);
}

// Exercita o componente real com hora local e agendador controlados, sem alterar globais.
const app=read('components/DmpApp.tsx');
const start=app.indexOf('const clockDigits='),end=app.indexOf('function WeatherWidget(',start);
A.ok(start>=0&&end>start);
let now=new Date(2026,11,18,23,59,59,750).getTime(),hours,effect,listener,timer;
const env={
  Date:class extends Date{constructor(){super(now);}},
  window:{
    setTimeout(fn,ms){A.ok(!timer);timer={fn,ms};return 1;},
    clearTimeout(id){if(id===1)timer=null;}
  },
  document:{
    hidden:false,
    addEventListener(event,fn){A.equal(event,'visibilitychange');listener=fn;},
    removeEventListener(event,fn){A.equal(event,'visibilitychange');A.equal(fn,listener);listener=null;}
  },
  useState(initial){return [hours??initial,value=>{hours=value;}];},
  useEffect(fn){effect=fn;}
};
const {DigitalClock}=loader({'clock-env':env})('components/DmpApp.tsx',
  'const {Date,window,document,useState,useEffect}=require("clock-env");\n'+
  app.slice(start,end)+'\nexport {DigitalClock};');
function checkClock(expected,nextDelay){
  const clock=DigitalClock(),time=clock.props.children;
  A.equal(clock.props['aria-label'],'Horário atual '+expected);
  A.equal(time.type,'time');
  A.equal(time.props.dateTime,expected);
  const html=renderToStaticMarkup(time);
  A.equal((html.match(/<path /g)||[]).length,4);
  A.equal((html.match(/<circle /g)||[]).length,2);
  A.equal(timer.ms,nextDelay);
  return html;
}
DigitalClock();
const cleanup=effect();
const before=checkClock('23:59',250);
now+=250;timer.fn();
A.notEqual(checkClock('00:00',60000),before);
env.document.hidden=true;listener();
A.equal(timer,null);
now+=67000;env.document.hidden=false;listener();
checkClock('00:01',53000);
now+=110000;timer.fn();
checkClock('00:02',3000);
cleanup();
A.equal(timer,null);
A.equal(listener,null);

for(const name of ['components/DmpApp.tsx','components/home/DayProgress64.tsx','components/home/header64.css']){
  A.ok(Object.hasOwn(files,name),name);
}
for(const [name,{after}] of Object.entries(files)){
  const source=read(name).replace(/\r\n/g,'\n');
  const original=require('./p65-verified.cjs')(name,source);
  A.equal(createHash('sha256').update(original).digest('hex'),after,name);
}
const approved65=require('./p65-approved-files.json').files;
for(const [name,{after}] of Object.entries(approved65))
  A.equal(createHash('sha256').update(require('./security-verified.cjs')(name,read(name).replace(/\r\n/g,'\n'))).digest('hex'),after,name);
console.log(`PASS P64 • Registros, ausências, percentuais, relógio sem segundos e integridade de ${Object.keys(files).length} arquivos.`);
