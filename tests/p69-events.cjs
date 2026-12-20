'use strict';
const assert=require('node:assert/strict'), React=require('react');
const {renderToStaticMarkup:html}=require('react-dom/server');
const {calendar69,Events69}=require('./p15-harness.cjs').loader()('components/kids/Events69.tsx');
const event=(id,startDate,status='PROGRAMMED',endDate=startDate)=>({id,name:id,startDate,endDate,year:Number(startDate.slice(0,4)),status});
const events=[
  event('Virada','2026-12-29','CONFIRMED','2027-01-05'),
  event('Cancelado','2026-12-21','CANCELLED'),
  event('Festa','2026-12-15','PROGRAMMED','2026-12-20'),
  {...event('Clínica de tênis','2026-09-12'),type:'CLINIC',driveUrl:'https://drive.google.com/'},
  event('Encerrado','2026-12-24','COMPLETED'),
  event('Novo ano','2027-02-01')
];
const before=JSON.stringify(events),today='2026-12-20';
const defaults={year:'2026',month:'ALL',query:'',type:'',status:''};
const read=(filter={})=>calendar69(events,today,{...defaults,...filter});
const draw=(props={})=>html(React.createElement(Events69,{events,today,year:'2026',month:'ALL',goAgenda(){},...props}));
assert.deepEqual(read().months.map(([k])=>k),['2026-09','2026-12']);
assert.equal(read().count,5);
assert.equal(read().next.id,'Virada');
assert.equal(read({month:'12'}).count,4);
assert.equal(read({month:'10'}).count,0);
assert.equal(read({query:'tenis clinica',type:'CLINIC',status:'done'}).count,1);
assert.equal(read({status:'running'}).count,1);
assert.equal(read({year:'2027',month:'01'}).months[0][1][0].id,'Virada');
assert.equal(read({year:'ALL'}).count,events.length);
assert.equal(read({year:'ALL',month:'01'}).count,1);
const body=draw();
for(const label of ['Realizado','Em andamento','Cancelado','Programado','Editar','Duplicar','Excluir','Pasta no Drive','Ver na agenda do DMP','Próximo evento','Novo evento','Exportar'])assert.ok(body.includes(label),label);
assert.equal((body.match(/<details/g)||[]).length,5);
assert.equal((body.match(/aria-pressed=/g)||[]).length,13);
assert.doesNotMatch(body,/Sem eventos|Janeiro de 2026|Novo ano/);
assert.match(draw({month:'01'}),/Nenhum evento encontrado/);
assert.equal(JSON.stringify(events),before);
console.log('PASS P69 Eventos · ano, mês, filtros, transição de ano, ações e próximo evento');
