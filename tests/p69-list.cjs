"use strict";
const A=require('node:assert/strict'), H=require('./p47-harness.cjs');
const React=require('react'), {renderToStaticMarkup:render}=require('react-dom/server');
const {All68}=H.loader()('components/kids/All68.tsx');
const data=H.fixture();
for(const g of data.classes)g.students.push(
 {id:'noCredit',name:'Exemplo sem aula',active:true,startDate:'2027-01-01'},
 {id:'advance',name:'Modelo Com Nome Comprido E Duas Matrículas',active:true,startDate:'2027-01-01'}
);
data.externalReplacements=['2026-11-03','2026-11-07'].map((date,i)=>({
 id:'ext'+i,studentId:'advance',date,time:'10:00',teacher:'Teste',category:'RED',status:'ACTIVE'
}));
for(const e of data.externalReplacements)data.replacementUsages.push({
 id:e.id,studentId:e.studentId,date:e.date,lessonId:'external-replacement:'+e.id,attendance:'PRESENT'
});
const snapshot=JSON.stringify(data);
const draw=(query='',month=false)=>render(React.createElement(All68,{data,query,month}));
const html=draw();
A.match(html,/4 alunos/);
A.match(html,/data-tone="clear" title="0 · Em dia"/);
A.match(html,/data-tone="due" title="\d+ a repor"/);
A.match(html,/data-tone="advance" title="-2 · antecipadas"/);
A.match(html,/−2 antec\./);
A.equal(html.split('Modelo Com Nome Comprido E Duas Matrículas').length,2);
const filtered=draw('modelo matriculas',true);
A.match(filtered,/1 aluno/);
A.match(filtered,/O saldo é do semestre/);
A.match(filtered,/−2 antec\./);
A.match(filtered,/Imprimir lista/);
A.equal(JSON.stringify(data),snapshot);
console.log('PASS P69 lista compacta, saldo antecipado, filtro e nomes sem duplicação');
