'use strict';
const A=require('node:assert/strict');
const H=require('./p15-harness.cjs');
const day='2027-01-04', at=t=>Date.parse(day+'T'+t+':00-03:00');
const defaults={first:true,pending:true,before:30,after:30,pauseUntil:'',days:[1,2,3,4,5]};
let time, sent=[],history=new Set(),rev=1,mute=false,mode='ok',reads=0,warning='',removed=0,failAt=0;
const params={first:at('05:30'),last:at('19:30'),pending:1};
const now=Date.now;
const ok=rows=>({rows:rows||[]});
const pool={async query(query,args){
 const sql=query.trim().replace(/\s+/g,' ');
 if (sql.startsWith('DELETE FROM dmp_push_log94') || sql.startsWith('DELETE FROM dmp_push94 n USING'))return ok();
 if (sql.startsWith('UPDATE dmp_push94 n SET next_check')) {
   A.match(sql,/expires_at>NOW\(\)/); A.match(sql,/next_check<=NOW\(\)/);
   return ok([{revision:rev,warning,google_cipher:'sample',destination:'browserA',prefs:{...defaults,pauseUntil:mute?day:''},done:[...history]}]);
 }
 if(sql.startsWith('INSERT INTO dmp_push_log94')){
   A.match(sql,/ON CONFLICT DO NOTHING/);A.match(sql,/expires_at>NOW\(\)/);
   const [revision,d,k]=args;A.equal(d,day);
   if(revision!==rev||history.has(k))return ok();
   history.add(k);return ok([{kind:k}]);
 }
 if(sql.startsWith('UPDATE dmp_push94 SET next_check=$2')){
   if(args[0]===rev){warning=args[2];failAt=args[1].getTime()}return ok();
 }
 if(sql.includes("next_check='infinity'")){
   A.match(sql,/google_cipher=''/); A.match(sql,/subscription_cipher=''/);
   warning=args[1];return ok();
 }
 if(sql.includes("INTERVAL '15 minutes'"))return ok();
 if(sql==='DELETE FROM dmp_push94 WHERE revision=$1'){removed++;return ok()}
 throw Error('unrecognized test query');
}};
class GoogleRefreshError extends Error{reauth=true}
const load=H.loader({
 '@/lib/db':{pool},'@/lib/google-calendar':{GoogleRefreshError},
 '@/lib/widget/devices':{decryptGoogle:()=>'{}'},
 './store':{ready94:async()=>{},signing94:async()=>({})},
 './agenda':{agenda94:async(d,c)=>{
  reads++;A.equal(c,'sample');A.equal(d,day);
  if(mode==='revoked')rev++;
  if(mode==='offline')throw Error('synthetic');
  if(mode==='invalid')throw new GoogleRefreshError();
  return params;
 }},
 './push':{subscription94:()=>({}),destination94:()=>'browserA',transmit94:async(s,k,kind,until)=>{
   A.ok(until>time);sent.push(kind);return mode==='ok'?'accepted':mode;
 }}
});
const {run94}=load('lib/notifications94/worker.ts');
async function tick(t){time=at(t);await run94()}
async function test(){
 Date.now=()=>time;
 await tick('04:59');mute=true;await tick('05:00');mute=false;A.equal(reads,0);
 mode='offline';await tick('05:00');A.match(warning,/sem confirmação/);A.equal(failAt,at('05:01'));
 mode='revoked';await tick('05:01');A.equal(sent.length,0);
 mode='ok';await Promise.all([tick('05:02'),tick('05:02')]);A.deepEqual(sent,['first']);
 params.pending=0;await tick('20:00');A.deepEqual(sent,['first']);
 params.pending=1;mode='uncertain';await tick('20:01');await tick('20:02');
 A.deepEqual(sent,['first','pending']);A.match(warning,/confirmou/);
 history.clear();mode='expired';await tick('20:03');A.equal(removed,1);
 history.clear();mode='invalid';await tick('20:03');A.match(warning,/Reconecte/);
}
test().then(()=>console.log('PASS P94 ROTINA • pausa, agenda indisponível, revogação, concorrência, ausência de duplicação e autorização expirada.'))
 .catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{Date.now=now});
