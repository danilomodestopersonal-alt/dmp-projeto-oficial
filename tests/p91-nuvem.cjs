'use strict';
// Full client storage -> API -> transaction -> reload with a synthetic ledger.
const A=require('node:assert/strict'),H=require('./p15-harness.cjs'),clone=structuredClone;
let payload,backup,clock=Date.parse('2026-12-31T12:00:00Z'),writes=0,authorized=true,lost=false;
const stamp=()=>new Date(clock).toISOString();
const client={
 release(){A.equal(backup,undefined);},
 async query(raw,params=[]){
   const sql=raw.trim().replace(/\s+/g,' '),[key,text]=params;
   if(sql==='BEGIN'){A.equal(backup,undefined);backup=clone(payload);}
   else if(sql==='ROLLBACK'){payload=backup;backup=undefined;}
   else if(sql==='COMMIT'){A.ok(backup);backup=undefined;}
   else if(sql.startsWith('SELECT payload, updated_at FROM')){
     A.equal(key,'finance_v1');return {rows:[{payload:clone(payload),updated_at:stamp()}]};
   }else if(sql.startsWith('SELECT payload FROM')&&key==='students')return {rows:[{payload:[]}]};
   else if(sql.startsWith('INSERT INTO dmp_data')){
     A.ok(backup);A.equal(key,'finance_v1');payload=JSON.parse(text);
     clock+=1000;writes++;return {rows:[{updated_at:stamp()}]};
   }else A.fail(sql);
   return {rows:[]};
 }
};
const session=new Map();
global.window={sessionStorage:{getItem:k=>session.get(k),setItem:(k,v)=>session.set(k,v),removeItem:k=>session.delete(k)}};
const load=H.loader({'@/lib/auth':{isAuthorized:async()=>authorized},
 '@/lib/db':{pool:{connect:async()=>client,query:client.query}}},
 async(url,options={})=>{
  A.equal(url,'/api/finance');
  const method=options.method||'GET';
  const result=await api[method]({headers:new Headers(options.headers),json:async()=>JSON.parse(options.body)});
  if(lost&&method==='PUT'){lost=false;throw Error('connection interrupted');}
  return result;
 });
const api=load('app/api/finance/route.ts');
const {emptyFinanceView}=load('lib/financeiro/empty-view.ts');
const {fetchFinanceCloud:read,saveFinanceCloud:save}=load('lib/financeiro/storage.ts');
const {futureFinanceView:view}=load('lib/financeiro/future-preview.ts');
const {planExpense91:plan}=load('lib/financeiro/plan91.ts');
const d='2026-12',j='2027-01',f='2027-02',get=()=>read(emptyFinanceView);
const revision=()=>session.get('dmp_finance_cloud_updated_at');
const create=doc=>plan(doc,view(doc,j,d,[]).data,{type:'EXPENSE_CREATE',name:'Operação isolada',kind:'VARIABLE',
 expectedAmount:50.25,competence:j,startCompetence:j,dueDay:15},j,d);
payload={...clone(emptyFinanceView),competences:{[d]:{status:'OPEN'}},currentCompetence:d,dsOpeningBalances:{[d]:0},
 expenses:[{id:'original',seriesId:'account',competence:d,name:'Mensal',kind:'RECURRING',dueDay:1,expectedAmount:20,payments:[]}]};
(async()=>{
 const base=await get(),version=revision(),v=view(base,j,d,[]).data;
 A.equal(writes,0);A.equal(version,stamp());
 const item=v.expenses.find(i=>i.competence===j);
 const next=plan(base,v,{type:'EXPENSE_UPDATE',id:item.id,name:item.name,kind:item.kind,expectedAmount:35,dueDay:6,scope:'CURRENT'},j,d);
 authorized=false;await A.rejects(save(next,version));A.equal(writes,0);authorized=true;
 await save(next,version);A.equal(writes,1);A.notEqual(revision(),version);
 const saved=clone(payload);
 await A.rejects(save(create(base),version),/FINANCE_CONFLICT/);
 A.equal(writes,1);A.deepEqual(payload,saved);
 session.clear();
 const reload=await get();
 for(const [m,expected] of [[d,20],[j,35],[f,20]]){
  const rows=view(reload,m,d,[]).data.expenses.filter(i=>i.competence===m);
  A.equal(rows.length,1);A.equal(rows[0].expectedAmount,expected);
 }
 const pending=create(reload),rev=revision();lost=true;
 await A.rejects(save(pending,rev),/connection interrupted/);
 await A.rejects(save(pending,rev),/FINANCE_CONFLICT/);
 const final=await get();
 A.equal(writes,2);A.equal(final.expenses.filter(i=>i.kind==='VARIABLE'&&i.competence===j).length,1);
 A.deepEqual(final.competences,base.competences);A.deepEqual(final.expenses[0],base.expenses[0]);
 A.deepEqual(final.dsOpeningBalances,base.dsOpeningBalances);A.equal(final.currentCompetence,d);
 console.log('PASS P91 • API, nuvem, sessão, histórico, versão concorrente, reabertura e resposta perdida sem duplicação.');
})().catch(e=>{console.error(e);process.exitCode=1;});
