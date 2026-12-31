'use strict';
const A=require('node:assert/strict'),H=require('./p15-harness.cjs');
const clone=structuredClone;
const student={id:'a',name:'Perfil A',status:'ACTIVE',sessions:[],workouts:[],assessments:[],
  startDate:'2026-01-19',trainingSchedule:'Seg 07:30',monthlyAmount:600,financialActive:true,financeDueDay:30};
const peer={...student,id:'b',name:'Perfil B'};
const fee={studentId:'a',from:'2099-02',previous:600,amount:455.75,dueDay:30};
const mon=n=>'2099-'+String(n).padStart(2,'0');
const row=n=>({id:'p'+n,studentId:'a',studentName:student.name,competence:mon(n),expectedAmount:600,dueDay:30,
  profileManaged:true,autoRenew:true,excludedFromTotals:false,payments:[]});
const find=(f,m)=>f.personalInvoices.find(i=>i.competence===m&&i.studentId==='a');
let signed=true,origin=true,unlocked=true,calls=0,rollback=false,db={},save;
const client={
 release(){A.equal(save,undefined);},
 async query(sql,[key,payload]=[]){
   if(sql==='BEGIN')save=clone(db);
   else if(sql==='COMMIT')save=undefined;
   else if(sql==='ROLLBACK'){db=save;save=undefined;}
   else if(sql.includes('pg_try_advisory_lock'))return {rows:[{locked:true}]};
   else if(sql.includes('pg_advisory_unlock'))return {rows:[]};
   else if(sql.startsWith('SELECT payload FROM'))return {rows:db[key]?[{payload:clone(db[key])}]:[]};
   else if(sql.startsWith('INSERT INTO')){
     A.ok(save);if(rollback&&key==='students')throw Error('simulated database failure');
     db[key]=JSON.parse(payload);
   }else A.fail(sql);
   return {rows:[]};
 }
};
const load=H.loader({
 '@/lib/db':{pool:{query:client.query,connect:async()=>client}},
 '@/lib/auth':{isAuthorized:async()=>signed},'@/lib/widget/devices':{sameOrigin:()=>origin},
 '../route':{GET:async()=>Response.json({unlocked,csrfToken:'sample'})},
 '@/lib/google-calendar':{getGoogleAccessToken:async()=>{calls++;throw Error('unexpected Google');},GoogleRefreshError:class extends Error{}}
});
const {parseMoney90,validMoney90,feeEdits90,rateAt90,withRate90,ratesPreserved90}=load('lib/financeiro/rates90.ts');
const {prepare90}=load('lib/financeiro/monthly90.ts'),{POST}=load('app/api/finance/pin/monthly/route.ts');
const {futureFinanceView}=load('lib/financeiro/future-preview.ts');
const {reconcilePersonalFinance}=load('lib/financeiro/personal-sync-core.ts');
const ledger=clone(load('lib/financeiro/empty-view.ts').emptyFinanceView);
ledger.currentCompetence=mon(1);
for(let i=1;i<=10;i++)ledger.competences[mon(i)]={key:mon(i),status:i===6?'CLOSED':i===3?'REOPENED':'OPEN'};
for(let i=1;i<=9;i++)ledger.personalInvoices.push(row(i));
ledger.personalInvoices.push({...row(2),studentId:'b',studentName:peer.name,id:'peer'});
find(ledger,mon(4)).payments=[{id:'partial',amount:10,date:'2099-04-07'}];
find(ledger,mon(5)).payments=[{id:'full',amount:600,date:'2099-05-07'}];
Object.assign(find(ledger,mon(7)),{excludedFromTotals:true,cancellation:{active:true}});
ledger.carriedPendencies=[{sourceEntryId:'p8'}];ledger.priorPlanning=[{active:true,sourceId:'p9'}];
db={students:clone([student,peer]),finance_v1:clone(ledger)};
async function send(body,status=200,token='sample'){
 const r=await POST({headers:new Headers({'x-dmp-finance-csrf':token}),json:async()=>clone(body)});
 const result=await r.json();A.equal(r.status,status,JSON.stringify(result));A.match(r.headers.get('cache-control'),/no-store/);return result;
}
(async()=>{
 for(const [input,expected] of [['600,00',600],['R$ 1.234,56',1234.56],['0,01',0.01],['45.50',45.50],['0',0]])A.equal(parseMoney90(input),expected);
 for(const v of [' ','-50','55,654','1,2,3','1e3','..','1.2,00','00000,1a'])A.ok(Number.isNaN(parseMoney90(v)),v);
 for(const v of [-1,NaN,'',1.222,Infinity,1e30])A.equal(validMoney90(v),false);
 const old=clone(db),preview={action:'preview',fee};
 signed=false;await send(preview,401);signed=true;origin=false;await send(preview,403);origin=true;
 unlocked=false;await send(preview,403);unlocked=true;await send(preview,403,'wrong');
 await send({...preview,command:{kind:'student',studentId:'b'}},400);
 for(const [field,value,status] of [['from','2026-02',400],['amount',-2,400],['amount',0.002,400],['previous',599,409],['dueDay',12,409],['amount',600,400]]){
   await send({...preview,fee:{...fee,[field]:value}},status);
 }
 for(const item of [{...row(2),studentId:undefined,id:'unlinked'},{...row(3),id:'second'}]){
   A.throws(()=>prepare90(db.students,{...ledger,personalInvoices:[...ledger.personalInvoices,item]},fee));
 }
 const p=await send(preview);
 A.deepEqual(p.feeView.updated,[mon(2),mon(3),mon(10)]);A.deepEqual(p.feeView.protected,[4,5,6,7,8,9].map(mon));
 const approved={...preview,action:'execute',confirmed:true,operationId:'test-fee-123456789',digest:p.preview.digest};
 await send({...approved,confirmed:false},400);
 await send({...approved,fee:{...fee,amount:999}},409);
 A.deepEqual(db,old);
 find(db.finance_v1,mon(2)).payments.push({id:'later',amount:3});await send(approved,409);db=clone(old);
 rollback=true;await send(approved,502);rollback=false;A.deepEqual(db,old);
 const {data}=await send(approved),completed=clone(db);
 A.deepEqual(data,db.students);A.deepEqual(data[1],peer);A.equal(data[0].trainingSchedule,student.trainingSchedule);
 A.equal(data[0].financeDueDay,30);A.equal(data[0].monthlyAmount,455.75);A.equal(rateAt90(data[0],mon(1)),600);
 const saved=db.finance_v1;
 for(const n of [1,4,5,6,7,8,9])A.deepEqual(find(saved,mon(n)),find(ledger,mon(n)));
 for(const n of [2,3,10]){A.equal(find(saved,mon(n)).expectedAmount,455.75);A.equal(find(saved,mon(n)).dueDay,30);}
 A.deepEqual(saved.personalInvoices.find(i=>i.id==='peer'),ledger.personalInvoices.at(-1));
 A.equal(saved.history.length,1);A.equal(saved.personalInvoices.length,ledger.personalInvoices.length+1);
 await send(approved);A.deepEqual(db,completed);await send({...approved,fee:{...fee,amount:555}},409);
 A.equal(calls,0);
 A.equal(ratesPreserved90(saved,ledger,data),false);A.equal(ratesPreserved90(saved,clone(saved),data),true);
 const payment=clone(saved);
 find(payment,mon(2)).payments.push({id:'paid-now',amount:5});
 A.deepEqual(feeEdits90(saved,payment),[]);
 find(payment,mon(3)).expectedAmount=123;
 A.deepEqual(feeEdits90(saved,payment).map(i=>i.id),['p3','p3']);
 const later=withRate90(data[0],{from:mon(10),amount:730});
 const updated=withRate90(later,{from:mon(3),amount:555});
 A.equal(rateAt90(updated,mon(2)),455.75);A.equal(rateAt90(updated,mon(3)),555);A.equal(rateAt90(updated,mon(10)),730);
 A.equal(prepare90([later],saved,{...fee,previous:730,rates:later.monthlyRates90,from:mon(3),amount:555}).view.until,mon(10));
 const projectedBase={...ledger,personalInvoices:[row(1)],competences:{[mon(1)]:ledger.competences[mon(1)]},priorPlanning:[],carriedPendencies:[]};
 const future=withRate90(student,{from:mon(3),amount:715});
 const before=clone(projectedBase);
 for(const n of [2,3,4]){
   const v=futureFinanceView(projectedBase,mon(n),mon(1),[future]);A.equal(v.projected,true);
   A.equal(find(v.data,mon(n)).expectedAmount,n===2?600:715);A.equal(find(v.data,mon(n)).dueDay,30);
 }
 const {filterPausedGeneration}=load('lib/students/lifecycle.ts');
 const apply=load('lib/financeiro/operacoes.ts').applyFinanceCommand;
 const paidBase=clone(projectedBase);
 paidBase.personalInvoices[0].payments=[{amount:600,id:'paid',date:'2099-01-15'}];
 const withNewDue={...future,financeDueDay:12};
 const multi=filterPausedGeneration(paidBase,apply(paidBase,{type:'EXPENSE_CREATE',startCompetence:mon(4),
    competence:mon(1),name:'Nova conta',dueDay:5,expectedAmount:40,kind:'RECURRING'}),[withNewDue]);
 for(const n of [1,2,3,4]){
   A.equal(find(multi,mon(n)).dueDay,n===1?30:12);
   A.equal(find(multi,mon(n)).expectedAmount,n<3?600:715);
 }
 A.equal(ratesPreserved90(paidBase,multi,[withNewDue]),true);
 A.equal(find(futureFinanceView(paidBase,mon(2),mon(1),[withNewDue]).data,mon(2)).dueDay,12);
 A.deepEqual(projectedBase,before);
 for(const n of [1,4,5,6,7,8,9]){
   const base={...ledger,personalInvoices:[find(ledger,mon(n))],competences:{[mon(n)]:ledger.competences[mon(n)]},currentCompetence:mon(n)};
   const result=reconcilePersonalFinance(base,[data[0]],mon(n)).data;
   A.equal(result.personalInvoices.length,1);A.equal(result.personalInvoices[0].expectedAmount,600);
 }
 console.log('PASS P90 mensalidade, PIN, competência, pagamentos preservados, projeção, retomada e gravação sem Google.');
})().catch(e=>{console.error(e);process.exitCode=1;});
