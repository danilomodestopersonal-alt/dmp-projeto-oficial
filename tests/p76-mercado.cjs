'use strict';
// Offline fixtures. No external requests, user data, writes or finance transactions.
const A=require('node:assert/strict'), H=require('./p15-harness.cjs');
process.env.MERCADO_PAGO_ACCESS_TOKEN='SYNTHETIC_TEST_ONLY';
const state={version:1,tasks:{},rules:{},decisions:{}};
const booked=(fingerprint,target)=>state.decisions[fingerprint]={fingerprint,target,automatic:false,updatedAt:'2026-11-18T21:01:00Z'};
const pool={
  async query(sql,[id]){
    A.match(sql,/^SELECT /);A.doesNotMatch(sql,/FOR UPDATE/);
    if(id==='mercado_pago_reconciliation_v1')return {rows:[{payload:structuredClone(state)}]};
    if(id==='mercado_pago_v69_reserve_naming_done')return {rows:[{exists:true}]};
    A.equal(id,'finance_v1');return {rows:[]};
  },
  async connect(){A.fail('A held item must never reach a transaction');}
};
const period=end=>({begin_date:new Date(Date.parse(end)-35*86400000).toISOString(),end_date:end});
const old=period('2026-12-23T02:00:00-03:00'),now=period('2026-12-24T04:55:00-03:00');
const report=(id,win)=>({id,status:'available',file_name:id+'.csv',...win});
const oldS=report('old-s',old),oldR=report('old-r',old),newS=report('new-s',now),newR=report('new-r',now);
const waiting={id:newR.id,status:'processing',...now};
const stamp='2026-11-18T18:00:00-03:00';
const release=(id,amount,ref='',at=stamp)=>({
  DATE:at,SOURCE_ID:id,EXTERNAL_REFERENCE:ref,RECORD_TYPE:'release',DESCRIPTION:'release',
  NET_CREDIT_AMOUNT:amount>0?amount.toFixed(2):'0',NET_DEBIT_AMOUNT:amount<0?(-amount).toFixed(2):'0',
  PAYMENT_METHOD_TYPE:ref?'account_money':'available_money',BALANCE_AMOUNT:'110.00'
});
const edge=[
  release('r-out',-15,'pair-ref'),release('r-in',15,'pair-ref'),
  release('r-fee',1.96,'','2026-11-18T02:29:00-03:00')
];
const fingerprints=['r-out|OUT|15.00','r-in|IN|15.00','r-fee|IN|1.96'];
const prior=edge.map((row,i)=>({
  SOURCE_ID:'s-'+i,EXTERNAL_REFERENCE:row.EXTERNAL_REFERENCE||row.SOURCE_ID,TRANSACTION_TYPE:'payment',
  TRANSACTION_DATE:row.DATE,SETTLEMENT_NET_AMOUNT:(Number(row.NET_CREDIT_AMOUNT)-Number(row.NET_DEBIT_AMOUNT)).toFixed(2)
}));
booked('s-0|OUT|15.00','EXTRA');booked('s-1|IN|15.00','PERSONAL');booked('s-2|IN|1.96','DS');
const today={SOURCE_ID:'actual',TRANSACTION_TYPE:'payment',TRANSACTION_DATE:'2026-12-23T15:00:00-03:00',SETTLEMENT_NET_AMOUNT:'15.00'};
const close={DATE:'2026-12-24T03:00:00-03:00',RECORD_TYPE:'available_balance',BALANCE_AMOUNT:'177.42'};
const files={'old-s.csv':prior,'new-s.csv':[today],'old-r.csv':edge,'new-r.csv':[close]};
let sList=[oldS],rList=[oldR],extraReads=0,unavailable=false;
function csv(rows){
  const keys=[...new Set(rows.flatMap(row=>Object.keys(row)))];
  return new Response([keys.join(';'),...rows.map(row=>keys.map(key=>row[key]??'').join(';'))].join('\n')+'\n');
}
async function remote(url,init={}){
  A.equal(init.method||'GET','GET');
  const path=new URL(url).pathname;
  if(path.endsWith('/config'))return Response.json({});
  if(path.endsWith('/list'))return Response.json(path.includes('release_report')?rList:sList);
  if(path.endsWith('/task/new-r'))return Response.json(waiting);
  if(path.endsWith('/task/new-s'))return Response.json({id:newS.id,status:'available',file_name:newS.file_name});
  const name=path.split('/').at(-1);
  A.ok(Object.hasOwn(files,name),'unexpected request');
  if(name==='old-s.csv'&&sList[0]!==oldS){
    extraReads++;if(unavailable)return new Response('',{status:503});
  }
  return csv(files[name]);
}
const api=H.loader({'@/lib/db':{pool},'@/lib/auth':{isAuthorized:async()=>true}},remote)('app/api/mercado-pago/route.ts');
async function get(){
  const before=structuredClone(state);extraReads=0;
  const r=await api.GET({});A.equal(r.status,200);
  const data=await r.json();A.ok(extraReads<=1);A.deepEqual(state,before);
  return data;
}
async function post(body){
  const before=structuredClone(state);
  const r=await api.POST({json:async()=>body,headers:new Headers({'x-dmp-action':'ds-return','content-type':'application/json'})});
  A.deepEqual(state,before);return r;
}
function checkHold(d,expected=fingerprints){
  A.equal(d.reconciliationHold?.count,expected.length);
  A.deepEqual([...d.reconciliationHold.fingerprints].sort(),[...expected].sort());
  A.ok(d.movements.every(m=>!expected.includes(m.fingerprint)));
}
(async()=>{
  const before=await get();
  A.equal(before.counts.review,0);A.equal(before.counts.processed,3);A.equal(before.balance,110);
  A.equal(before.reconciliationHold,undefined);
  state.tasks.release={id:'new-r',kind:'release',createdAt:now.end_date};
  rList=[waiting,oldR];
  const pendingAligned=await get();
  A.ok(pendingAligned.pending);A.equal(pendingAligned.reconciliationHold,undefined);
  sList=[newS,oldS];
  const mixed=await get();
  A.ok(mixed.pending);A.equal(mixed.balance,null);checkHold(mixed);
  A.equal(extraReads,1);A.equal(mixed.counts.review,1);A.equal(mixed.counts.technical,0);
  A.deepEqual(mixed.movements.map(m=>m.sourceId),['actual']);
  // No action from an older UI may confirm, ignore, split, edit or classify a held item.
  for(const [action,index] of [['decision',1],['decision-personal-split',1],['decision-expense-split',0],
    ['correct-expense-split',0],['edit-extra',0],['ds-return',1]]){
    const r=await post({action,target:'IGNORE',fingerprint:fingerprints[index],input:{action:'PREVIEW'}});
    A.equal(r.status,409,action);A.equal((await r.json()).code,'report_period_mismatch');
  }
  // A learned rule would book these credits automatically if the edge were exposed.
  state.rules['IN:description:movimentacao']={key:'IN:description:movimentacao',target:'DS',mode:'AUTO'};
  A.equal((await get()).counts.autoReady,0);
  const auto=await post({action:'process-auto'});A.equal(auto.status,200);
  A.deepEqual(await auto.json(),{processed:0,blocked:0,errors:[]});
  state.rules={};state.tasks={};rList=[oldR];
  const mismatched=await get();A.equal(mismatched.pending,false);checkHold(mismatched);
  // Same amounts and same date do not suffice to hide an independent movement.
  const independent=release('real-in',15,'different-ref');
  const refund={...release('refund',15,'pair-ref'),DESCRIPTION:'refund'};
  const pix={...release('real-pix',15,'pair-ref'),PAYMENT_METHOD_TYPE:'pix'};
  const releasedToday={...release('new-money',15,'pair-ref',now.begin_date),TRANSACTION_APPROVAL_DATE:stamp};
  const saved=release('saved',15,'pair-ref');booked('saved|IN|15.00','PERSONAL');
  const ignored=release('ignored',15,'pair-ref');booked('ignored|IN|15.00','IGNORE');
  const oppositeOnly=release('opposite',-1.96,'r-fee');
  files['old-r.csv']=[...edge,independent,refund,pix,releasedToday,saved,ignored,oppositeOnly];
  const more=await get();checkHold(more);
  const byId=id=>more.movements.find(m=>m.sourceId===id)?.status;
  for(const id of ['real-in','refund','real-pix','new-money','opposite','actual'])A.equal(byId(id),'REVIEW',id);
  A.equal(byId('saved'),'PROCESSED');A.equal(byId('ignored'),'IGNORED');
  files['old-r.csv']=edge;
  // Old file failing must never block the current list or authorize a posting.
  unavailable=true;checkHold(await get());unavailable=false;
  sList=[newS];checkHold(await get());A.equal(extraReads,0);
  // A task can omit the range. Use only metadata for its own file or exact request.
  state.tasks.settlement={id:newS.id,kind:'settlement',createdAt:now.end_date};checkHold(await get());
  sList=[];state.tasks.settlement.requestedRange=now;checkHold(await get());
  rList=[{id:oldR.id,file_name:oldR.file_name,status:'available'}];
  state.tasks.release={id:newR.id,kind:'release',createdAt:now.end_date,requestedRange:now,
    previous:{id:oldR.id,requestedRange:old}};
  checkHold(await get());
  state.tasks.release.previous.id='wrong-task';
  A.equal((await get()).reconciliationHold,undefined);
  delete state.tasks.release;rList=[oldR];
  delete state.tasks.settlement.requestedRange;
  const unknown=await get();A.equal(unknown.reconciliationHold,undefined);A.equal(unknown.counts.review,4);
  state.tasks={};sList=[newS,oldS];rList=[newR,oldR];
  const done=await get();A.equal(done.reconciliationHold,undefined);A.equal(done.counts.review,1);
  A.equal(extraReads,0);A.equal(done.balance,177.42);A.equal(done.balanceSource,'BALANCE_AMOUNT');
  A.deepEqual(done.movements.map(m=>m.sourceId),['actual']);
  console.log('PASS P76 Mercado Pago • períodos, 3 liberações, pendências reais, decisões, saldo e regras automáticas');
})().catch(e=>{console.error(e);process.exitCode=1});
