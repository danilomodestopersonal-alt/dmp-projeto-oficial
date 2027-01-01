'use strict';
const A=require('node:assert/strict');
const H=require('./p15-harness.cjs');
const day='2027-01-04',at=t=>Date.parse(day+'T'+t+':00-03:00'),realNow=Date.now;
let rev=1, time, saved, next, mode, agenda, lookups, warned, removed;
const log=new Set(),messages=[];
const roster=[{id:'a1',name:'Exemplo',status:'ACTIVE',workouts:[],assessments:[],sessions:[],birthDate:'1985-01-04'}];
const empty={version:1,personalInvoices:[],expenses:[],extraExpenses:[],dsReceipts:{},competences:{}};
const model={...empty,
 personalInvoices:[{id:'a',studentName:'Teste',competence:'2027-01',dueDay:4,expectedAmount:30,payments:[{id:'x',date:day,amount:10}]}],
 expenses:[{id:'b',name:'Conta',competence:'2027-01',dueDay:3,expectedAmount:30,payments:[]}]};
const result=(rows=[])=>({rows});
const pool={async query(query,params){
 const sql=query.trim().replace(/\s+/g,' ');
 if(sql.startsWith('DELETE FROM dmp_push_log94') || sql.startsWith('DELETE FROM dmp_push94 n USING'))return result();
 if(sql.startsWith('UPDATE dmp_push94 n SET next_check')){
   A.match(sql,/s.expires_at>NOW/);return result([{revision:rev,destination:'device',prefs:saved,
    done:[...log],google_cipher:saved.first?'with-google':'',warning:warned}]);
 }
 if(sql.includes('FROM dmp_data')){
   if(!sql.includes('finance_v1'))return result([{payload:roster}]);
   lookups++;if(mode==='revoked')rev++;
   if(mode==='broken')throw Error('failure');
   return result([{payload:mode==='empty'?empty:model}]);
 }
 if(sql.startsWith('INSERT INTO dmp_push_log94')){
   A.match(sql,/n.revision=\$1 AND s.expires_at>NOW/);
   const [revision,d,kind]=params;A.equal(d,day);
   if(revision!==rev||log.has(kind))return result();
   log.add(kind);return result([{kind}]);
 }
 if(sql.startsWith('UPDATE dmp_push94 SET next_check=$2')){
   if(params[0]===rev){next=params[1].getTime();warned=params[2]}return result();
 }
 if(sql.startsWith("UPDATE dmp_push94 SET google_cipher=''")){
   saved=JSON.parse(params[1]);warned=params[3];return result();
 }
 if(sql==='DELETE FROM dmp_push94 WHERE revision=$1'){removed=true;return result()}
 throw Error('unexpected query');
}};
class GoogleRefreshError extends Error{reauth=true}
const load=H.loader({
 '@/lib/db':{pool},'@/lib/google-calendar':{GoogleRefreshError},
 '@/lib/widget/devices':{decryptGoogle:()=>'{}'},
 './store':{ready94:async()=>{},signing94:async()=>({})},
 './agenda':{agenda94:async(d,c)=>{
   agenda++;A.equal(c,'with-google');if(mode==='reauth')throw new GoogleRefreshError();
   return {first:at('08:43'),last:null,pending:0};
 }},
 './push':{subscription94:()=>({}),destination94:()=>'device',transmit94:async(_sub,_keys,kind,until)=>{
   A.ok(until>time);messages.push(kind);if(mode==='partial')rev++;
   return ['expired','uncertain'].includes(mode)?mode:'accepted';
 }}
});
const {run94}=load('lib/notifications94/worker.ts');
const {defaults94,defaults95,defaults96}=load('lib/notifications94/policy.ts');
function reset(separate=false){
  saved={...defaults94,finance:{...defaults96,time:'08:13',feeDue:true,received:true,billLate:true,weekly:true,weekday:1,mode:separate?'separate':'summary'}};
  next=0;log.clear();messages.length=0;agenda=lookups=0;warned='';mode='ok';removed=false;rev++;
}
async function tick(t){time=at(t);await run94()}
async function test(){
 Date.now=()=>time;
 reset();await tick('04:59');await tick('08:00');A.equal(next,at('08:13'));A.equal(lookups,0);
 saved.pauseUntil=day;await tick('08:13');A.equal(lookups,0);saved.pauseUntil='';
 saved.days=[2];await tick('08:13');A.equal(lookups,0);saved.days=[1];
 await Promise.all([tick('08:13'),tick('08:13')]);A.deepEqual(messages,['financeSummary']);A.equal(agenda,0);
 saved.finance.mode='separate';rev++;await tick('08:14');A.deepEqual(messages,['financeSummary']);
 reset(true);await tick('08:13');A.deepEqual(messages,['feeDue','received','billLate','weekly']);A.equal(agenda,0);
 reset(true);mode='partial';await tick('08:13');A.deepEqual(messages,['feeDue']);
 reset();mode='empty';saved.finance.weekday=5;await tick('08:13');A.deepEqual(messages,[]);
 reset(true);mode='empty';await tick('08:13');A.deepEqual(messages,['weekly']);
 reset();saved.finance={...defaults96,weekly:true,weekday:5,time:'08:13'};await tick('08:13');A.equal(lookups,0);
 reset();mode='revoked';await tick('08:13');A.deepEqual(messages,[]);A.equal(log.size,0);
 reset();mode='expired';await tick('08:13');A.equal(removed,true);
 reset();mode='uncertain';await tick('08:13');await tick('08:14');A.equal(messages.length,1);A.match(warned,/confirmou/);
 reset();mode='broken';saved.first=true;saved.students={...defaults95,birthday:true,time:'08:13'};
 await tick('08:13');A.equal(next,at('08:14'));A.deepEqual(messages,['summary','first']);
 mode='ok';await tick('08:14');A.deepEqual(messages,['summary','first','financeSummary']);
 reset();saved.first=true;mode='reauth';await tick('08:13');A.deepEqual(messages,['financeSummary']);A.equal(saved.first,false);A.equal(saved.finance.received,true);
 reset();await tick('08:18');await tick('21:00');A.equal(lookups,0);
}
test().then(()=>console.log('PASS P96 ROTINA • resumo, avisos individuais, pausa, agenda, concorrência e repetição.'))
.catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{Date.now=realNow});
