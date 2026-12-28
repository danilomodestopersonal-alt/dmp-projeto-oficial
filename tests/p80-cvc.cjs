'use strict';
// Fake DMP storage only. No connection to Mercado Pago, bank or database.
const A=require('node:assert/strict');
const {loader}=require('./p15-harness.cjs');
const {cvcInvoice80,cvcHidden80,suggestions80}=loader()('lib/mercado-pago/cvc80.ts');
const aug={id:'bill-a',competence:'2026-08',kind:'CARD',name:'Cartão CVC',expectedAmount:800,payments:[{id:'p',amount:140}]};
const dec={...aug,id:'bill-b',competence:'2026-12',payments:[]};
const tel={...aug,id:'bill-c',kind:'RECURRING',name:'Telefone',payments:[]};
const bills=[aug,dec,tel];
const ledger={version:1,expenses:bills,history:[{date:'2026-08-01',description:'Exemplo'}]};
const rows=new Map([['finance_v1',ledger],['mercado_pago_reconciliation_v1',{rules:{},decisions:{}}]]);
const baseline=structuredClone(rows);
const key='finance_v1_cvc_suggestions_202608';
const writes=[];
let tx,fail=false,queries=0;
async function query(sql,args=[]){
  queries++;
  sql=sql.trim();
  if(sql==='BEGIN'){A.equal(tx,undefined);tx=structuredClone(rows);return {};}
  if(sql==='COMMIT'){rows.set(key,tx.get(key));tx=undefined;return {};}
  if(sql==='ROLLBACK'){tx=undefined;return {};}
  if(sql.startsWith('SELECT payload FROM dmp_data')){
    A.equal(args[0],tx?'finance_v1':key);
    const payload=(tx||rows).get(args[0]);
    return {rows:payload?[{payload}]:[]};
  }
  if(sql.startsWith('INSERT INTO dmp_data(')){
    A.ok(tx);A.equal(args[0],key);A.match(sql,/ON CONFLICT/);
    if(fail)throw Error('test');
    writes.push(args[0]);tx.set(key,JSON.parse(args[1]));return {};
  }
  throw Error('Unexpected SQL');
}
const pool={query,connect:async()=>({query,release(){A.equal(tx,undefined);}})};
const api=loader({'@/lib/db':{pool},'@/lib/auth':{isAuthorized:async req=>Boolean(req.session)}})('app/api/finance/cvc-suggestions/route.ts');
const change=(body,session=true,site='same-origin')=>api.POST({session,headers:new Headers({'x-dmp-action':'cvc-suggestions','content-type':'application/json','sec-fetch-site':site}),json:async()=>body});
const read=async session=>{
  const reply=await api.GET({session});
  A.equal(reply.status,200);A.match(reply.headers.get('cache-control'),/no-store/);
  return (await reply.json()).preference;
};
async function main(){
  A.equal(cvcInvoice80(bills),aug.id);
  A.equal(cvcInvoice80([{...aug,name:'  Cartao   CVC ',expectedAmount:500}]),aug.id);
  for(const other of [[dec],[tel],[aug,{...aug,id:'a2'}],[aug,{...tel,id:aug.id}],[{...aug,kind:'VARIABLE'}],[{...aug,name:'Cartão CVC adicional'}]])
    A.equal(cvcInvoice80(other),'');
  const hide={expenseId:aug.id,hidden:true};
  A.equal((await api.GET({})).status,401);
  A.equal((await change(hide,false)).status,401);
  A.equal((await change(hide,true,'cross-site')).status,403);
  A.equal((await change({...hide,hidden:'true'})).status,400);
  A.equal(queries,0);
  A.equal(await read('desktop'),null);
  for(const expenseId of [dec.id,tel.id,'missing'])A.equal((await change({...hide,expenseId})).status,409);
  A.equal(writes.length,0);
  A.equal(cvcHidden80(aug.id,null,aug.id),aug.id);
  A.equal((await change({...hide,amount:999,id:'finance_v1'},'mobile')).status,200);
  const saved=await read('desktop');A.deepEqual(saved,hide);
  const hidden=cvcHidden80(aug.id,saved,'');
  A.deepEqual(suggestions80(bills,hidden,[]),[dec,tel]);
  A.deepEqual(suggestions80(bills,hidden,[tel.id,aug.id]),bills);
  A.equal(cvcHidden80('other',saved,''),'');
  const show={...hide,hidden:false};
  fail=true;A.equal((await change(show)).status,503);fail=false;
  A.deepEqual(await read('mobile'),hide);
  A.equal((await change(show,'desktop')).status,200);
  const back=await read('mobile');A.deepEqual(back,show);
  A.deepEqual(suggestions80(bills,cvcHidden80(aug.id,back,aug.id),[]),bills);
  A.deepEqual(writes,[key,key]);rows.delete(key);A.deepEqual(rows,baseline);
  console.log('PASS P80 • preferência CVC compartilhada, reversível e restrita a agosto. Erros, histórico, pagamentos e conciliações preservados.');
}
main().catch(error=>{console.error(error);process.exitCode=1;});
