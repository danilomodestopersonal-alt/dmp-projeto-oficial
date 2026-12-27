'use strict';
const assert = require('node:assert/strict');
const {loader} = require('./p15-harness.cjs');
const {createElement: h} = require('react');
const {renderToStaticMarkup} = require('react-dom/server');
const css = {__esModule:true, default:new Proxy({}, {get:(_,k)=>String(k)})};
const load = loader({'./Manage78.module.css':css, './InvoiceCancellation.module.css':css});
const {rows78,filter78,dueLabel78,outstanding78} = load('components/financeiro/ManageRows78.ts');
const {financeSummary} = load('lib/financeiro/calculos.ts');
const {Personal78,Expenses78,DS78} = load('components/financeiro/Manage78.tsx');
const competence='2024-02',now=new Date(2024,1,24,12);
const bill=(id,name,dueDay,expectedAmount,amount=0)=>({
  id,name,dueDay,expectedAmount,kind:'RECURRING',competence,
  payments:amount?[{amount,date:'2024-02-12',id:'test-'+id}]:[],
});
const expenses=Object.freeze([
  {...bill('a','Condomínio',31,300),kind:'INSTALLMENT',installmentCurrent:2,installmentTotal:5},
  bill('b','Celular',24,100,20.25),bill('c','Fatura',2,0),
  bill('d','Seguro',5,50.15,50.15),bill('e','Energia elétrica',12,50.1,15.1),
]);
const invoice=(id,studentName,day,expectedAmount,amount=0)=>{
  const {name,...item}=bill(id,studentName,day,expectedAmount,amount);
  return {...item,studentName};
};
const data={
  currentCompetence:competence,competences:{[competence]:{status:'OPEN'}},expenses,extraExpenses:[
    {id:'x',description:'Gasto teste',amount:127.55,competence,date:'2024-02-02'},
  ],
  personalInvoices:[
    invoice('p1','Aluno São',31,320),invoice('p2','Aluno Pago',12,110,110),
    {...invoice('p3','Aluno Cancelado',1,550),excludedFromTotals:true,cancellation:{active:true}},
    {...invoice('p4','Aluno Anterior',20,70,70),competence:'2024-01'},
  ],
  dsKids:[{id:'k1',studentId:'v1',competence,amount:1000}],
  dsReceipts:{[competence]:[{id:'r',amount:900}]},dsPercent:.6,dsReturns:{},
  rankingByCompetence:{[competence]:200},eventsByCompetence:{[competence]:100},
};
const initial=JSON.stringify(data);
const summary=financeSummary(data);
const rows=rows78(expenses,now);
const ids=arr=>arr.map(row=>row.item.id).join('');
assert.equal(ids(filter78(rows,'ALL')),'cdeba');
assert.equal(ids(filter78(rows,'ALL','',true)),'abedc');
assert.equal(ids(filter78(rows,'OPEN')),'ceba');
assert.equal(ids(filter78(rows,'OVERDUE')),'e');
assert.equal(ids(filter78(rows,'PAID')),'d');
assert.equal(ids(filter78(rows,'OPEN','',false,'TODAY')),'b');
assert.equal(ids(filter78(rows,'OPEN','',false,'NEXT')),'a');
assert.equal(ids(filter78(rows,'OPEN',' eLETRica ')),'e');
assert.equal(ids(filter78(rows,'ALL','CONDOMINIO')),'a');
assert.equal(dueLabel78(rows[0].due),'Qui, 29/02');
assert.equal(dueLabel78('2027-01-01'),'Sex, 01/01');
assert.equal(rows[4].status,'PARTIAL_OVERDUE');
assert.equal(summary.payable,414.75);
assert.equal(summary.extrasTotal,127.55);
assert.deepEqual(outstanding78(rows,summary.payable).groups.map(x=>x.value),[35,79.75,300]);
assert.equal(outstanding78(rows,summary.payable+55.5).undated,55.5);
assert.equal(outstanding78([],0).undated,0);
assert.equal(summary.personalReceived,180);
assert.equal(summary.personalExpected,430);
assert.equal(summary.personalOpen,320);
assert.equal(ids(filter78(rows78(summary.personal,now),'ALL','  sAO  ')),'p1');
const props={summary,competence,editable:true,data,percent:data.dsPercent,openAction:assert.fail,onFilter:assert.fail,onCancel:assert.fail,onExtras:assert.fail,filter:'ALL',canEditOpening:true};
function render(component,extra={}) {
  const html=renderToStaticMarkup(h(component,{...props,...extra})).replaceAll('\u00a0',' ');
  assert.doesNotMatch(html,/NaN|Infinity|undefined/);
  return html;
}
const personal=render(Personal78);
for(const item of ['R$ 180,00','Aluno Pago','Aluno São','Mensalidade manual','Histórico','Qui, 29/02','Restaurar cobrança'])assert.ok(personal.includes(item),item);
assert.doesNotMatch(personal.split('<tbody>')[1].split('</tbody>')[0],/Aluno Cancelado|Aluno Anterior/);
assert.doesNotMatch(render(Personal78,{filter:'PAID'}),/Aluno São/);
assert.match(render(Personal78,{editable:false}),/<button[^>]+disabled=""[^>]*>[^<]*<svg[^]*?Mensalidade manual/);
const bills=render(Expenses78);
for(const item of ['Parcela 2 de 5','Gastos extras do mês','R$ 127,55','R$ 414,75','Falta R$ 35,00','Nova conta','Detalhes'])assert.ok(bills.includes(item),item);
const ds=render(DS78);
for(const item of ['R$ 900,00','60% de R$ 1.000,00','Em dia','Alunos Kids','Pendências anteriores','Histórico do acerto','Editar saldo anterior'])assert.ok(ds.includes(item),item);
assert.equal((ds.match(/<circle role="button"/g)||[]).length,3);
assert.match(render(DS78,{summary:{...summary,dsBalance:-5.75}}),/Saldo a devolver/);
assert.doesNotMatch(render(DS78,{summary:{...summary,dsBalance:55}}),/Em dia/);
assert.doesNotMatch(render(DS78,{summary:{...summary,dsSettlement:0,kidsNet:0,ranking:0,events:0}}),/stroke-dasharray/);
assert.equal(JSON.stringify(data),initial);
console.log('PASS P78 • Mensalidades, contas, prazos, acerto DS e histórico.');
