'use strict';
const assert=require('node:assert/strict');
const {renderToStaticMarkup}=require('react-dom/server');
const {loader}=require('./p15-harness.cjs');
const {daySegments65,DayProgress64}=loader()('components/home/DayProgress64.tsx');
const date='2026-12-21';
const at=h=>date+'T'+h+':00-03:00';
const student=id=>({id,name:'Pessoa '+id});
const slot=(id,time,ids)=>({id,start:at(time),ids});
const entry=(id,time,extra={})=>({student:student(id),session:{
  source:'FREE',date,finishedAt:time?at(time):undefined,...extra
}});
const saved=slot('saved','14:00',['e']);
const allDay={id:'all',allDay:true,start:date,ids:['x']};
const timed=[slot('late','17:00',['b','a']),slot('early','05:30',['a','c'])];
const sessions=[
  entry('x','22:00',{calendarEvent:allDay}),
  entry('y','20:00'),
  entry('z','15:00',{source:'ABSENCE'}),
  entry('x','09:00'),
  entry('e','06:00',{source:'ABSENCE',calendarEvent:saved}),
  entry('a','04:00')
];
const args={timed,sessions,programmedStudents:new Map([...('abcexyz')].map(id=>[id,student(id)])),
  attendedIds:new Set(['a','x','y']),absentIds:new Set(['e','z']),
  roster:e=>e.ids.map(student),formatCalendarTime:e=>e.start.slice(11,16)};
const before=JSON.stringify([timed,sessions,[...args.programmedStudents]]);
const segments=daySegments65(args);
assert.deepEqual(segments.map(s=>[s.id,s.time,s.status]),[
  ['x','Sem horário','attended'],['z','Sem horário','absent'],['y','Sem horário','attended'],
  ['a','05:30','attended'],['c','05:30','pending'],['e','14:00','absent'],['b','17:00','pending']
]);
assert.deepEqual(daySegments65({...args,sessions:[...sessions].reverse(),timed:[...timed].reverse()}),segments);
assert.equal(JSON.stringify([timed,sessions,[...args.programmedStudents]]),before);
const html=renderToStaticMarkup(DayProgress64({segments}));
for(const label of ['1º · Sem horário · Pessoa x · Presença','2º · Sem horário · Pessoa z · Ausência',
  '4º · 05:30 · Pessoa a · Presença','6º · 14:00 · Pessoa e · Ausência',
  '5 de 7 com registro, 3 atendidos, 2 ausentes, 2 pendentes','71%'])assert.ok(html.includes(label),label);

// Missing or invalid timestamps never turn into appointments.
const legacy=daySegments65({...args,timed:[allDay,{id:'bad',start:'?',ids:['z']}],
  programmedStudents:new Map(['x','z','y'].map(id=>[id,student(id)])),
  sessions:[entry('x'),entry('z'),entry('y',null,{finishedAt:'?',startedAt:at('10:00')})]});
assert.deepEqual(legacy.map(s=>s.id),['y','x','z']);
assert.ok(legacy.every(s=>s.time==='Sem horário'));
console.log('PASS P72 • Sem horário no início, ordem de registro, horários, ausências e totais preservados.');
