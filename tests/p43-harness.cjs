'use strict';
const H=require('./p42-harness.cjs'),A=require('node:assert/strict'),cp=require('node:child_process');
const BASE='ba414bd6fc2c7caf41610456bd87f2f597fc9013',STORE='dmp_absence_google_v1';
const at='2026-11-25T07:24:00Z',date='2026-11-25';
const people=()=>['Ana Sintetica','Beto Sintetico'].map((name,i)=>({id:'s'+i,name,status:'ACTIVE',sessions:[],workouts:[],assessments:[],phone:''}));
function fixture(when=date,ids=['s0'],recurring=false){const e={id:'test_'+when.replaceAll('-','')+'T130000Z',status:'confirmed',etag:'"e1"',summary:'Aula · Ana Sintetica'+(ids.length>1?' · Beto Sintetico':''),description:'Only synthetic',location:'Test',start:{dateTime:when+'T10:00:00-03:00'},end:{dateTime:when+'T11:00:00-03:00'},extendedProperties:{private:{foreign:'keep'}}};e.extendedProperties.private.dmpRosterV1=JSON.stringify({op:'initial',at:1,from:e.start.dateTime,scope:'single',eventId:e.id,ids,add:[],remove:[]});if(recurring){e.recurringEventId='series';e.originalStartTime=structuredClone(e.start)}return e;}
const snapshot=e=>({id:e.id,etag:e.etag,summary:e.summary,description:e.description,location:e.location,start:e.start.dateTime,end:e.end.dateTime});
function environment({initial,events=[fixture()],baseline=false,auth=true,origin=true,noGoogle=false,failGoogle=false}={}){
 let db=structuredClone(initial||{students:people()}),backup;const commands=[],calls=[],remote=new Map(events.map(e=>[e.id,structuredClone(e)]));remote.set('series',{id:'series',status:'confirmed',etag:'"parent"',recurrence:['RRULE:FREQ=WEEKLY']});
 const locks=new Map();async function query(sql,args=[]){commands.push({sql,args:structuredClone(args)});
  if(sql.includes('pg_advisory_lock(')){const key=args[0],q=locks.get(key)||[],prev=q.at(-1);let release;const p=new Promise(r=>release=r);q.push({p,release});locks.set(key,q);if(prev)await prev.p;return{rows:[]};}
  if(sql.includes('pg_advisory_unlock')){const q=locks.get(args[0]);q?.shift()?.release();if(!q?.length)locks.delete(args[0]);return{rows:[]};}
  if(sql.includes('pg_try_advisory_lock'))return{rows:[{locked:true}]};
  if(sql==='BEGIN')backup=structuredClone(db);if(sql==='ROLLBACK'&&backup)db=backup;if(sql==='COMMIT')backup=undefined;
  if(sql.startsWith('SELECT payload'))return{rows:db[args[0]]?[{payload:structuredClone(db[args[0]])}]:[]};
  if(sql.startsWith('INSERT'))db[args[0]]??=JSON.parse(args[1]);
  if(sql.startsWith('UPDATE')){if(sql.includes('jsonb_set')){db[args[0]]||={};const value=JSON.parse(args[2]);db[args[0]][args[1]]=sql.includes('(payload->$2)')?{...db[args[0]][args[1]],...value}:value;}else db[args[0]]=JSON.parse(args[1]);}
  return{rows:[]};
 }
 const network=async(url,init={})=>{const id=decodeURIComponent(url.split('/').at(-1)),method=init.method||'GET';calls.push({id,method});A.ok(remote.has(id),'Only fixture Google IDs');if(failGoogle)return new Response('',{status:503});let e=remote.get(id);if(method==='PATCH'){A.equal(init.headers['If-Match'],e.etag);e={...e,...JSON.parse(init.body),etag:'"next"'};remote.set(id,e);}else A.equal(method,'GET');return Response.json(e)};
 const load=H.loader({'@/lib/auth':{isAuthorized:async()=>auth},'@/lib/db':{pool:{query,connect:async()=>({query,release(){}})}},'@/lib/widget/devices':{sameOrigin:()=>origin},'@/lib/google-calendar':{googleConfigured:()=>true,getGoogleAccessToken:async()=>({accessToken:noGoogle?null:'synthetic'}),setGoogleCookies(){}},'next/server':{NextResponse:{json:H.json}}},network);
 const api=load('app/api/google/absence/route.ts',baseline?cp.execFileSync('git',['show',BASE+':app/api/google/absence/route.ts'],{encoding:'utf8'}):undefined),correction=load('app/api/students/attendance-correction/route.ts');
 const request=(body,sessionId)=>({url:'https://dmp.test/api',headers:new Headers({origin:'https://dmp.test'}),nextUrl:new URL('https://dmp.test/api?studentId=s0&sessionId='+sessionId),json:async()=>body});
 return{get db(){return db},commands,calls,remote,network,load,post:(event=snapshot(events[0]),studentId='s0',extra={})=>api.POST(request({action:'register',event,studentId,...extra})),preview:id=>correction.GET(request(undefined,id)),correct:body=>correction.POST(request(body)),pending:()=>api.GET(request())};
}
async function clock(value,fn){const RealDate=global.Date;global.Date=class extends RealDate{constructor(...args){super(...(args.length?args:[value]))}static now(){return new RealDate(value).getTime()}};try{return await fn()}finally{global.Date=RealDate}}
module.exports={...H,A,BASE,STORE,at,date,people,fixture,snapshot,environment,clock};
