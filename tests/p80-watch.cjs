'use strict';
const A=require('node:assert/strict');
const {loader}=require('./p15-harness.cjs');
const {NextRequest}=require("next/server");
const {watchTraining80:project}=loader()('lib/widget/watch80.ts');
const today='2026-12-28';
const strength=(id,date,n)=>({id,date,type:'STRENGTH',durationMinutes:40,notes:'NÃO-ENVIAR',title:'NÃO-ENVIAR',
  strengthExercises:Array.from({length:n},(_,i)=>({name:'Exercício '+(i+1),sets:'3',reps:'F',load:'NÃO-ENVIAR',notes:'NÃO-ENVIAR'}))});
const yesterday={id:'1',date:'2026-12-27',type:'CYCLING',cyclingKind:'SPEED',cyclingKindSource:'MANUAL',
  durationMinutes:223,distanceKm:103.43,averageSpeedKmh:27.8,maxSpeedKmh:58.8,elevationMeters:901,powerAverage:144};
const planned={...yesterday,id:'3',date:'2027-01-03',cyclingKind:'MTB'};
const spin={id:'4',date:today,type:'CYCLING',cyclingKind:'INDOOR',durationMinutes:47,calories:300,title:'Velocity'};
const one=strength('2',today,6);
const all=[yesterday,planned,one,spin,{...spin},strength('5','2027-01-05',2)];
const before=JSON.stringify(all);
const data=project(today,all,[]);
A.equal(JSON.stringify(all),before);
A.deepEqual(data.workouts.map(x=>x.mode),['Speed','Musculação','Spinning','MTB']);
A.equal(data.through,'2027-01-04');
A.equal(data.from,'2026-12-01');
const [ride,work,gym,later]=data.workouts;
A.deepEqual([ride.distanceKm,ride.kmh,ride.maxKmh,ride.elevation,ride.watts,ride.minutes],[103.43,27.8,58.8,901,144,223]);
A.equal(work.count,6); A.equal(work.minutes,40);
A.deepEqual(work.exercises[0],{name:'Exercício 1',sets:'3',reps:'F'});
A.equal(later.planned,true); A.equal(work.planned,false);
A.deepEqual([gym.minutes,gym.kcal,gym.kmh],[47,300,undefined]);
A.ok(!JSON.stringify(data).includes('NÃO-ENVIAR'));
A.deepEqual(project(today,[yesterday],[]).workouts.filter(w=>w.date===today),[]);
A.deepEqual(project(today,[],[]).workouts,[]);
A.equal(project(today,[strength('s',today,1)],[]).workouts[0].count,1);
A.equal(project('2027-01-01',[],[]).from,'2026-12-31');
const big=project(today,[...Array.from({length:26},(_,i)=>strength('b'+i,'2026-12-'+String(i+1).padStart(2,'0'),100)),...all],[]);
A.ok(big.from>'2026-12-01'&&Buffer.byteLength(JSON.stringify(big))<56*1024);
A.equal(big.workouts.find(x=>x.date===today).count,6);
A.ok(big.workouts.some(x=>x.planned));
A.equal(project(today,[strength('257',today,257)],[]).workouts[0].exercises,undefined);
A.deepEqual(project('2026-02-28',[strength('invalid','2026-02-31',1)],[]).workouts,[]);
const huge=project(today,[strength('enorme',today,2000)],[]);
A.equal(huge.workouts[0].count,2000); A.equal(huge.workouts[0].exercises,undefined);

(async()=>{
  let auth=false,calls=0;
  const device={google_cipher:'local'};
  const mock=loader({
    '@/lib/widget/devices':{authorize:async()=>auth?device:null},
    '@/lib/db':{pool:{query:async()=>{calls++;return {rows:[{id:'students',payload:[]},{id:'performance_v1',payload:{activities:all}}]}}}},
    './devices':{decryptGoogle:()=>''},'./google-source':{dailyGoogle:async()=>[]},'./notes-source':{widgetNotes:async()=>({items:[]})},
    './today':{dayKey:()=>today},
    './review59':{reviewDay:()=>({lists:{remaining:[]},ends:new Map()})},
    './v2':{nextDay:d=>new Date(Date.parse(d)+86400000).toISOString().slice(0,10),widgetAgendaProjection:()=>({items:[],diagnostics:[]}),
      widgetCommitments:()=>[],widgetV2:()=>({workouts:[],remaining:0})},
    './agenda-mirrors':{mergeAgendaMirrors:()=>[]}
  });
  const {GET}=mock('app/api/widget/today/route.ts');
  const fetchLocal=(query)=>GET(new NextRequest('https://dmp.invalid/api/widget/today?'+query));
  A.equal((await fetchLocal('v=3&watch=80')).status,401);A.equal(calls,0);
  auth=true;
  const result=await fetchLocal('v=3&watch=80');
  A.equal(result.status,200);A.match(result.headers.get('cache-control'),/no-store/);
  const body=await result.json();
  A.deepEqual(body.watch80,JSON.parse(JSON.stringify(data)));
  A.equal(calls,1);
  for(const q of ['v=3','v=3&watch=79','v=2&watch=80']){
    const response=await fetchLocal(q); A.equal(response.status,200);
    A.ok(!('watch80' in await response.json()));
  }
  console.log('PASS P80 WATCH • treino, calendário, projeção limitada, permissão e compatibilidade.');
})().catch(e=>{console.error(e);process.exitCode=1});
