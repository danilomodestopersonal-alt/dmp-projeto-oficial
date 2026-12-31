'use strict';
// Pure model, real projection, real rollover and storage round trips. No network or user data.
const A=require('node:assert/strict'),load=require('./p15-harness.cjs').loader();
const {planExpense91}=load('lib/financeiro/plan91.ts');
const {futureFinanceView}=load('lib/financeiro/future-preview.ts');
const {applyFinanceCommand}=load('lib/financeiro/operacoes.ts');
const {normalizeFinanceData}=load('lib/financeiro/storage.ts');
const {filterPausedGeneration}=load('lib/students/lifecycle.ts');
const {emptyFinanceView}=load('lib/financeiro/empty-view.ts');
const dec='2026-12',jan='2027-01',feb='2027-02',mar='2027-03',apr='2027-04';
const current='CURRENT',series='CURRENT_AND_FUTURE';
const students=[{id:'student',name:'Perfil A',status:'ACTIVE',financialActive:true,financeDueDay:8,
  monthlyAmount:550,monthlyRates90:{base:600,changes:[{from:jan,amount:550}]}}];
const bill=(id,amount,more={})=>({id,seriesId:'series-'+id,competence:dec,kind:'RECURRING',name:'Conta',
  dueDay:7,expectedAmount:amount,payments:[],...more});
function fixture(){
  return {...structuredClone(emptyFinanceView),currentCompetence:dec,competences:{[dec]:{status:'OPEN'}},
    personalInvoices:[{id:'p',competence:dec,studentId:'student',studentName:'Perfil A',expectedAmount:600,
      dueDay:8,payments:[{id:'paid',date:'2026-12-08',amount:600}],autoRenew:true}],
    dsKids:[{id:'k',studentId:'child',studentName:'Perfil B',competence:dec,amount:90,billingMode:'RECURRING'}],
    dsReceipts:{[dec]:[{id:'receipt',date:'2026-12-09',amount:5}]},dsOpeningBalances:{[dec]:0},
    expenses:[bill('a',100,{payments:[{id:'payment',amount:100,date:'2026-12-01'}]}),bill('b',75),
      bill('card',123,{kind:'CARD',name:'Cartão'}),bill('inst',30,{kind:'INSTALLMENT',installmentCurrent:1,installmentTotal:3})],
    history:[{id:'old',competence:dec,description:'Registro anterior'}],expenseIcons90:{'bill:series-a':'House90'}};
}
const reload=d=>normalizeFinanceData(JSON.parse(JSON.stringify(d)),emptyFinanceView);
const view=(d,m)=>{const f=futureFinanceView(d,m,dec,students);A.equal(f.unavailable,false);return f.data;};
const roll=(d,m)=>filterPausedGeneration(d,applyFinanceCommand(d,{type:'CREATE_NEXT_COMPETENCE',fromCompetence:m}),students);
const rows=(d,m,key)=>d.expenses.filter(e=>e.competence===m&&e.seriesId==='series-'+key);
function one(d,m,key='a'){const a=rows(d,m,key);A.equal(a.length,1,m+' '+key+' must occur once');return a[0];}
const amount=(d,m,key='a')=>one(view(d,m),m,key).expectedAmount;
const edit=(e,n,scope=current)=>({type:'EXPENSE_UPDATE',id:e.id,name:e.name,expectedAmount:n,kind:e.kind,dueDay:15,
  installmentCurrent:e.installmentCurrent,installmentTotal:e.installmentTotal,scope});
const remove=(e,scope)=>({type:'EXPENSE_DELETE',id:e.id,scope});
const create=(m,kind='VARIABLE')=>({type:'EXPENSE_CREATE',competence:m,startCompetence:m,name:'Nova',kind,dueDay:12,expectedAmount:40.50});
function save(base,m,make){
  const original=structuredClone(base),v=view(base,m),preview=structuredClone(v);
  const result=planExpense91(base,v,make(v),m,dec);
  A.deepEqual(base,original,'input document mutated');A.deepEqual(v,preview,'preview mutated');
  for(const key of ['currentCompetence','competences','personalInvoices','dsKids','dsReceipts','dsOpeningBalances',
      'rankingByCompetence','eventsByCompetence','extraExpenses','categories'])A.deepEqual(result[key],original[key],key);
  A.deepEqual(result.expenses.filter(e=>e.competence<m),original.expenses.filter(e=>e.competence<m));
  A.deepEqual(result.history.slice(0,original.history.length),original.history);
  A.ok(result.history.length>original.history.length,'missing expense audit');
  return reload(result);
}
function rejected(base,m,make){
  const original=structuredClone(base),v=view(base,m),cmd=make(v);
  A.throws(()=>planExpense91(base,v,cmd,m,dec),Error,cmd.type+' must be blocked');
  A.deepEqual(base,original);
}

const base=fixture(),snapshot=structuredClone(base);
A.equal(amount(base,jan),100);A.equal(amount(base,mar),100);A.deepEqual(base,snapshot);
const added=save(base,mar,()=>create(mar));
const named=(d,m)=>view(d,m).expenses.filter(e=>e.competence===m&&e.name==='Nova').map(e=>e.expectedAmount);
A.deepEqual(named(added,feb),[]);A.deepEqual(named(added,mar),[40.5]);A.deepEqual(named(added,apr),[]);
const recurring=save(base,jan,()=>create(jan,'RECURRING'));
A.deepEqual(named(recurring,jan),[40.5]);A.deepEqual(named(recurring,feb),[40.5]);

// Selecting an icon on a virtual row affects only the series preference.
const preview=view(base,jan),icon=planExpense91(base,preview,{type:'EXPENSE_ICON',expenseId:one(preview,jan).id,choice:'Plane90'},jan,dec);
A.deepEqual(icon,{...base,expenseIcons90:{'bill:series-a':'Plane90'}});
A.deepEqual(reload(icon).expenseIcons90,icon.expenseIcons90);

const single=save(base,jan,v=>edit(one(v,jan),118.25));
A.equal(amount(single,jan),118.25);A.equal(amount(single,feb),100);
A.equal(one(view(single,jan),jan).dueDay,15);A.equal(one(view(single,feb),feb).dueDay,7);
A.equal(amount(single,jan,'b'),75);
const updated=save(single,jan,v=>edit(one(v,jan),119));
A.equal(amount(updated,jan),119);A.equal(amount(updated,feb),100);
const forward=save(updated,feb,v=>edit(one(v,feb),130,series));
A.equal(amount(forward,jan),119);A.equal(amount(forward,feb),130);A.equal(amount(forward,mar),130);
A.equal(amount(forward,mar,'b'),75);
const january=roll(forward,dec),february=roll(january,jan),march=roll(february,feb);
A.deepEqual([jan,feb,mar].map(m=>one(march,m).expectedAmount),[119,130,130]);
A.deepEqual(march.personalInvoices.map(e=>e.expectedAmount),[600,550,550,550]);
A.equal(one(roll(march,dec),jan).expectedAmount,119);
const alreadyPlanned=save(base,mar,v=>edit(one(v,mar),199));
const overridden=save(alreadyPlanned,jan,v=>edit(one(v,jan),135,series));
for(const m of [jan,feb,mar,apr])A.equal(amount(overridden,m),135,'series '+m);

const skip=save(base,jan,v=>remove(one(v,jan),current));
const once=save(base,jan,v=>({...edit(one(v,jan),120),kind:'VARIABLE'}));
const skipOnce=save(once,jan,v=>remove(one(v,jan),current));
A.equal(rows(view(skipOnce,jan),jan,'a').length,0);A.equal(amount(skipOnce,feb),100);
A.equal(rows(view(skip,jan),jan,'a').length,0);A.equal(amount(skip,feb),100);
const rolled=roll(roll(skip,dec),jan);
A.equal(rows(rolled,jan,'a').length,0);A.equal(one(rolled,feb).expectedAmount,100);
const stopped=save(alreadyPlanned,feb,v=>remove(one(v,feb),series));
A.equal(amount(stopped,jan),100);
for(const m of [feb,mar,apr]){A.equal(rows(view(stopped,m),m,'a').length,0);A.equal(amount(stopped,m,'b'),75);}

A.equal(amount(base,jan,'card'),0);
const card=save(base,jan,v=>edit(one(v,jan,'card'),240));
A.equal(amount(card,jan,'card'),240);A.equal(amount(card,feb,'card'),0);
const installment=save(base,jan,v=>edit(one(v,jan,'inst'),35,series));
A.equal(one(view(installment,jan),jan,'inst').installmentCurrent,2);
A.equal(one(view(installment,feb),feb,'inst').installmentCurrent,3);
A.equal(amount(installment,feb,'inst'),35);A.equal(rows(view(installment,mar),mar,'inst').length,0);
const skipPart=save(base,jan,v=>remove(one(v,jan,'inst'),current));
A.equal(rows(view(skipPart,jan),jan,'inst').length,0);A.equal(one(view(skipPart,feb),feb,'inst').installmentCurrent,3);

const existing={...roll(roll(roll(base,dec),jan),feb),currentCompetence:dec};
one(existing,feb).payments=[{id:'partial',date:'2027-02-02',amount:20}];
existing.competences[mar].status='CLOSED';
for(const kind of ['RECURRING','CARD','INSTALLMENT','VARIABLE']){
  const planned=save(existing,jan,()=>({...create(jan,kind),...(kind==='INSTALLMENT'?{installmentCurrent:1,installmentTotal:2}:{})}));
  A.deepEqual(named(planned,jan),[40.5]);A.deepEqual(named(planned,mar),[]);
  A.deepEqual(named(planned,feb),kind==='VARIABLE'?[]:[kind==='CARD'?0:40.5]);
  if(kind==='INSTALLMENT')A.equal(planned.expenses.find(e=>e.name==='Nova'&&e.competence===feb).installmentCurrent,2);
}
for(const command of [e=>edit(e,140,series),e=>remove(e,series)]){
  const d=save(existing,jan,v=>command(one(v,jan)));
  for(const m of [feb,mar])A.deepEqual(one(d,m),one(existing,m));
}
rejected(existing,mar,()=>create(mar));
rejected(existing,mar,v=>edit(one(v,mar),140));
rejected(existing,feb,v=>edit(one(v,feb),140));
rejected(existing,feb,v=>remove(one(v,feb),current));
const paid=structuredClone(existing);
one(paid,feb).payments[0].amount=100;
rejected(paid,feb,v=>edit(one(v,feb),150));
rejected(paid,feb,v=>remove(one(v,feb),series));
const linked=structuredClone(existing);
linked.priorPlanning=[{kind:'EXPENSE',active:true,sourceId:one(linked,jan).id}];
rejected(linked,jan,v=>edit(one(v,jan),145));
for(const bad of [{dueDay:32},{name:'   '},{expectedAmount:1.007},{expectedAmount:-1}])
  rejected(base,jan,()=>({...create(jan),...bad}));
rejected(base,jan,v=>edit(one(v,jan),110,'BAD_SCOPE'));
rejected(base,jan,()=>edit(one(base,dec,'b'),120));
rejected(base,jan,()=>({...create(jan),startCompetence:dec}));
rejected(base,jan,()=>({type:'CLOSE_COMPETENCE',competence:jan,createNext:true}));
rejected(base,jan,v=>({type:'EXPENSE_PAYMENT_ADD',expenseId:one(v,jan).id,date:'2027-01-01',amount:3}));
rejected(base,jan,()=>({type:'PERSONAL_DELETE',id:'p'}));
A.deepEqual(base,snapshot);
console.log('PASS P91 • Planejamento de contas, escopos, exclusões, virada, parcelas, cartão, pagamentos e histórico.');
