'use strict';
const A=require('node:assert/strict');
const {createElement:h}=require('react');
const {renderToStaticMarkup:render}=require('react-dom/server');
const css={__esModule:true,default:new Proxy({},{get:(_,key)=>String(key)})};
const load=require('./p15-harness.cjs').loader({'./Monthly71.module.css':css,'./PerformancePage.module.css':css});
const {dayWorkouts}=load('components/desktop/day54.ts');
const {workouts73,WorkoutTile73,WorkoutIcon73}=load('components/home/Workouts73.tsx');
const tile=(...rows)=>render(h(WorkoutTile73,{workouts:workouts73(dayWorkouts(rows,[]),[])}));
const gym={id:'gym',type:'STRENGTH',durationMinutes:40,date:'2026-12-23',source:'MANUAL',title:'Treino de força'};
const markup=tile(gym);
A.match(markup,/strength75.*<circle[^>]+fill="#104735".*stroke="#fff".*rotate\(-/s);
A.match(markup,/Musculação.*duration75.*<svg aria-hidden="true".*<\/svg>40 min/s);
A.doesNotMatch(markup,/#6932A9|🏋/iu);
A.doesNotMatch(tile({...gym,durationMinutes:0}),/duration75|0 min/);
A.match(tile({...gym,durationMinutes:null,elapsedMinutes:75}),/1h15/);
A.match(tile(gym,{...gym,id:'pil',type:'PILATES'}),/count73">2<.*strength75/s);
const detail=render(h(WorkoutIcon73,{sport:'STRENGTH'}));
A.doesNotMatch(detail,/strength75|duration75/);
A.match(detail,/data-sport71="STRENGTH"/);
for (const type of ['PILATES','TENNIS','RUNNING']) A.doesNotMatch(tile({...gym,type}),/strength75|duration75/);
for (const [cyclingKind,name] of [['SPEED','Speed'],['MTB','MTB'],['INDOOR','Spinning']]) {
  const mixed=tile(gym,{...gym,id:'ride',type:'CYCLING',cyclingKind,distanceKm:30.04});
  A.match(mixed,new RegExp('count73">2<.*'+name+'.*30,04 km.*40 min','s'));
  A.doesNotMatch(mixed,/strength75|duration75/);
}
console.log('PASS P75 • Musculação na Home, tempo, detalhes e prioridade do ciclismo.');
