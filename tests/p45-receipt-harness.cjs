'use strict';
const H=require('./p15-harness.cjs'),A=require('node:assert/strict');
const edit=H.loader()('lib/financeiro/receipt-edit.ts');
const fixture=()=>({version:1,currentCompetence:'2026-12',competences:{'2026-11':{status:'CLOSED'},'2026-12':{status:'OPEN'}},dsPercent:50,rankingByCompetence:{},eventsByCompetence:{},personalInvoices:[],dsKids:[],dsReceipts:{},expenses:[],extraExpenses:[],categories:[],history:[],otherReceipts:[{id:'synthetic-receipt-1',fingerprint:'synthetic-original-1',competence:'2026-12',date:'2026-12-04',amount:125.40,description:'Descrição original',note:'Observação original',mercadoPago:{payerName:'Pessoa Sintética'}},{id:'synthetic-receipt-2',fingerprint:'synthetic-original-2',competence:'2026-12',date:'2026-12-03',amount:20,description:''}]});
// Same transaction/concurrency fixture already used by P41, targeting the new real route.
let source=H.read('tests/p41-harness.cjs').replace("'app/api/finance/invoice-cancellation/route.ts'","'app/api/finance/other-receipt/route.ts'").replaceAll("'x-dmp-action':'invoice-cancellation'","'x-dmp-action':'other-receipt-edit'");
source=source.replace("'@/lib/auth':{isAuthorized:async()=>db.authorized}","'@/lib/widget/devices':{sameOrigin:()=>db.origin!==false},'@/lib/auth':{isAuthorized:async()=>db.authorized}");
const mod={exports:{}};new Function('require','module',source)(id=>id==='./p15-harness.cjs'?H:require(id),mod);
const database=(data=fixture())=>mod.exports.database(data);
let next=0;const command=d=>({receiptId:d.otherReceipts[0].id,description:'Descrição revisada',note:'Observação revisada',expectedReceipt:edit.receiptRevision(d.otherReceipts[0]),operationId:'p45-receipt-operation-'+(++next),confirmed:true});
module.exports={...edit,fixture,database,command,H,A};
