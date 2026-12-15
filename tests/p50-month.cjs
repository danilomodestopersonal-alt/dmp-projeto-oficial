'use strict';
const A=require('node:assert/strict');
const {monthlyCards}=require('./p15-harness.cjs').loader()('components/desktop/modalities.ts');
const input=[],add=(type,other)=>input.push({id:'id'+input.length,type,...other});
[28,29.9,10,40,50].forEach((distanceKm,i)=>add('CYCLING',{cyclingKind:i<2?'MTB':'SPEED',distanceKm}));
for(let i=0;i<8;i++){
 add('STRENGTH',{durationMinutes:i<4?45:50});
 add('CYCLING',{title:i<5?'Velocity':'Spinning',cyclingKind:'INDOOR',durationMinutes:45,distanceKm:24});
}
const saved=JSON.stringify(input);
const first=monthlyCards(input);A.equal(first.count,21);
A.deepEqual(first.cards.map(c=>[c.count,c.detail]),[[5,'157,9 km no total'],[8,'6h 20min no total'],[8,'6h 00min no total'],[0,'Sem registro no mês']]);
A.equal(JSON.stringify(input),saved);
add('TENNIS',{durationMinutes:90,title:'Aula'});add('TENNIS',{durationMinutes:45,title:'Partida'});
const second=monthlyCards(input);A.equal(second.count,23);A.deepEqual(second.cards.slice(0,3),first.cards.slice(0,3));
A.deepEqual(second.cards[3],{title:'Tênis',count:2,detail:'2h 15min no total'});
const virtual={id:'v',externalId:'strava-09',type:'CYCLING',stravaSportType:'VirtualRide',gearId:'b12',cyclingKind:'SPEED',cyclingKindSource:'GEAR',distanceKm:10};
const gears=[{id:'b12',cyclingKind:'SPEED'}];
const merged=monthlyCards([virtual,{...virtual,id:'v2'},virtual,{...virtual,id:'v3',externalId:'strava-10',durationMinutes:40}],gears);
A.equal(merged.count,2);A.equal(merged.cards[0].count,0);A.equal(merged.cards[2].detail,'0h 40min · parcial');
const manual={...virtual,id:'manual',cyclingKindSource:'MANUAL'};
for(const rows of [[virtual,manual],[manual,virtual]]){const result=monthlyCards(rows,gears);A.equal(result.count,1);A.equal(result.cards[0].count,1);A.equal(result.cards[2].count,0)}
const other=monthlyCards([{id:'u',type:'CYCLING',title:'Velocity MTB',cyclingKind:'OTHER'},{id:'r',type:'RUNNING'}]);
A.equal(other.count,2);A.equal(other.cards.reduce((a,b)=>a+b.count,0),0);
A.equal(monthlyCards([{id:'a',type:'CYCLING',cyclingKind:'MTB'}]).cards[0].detail,'Distância indisponível');
A.equal(monthlyCards([{id:'a',type:'TENNIS'}]).cards[3].detail,'Tempo indisponível');
A.equal(monthlyCards([{id:'a',type:'TENNIS',durationMinutes:59.3},{id:'b',type:'TENNIS',durationMinutes:0.3}]).cards[3].detail,'1h 00min no total');
A.equal(monthlyCards([0.04,0.04].map((distanceKm,id)=>({id:String(id),type:'CYCLING',cyclingKind:'SPEED',distanceKm}))).cards[0].detail,'0,1 km no total');
console.log('PASS P50 Performance: 21/23, quatro modalidades, fontes repetidas, duas sessões, prioridade manual e indoor, outros esportes, ausentes, parciais e arredondamento final.');
