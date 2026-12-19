'use strict';
const A=require('node:assert/strict'),H=require('./p15-harness.cjs');
process.env.MERCADO_PAGO_ACCESS_TOKEN='SYNTHETIC_TEST_ONLY';
const old={id:1,status:'available',file_name:'old.csv',end_date:'2026-12-18T17:58:00-03:00'};
const fresh={id:2,status:'available',file_name:'fresh.csv',end_date:'2026-12-19T07:16:00Z'};
const waiting={id:3,status:'processing',end_date:fresh.end_date};
let task=old,list=[old,fresh],amount='257.45',missing=false;
const state={version:1,rules:{},decisions:{},tasks:{release:{id:'1',kind:'release',createdAt:old.end_date}}};
const pool={async query(sql,args){A.match(sql,/^SELECT /);return {rows:args[0]==='mercado_pago_reconciliation_v1'?[{payload:structuredClone(state)}]:[]}}};
async function fetchMock(url,init={}){
 A.equal(init.method||'GET','GET');
 const u=new URL(url),path=u.pathname;
 if(path.endsWith('/config'))return Response.json({});
 if(path.endsWith('/list'))return Response.json(path.includes('release_report')?list:[{id:4,file_name:'moves.csv',date_created:fresh.end_date}]);
 if(path.endsWith('/task/1'))return Response.json(task);
 if(path.endsWith('/moves.csv'))return new Response('TRANSACTION_DATE;SOURCE_ID;TRANSACTION_TYPE;SETTLEMENT_NET_AMOUNT;DESCRIPTION\n2026-12-18T20:35:00-03:00;test;payment;50.00;Test\n');
 const next=path.endsWith('/fresh.csv');
 A.ok(next||path.endsWith('/old.csv'));
 if(next&&missing)return new Response('',{status:404});
 return new Response('DATE;RECORD_TYPE;BALANCE_AMOUNT\n'+(next?fresh:old).end_date+';release;'+(next?amount:'100.00')+'\n');
}
const api=H.loader({'@/lib/db':{pool},'@/lib/auth':{isAuthorized:async()=>true}},fetchMock)('app/api/mercado-pago/route.ts');
async function get(){const r=await api.GET({});A.equal(r.status,200);return r.json()}
(async()=>{
 const first=await get();console.log('synthetic balance',first.balance);A.equal(first.balance,257.45);A.equal(first.balanceReport.fileName,'fresh.csv');
 A.ok(first.movements.length>0);
 amount='0.00';A.equal((await get()).balance,0);
 missing=true;A.equal((await get()).balance,null);missing=false;
 list=[old];task=waiting;const pending=await get();A.equal(pending.balance,null);A.ok(pending.pending);
 A.deepEqual(pending.movements,first.movements);
 task=old;A.equal((await get()).balance,null);
 list=[fresh,old];task=fresh;amount='300.00';A.equal((await get()).balance,300);
 console.log('PASS MP1 latest, zero, missing, pending, stale, recovery, unchanged movements');
})().catch(e=>{console.error(e);process.exitCode=1});
