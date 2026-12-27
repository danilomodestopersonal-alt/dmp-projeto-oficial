'use strict';
const assert = require('node:assert/strict');
const {loader} = require('./p15-harness.cjs');
const {createElement: h} = require('react');
const {renderToStaticMarkup} = require('react-dom/server');
const css = {__esModule:true, default:new Proxy({}, {get:(_,k)=>String(k)})};
const load = loader({'./Closing78.module.css':css, './Reports78.module.css':css, './Insights78.module.css':css});
const {calendarWindow, todayISO, displayDate, eventTime, projectionLines, chartGroups, share, countPix78} = load('components/financeiro/insightData78.ts');
const {financeSummary,financialPendencies,sum} = load('lib/financeiro/calculos.ts');
const {categoryTotals,expenseKindTotals,personalStatusTotals} = load('lib/financeiro/relatorios.ts');
const {Closing78} = load('components/financeiro/Closing78.tsx');
const {Reports78} = load('components/financeiro/Reports78.tsx');
const {emptyFinanceView} = load('lib/financeiro/empty-view.ts');
const month = '2024-02', prior = '2024-01';
assert.equal(todayISO(new Date('2025-01-01T01:10:00Z')),'2024-12-31');
assert.equal(eventTime('2025-01-01T01:10:00Z'),'31/12/2024 · 22:10');
assert.equal(displayDate('2024-02-29'),'29/02/2024');
assert.equal(displayDate('2025-02-29'),'Data indisponível');
assert.deepEqual(calendarWindow('2025-01',3),['2024-11','2024-12','2025-01']);
assert.equal(share(-2,10),-20);
assert.equal(share(0,0),null);
const split={isPix:true,fingerprint:'one'};
assert.equal(countPix78([{id:'1',mercadoPago:split},{id:'2',mercadoPago:split},{id:'3',mercadoPago:{isPix:true}},{id:'4',mercadoPago:{isPix:true,payerName:'Teste'}},{id:'5'}]),2);
const entry=(id,expectedAmount,amount,competence=month)=>({
 id,competence,expectedAmount,studentName:'Mensalidade '+id,name:'Teste '+id,dueDay:28,kind:'CARD',
 payments:amount?[{id:'pay-'+id,date:'2024-02-02',amount}]:[],
});
const data = {
 ...emptyFinanceView,currentCompetence:month,competences:{[month]:{status:'OPEN'},[prior]:{status:'CLOSED'}},
 personalInvoices:[entry('p',180.35,60.05),entry('p2',25,25)],
 expenses:[entry('e',140.50,20.10),entry('e2',30,30,prior),entry('e3',0,0)],
 extraExpenses:Array.from({length:9},(_,i)=>({id:'x'+i,competence:month,date:'2024-02-01',category:'Grupo '+i,description:'Exemplo',amount:i+1})),
 eventsByCompetence:{[month]:50},dsReceipts:{[month]:[{id:'ds',amount:15,date:'2024-02-03'}]},
 priorPlanning:[
  {id:'1',competence:month,originCompetence:prior,kind:'OTHER_CREDIT',active:true,amount:15.15,reason:'Ajuste'},
  {id:'2',competence:month,originCompetence:prior,kind:'OTHER_DEBT',active:true,amount:9.12,reason:'Pendência'},
 ],
};
const snapshot = JSON.stringify(data);
const summary=financeSummary(data), pendencies=financialPendencies(data);
assert.equal(pendencies.cardsMissing,1);
assert.equal(pendencies.personalOpen,1);
assert.equal(summary.personalOpen,120.30);
assert.equal(summary.dsBalance,35);
assert.equal(summary.payable,129.52);
const lines=projectionLines(data,summary);
assert.equal(lines.length,5);
assert.equal(sum(lines.map(item=>item.value)),summary.projectedResult);
assert.equal(sum(lines.filter(row=>row.value>0).map(row=>row.value)),summary.receivable);
assert.equal(sum(lines.filter(row=>row.value<0).map(row=>-row.value)),summary.payable);
assert.equal(lines.some(row=>row.id==='other'),false);
const onlyDS={...data,dsReceipts:{[month]:[{amount:105,date:'2024-02-05'}]}};
assert.equal(projectionLines(onlyDS,financeSummary(onlyDS)).some(row=>row.id==='ds'),false);
const kinds=expenseKindTotals(data).find(r=>r.kind==='CARD');
assert.equal(kinds.expected,140.5);
assert.equal(kinds.paid,50.1);
assert.equal(kinds.count,2);
assert.equal(personalStatusTotals(data).paid,1);
const categories=categoryTotals(data);
const groups=chartGroups(categories);
assert.equal(groups.length,6);
assert.equal(groups[5].value,10);
assert.equal(sum(groups.map(row=>row.value)),summary.extrasTotal);
assert.equal(categories.length,9);
const props={data,summary,pendencies,competence:month,editable:true};
const daily=renderToStaticMarkup(h(Closing78,props));
assert.match(daily,/Simular valores/);
assert.match(daily,/Personal a receber/);
assert.match(daily,/1 mensalidade/);
assert.match(daily,/1 fatura sem valor/);
assert.match(daily,/Ver histórico/);
const report=renderToStaticMarkup(h(Reports78,props));
assert.match(report,/Comparar meses/);
assert.match(report,/Exportar CSV/);
assert.match(report,/Demais categorias/);
assert.match(report,/Cartões/);
assert.match(report,/1 de 2/);
const empty=renderToStaticMarkup(h(Reports78,{...props,data:emptyFinanceView}));
assert.match(empty,/Sem gastos extras/);
assert.doesNotMatch(report+daily+empty,/NaN|Infinity|Invalid Date/);
assert.equal(JSON.stringify(data),snapshot);
console.log('PASS P78 • Conferência, simulação, Pix e relatórios em memória.');
