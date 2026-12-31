'use strict';
// Only synthetic entries. No user ledger, browser storage, or network is needed.
const assert=require('node:assert/strict');
const {createElement:h}=require('react');
const {renderToStaticMarkup:render}=require('react-dom/server');
const css={__esModule:true,default:new Proxy({},{get:(_,k)=>String(k)})};
const load=require('./p15-harness.cjs').loader({'./Manage78.module.css':css,'./InvoiceCancellation.module.css':css});
const {icons90,billIcon90,iconChoice90}=load('lib/financeiro/expense-icons90.ts');
const {applyFinanceCommand:apply}=load('lib/financeiro/operacoes.ts');
const {normalizeFinanceData}=load('lib/financeiro/storage.ts');
const {financeSummary}=load('lib/financeiro/calculos.ts');
const {Expenses78}=load('components/financeiro/Manage78.tsx');
const {Icon78}=load('components/financeiro/Icon78.tsx');
const {ExpensePicker90}=load('components/financeiro/ExpensePicker90.tsx');
const month='2027-01';
const expense={id:'first',seriesId:'series-a',competence:month,kind:'RECURRING',name:'IPTU',expectedAmount:90,dueDay:8,payments:[{id:'p',amount:15,date:'2027-01-03'}]};
for(const [icon,names] of Object.entries({
  Soccer90:['Avanti','AVANTE - anual','Palmeiras'],
  House90:['IPTU','  iptu casa '],
  Paint90:['Pintura da casa'],
  RoadBike90:['Seguro Speed','Seguro bicicleta','Bike'],
  Scale90:['Bioimpedância','bio-impedancia','Avaliação física'],
  School90:['Escola','Escola infantil','Colégio'],
  HeartPulse:['Fisioterapia','Saúde','Odontologia'],
  Health90:['SOBAM','Convênio médico','Plano de saúde'],
  Car:['Ka','K','Nivus','Automóvel'],
  CarShield90:['Seguro Ka','Seguro K','Seguro do Nivus'],
  CreditCard:['CARTÃO'],
  Wifi:['Internet fibra','WI-FI'],
  Smartphone:['Celular','Claro','Vivo fibra','Telefone móvel'],
  Zap:['Luz','Energia elétrica'],
  Plane90:['Viagem Montevidéu','MONTEVIDEO','Passagem aérea'],
  ReceiptText:['Outros','Vitamina K','Karatê','Arquivo vivoide','Vivoplan',''],
})){
  for(const name of names)assert.equal(billIcon90({...expense,name}).icon,icon,name);
}
assert.equal(billIcon90({...expense,name:'Avanti',kind:'CARD'}).icon,'CreditCard');
assert.equal(billIcon90({...expense,name:'Outra',kind:'INSTALLMENT'}).tone,'lilac');
assert.equal(billIcon90(expense,'constructor').icon,'House90');
assert.equal(billIcon90(expense,'Plane90').icon,'Plane90');
const glyphs=Object.keys(icons90).map(name=>render(h(Icon78,{name})));
assert.equal(new Set(glyphs).size,glyphs.length,'Every icon must draw its own paths');
const data={version:1,currentCompetence:month,competences:{[month]:{status:'OPEN'},'2027-02':{status:'OPEN'}},
  rankingByCompetence:{},dsPercent:.5,dsKids:[],dsReceipts:{},personalInvoices:[],extraExpenses:[],categories:[],history:[],
  expenses:[expense,{...expense,id:'future',competence:'2027-02',name:'Conta renomeada',expectedAmount:240,payments:[]},
    {...expense,id:'separate',seriesId:'series-b',payments:[]},
    {...expense,id:'older',seriesId:undefined,name:'Seguro',payments:[]}],
  expenseSeriesChanges:[{seriesId:'series-a',from:'2027-02',values:{name:'Conta renomeada',dueDay:8,kind:'RECURRING',expectedAmount:240}}]
};
const before=JSON.stringify(data);
const select=(state,choice,expenseId='first')=>apply(state,{type:'EXPENSE_ICON',expenseId,choice});
const chosen=select(data,'School90');
const display=(d,e)=>billIcon90(e,iconChoice90(e,d.expenseIcons90)).icon;
assert.equal(JSON.stringify(data),before);
assert.deepEqual(chosen.expenses.map(e=>display(chosen,e)),['School90','School90','House90','ReceiptText']);
for(const k of Object.keys(data))assert.equal(chosen[k],data[k],k+' unchanged');
assert.equal(select(chosen,'School90'),chosen);
assert.equal(select(chosen,'invalid'),chosen);
assert.equal(select(chosen,'__proto__'),chosen);
assert.equal(select(chosen,'Plane90','nonexistent'),chosen);
assert.equal(iconChoice90(expense,{'bill:series-a':'constructor'}),'auto');
const closed={...data,competences:{[month]:{status:'CLOSED'}}};
assert.equal(select(closed,'School90'),closed);
const reset=select(chosen,'auto');
assert.equal(display(reset,expense),'House90');
const roundtrip=normalizeFinanceData(JSON.parse(JSON.stringify(chosen)),data);
assert.equal(display(roundtrip,roundtrip.expenses[1]),'School90');
const next=apply(roundtrip,{type:'CREATE_NEXT_COMPETENCE',fromCompetence:'2027-02'});
const future=next.expenses.find(e=>e.seriesId==='series-a'&&e.competence==='2027-03');
assert.equal(display(next,future),'School90');
assert.equal(future.expectedAmount,240);
const manual=apply(data,{type:'EXPENSE_CREATE',competence:month,name:'Test',kind:'VARIABLE',expectedAmount:50,dueDay:12,icon:'Smartphone'});
assert.equal(display(manual,manual.expenses.at(-1)),'Smartphone');
assert.equal(display(select(data,'Plane90','older'),data.expenses[3]),'Plane90');
const summary=financeSummary(chosen);
assert.deepEqual(summary,financeSummary(data));
const props={summary,editable:true,icons:chosen.expenseIcons90,openAction:assert.fail,onFilter:assert.fail,onExtras:assert.fail,filter:'ALL'};
const html=render(h(Expenses78,props));
assert.match(html,/data-expense-icon90="School90"/);
assert.match(html,/data-expense-icon90="House90"/);
assert.match(render(h(Expenses78,{...props,editable:false})),/disabled=""[^>]*data-expense-icon90="School90"/);
const picker=render(h(ExpensePicker90,{item:expense,choice:'School90',onChange:assert.fail}));
assert.match(picker,/data-choice90="School90"[^>]*aria-pressed="true"/);
assert.equal((picker.match(/aria-pressed="true"/g)||[]).length,1);
assert.equal((picker.match(/data-choice90=/g)||[]).length,glyphs.length+1);
assert.match(picker,/Automático/);
assert.match(render(h(ExpensePicker90,{item:expense,choice:'auto',onChange:assert.fail,creating:true})),/data-icon-create90/);
console.log('PASS P90 • Ícones das contas, escolha manual, séries, competências e valores preservados.');
