'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
const {createElement:h}=require('react'),{renderToStaticMarkup:render}=require('react-dom/server');
const file=path.join(__dirname,'../components/mobile/MobileWeek.tsx');
const {outputText}=ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file,compilerOptions:{
  module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022
}});
const mod={};
new Function('exports','require',outputText)(mod,x=>x.endsWith('.css')?{}:x==='../weekScroll57'?{useWeekHeader(){}}:require(x));
const days=['2026-12-28','2026-12-29','2026-12-30','2026-12-31','2027-01-01','2027-01-02','2027-01-03'];
const names=['Amanda Reis','Leonardo de Oliveira da Silva Fonseca','Guilherme Costa','Renata Luz','Bia Dias'];
const people=names.map((name,i)=>Object.freeze({name,id:String(i)}));
const events=Object.freeze([
 {id:'too early',day:'2026-12-27',summary:'Antes da semana'},
 {id:'next',day:'2027-01-04',summary:'Semana seguinte'},
 {id:'lesson',day:days[6],time:'07:30',people},
 {id:'holiday',day:days[4],allDay:true,summary:'Feriado'},
 {id:'kids',day:days[6],time:'07:30',summary:'Turma',ball:'RED'},
 {id:'morning',day:days[0],time:'05:00',summary:'Médico & dentista',fixed:true},
 {id:'duo',day:days[0],time:'05:00',people:people.slice(0,2)}
].map(Object.freeze));
const props={days,today:days[6],events,dayOf:e=>e.day,timeOf:e=>e.time,
 info:e=>({...e,people:e.people||[],absent:s=>s.id==='1'}),pick:A.fail,open:A.fail};
const text=render(h(mod.MobileWeek,props));
A.equal(text,render(h(mod.MobileWeek,props)));
A.equal((text.match(/aria-label="Abrir /g)||[]).length,7);
A.equal((text.match(/class="m53-event"/g)||[]).length,5);
A.equal((text.match(/class="day57"/g)||[]).length,7);
A.equal((text.match(/class="name55"/g)||[]).length,7);
A.equal((text.match(/<em>Ausente/g)||[]).length,2);
for(const name of names)A.ok(text.includes('title="'+name+'"'));
A.match(text,/aria-current="date" aria-label="Abrir 03\/01\/2027"/);
A.match(text,/05:00.*Dia inteiro.*Feriado.*07:30/s);
A.match(text,/data-kind="kids" data-ball="RED"/);
A.match(text,/Médico &amp; dentista.*Fixo/);
A.doesNotMatch(text,/Antes da semana|Semana seguinte/);
A.match(render(h(mod.MobileWeek,{...props,events:[]})),/Sem eventos nesta semana/);
console.log('PASS P55: year boundary, weekend, full labels, absent, 5 people, simultaneous lessons, all day, fixed, Kids, sorting, empty week, replay.');
