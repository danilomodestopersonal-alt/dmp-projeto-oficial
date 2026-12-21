'use strict';
const A=require('node:assert/strict');
const {createElement}=require('react');
const {renderToStaticMarkup}=require('react-dom/server');
const H=require('./p15-harness.cjs');
const css={__esModule:true,default:new Proxy({},{get:(_,k)=>String(k)})};
const load=H.loader({'./Monthly71.module.css':css,'./PerformancePage.module.css':css});
const {dayWorkouts}=load('components/desktop/day54.ts');
const {WorkoutTile73,workouts73}=load('components/home/Workouts73.tsx');
function check(rows,gears=[]){
 const before=JSON.stringify([rows,gears]);
 const list=workouts73(dayWorkouts(rows,gears),gears);
 const markup=renderToStaticMarkup(createElement(WorkoutTile73,{workouts:list}));
 A.equal(JSON.stringify([rows,gears]),before);
 A.doesNotMatch(markup,/undefined|NaN|🚴|🏋|🎾/u);
 return {list,markup};
}
const base={date:'2026-12-21',source:'STRAVA'};
const road={...base,id:'r',type:'CYCLING',title:'Ciclovia',cyclingKind:'SPEED',distanceKm:30.04,durationMinutes:60};
const gym={...base,id:'g',type:'STRENGTH',title:'Treino',durationMinutes:40};
const mtb={...road,cyclingKind:'MTB',durationMinutes:0,elapsedMinutes:125};
const indoor={...road,title:'Velocity',durationMinutes:45,distanceKm:0};
A.equal(check([]).markup,'');
const one=check([road]);
A.match(one.markup,/data-menu65="performance".*Speed.*30,04 km.*1h00/s);
A.doesNotMatch(one.markup,/count73/);
for(const type of ['STRENGTH','TENNIS','PILATES']){
 const second={...gym,type};
 const pair=check([second,road,{...road}]);
 A.deepEqual(pair.list.map(w=>w.activity),[road,second]);
 A.equal(pair.list[1].time,'40 min');
 A.match(pair.markup,/count73">2<.*Speed.*30,04 km.*1h00/s);
 A.match(check([second]).markup,new RegExp('data-sport71="'+type+'"'));
}
A.match(check([mtb]).markup,/MTB.*30,04 km.*2h05/s);
A.match(check([gym,indoor]).markup,/velocity57.*Spinning.*45 min/s);
A.doesNotMatch(check([indoor]).markup,/ km/);
A.match(check([{...indoor,distanceKm:15.34}]).markup,/15,34 km.*45 min/);
A.equal(check([{...indoor,cyclingKindSource:'MANUAL'}]).list[0].label,'Speed');
A.equal(check([{...road,cyclingKind:'OTHER',title:'Volta'}]).list[0].label,'Ciclismo');
A.equal(check([{...road,durationMinutes:null,distanceKm:NaN}]).list[0].time,'');
console.log('PASS P73 • Modalidade, distância, duração, segundo treino, duplicidades e dados ausentes.');
