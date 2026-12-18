'use strict';
const A=require('node:assert/strict'),{EventEmitter}=require('node:events');
const {backupChecksum}=require('../lib/backup-policy.cjs');
async function test(){
 const {daily}=await import('../scripts/backup-daily.mjs');
 async function scenario(mode,fail=false){
  const waits=[],messages=[],warnings=[],events=[];
  let current=null,opens=0,closed=0,inserts=0;
  if(mode==='recent')current={created_at:new Date()};
  const drop=()=>{throw Error('Connection terminated unexpectedly')};
  function makeClient(){
   const attempt=++opens;
   let pending=null,locked=false,verified=false;
   return Object.assign(new EventEmitter(),{
    async connect(){
     if(mode==='permanent')throw Object.assign(Error('private'),{code:'28P01'});
     if(mode==='exhaust'||(mode==='connect'&&attempt===1))drop();
    },
    async end(){closed++},
    async query(sql,args){
     events.push(sql);
     if(sql==='BEGIN'||sql.startsWith('CREATE'))return;
     if(sql==='ROLLBACK'){pending=null;return;}
     if(sql.includes('pg_advisory_xact_lock(6502, 2)')){locked=true;return;}
     A.ok(locked);
     if(sql.startsWith('SELECT created_at')){
      A.match(sql,/kind='AUTO'/);
      return {rows:current?[current]:[]};
     }
     if(sql.includes('FROM dmp_data')){
      if(mode==='read'&&attempt===1)throw Object.assign(Error('secret'),{code:'ECONNRESET'});
      return {rows:mode==='empty'?[]:[{id:'students',payload:[]},{id:'access_v1',payload:'private'},{id:'finance_pin_demo',payload:'private'}]};
     }
     if(sql.startsWith('INSERT')){
      inserts++;A.ok(!args[1].includes('private'));
      pending={payload:JSON.parse(args[1]),checksum:args[2],created_at:args[3]};
      const {checksum,...base}=pending.payload;
      A.equal(checksum,backupChecksum(base));A.equal(base.rowCount,1);
      return;
     }
     if(sql.startsWith('SELECT payload, checksum')){
      if(mode==='bad')pending.payload.rows=[];
      verified=true;return {rows:[pending]};
     }
     if(sql.startsWith('DELETE')){
      A.ok(verified);A.match(sql,/kind='AUTO'.*45 days/);return;
     }
     if(sql==='COMMIT'){
      if(mode==='before'&&attempt===1)drop();
      if(pending){A.ok(verified);current=pending;}
      if(mode==='after'&&attempt===1)drop();
      events.push('confirmed');return;
     }
     A.fail(sql);
    }
   });
  }
  const p=daily({makeClient,wait:async ms=>waits.push(ms),log:m=>{A.equal(events.at(-1),'confirmed');messages.push(m)},warn:m=>warnings.push(m)});
  if(fail)await A.rejects(p,mode==='bad'?/verification failed/:mode==='empty'?/Missing roster/:mode==='permanent'?/private/:/terminated/);
  else await p;
  A.equal(closed,opens);A.equal(messages.length,fail?0:1);A.equal(waits.length,warnings.length);
  A.ok(!JSON.stringify([messages,warnings]).includes('secret'));
  A.equal(!!current,!fail);
  if(mode==='exhaust')A.deepEqual(waits,[10000,30000,90000]);
  else if(['connect','read','before','after'].includes(mode))A.deepEqual(waits,[10000]);
  else A.deepEqual(waits,[]);
  if(mode==='after')A.equal(inserts,1);
  if(mode==='recent')A.equal(inserts,0);
  if(['bad','empty'].includes(mode)){A.ok(events.includes('ROLLBACK'));A.ok(!events.some(s=>s.startsWith('DELETE')));}
  console.log('PASS S8',mode);
 }
 for(const m of ['normal','recent','connect','read','before','after'])await scenario(m);
 for(const m of ['exhaust','permanent','bad','empty'])await scenario(m,true);
}
test().catch(e=>{console.error(e);process.exitCode=1});
