'use strict';
const A=require('node:assert/strict'), H=require('./p15-harness.cjs');
const {createElement:h}=require('react'),{renderToStaticMarkup:render}=require('react-dom/server');
const css={__esModule:true,default:new Proxy({},{get:(_,k)=>String(k)})};
const load=H.loader(Object.fromEntries(['Activities77','Monthly71','PerformancePage','Workspace74'].map(f=>['./'+f+'.module.css',css])));
const {date77,hours77,ActivityDate77,Bike77,Activities77}=load('components/performance/Activities77.tsx');
for(const [date,week,long] of [['2026-12-24','Qui','24/12/2026'],['2026-12-23','Qua','23/12/2026'],['2024-02-29','Qui','29/02/2024'],['2027-01-01','Sex','01/01/2027']]){
 A.equal(date77(date).week,week);
 A.ok(render(h(ActivityDate77,{value:date})).includes(week+',</b> '+long));
}
A.equal(hours77(0),'0 min');A.equal(hours77(119.8),'2h');A.equal(hours77(242),'4h 02min');
const ride=Object.freeze({id:'a1',type:'CYCLING',cyclingKind:'SPEED',distanceKm:103.432,date:'2026-12-26',title:'Pedalada matinal',source:'STRAVA',durationMinutes:223,heartRateAverage:null,powerMax:0,powerAverage:144.0,elevationMeters:901,averageSpeedKmh:27.8,elapsedMinutes:242,gearId:'b1',notes:'Teste de nota'});
const gears=[{id:'b1',name:'Bike teste',cyclingKind:'SPEED'}];
const details=render(h(Bike77,{a:ride,label:'Speed / estrada',gears},'Associar'));
for(const value of ['Bike teste','Associar','103,4','27,8 km/h','901 m','0 W','144 W','3h 43min','4h 02min','Strava','Observações','Editar atividade'])A.ok(details.includes(value),value);
A.doesNotMatch(details,/FC média|FC máxima|Potência ponderada|undefined|NaN/);
A.equal((details.match(/aria-label="Fechar"/g)||[]).length,1);
const noDistance=render(h(Bike77,{a:{...ride,distanceKm:null,durationMinutes:0,calories:0},label:'Speed / estrada'}));
A.doesNotMatch(noDistance,/aria-label="Distância"/);A.match(noDistance,/0 min/);A.match(noDistance,/0 kcal/);
const strength={type:'STRENGTH',title:'Força',id:'a2',source:'MANUAL',date:'2026-12-23',strengthExercises:[{},{}],durationMinutes:45};
const training=(search,selected=null)=>render(h(Activities77,{rows:[ride,strength],selected,search,label:a=>a.type,gears,empty:'Sem resultado'}));
const list=training('');
A.match(list,/103,43 km/);A.match(list,/data-selected77="a1"/);A.match(list,/Mais opções da atividade/);
A.doesNotMatch(list,/data-remove77/);
const result=training('  FORCA ');
A.match(result,/data-selected77="a2"/);A.match(result,/2 exercícios/);A.doesNotMatch(result,/Pedalada matinal/);
A.match(training('xyz'),/Sem resultado/);
A.match(H.read('components/performance/PerformancePage.tsx'),/window\.confirm\("Excluir esta atividade\?"\)/);
console.log('PASS P77 • Datas civis, indicadores, zeros, filtros, foco, bicicleta e confirmação da exclusão.');
