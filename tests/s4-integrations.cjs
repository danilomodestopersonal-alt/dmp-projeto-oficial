'use strict';
const A=require('node:assert/strict'),H=require('./p15-harness.cjs');
const date='2026-12-18',refresh='synthetic-refresh',direct='synthetic-access',renewed='synthetic-new';
Object.assign(process.env,{GOOGLE_CLIENT_ID:'test-only',GOOGLE_CLIENT_SECRET:'test-only',TODOIST_API_TOKEN:'test-only'});
const auth={'@/lib/auth':{isAuthorized:async()=>true},'@/lib/db':{pool:{query(){throw Error('DB access forbidden')}}}};
const req=(cookies={},params='date='+date+'&days=1')=>({cookies:{get:k=>cookies[k]?{value:cookies[k]}:undefined},nextUrl:new URL('https://synthetic.invalid/?'+params),headers:new Headers()});
const R=(data,status=200)=>Response.json(data,{status});
const path='app/api/google/calendar/route.ts';
const route=network=>H.loader(auth,network)(path);
const token=()=>R({access_token:renewed,expires_in:3600,refresh_token:'test-new-refresh'});
const ev=id=>({id,summary:'Sintético',start:{dateTime:date+'T06:00:00-03:00'},end:{dateTime:date+'T07:00:00-03:00'}});
(async()=>{
 for(const [status,error] of [[429,'rate_limit'],[503,'temporary'],[400,'invalid_client'],[401,'unauthorized']]){
  const r=await route(async(url,init)=>{A.equal(String(url),'https://oauth2.googleapis.com/token');A.ok(init.signal);return R({error},status)}).GET(req({dmp_google_refresh:refresh}));
  A.equal(r.status,503);A.equal(r.cookies.get('dmp_google_refresh'),undefined);A.equal(r.cookies.get('dmp_google_access'),undefined);
 }
 const invalid=await route(async()=>R({error:'invalid_grant'},400)).GET(req({dmp_google_refresh:refresh}));
 A.equal(invalid.status,401);A.equal(invalid.cookies.get('dmp_google_refresh').value,'');A.equal((await invalid.json()).error,'reauth_required');
 for(const network of [async()=>{throw Error('timeout')},async()=>R({unexpected:'shape'}),async()=>R({access_token:'x',expires_in:0})]){
  const r=await route(network).GET(req({dmp_google_refresh:refresh}));A.equal(r.status,503);A.equal(r.cookies.get('dmp_google_refresh'),undefined);
 }
 let calls=[];
 const success=await route(async(url,init)=>{calls.push([String(url),init.method||'GET',init.headers.authorization]);if(String(url).includes('oauth2.googleapis.com'))return token();return init.headers.authorization==='Bearer '+direct?R({},401):R({items:[ev('one')]});}).GET(req({dmp_google_access:direct,dmp_google_refresh:refresh}));
 A.equal(success.status,200);A.equal((await success.json()).events.length,1);A.equal(success.cookies.get('dmp_google_access').value,renewed);A.equal(success.cookies.get('dmp_google_refresh').value,'test-new-refresh');A.deepEqual(calls.map(c=>c[1]),['GET','POST','GET']);
 let refreshes=0;
 const unavailable=await route(async(url)=>{if(String(url).includes('oauth2.googleapis.com')){refreshes++;return token();}return R({},401);}).GET(req({dmp_google_access:direct,dmp_google_refresh:refresh}));
 A.equal(unavailable.status,502);A.equal(refreshes,1);A.equal(unavailable.cookies.get('dmp_google_refresh').value,'test-new-refresh');
 const without=await route(async()=>R({},401)).GET(req({dmp_google_access:direct}));A.equal(without.status,401);
 let pages=0;
 const paginated=await route(async()=>{pages++;return R({items:[ev('p'+pages)],...(pages===1?{nextPageToken:'two'}:{})});}).GET(req({dmp_google_access:direct}));
 A.equal(paginated.status,200);A.equal((await paginated.json()).events.length,2);
 pages=0;
 const repeated=await route(async()=>{pages++;return R({items:[ev('p'+pages)],nextPageToken:'same'});}).GET(req({dmp_google_access:direct}));
 A.equal(repeated.status,503);A.equal(pages,2);A.equal((await repeated.json()).events,undefined);
 pages=0;
 const capped=await route(async()=>{pages++;return R({items:[],nextPageToken:'page'+pages});}).GET(req({dmp_google_access:direct}));
 A.equal(capped.status,503);A.equal(pages,20);
 const malformed=await route(async()=>R({unexpected:'shape'})).GET(req({dmp_google_access:direct}));A.equal(malformed.status,502);
 // Concurrent series reads after the list: one refresh shared by all four workers.
 refreshes=0;const parents=['a','b','c','d'];
 const series=await route(async(url,init)=>{if(String(url).includes('oauth2.googleapis.com')){refreshes++;await new Promise(r=>setTimeout(r,10));return token();} const u=new URL(url);
 if(u.pathname.endsWith('/events'))return R({items:parents.map(id=>({...ev('child-'+id),recurringEventId:id}))});
 return init.headers.authorization==='Bearer '+direct?R({},401):R({id:u.pathname.split('/').at(-1)});
 }).GET(req({dmp_google_access:direct,dmp_google_refresh:refresh}));
 A.equal(series.status,200);A.equal(refreshes,1);A.equal((await series.json()).events.length,4);
 const notes='app/api/notes/route.ts',loadNotes=network=>H.loader(auth,network)(notes,H.read(notes)+'\nexport {allPages};');
 A.deepEqual(await loadNotes(async()=>R({results:[],next_cursor:null})).allPages('/tasks'),[]);
 A.deepEqual(await loadNotes(async()=>R([{id:'test'}])).allPages('/tasks'),[{id:'test'}]);
 await A.rejects(loadNotes(async()=>R({unexpected:'shape'})).allPages('/tasks'),/inválida/);
 await A.rejects(loadNotes(async()=>R(null)).allPages('/tasks'),/inválida/);
 pages=0;
 await A.rejects(loadNotes(async()=>{pages++;return R({results:[{id:'test'}],next_cursor:'same'});}).allPages('/tasks'),/incompleta/);A.equal(pages,2);
 pages=0;
 await A.rejects(loadNotes(async()=>{pages++;return R({results:[],next_cursor:'p'+pages});}).allPages('/tasks'),/incompleta/);A.equal(pages,50);
 pages=0;
 const todo=await loadNotes(async(url,init)=>{A.ok(init.signal);A.equal(init.method,undefined);pages++;return R({results:[{id:String(pages)}],next_cursor:pages===1?'two':null});}).allPages('/tasks');A.deepEqual(todo,[{id:'1'},{id:'2'}]);
 // Actual Notes GET must abort before Google side effects if collection is invalid.
 const requestTrace=[];
 const notesApi=H.loader(auth,async(url,init)=>{
   requestTrace.push([new URL(url).pathname,init.method||'GET']);
   A.ok(String(url).startsWith('https://api.todoist.com/api/v1/'));
   return String(url).includes('/projects?')?R({results:[{id:'inbox-test',inbox_project:true}],next_cursor:null}):R({unexpected:'shape'});
 })(notes);
 const noteError=await notesApi.GET(req());
 A.equal(noteError.status,502);
 A.deepEqual(requestTrace,[['/api/v1/projects','GET'],['/api/v1/tasks','GET']]);
 console.log('PASS S4 • Google transitório, reconexão definitiva, refresh único, séries concorrentes, paginação íntegra, falha sem apagamento; Todoist formato, timeout, paginação limitada e cursor repetido.');
})().catch(e=>{console.error(e);process.exitCode=1});
