'use strict';
const A=require('node:assert/strict'),H=require('./p15-harness.cjs');
process.env.MERCADO_PAGO_ACCESS_TOKEN='SYNTHETIC_ONLY';
const file='app/api/mercado-pago/route.ts';
const source=H.read(file)+'\nexport const diagnostics={loadState,loadFinance,createReport,withReportLock,buildOverview,listReports,ensureConfig,configBody};';
const STATE='mercado_pago_reconciliation_v1';
const empty=()=>({version:1,rules:{},decisions:{},tasks:{}});
function fake(initial=empty()){
 let stored=initial==='MISSING'?undefined:structuredClone(initial),locked=false,held=0,writes=0,fail=false;
 const query=async(sql,args=[])=>{
  if(fail)throw Error('synthetic database failure');
  if(sql.startsWith('SELECT 1 FROM dmp_data'))return {rows:[{exists:true}]};
  if(sql.includes('SELECT payload'))return {rows:args[0]===STATE?(stored===undefined?[]:[{payload:structuredClone(stored)}]):[]};
  if(sql.includes('INSERT INTO dmp_data')){A.equal(args[0],STATE);if(!sql.includes('DO NOTHING')||stored===undefined){stored=JSON.parse(args[1]);writes++;};return {rows:[]};}
  throw Error('Unexpected query '+sql);
 };
 return {pool:{query,async connect(){let owns=false;held++;return {async query(sql,args){
  if(sql==='BEGIN')return {rows:[]};
  if(sql.includes('pg_try_advisory_xact_lock')){A.deepEqual(args,[683125,65]);if(locked)return {rows:[{acquired:false}]};locked=owns=true;return {rows:[{acquired:true}]};}
  if(sql==='COMMIT'||sql==='ROLLBACK'){if(owns)locked=owns=false;return {rows:[]};}return query(sql,args);
 },release(){if(owns)locked=false;held--;}}}},get state(){return structuredClone(stored)},get held(){return held},get writes(){return writes},fail(){fail=true}};
}
const route=(db,network=()=>{throw Error('network forbidden')})=>H.loader({'@/lib/db':{pool:db.pool},'@/lib/auth':{isAuthorized:async()=>true}},network)(file,source);
const R=(body,status=200)=>Response.json(body,{status});
(async()=>{
 const bad=fake();bad.fail();
 await A.rejects(route(bad).diagnostics.loadState,/database failure/);
 await A.rejects(route(bad).diagnostics.loadFinance,/database failure/);
 A.equal(bad.writes,0);
 for(const invalid of [null,[],{}, {version:1,rules:[],decisions:{},tasks:{}}])await A.rejects(route(fake(invalid)).diagnostics.loadState,/Estado Mercado Pago/);
 A.deepEqual(await route(fake('MISSING')).diagnostics.loadState(),empty());
 console.log('PASS state and finance read errors propagate; malformed state rejected; no writes');
 for(const code of [404,429,503]) {
  const db=fake(),api=route(db,async()=>R({},code));
  await A.rejects(()=>api.diagnostics.listReports('settlement'));
  A.equal(db.writes,0);
 }
 await A.rejects(()=>route(fake(),async()=>R({unexpected:true})).diagnostics.listReports('release'),/inválida/);
 A.deepEqual(await route(fake(),async()=>R([])).diagnostics.listReports('release'),[]);
 let configPosts=0;
 await A.rejects(()=>route(fake(),async(url,init)=>{if(init.method==='POST')configPosts++;return R({},503)}).diagnostics.ensureConfig('release'));
 A.equal(configPosts,0);
 console.log('PASS failed/malformed report lists not empty; failed configuration read not a create');
 const db=fake({...empty(),rules:{keep:{label:'keep'}},decisions:{keep:{target:'IGNORE'}}});
 let posts=0;
 const api=route(db,async(url,init)=>{
  A.ok(init.signal);if(init.method==='GET')return R([]);
  A.equal(init.method,'POST');posts++;A.ok(db.state.lastReportRequestAtByKind.settlement);throw Error('synthetic response lost');
 }).diagnostics;
 await A.rejects(()=>api.withReportLock(async()=>api.createReport('settlement',await api.loadState(),true)),/response lost/);
 const second=await api.withReportLock(async()=>api.createReport('settlement',await api.loadState(),true));
 A.equal(second.reason,'cooldown');A.equal(posts,1);A.equal(db.held,0);
 A.equal(db.state.rules.keep.label,'keep');A.equal(db.state.decisions.keep.target,'IGNORE');
 console.log('PASS ambiguous report request persisted before POST; retry blocked; rules and decisions kept');
 let resolve,entered;
 const gate=new Promise(r=>resolve=r),ready=new Promise(r=>entered=r);
 const one=api.withReportLock(async()=>{entered();await gate;return 'ok'});
 await ready;
 await A.rejects(()=>api.withReportLock(()=>{throw Error('must not run')}),/sincronização em andamento/);
 resolve();A.equal(await one,'ok');A.equal(db.held,0);
 A.equal(await api.withReportLock(async()=>42),42);
 console.log('PASS concurrent request denied; release after success and failure');
 const read=fake();
 const response=await route(read,async(url,init)=>{A.equal(init.method,'GET');return R(url.endsWith('/list')?[]:{})}).GET({});
 A.equal(response.status,200);A.equal(read.writes,0);A.equal(read.held,0);
 const invalid=await route(read).POST({json:async()=>{throw Error('invalid JSON')}});
 A.equal(invalid.status,400);A.equal(read.writes,0);
 console.log('PASS GET never runs migration or writes; invalid POST never syncs');
 const full=fake();
 let providerPosts=0,enteredPost,releasePost;
 const arrived=new Promise(r=>enteredPost=r),hold=new Promise(r=>releasePost=r);
 let fullRoute;
 fullRoute=route(full,async(url,init)=>{
  const kind=url.includes('settlement_report')?'settlement':'release';
  if(url.endsWith('/config'))return R(fullRoute.diagnostics.configBody(kind));
  if(url.endsWith('/list'))return R([]);
  A.equal(init.method,'POST');providerPosts++;
  if(kind==='settlement'){enteredPost();await hold;return R({error:'rate_limited'},429);}
  throw Error('Second provider request despite quota protection');
 });
 const req={json:async()=>({action:'sync',force:true}),headers:new Headers()};
 const first=fullRoute.POST(req);await arrived;
 const overlap=await fullRoute.POST(req);A.equal(overlap.status,409);
 releasePost();const firstResult=await first;A.equal(firstResult.status,202);
 const result=await firstResult.json();A.equal(result.protected,true);A.equal(result.reports.length,2);
 A.equal(providerPosts,1);A.ok(full.state.quotaBlockedUntil);A.equal(full.held,0);
 console.log('PASS concurrent real POST flow: one provider request; quota 429 protects both reports');

})().catch(e=>{console.error(e);process.exitCode=1});
