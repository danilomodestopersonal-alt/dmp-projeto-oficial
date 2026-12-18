'use strict';
const A=require('node:assert/strict'),H=require('./p15-harness.cjs'),z=require('node:zlib');
const stamp='2026-12-18T12:00:00Z',month='2026-12';
const params=key=>({nextUrl:new URL('https://test.invalid/api/performance'+(key?'?homeMonth='+key:''))});
const all=Array.from({length:1096},(_,i)=>({
 id:'sample-'+i,externalId:String(90000+i),date:i<26?'2026-12-15':'2026-11-01',title:'Atividade '+i,
 source:'STRAVA',type:'CYCLING',cyclingKind:'SPEED',distanceKm:i+1,durationMinutes:60,notes:'Teste '.repeat(60)
}));
const orig={version:1,activities:all,gears:[{id:'b1'}],assessments:[{id:'private'}],goals:[{id:'private'}],records:[]};
let data=structuredClone(orig),reads=0,failed='',missing=false;
const query=async(sql,values)=>{
 reads++;A.match(sql,/^SELECT /);A.doesNotMatch(sql,/FOR UPDATE|INSERT|DELETE|UPDATE /);
 if(sql.includes('payload')){A.deepEqual(values,['performance_v1']);return {rows:missing?[]:[{payload:data,updated_at:stamp}]};}
 A.doesNotMatch(sql,/\*/);
 if(failed&&sql.includes(failed))throw Error('synthetic outage');
 if(sql.includes('dmp_backups'))return {rows:missing?[]:[{created_at:stamp}]};
 A.deepEqual(values,['students']);return {rows:[{updated_at:stamp}]};
};
const load=allow=>H.loader({'@/lib/auth':{isAuthorized:async()=>allow},'@/lib/db':{pool:{query}}});
const perf='app/api/performance/route.ts',health='app/api/settings/health/route.ts';
(async()=>{
 for(const f of [perf,health])A.equal((await load(false)(f).GET(params(month))).status,401);
 const api=load(true)(perf),status=load(true)(health);
 A.equal((await api.GET(params('2026-13'))).status,400);A.equal(reads,0);
 const full=await api.GET(params()),home=await api.GET(params(month));
 A.equal(full.status,200);A.equal(home.status,200);
 const a=await full.text(),b=await home.text(),v=JSON.parse(b);
 A.deepEqual(JSON.parse(a).data,orig);A.deepEqual(data,orig);
 A.deepEqual(v.data,{activities:all.slice(0,26),gears:orig.gears});A.equal(v.homeMonth,month);
 A.equal(v.updatedAt,undefined);A.equal(v.data.version,undefined);A.match(home.headers.get('cache-control'),/no-store/);
 const med=s=>{const values=[];for(let i=0;i<41;i++){const t=performance.now();JSON.parse(s);values.push(performance.now()-t)}return values.sort((x,y)=>x-y)[20].toFixed(3)};
 console.log('Synthetic full/month bytes',Buffer.byteLength(a),Buffer.byteLength(b),'gzip',z.gzipSync(a).length,z.gzipSync(b).length,'median JSON parse ms',med(a),med(b));
 data.activities.push({...all[0],id:'manual',date:'2027-01-01',cyclingKindSource:'MANUAL'});
 A.equal((await (await api.GET(params(month))).json()).data.activities.length,25);
 A.equal((await (await api.GET(params('2027-01'))).json()).data.activities[0].id,'manual');
 for(data of [{},null,{activities:[null]},{activities:[{date:'2026-12-15'}]}])A.equal((await api.GET(params(month))).status,503);
 missing=true;A.deepEqual((await (await api.GET(params(month))).json()).data.activities,[]);
 const get=async()=>await (await status.GET({})).json();
 A.deepEqual(await get(),{database:true,backup:true,updatedAt:stamp,latestBackup:null});
 missing=false;failed='dmp_backups';A.deepEqual(await get(),{database:true,backup:false,updatedAt:stamp,latestBackup:null});
 failed='dmp_data';A.deepEqual(await get(),{database:false,backup:true,updatedAt:null,latestBackup:stamp});
 failed='';A.deepEqual(await get(),{database:true,backup:true,updatedAt:stamp,latestBackup:stamp});
 console.log('PASS S7 read-only health, auth, metadata only, isolated failures, unchanged full history, global deduplication, month boundaries, empty vs malformed');
})().catch(e=>{console.error(e);process.exitCode=1});
