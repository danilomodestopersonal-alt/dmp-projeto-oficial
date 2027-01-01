'use strict';
// Pure, synthetic FinanceData and the real DMP billing operations. No DB, API or browser.
const A = require('node:assert/strict');
const H = require('./p15-harness.cjs');
const load = H.loader();
const {finance96,sql96} = load('lib/notifications94/finance96.ts');
const {emptyFinanceView} = load('lib/financeiro/empty-view.ts');
const {financeSummary} = load('lib/financeiro/calculos.ts');
const {applyFinanceCommand:apply} = load('lib/financeiro/operacoes.ts');
const {planExpense91} = load('lib/financeiro/plan91.ts');
const {futureFinanceView} = load('lib/financeiro/future-preview.ts');
const {changeInvoiceCancellation,cancellationRevision} = load('lib/financeiro/invoice-cancellation.ts');

const dec='2026-12', jan='2027-01', day='2027-01-02';
const open={status:'OPEN'}, closed={status:'CLOSED'};
const invoice=(id,dueDay,fields={})=>({
  id, studentName:'Perfil '+id, dueDay, competence:jan, expectedAmount:75.05, payments:[], ...fields
});
const bill=(id,dueDay,fields={})=>({
  id, name:'Conta '+id, kind:'RECURRING', seriesId:'series-'+id, dueDay, competence:jan,
  expectedAmount:100, payments:[], ...fields
});
const payment=(id,amount,date=day)=>({id,amount,date,note:'não copiar esta nota'});
const model=(fields={})=>({
  ...structuredClone(emptyFinanceView), currentCompetence:dec, competences:{[dec]:open,[jan]:open}, ...fields
});
const list=(data,lead=3,date=day)=>finance96(data,date,lead).items;
const ids=(data,lead=3,date=day)=>list(data,lead,date).map(x=>x.id).sort();

const data=model({
  personalInvoices:[
    invoice('late',31,{competence:dec,payments:[payment('partial',15.01,'2026-12-31')]}),
    invoice('today',2), invoice('future',5), invoice('beyond',6),
    invoice('cancelled',2,{cancellation:{active:true}}), invoice('excluded',2,{excludedFromTotals:true}),
    invoice('cleared',2,{payments:[payment('cleared',75.05,'2026-12-31')]}),
    invoice('revived',1,{cancellation:{active:false}}),invoice('zero',2,{expectedAmount:0}),
  ],
  expenses:[
    bill('part',1,{payments:[payment('one',23.15),payment('two',70.25)]}),
    bill('variable',2,{kind:'VARIABLE'}), bill('installment',5,{kind:'INSTALLMENT'}),
    bill('beyond',6),bill('empty',1,{kind:'CARD',expectedAmount:0}),
    bill('cleared',2,{payments:[payment('extra',101)]}),
  ],
  expenseContinuations:[bill('skipped',2)], priorPlanning:[{kind:'EXPENSE',active:true,sourceId:'part'}]
});
const snapshot=structuredClone(data);
A.deepEqual(ids(data),['bill:installment','bill:part','bill:variable','fee:future','fee:late','fee:revived','fee:today']);
A.deepEqual(ids(data,0),['bill:part','bill:variable','fee:late','fee:revived','fee:today']);
for (const lead of [0,1,3,5,7]) {
  const onLimit=model({personalInvoices:[invoice('a',2+lead),invoice('b',3+lead)]});
  A.deepEqual(ids(onLimit,lead),['fee:a']);
}
const rows=list(data);
A.deepEqual(rows.map(x=>x.date),rows.map(x=>x.date).sort());
A.equal(rows.find(x=>x.id==='fee:late').amount,60.04);
A.equal(rows.find(x=>x.id==='bill:part').amount,6.6);
A.match(rows.find(x=>x.id==='bill:part').detail,/parcial/);
A.equal(rows.find(x=>x.id==='bill:part').kind,'billLate');
A.equal(rows.find(x=>x.id==='fee:late').kind,'feeLate');
A.equal(rows.find(x=>x.id==='fee:today').kind,'feeDue');
A.equal(rows.find(x=>x.id==='bill:variable').kind,'billDue');
A.ok(!ids({...data,competences:{[dec]:closed,[jan]:open}}).includes('fee:late'));
A.ok(ids({...data,competences:{[dec]:{status:'REOPENED'},[jan]:open}}).includes('fee:late'));
A.deepEqual(data,snapshot,'No change to original document');

// Check leap years, short months, and dates on both sides of a calendar-year boundary.
for (const date of ['2027-02-28','2028-02-29','2027-04-30','2027-01-31']) {
  const competence=date.slice(0,7), num=Number(date.slice(8));
  const charges=model({competences:{[competence]:open},
    personalInvoices:[invoice('a',31,{competence})],expenses:[bill('b',num,{competence})]});
  A.deepEqual(list(charges,0,date).map(x=>x.date),[date,date]);
}
const pastYear=model({personalInvoices:[invoice('tomorrow',1)]});
A.deepEqual(ids(pastYear,0,'2026-12-31'),[]);
A.deepEqual(ids(pastYear,1,'2026-12-31'),['fee:tomorrow']);

// Real P91 planning and rollover. Only saved expenses count, even ahead of opening a month.
const base=model({competences:{[dec]:open},expenses:[bill('old',2,{competence:dec,payments:[payment('paid',100,'2026-12-02')]})]});
const preview=futureFinanceView(base,jan,dec,[]).data;
const planned=planExpense91(base,preview,{type:'EXPENSE_CREATE',competence:jan,startCompetence:jan,
  name:'Nova conta',dueDay:2,kind:'RECURRING',expectedAmount:50},jan,dec);
A.equal(planned.competences[jan],undefined);
A.deepEqual(list(planned,3,'2026-12-31').map(x=>x.title),['Nova conta']);
const rolled=apply(planned,{type:'CREATE_NEXT_COMPETENCE',fromCompetence:dec});
A.deepEqual(list(rolled,0).map(x=>x.title),['Conta old','Nova conta']);
const omit=apply(rolled,{type:'EXPENSE_DELETE',id:planned.expenses.at(-1).id,scope:'CURRENT'});
A.deepEqual(list(omit).map(x=>x.title),['Conta old']);

// Cancellations and reversals use the resulting ledger, never audit entries or new billing guesses.
const single=model({personalInvoices:[invoice('x',2)],expenses:[bill('y',2)]});
function cancel(d,action) {
  return changeInvoiceCancellation(d,{invoiceId:'x',action,reason:'Teste local',
    operationId:'local-test-only-'+action,confirmed:true,expectedInvoice:cancellationRevision(d.personalInvoices[0])},
    'test',day+'T12:00:00Z');
}
const cancelled=cancel(single,'CANCEL');
A.deepEqual(ids(cancelled),['bill:y']);
A.deepEqual(ids(cancel(cancelled,'RESTORE')),['bill:y','fee:x']);
const paidFee=apply(single,{type:'PERSONAL_PAYMENT_ADD',invoiceId:'x',date:day,amount:75.05});
const paid=apply(paidFee,{type:'EXPENSE_PAYMENT_ADD',expenseId:'y',date:day,amount:100});
A.deepEqual(list(paid).map(x=>x.kind),['received']);
const restored=apply(apply(paid,{type:'PERSONAL_PAYMENT_DELETE',invoiceId:'x',paymentId:paid.personalInvoices[0].payments[0].id}),
  {type:'EXPENSE_PAYMENT_DELETE',expenseId:'y',paymentId:paid.expenses[0].payments[0].id});
A.deepEqual(ids(restored),['bill:y','fee:x']);
A.deepEqual(finance96(restored,day,0).week,{start:'2026-12-27',end:day,income:0,expenses:0,balance:0});

// Match the realized cash totals of Financeiro for transactions crossing months.
// Delayed payment of a closed December invoice counts at the actual payment date.
const cash=model({
  competences:{[dec]:closed,[jan]:open},
  personalInvoices:[
    invoice('old',31,{competence:dec,payments:[payment('start',10,'2026-12-27'),payment('today',1.03)]}),
    invoice('current',8,{payments:[payment('other',5.05)]}),
    invoice('excluded',2,{excludedFromTotals:true,payments:[payment('excluded',99)]}),
  ],
  dsReceipts:{[dec]:[payment('ds',7.50),payment('undated',50,null)]},
  dsReturns:{[jan]:[payment('ds-return',32)]},
  otherReceipts:[{...payment('credit',5.12),description:'Venda local',competence:jan,fingerprint:'privado'}],
  expenses:[bill('expense',1,{payments:[payment('debit',75,'2026-12-30'),payment('rest',25)]})],
  extraExpenses:[{date:day,amount:1.21,competence:jan,expenseCharge:{expenseId:'expense'}},
    {date:day,amount:15,competence:jan}],
  history:[{kind:'EXPENSE_PAYMENT_ADDED',amount:350,occurredAt:day+'T12:00:00Z',description:'Histórico privado'}]
});
const report=finance96(cash,day,0);
A.deepEqual(report.week,{start:'2026-12-27',end:day,income:28.7,expenses:101.21,balance:-72.51});
const monthTotals=[dec,jan].map(m=>financeSummary(cash,m));
for(const [key,field] of [['income','realizedRevenue'],['expenses','totalExpensesPaid'],['balance','realizedResult']]) {
  A.equal(report.week[key].toFixed(2),monthTotals.reduce((n,m)=>n+m[field],0).toFixed(2));
}
A.equal(report.items.length,4);
A.ok(report.items.every(x=>x.kind==='received'&&x.date===day));
A.ok(report.items.some(x=>x.detail.includes('12/2026')));
A.doesNotMatch(JSON.stringify(report),/nota|privado/i);
for(const item of report.items) A.deepEqual(Object.keys(item).sort(),['amount','date','detail','id','kind','title']);
const outside=['2026-12-26','2027-01-03','2027-02-29','invalid'];
const notCash=model({
  personalInvoices:[invoice('p',8,{payments:outside.map((date,i)=>payment('p'+i,5,date))})],
  expenses:[bill('b',8,{payments:outside.map((date,i)=>payment('b'+i,5,date))})],
  dsReceipts:{[jan]:outside.map((date,i)=>payment('d'+i,5,date))},
  otherReceipts:outside.map((date,i)=>payment('o'+i,5,date))
});
A.deepEqual(finance96(notCash,day,0),finance96(model(),day,0));
for(const bad of [null,{version:2},{expenses:null},{dsReceipts:[]},{personalInvoices:'?'},{extraExpenses:null}])
  A.throws(()=>finance96(bad===null?null:model(bad),day,0));
for(const bad of ['2027-02-29','2027-13-01',null,'']) A.throws(()=>finance96(single,bad,0));
for(const lead of [-1,2,8,NaN,'3']) A.throws(()=>finance96(single,day,lead));
for(const fields of [{dueDay:0},{dueDay:32},{dueDay:1.5},{expectedAmount:NaN},{expectedAmount:-20},
  {payments:null},{payments:[{amount:'100'}]},{competence:'2026-13'},{competence:'missing'}]) {
  A.deepEqual(list(model({personalInvoices:[invoice('bad',1,fields)],expenses:[bill('bad',1,fields)]})),[]);
}
A.match(sql96,/^SELECT/);
A.match(sql96,/FROM dmp_data d WHERE d\.id='finance_v1'/);
A.doesNotMatch(sql96,/\b(?:update|insert|delete|alter|drop|truncate)\b|fingerprint|mercadoPago|note|paymentLink|history|studentId|priorPlanning/i);
console.log('PASS P96 FINANCEIRO • Vencimentos, baixas, cancelamentos, virada de mês, recebimentos e caixa de sete dias.');
