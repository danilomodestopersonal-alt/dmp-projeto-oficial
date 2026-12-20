'use strict';
const A = require('node:assert/strict');
const H = require('./p15-harness.cjs');
const {createElement: h, Children} = require('react');
const {renderToStaticMarkup: render} = require('react-dom/server');
const css = {__esModule:true, default:new Proxy({}, {get:(_,key)=>String(key)})};
const load = H.loader({'./Monthly71.module.css':css,'./PerformancePage.module.css':css});
const {Sports71, SportIcon71, DaySports71} = load('components/performance/Monthly71.tsx');
const {PerformanceStreak} = load('components/performance/PerformanceSummaryInsights.tsx');
const {monthlyCards, summarySport} = load('components/desktop/modalities.ts');
const today='2026-12-20';
const activities=[
  {id:'a', title:'Volta', type:'CYCLING', cyclingKind:'SPEED', distanceKm:28.4},
  {id:'b', title:'Força', type:'STRENGTH', durationMinutes:43},
  {id:'c', title:'Bicicleta', type:'CYCLING', cyclingKind:'INDOOR', durationMinutes:45},
  {id:'d', title:'Força II', type:'STRENGTH', durationMinutes:27},
  {id:'e', title:'Partida', type:'TENNIS', durationMinutes:60},
].map(a=>Object.freeze({...a,date:today,source:'MANUAL'}));
const cards=monthlyCards(activities);
const html=render(h(Sports71,cards));
A.equal((html.match(/<article>/g)||[]).length,4);
A.match(html,/Ciclismo.*1 treino<.*28,4 km.*Musculação.*2 treinos<.*1h 10min.*Spinning.*1 treino<.*0h 45min.*Tênis.*1 treino<.*1h 00min/s);
A.equal((render(h(Sports71,monthlyCards([]))).match(/Sem registro no mês/g)||[]).length,4);
A.doesNotMatch(html,/🚴|🎾|undefined/);
const lum=hex=>{
  const v=hex.match(/[a-f\d]{2}/ig).map(s=>parseInt(s,16)/255).map(n=>n<.04045?n/12.92:((n+.055)/1.055)**2.4);
  return v[0]*.2126+v[1]*.7152+v[2]*.0722;
};
const symbols=new Set();
for (const type of ['CYCLING','STRENGTH','SPINNING','TENNIS','RUNNING','PILATES','OTHER','UNRESOLVED']) {
  const svg=render(h(SportIcon71,{type}));
  A.ok(svg.includes('data-sport71="'+type+'"'));
  const bg=lum(svg.match(/<rect [^>]*fill="(#[a-f0-9]{6})"/i)[1]);
  const ink=lum(svg.match(/<g color="(#[a-f0-9]{6})"/i)[1]);
  A.ok((ink+.05)/(bg+.05)>=4.5,'contraste '+type);
  symbols.add(svg.match(/<g color=[^>]*>(.+)<\/g>/s)[1]);
}
A.equal(symbols.size,8);
const labels={CYCLING:'Ciclismo',SPINNING:'Spinning',STRENGTH:'Musculação',TENNIS:'Tênis'};
let opened,stopped=0;
const handlers={stopPropagation(){stopped++}};
const props={activities,labels,dateLabel:'20/12/2026',getSport:summarySport,onOpen:a=>{opened=a}};
const buttons=Children.toArray(DaySports71(props).props.children).filter(child=>child.type==='button');
A.deepEqual(buttons.map(b=>b.props['data-activity71']),['CYCLING','STRENGTH','SPINNING']);
A.match(render(h(DaySports71,props)),/<small>\+1<\/small>/);
A.equal(buttons[2].props['aria-label'],'Spinning em 20/12/2026: Bicicleta');
buttons[1].props.onClick(handlers);A.equal(opened,activities[1]);A.equal(stopped,1);
buttons[2].props.onKeyDown({...handlers,key:'Enter'});A.equal(stopped,2);
buttons[2].props.onClick(handlers);A.equal(opened,activities[2]);A.equal(stopped,3);
A.doesNotMatch(render(h(DaySports71,{...props,activities:[]})),/<button|<svg/);
const streak=rows=>render(h(PerformanceStreak,{activities:rows,today,onOpen:A.fail}));
A.match(streak(activities),/>1 dia</);
A.match(streak([]),/>0 dias</);
A.match(streak(activities.concat({...activities[0],id:'past',date:'2026-12-19'})),/>2 dias</);
console.log('PASS P71 Performance | 4 modalidades, SVGs, contraste, contagens, calendário, abertura e sequência');
