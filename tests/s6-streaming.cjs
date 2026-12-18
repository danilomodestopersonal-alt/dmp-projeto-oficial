'use strict';
const A=require('node:assert/strict'),H=require('./p15-harness.cjs');
Object.assign(process.env,{SPOTIFY_CLIENT_ID:'test',SPOTIFY_CLIENT_SECRET:'test',STRAVA_CLIENT_ID:'test',STRAVA_CLIENT_SECRET:'test'});
const req=(access='test',action='next')=>({cookies:{get:k=>({value:k==='spotify_access_token'?access:'synthetic-refresh'})},json:async()=>({action})});
const route=(network,allow=true)=>H.loader({'@/lib/auth':{isAuthorized:async()=>allow}},network)('app/api/spotify/player/route.ts');
const R=(data,status=200)=>Response.json(data,{status});
const limited=()=>new Response('',{status:429,headers:{'Retry-After':'67'}});
(async()=>{
 A.equal((await route(undefined,false).GET(req())).status,401);
 A.equal((await route(undefined).POST(req('test','unknown'))).status,400);
 for(const method of ['GET','POST']){
  for(const access of ['test',null]){
   let calls=0;
   const res=await route(async(url,init)=>{calls++;A.ok(init.signal);return limited()})[method](req(access));
   A.equal(res.status,429);A.equal(res.headers.get('Retry-After'),'67');A.equal(calls,1);
  }
  for(const response of [()=>R({},503),()=>R({}),()=>{throw Error('offline')}]){
   const res=await route(response)[method](req(null));A.equal(res.status,503);A.equal(res.cookies.get('spotify_refresh_token'),undefined);
  }
  A.equal((await route(()=>R({error:'invalid_grant'},400))[method](req(null))).status,401);
 }
 for(const action of ['play','pause','next','previous']){
  let calls=0;
  const res=await route(async(url,init)=>{calls++;A.ok(url.endsWith('/'+action));A.equal(init.method,['next','previous'].includes(action)?'POST':'PUT');return new Response(null,{status:204})}).POST(req('test',action));
  A.equal(res.status,200);A.equal(calls,1);
 }
 for(const fail of [false,true]){
  let calls=0;
  const res=await route(async(url,init)=>{
   calls++;if(calls===1)return R({},401);
   if(calls===2)return R({access_token:'renewed',refresh_token:'rotated'});
   A.equal(init.headers.Authorization,'Bearer renewed');
   if(fail)throw Error('offline');
   return R({item:{name:'track',duration_ms:1000,artists:[{name:'artist'}]},is_playing:true});
  }).GET(req());
  A.equal(calls,3);A.equal(res.status,fail?503:200);A.equal(res.cookies.get('spotify_refresh_token').value,'rotated');
  if(!fail)A.equal((await res.json()).track.name,'track');
 }
 A.equal((await route(()=>R({})).GET(req())).status,502);
 A.equal((await (await route(()=>new Response(null,{status:204})).GET(req())).json()).active,false);
 console.log('PASS Spotify authorization, controls, rate limit, transient failures and rotation');
 const ids=['9007199254740992','9007199254740993','9223372036854775807'];
 A.equal(Number(ids[0]),Number(ids[1]));
 const db={performance_v1:{version:1,activities:[],records:[],goals:[],assessments:[]}};
 let writes=0,mode='ok';
 const query=async(sql,args=[])=>{
  sql=sql.trim();if(sql.startsWith('SELECT pg_advisory')||['BEGIN','COMMIT','ROLLBACK'].includes(sql))return {rows:[]};
  if(sql.startsWith('SELECT'))return {rows:db[args[0]]?[{payload:structuredClone(db[args[0]])}]:[]};
  if(sql.startsWith('INSERT')){writes++;db[args[0]]=JSON.parse(args[1]);return {rows:[]};}throw Error('unexpected SQL');
 };
 const row=id=>'{"id":'+id+',"type":"Ride","name":"Treino 123","start_date_local":"2026-12-18T09:00:00","distance":1222.5,"moving_time":700}';
 const detail=[];
 const S=H.loader({'@/lib/db':{pool:{query,connect:async()=>({query,release(){}})}}},async(url,init)=>{
  A.ok(init.signal);const u=String(url);
  if(u.includes('/oauth/token'))return mode==='badtoken'?R({}):new Response('{"access_token":"test","refresh_token":"test","expires_at":4102444800,"athlete":{"id":9223372036854775807}}');
  if(u.includes('/athlete/activities'))return mode==='badlist'?R([{id:'wrong'}]):new Response('['+ids.map(row).join(',')+','+row('"123"')+']');
  if(u.includes('/activities/')){const id=u.split('/').at(-1);detail.push(id);return new Response(row(mode==='mismatch'?'777':id));}
  throw Error('Unexpected network');
 })('lib/strava.ts');
 const connection=await S.exchangeAuthorizationCode('test','https://example.invalid');
 A.equal(connection.athleteId,ids[2]);
 A.equal((await S.syncStrava()).added,4);A.deepEqual(detail,[...ids,'123']);
 A.equal((await S.syncStrava()).added,0);
 const items=db.performance_v1.activities;
 A.deepEqual(items.map(x=>x.externalId).sort(),[...ids,'123'].sort());
 A.ok(items.every(x=>x.distanceKm===1.223&&x.id==='strava-'+x.externalId));
 mode='mismatch';A.ok((await S.syncStrava()).detailWarning);A.equal(db.performance_v1.activities.length,4);
 const before=writes;mode='badlist';await A.rejects(S.syncStrava,/inválida/);
 mode='badtoken';await A.rejects(()=>S.getValidAccessToken({...connection,expiresAt:0}),/incompleta/);
 A.equal(writes,before);
 console.log('PASS Strava athlete and consecutive 64-bit activities, textual ID, detail matching, repeat sync and failed reads');
})().catch(e=>{console.error(e);process.exitCode=1});
