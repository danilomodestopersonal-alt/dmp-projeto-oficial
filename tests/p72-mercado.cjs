'use strict';
// Synthetic files only. Exercise both the overlapping and the rolled report windows.
const A=require('node:assert/strict'), H=require('./p15-harness.cjs');
process.env.MERCADO_PAGO_ACCESS_TOKEN='SYNTHETIC_TEST_ONLY';
const decision=(fingerprint,target='EXPENSE')=>({fingerprint,target,automatic:false,updatedAt:'2026-11-12T12:00:00Z'});
const state=(...saved)=>({version:1,rules:{},tasks:{},decisions:Object.fromEntries(saved.map(d=>[d.fingerprint,d]))});
const saved=state(decision('sample-01|OUT|53.25'),decision('sample-02|payout|OUT|87.04','EXTRA'));
const sampleDate='2026-11-11T11:22:00Z';
const activity={SOURCE_ID:'sample-01',TRANSACTION_DATE:sampleDate,TRANSACTION_TYPE:'PAYOUT',SETTLEMENT_NET_AMOUNT:'-53.25'};
const release={SOURCE_ID:activity.SOURCE_ID,TRANSACTION_APPROVAL_DATE:sampleDate,DATE:'2026-11-19T11:22:00Z',
 RECORD_TYPE:'release',PAYMENT_METHOD_TYPE:'available_money',NET_CREDIT_AMOUNT:'53.25',NET_DEBIT_AMOUNT:'0',GROSS_AMOUNT:'53.25'};
const other={...release,SOURCE_ID:'sample-02',NET_CREDIT_AMOUNT:'87,04',GROSS_AMOUNT:'87,04',BALANCE_AMOUNT:'312.89'};
const gross={...release,SOURCE_ID:'no-net',NET_CREDIT_AMOUNT:''};
let overlap=true,pending=false,dbState=structuredClone(saved);
const pool={
 async query(sql,[id]){
  A.match(sql,/^SELECT /); A.doesNotMatch(sql,/FOR UPDATE/);
  if(id==='mercado_pago_reconciliation_v1')return {rows:[{payload:structuredClone(dbState)}]};
  if(id==='mercado_pago_v69_reserve_naming_done')return {rows:[{exists:true}]};
  A.equal(id,'finance_v1');return {rows:[]};
 },
 async connect(){A.fail('No finance writes or transaction allowed');}
};
function csv(headers,rows){return new Response([headers.join(';'),...rows.map(row=>headers.map(key=>row[key]||'').join(';'))].join('\n')+'\n');}
async function fetchMock(url,init={}){
 A.equal(init.method||'GET','GET');
 const path=new URL(url).pathname;
 if(path.endsWith('/config'))return Response.json({});
 if(path.endsWith('/list')){
  const releases=path.includes('release_report');
  const list=[{id:releases?1:2,status:'available',file_name:releases?'release.csv':'settle.csv',end_date:'2026-12-16T20:00:00Z'}];
  if(pending&&releases)list.unshift({id:3,status:'processing',end_date:'2026-12-17T20:00:00Z'});
  return Response.json(list);
 }
 if(path.endsWith('/release.csv'))return csv(Object.keys(other),[release,other]);
 A.ok(path.endsWith('/settle.csv'));
 return csv(Object.keys(activity),overlap?[activity,{...activity,SOURCE_ID:'sample-02',SETTLEMENT_NET_AMOUNT:'-87.04'}]:[]);
}
const file='app/api/mercado-pago/route.ts';
const api=H.loader({'@/lib/db':{pool},'@/lib/auth':{isAuthorized:async()=>true}},fetchMock)(
 file,H.read(file)+'\nexport const diag={unifiedMovements,releaseBalance};'
);
const moves=(rows,s=saved,settlement=[])=>api.diag.unifiedMovements(settlement,rows,s);
function one(row,s,settlement){const items=moves([row],s,settlement);A.equal(items.length,1);return items[0];}
function tech(m){
 A.equal(m.status,'TECHNICAL');A.ok(m.technical);A.equal(m.canAuto,false);A.equal(m.canLearn,false);
 A.equal(m.ruleMode,undefined);A.match(m.reason,/Nenhuma receita lançada/);
}
async function get(){const r=await api.GET({});A.equal(r.status,200);return r.json();}
const post=body=>api.POST({json:async()=>body,headers:new Headers({'x-dmp-action':'ds-return','content-type':'application/json'})});
(async()=>{
 const snapshot=structuredClone(saved);
 const first=await get();
 A.equal(first.counts.review,0);A.equal(first.counts.processed,2);A.equal(first.balance,312.89);
 A.ok(first.movements.every(item=>item.kind==='OUT'));
 overlap=false;
 const after=await get();
 A.equal(after.counts.technical,2);A.equal(after.counts.review,0);A.equal(after.counts.processed,0);
 A.equal(after.balance,first.balance);A.equal(after.balanceSource,'BALANCE_AMOUNT');
 for(const m of after.movements){tech(m);A.match(m.reason,/mesmo identificador/);}
 A.deepEqual((await get()).movements,after.movements);
 pending=true;
 const waiting=await get();A.ok(waiting.pending);A.equal(waiting.counts.review,0);A.equal(waiting.counts.technical,2);
 pending=false;
 // No guessed matches by date, amount, references, partial source IDs or counterparties.
 for(const diff of [{SOURCE_ID:''},{SOURCE_ID:'sample-010',ITEM_ID:release.SOURCE_ID,EXTERNAL_REFERENCE:release.SOURCE_ID},
  {NET_CREDIT_AMOUNT:'53.26'},{PAYMENT_METHOD_TYPE:'pix'},{PAYMENT_METHOD:'pix'},{OPERATION_TAGS:'PIX'},
  {SALE_DETAIL:'Venda teste'},{PAYER_NAME:'Teste'},{SENDER_NAME:'Teste'},{METADATA:'{"payer_name":"Teste"}'},
  {DESCRIPTION:'Rendimento'},{RECORD_TYPE:'refund'},{OPERATION_TAGS:'reversal'},{DESCRIPTION:'Estorno'},{DESCRIPTION:'refund'}]){
  const item=one({...release,...diff});A.equal(item.status,'REVIEW',JSON.stringify(diff));A.equal(item.technical,false);
 }
 for(const d of [decision('sample-01|OUT|53.25','IGNORE'),decision('sample-01|OUT|53.25','TRANSFER'),
  decision('sample-01|OUT|53.26'),decision('sample-01|OUT|53.25|invalid')]){
  A.equal(one(release,state(d)).status,'REVIEW');
 }
 for(const id of ['0','sem-source','null','N/A','-']){
  A.equal(one({...release,SOURCE_ID:id},state(decision(id+'|OUT|53.25'))).status,'REVIEW');
 }
 A.equal(one(release,state()).status,'REVIEW');
 A.equal(one({...release,TRANSACTION_APPROVAL_DATE:'2026-09-01'}).status,'HISTORICAL');
 A.equal(one({...release,NET_CREDIT_AMOUNT:'0',NET_DEBIT_AMOUNT:'53.25'}).status,'PROCESSED');
 A.equal(one(release,state(...Object.values(saved.decisions),decision('sample-01|IN|53.25','DS'))).status,'PROCESSED');
 const real={...activity,SETTLEMENT_NET_AMOUNT:'53.25',TRANSACTION_TYPE:'REFUND'};
 A.equal(one(release,saved,[real]).status,'REVIEW');
 const refund={...release,DESCRIPTION:'refund'};
 for(const rows of [[release,refund],[refund,release]]){
  const unique=moves(rows);A.equal(unique.length,1);A.equal(unique[0].status,'REVIEW');A.equal(unique[0].operation,'refund');
 }
 A.deepEqual(moves([refund],saved,[activity]).map(m=>m.status).sort(),['PROCESSED','REVIEW']);
 A.equal(moves([refund],saved,[activity,real]).length,2);
 A.equal(moves([{...refund,ITEM_ID:'same'}],saved,[activity,{...real,ITEM_ID:'same',SOURCE_ID:'diff'}]).length,2);
 tech(one({...release,PAYMENT_METHOD_TYPE:'',PAYMENT_METHOD:'available_money'}));
 tech(one({...release,DESCRIPTION:'Movimentação'}));
 for(const r of [gross,{...gross,NET_CREDIT_AMOUNT:'3',NET_DEBIT_AMOUNT:'3'}]){
  const m=one(r);tech(m);A.match(m.reason,/bruto sem crédito líquido/);
 }
 for(const info of [{DESCRIPTION:'Estorno'},{PAYER_NAME:'Exemplo'},{NET_DEBIT_AMOUNT:''}]){
   const m=one({...gross,...info});A.equal(m.status,'REVIEW');A.equal(m.canAuto,false);
 }
 A.equal(one({...gross,GROSS_AMOUNT:'-53.25'}).kind,'OUT');
 A.equal(one({...gross,NET_CREDIT_AMOUNT:'53.25'}).status,'REVIEW');
 A.deepEqual(api.diag.releaseBalance([{RECORD_TYPE:'initial available balance',NET_CREDIT_AMOUNT:'100'},release,gross]),
  {value:153.25,source:'CALCULATED'});
 // Even a prior automatic rule and a stale request from the UI cannot book the mirror.
 const ruleKey='IN:description:movimentacao';
 dbState.rules[ruleKey]={key:ruleKey,target:'DS',mode:'AUTO',updatedAt:'2026-11-19T12:00:00Z'};
 A.equal(one(release,{...dbState,decisions:{}}).status,'AUTO_READY');
 for(const m of (await get()).movements)tech(m);
 const auto=await post({action:'process-auto'});A.equal(auto.status,200);
 A.deepEqual(await auto.json(),{processed:0,blocked:0,errors:[]});
 const fingerprint=after.movements[0].fingerprint;
 for(const action of ['decision','decision-personal-split','ds-return']){
  const r=await post({action,target:'DS',fingerprint,input:{action:'PREVIEW'}});
  A.equal(r.status,action==='ds-return'?409:400);A.match((await r.json()).error,/técnico/);
 }
 A.deepEqual(dbState.decisions,snapshot.decisions);A.deepEqual(saved,snapshot);
 console.log('PASS P72 Mercado Pago • janelas, decisões, estornos, líquido, saldo e bloqueio de duplicidade');
})().catch(e=>{console.error(e);process.exitCode=1});
