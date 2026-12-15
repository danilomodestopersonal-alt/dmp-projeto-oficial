'use strict';
const A=require('node:assert/strict'),{loader}=require('./p15-harness.cjs');
const {monthlyCards,summarySport,uniqueSessions}=loader()('components/desktop/modalities.ts');
const {mergeStravaActivity}=loader()('lib/performance-cycling.ts');
const road={id:'b90',cyclingKind:'SPEED',name:'Trek Emonda SL7'},gears=[road];
const ride={type:'CYCLING',source:'STRAVA',id:'slot-a',externalId:'remote-a',date:'2026-12-06',title:'Velocity',
 durationMinutes:43,distanceKm:0,gearId:road.id,stravaSportType:'Ride',cyclingKind:'SPEED',cyclingKindSource:'GEAR'};
const spin={...ride,id:'slot-b',externalId:'remote-b',title:'Spinning',distanceKm:12,durationMinutes:17};
const speed={...ride,id:'slot-c',externalId:'remote-c',title:'Pedal',distanceKm:50};
const mtb={...ride,id:'slot-d',externalId:'remote-d',title:'Trilha',stravaSportType:'MountainBikeRide',cyclingKind:'MTB',cyclingKindSource:'SPORT',distanceKm:20};
const noBike={...ride,gearId:null,cyclingKind:'OTHER',cyclingKindSource:'UNKNOWN'};
const ambiguous={...noBike,title:'Ride',id:'slot-e',externalId:'remote-e'};
const all=[ride,spin,speed,mtb,ambiguous];
const before=JSON.stringify({all,gears});
for(const row of [ride,noBike]){
 const view=monthlyCards([row],gears);
 A.equal(view.count,1);A.equal(view.cards[0].count,0);
 A.deepEqual(view.cards[2],{title:'Spinning',count:1,detail:'0h 43min no total'});
}
for(const title of ['VéLoCiTy','Velocity • 07h','SPINNING','Bíke-indoor','Indoor CYCLING','Aula de Spin','Bike Indoor']){
 for(const sample of [ride,noBike])A.equal(summarySport({...sample,title},gears),'SPINNING');
}
for(const test of [{trainer:true},{stravaSportType:'VirtualRide'}]){
 const row={...speed,...test};
 A.equal(summarySport(row,gears),'SPINNING');
 A.equal(monthlyCards([row],gears).cards[0].count,0);
}
for(const title of ['Ride','Spindrift','Alta velocidade','Velocity MTB','Pedalada']){
 A.equal(summarySport({...ambiguous,title},gears),'UNRESOLVED');
}
A.equal(summarySport({...ride,type:'STRENGTH'},gears),'STRENGTH');
A.equal(summarySport({...ride,type:'TENNIS'},gears),'TENNIS');
A.equal(summarySport({...ambiguous,cyclingKind:undefined,gearId:road.id},gears),'CYCLING');
A.equal(summarySport({...ambiguous,cyclingKind:undefined,stravaSportType:'MountainBikeRide'},[]),'CYCLING');
const summary=monthlyCards(all,gears);
A.equal(summary.count,5);A.deepEqual(summary.unresolved,[ambiguous]);
A.deepEqual(summary.cards.map(x=>x.count),[2,0,2,0]);
A.equal(summary.cards[0].detail,'70 km no total');
A.equal(summary.cards[2].detail,'1h 00min no total');
const edited={...ride,cyclingKindSource:'MANUAL',notes:'personalizado',elevationMeters:30};
for(const [cyclingKind,result] of [['SPEED','CYCLING'],['MTB','CYCLING'],['INDOOR','SPINNING'],['OTHER','UNRESOLVED']]){
 const original={...edited,cyclingKind};
 const synced=mergeStravaActivity(original,{...ride,id:'from-feed'},gears);
 for(const field of ['id','externalId','notes','elevationMeters','distanceKm','durationMinutes','cyclingKind','cyclingKindSource'])A.equal(synced[field],original[field]);
 A.equal(summarySport(synced,gears),result);
 for(const list of [[ride,synced],[synced,ride]]){
  A.equal(uniqueSessions(list).length,1);
  A.equal(summarySport(uniqueSessions(list)[0],gears),result);
 }
}
const old={...ride,id:'nov',externalId:'remote-old',date:'2026-11-19'};
A.equal(monthlyCards([old],gears).cards[2].count,1);
A.deepEqual(monthlyCards([...all,{...ride,id:'other-id'},spin],gears),summary);
A.equal(JSON.stringify({all,gears}),before);
console.log('PASS P51 Velocity + Trek e sem bicicleta: 1 × 43 min, 0 pedais. Speed e MTB: 2 × 70 km no total. Indoor virtual, trainer, outros esportes, edição manual, ambiguidades, histórico e sincronização sem duplicação ou mutação.');
