'use strict';
const A=require('node:assert/strict'),{loader,read}=require('./p15-harness.cjs');
const {withWorkoutCards}=loader()('lib/widget/workout-card.ts');
const {widgetV2}=loader()('lib/widget/v2.ts');
const {functions,compile}=require('./p46-harness.cjs');
const ride={id:'one',date:'2026-12-15',type:'CYCLING',title:'Estrada',cyclingKind:'SPEED',cyclingKindSource:'GEAR',gearId:'trek',distanceKm:50.01,durationMinutes:115,averageSpeedKmh:26.1};
const rows=[ride,{...ride,id:'two',title:'Aula Velocity'},{...ride,id:'three',title:'Trilha',cyclingKind:'MTB'},
 {id:'four',type:'STRENGTH',title:'A',durationMinutes:32,strengthExercises:[{name:'B'},{name:'C'},{name:''}]},
 {id:'five',type:'TENNIS',durationMinutes:45},{id:'six',type:'STRENGTH',durationMinutes:null},
 {id:'seven',type:'CYCLING',title:'Ciclo',durationMinutes:-3,averageSpeedKmh:0,distanceKm:null},
 {...ride,id:'eight',title:'Velocity',cyclingKindSource:'MANUAL'},
 {...ride,id:'nine',date:'2026-12-14'}].map(a=>({date:ride.date,...a}));
const gears=[{id:'trek',name:'Trek',cyclingKind:'SPEED'}],copy=a=>JSON.parse(JSON.stringify(a));
const payload=widgetV2([],[],null,rows,[],new Date('2026-12-15T18:00:00Z'));
const old=copy({payload,rows,gears});
const now=withWorkoutCards(payload,rows,gears);
A.deepEqual(copy({payload,rows,gears}),old);
A.deepEqual(copy({...now,workouts:now.workouts.map(({card,...other})=>other)}),copy(payload));
A.equal(now.workouts.length,8);
A.deepEqual(copy(now.workouts.map(a=>a.card)),[
 {mode:'Speed',minutes:115,kmh:26.1},{mode:'Spinning',minutes:115},{mode:'MTB',minutes:115,kmh:26.1},
 {minutes:32,exercises:2},{minutes:45},{},{},{mode:'Speed',minutes:115,kmh:26.1}
]);
A.equal(now.workouts[0].distanceKm,50.01);
A.equal(withWorkoutCards(payload,[...rows,rows[0]],gears).workouts[0].card,undefined);
A.deepEqual(withWorkoutCards(payload,[],[]),payload);
A.deepEqual(withWorkoutCards({workouts:[]},rows,gears),{workouts:[]});
const f=functions(read('components/DmpApp.tsx'));
const dateKey=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const range=compile(f.agendaRequestRange,{localDateKey:dateKey},'agendaRequestRange');
for(const date of ['2026-12-28','2026-12-31','2027-01-01','2027-01-03']){
 A.deepEqual(range(date,'week',true),{date:'2026-12-28',days:7});
 A.deepEqual(range(date,'week',false),{date:'2026-12-28',days:6});
 A.deepEqual(range(date,'day',true),{date,days:1});
}
console.log('PASS mobile week across year boundary, desktop, widget v2/v3 links, no invented metrics, manual override and Velocity with Trek');
