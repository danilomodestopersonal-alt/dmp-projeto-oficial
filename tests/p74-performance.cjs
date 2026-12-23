'use strict';
const A=require('node:assert/strict'),{loader}=require('./p15-harness.cjs');
const {Children,createElement:h}=require('react'),{renderToStaticMarkup:render}=require('react-dom/server');
const css={__esModule:true,default:new Proxy({},{get:(_,k)=>String(k)})};
const load=loader({'./Workspace74.module.css':css,'./Monthly71.module.css':css,'./PerformancePage.module.css':css});
const {DayRing74,Sign74,sector}=load('components/performance/Rings74.tsx');
const {summarySport,monthlyCards}=load('components/desktop/modalities.ts');
const names=['STRENGTH','CYCLING','SPINNING','TENNIS','PILATES','RUNNING','OTHER','UNRESOLVED'];
const labels=Object.fromEntries(names.map(k=>[k,k]));
const activities=[
 {id:'a',type:'CYCLING',cyclingKind:'SPEED',title:'Ciclovia'},
 {id:'b',type:'CYCLING',cyclingKind:'INDOOR',title:'Velocity'},
 {id:'c',type:'STRENGTH',title:'Força'},
 {id:'d',type:'PILATES',title:'Pilates'},
 {id:'e',type:'STRENGTH',title:'Segundo treino'},
].map(row=>Object.freeze({...row,date:'2026-12-23',source:'MANUAL'}));
const opened=[];
const props={activities,getSport:summarySport,labels,day:23,today:true,future:false,
  dateLabel:'23/12/2026',onOpen:a=>opened.push(a.id)};
A.equal(monthlyCards(activities).count,5);
const buttons=Children.toArray(DayRing74(props).props.children[1].props.children).filter(c=>c.type==='button');
A.deepEqual(buttons.map(c=>c.props['data-activity71']),['CYCLING','SPINNING','STRENGTH','PILATES']);
let stopped=0;
for(const button of buttons){
  A.match(button.props['aria-label'],/23\/12\/2026/);
  button.props.onClick({stopPropagation(){stopped++;}});
}
A.equal(stopped,4);
A.deepEqual(opened,['a','b','c','d']);
for(let size=1;size<=8;size++){
  const sectors=Array.from({length:size},(_,index)=>sector(index,size));
  A.equal(new Set(sectors.map(s=>s.d)).size,size);
  A.equal(new Set(sectors.map(s=>s.clipPath)).size,size);
  A.doesNotMatch(JSON.stringify(sectors),/NaN|Infinity/);
}
A.match(render(h(DayRing74,props)),/aria-current="date"/);
A.doesNotMatch(render(h(DayRing74,{...props,activities:[],future:true,today:false})),/<button|<svg|aria-current/);
for(const type of names)A.doesNotMatch(render(h(Sign74,{type,legend:true})),/undefined/);
console.log('PASS P74 Performance | dias, modalidades, setores e abertura individual');
