'use strict';
const A = require('node:assert/strict');
const vm=require('node:vm');
const {NextRequest}=require('next/server');
const H = require('./p15-harness.cjs');
const day='2027-01-04',at=t=>Date.parse(day+'T'+t+':00-03:00');
const {defaults94,defaults95,preferences94,selected95,studentWindow95,studentKinds95}=H.loader()('lib/notifications94/policy.ts');
const {widgetReturn}=H.loader()('lib/widget/links.ts');
const students={...defaults95,birthday:true,missingAssessment:true,time:'06:13'};
const prefs={...defaults94,students};
A.deepEqual(preferences94(defaults94),defaults94);
A.deepEqual(selected95(defaults95),[]);
A.deepEqual(preferences94({...prefs,students:{...students,name:'ignore'}}),prefs);
A.equal(preferences94({...prefs,students:null}),null);
for (const change of [{renew:1},{time:'08:2'},{time:'04:59'},{time:'21:00'},{mode:'yes'},
 {leadPlan:90},{leadAssessment:0},{assessmentDays:65},{absenceCount:1}]){
 A.equal(preferences94({...prefs,students:{...students,...change}}),null);
}
const due=(t,other={})=>studentWindow95({...prefs,...other},day,at(t));
A.equal(due('05:00').due,at('06:13'));
A.equal(due('06:14').until,at('06:18'));
A.equal(due('06:18'),null);
A.equal(due('06:13',{pauseUntil:day}),null);
A.equal(due('06:13',{days:[0]}),null);
A.equal(due('06:13',{students:defaults95}),null);
A.equal(due('20:59',{students:{...students,time:'20:59'}}).until,at('21:00'));
A.equal(widgetReturn('/app/avisos'),'/app/avisos');
for(const unsafe of ['/app/avisos?tipo=renew&next=bad','/app/avisos?tipo=unknown','//example.invalid/app/avisos','/app/avisos/../login'])
 A.equal(widgetReturn(unsafe),'/app');
async function push(){
 const listeners={},shown=[],opened=[];
 class Fake extends Date{constructor(){super(at('06:13'))}static now(){return at('06:13')}}
 const self={location:{origin:'https://dmp.invalid'},addEventListener(n,fn){listeners[n]=fn},
  registration:{async showNotification(title,opts){shown.push({title,...opts})}},
  clients:{async openWindow(url){opened.push(url)}}};
 vm.runInNewContext(H.read('public/dmp-push94.js'),{self,Date:Fake,Intl,URL});
 async function fire(key,event){const jobs=[];listeners[key]({...event,waitUntil:p=>jobs.push(p)});await Promise.all(jobs)}
 const send=kind=>fire('push',{data:{json:()=>({day,kind,until:at('06:15'),student:'privado',url:'x.invalid'})}});
 for (const bad of ['__proto__','constructor','prototype','https://x.invalid/',1,['renew']])await send(bad);
 A.equal(shown.length,0);
 for(const kind of ['summary',...studentKinds95]){
  await send(kind);const n=shown.at(-1);
  A.equal(n.data.kind,kind);A.deepEqual(Object.keys(n.data).sort(),['day','kind']);
  await fire('notificationclick',{notification:{data:n.data,close(){}}});
  const dest='/app/avisos?tipo='+kind;A.equal(opened.at(-1),self.location.origin+dest);
  A.equal(widgetReturn(dest),dest);
 }
 A.equal(new Set(shown.map(x=>x.tag)).size,8);A.doesNotMatch(JSON.stringify(shown),/privado|x\.invalid/);
}
async function api(){
 let authorized=false,session=true,broken=false,reads=0,save;
 const pool={async query(q){
  reads++;
  if(q.includes('FROM dmp_data')){
   if(broken)throw Error('hidden');
   return {rows:[{payload:[{name:'Exemplo',id:'1',status:'ACTIVE',workouts:[],assessments:[],sessions:[],notes:'privado'}]}]};
  }
  A.match(q,/s.expires_at>NOW/);return {rows:session?[{prefs}]:[]};
 }};
 const load=H.loader({
  '@/lib/db':{pool},'@/lib/auth':{isAuthorized:async()=>authorized,browserMutationAllowed:()=>true},
  '@/lib/google-calendar':{googleConfigured:()=>false},
  '@/lib/notifications94/push':{subscription94:()=>({})},
  '@/lib/notifications94/store':{ready94:async()=>{},enable94:async(...args)=>{save=args;return true},status94:async()=>({active:true})}
 });
 const {GET}=load('app/api/settings/notifications/today/route.ts');
 const {POST}=load('app/api/settings/notifications/route.ts');
 const origin='https://dmp.invalid';
 const req=body=>new NextRequest(origin+'/api/settings/notifications'+(body?'':'/today'),{
   method:body?'POST':'GET',headers:{origin,cookie:'dmp_session=abc','content-type':'application/json','sec-fetch-site':'same-origin'},
   ...(body?{body:JSON.stringify(body)}:{})});
 const post=p=>POST(req({action:'save',prefs:p}));
 A.equal((await GET(req())).status,401);A.equal(reads,0);
 authorized=true;
 A.equal((await post({...prefs,first:true})).status,409);
 A.equal((await post({...prefs,students:defaults95})).status,400);
 A.equal((await post(prefs)).status,200);A.equal(save[1],'');A.deepEqual(save[3],prefs);
 const response=await GET(req());A.equal(response.status,200);A.match(response.headers.get('cache-control'),/no-store/);
 const body=await response.json();A.deepEqual(body.selected,['birthday','missingAssessment']);
 A.equal(body.items.length,2);A.doesNotMatch(JSON.stringify(body),/privado|token_hash/);
 session=false;A.equal((await GET(req())).status,401);
 broken=true;const failed=await GET(req());A.equal(failed.status,503);A.doesNotMatch(await failed.text(),/hidden/);
}
Promise.all([api(),push()]).then(()=>console.log('PASS P95 CENTRAL • compatibilidade, lista protegida, horários, privacidade e abertura dos avisos.'))
.catch(e=>{console.error(e);process.exitCode=1});
