'use strict';
const A=require('node:assert/strict'),{loader}=require('./p15-harness.cjs');
const {createElement:h}=require('react'),render=require('react-dom/server').renderToStaticMarkup;
const {CalendarMonth58,MiniDate58,HomeIcon58}=loader()('components/Home58.tsx');
for(const [key,short,long,d,year] of [['2026-12-02','DEZ','Dezembro',2,2026],['2026-09-09','SET','Setembro',9,2026],['2026-12-31','DEZ','Dezembro',31,2026],['2027-01-01','JAN','Janeiro',1,2027]]){
 const date=new Date(key+'T12:00:00'),t=date.getTime();
 const content=el=>render(el).replace(/<[^>]*>/g,'');
 A.equal(content(h(CalendarMonth58,{cursor:date})),long+' / '+year);
 A.equal(content(h(MiniDate58,{date})),short+d);
 A.equal(content(h(MiniDate58,{date,monthOnly:true})),short+year);
 A.equal(t,date.getTime());
}
for(const name of ['summary','agenda','kids','today','refresh']){
 const html=render(h(HomeIcon58,{name}));
 A.match(html,/aria-hidden="true"/);A.match(html,/<(rect|path|circle)/);
 if(name==='summary')A.equal(html.split('<rect').length-1,4);
}
console.log('PASS P58 | datas locais, quarta-feira, virada, setembro, ícones sem ações ou consultas.');
