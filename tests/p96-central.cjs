'use strict';
const A = require('node:assert/strict');
const vm=require('node:vm');
const {NextRequest}=require('next/server');
const H = require('./p15-harness.cjs');
const day='2027-01-04',at=t=>Date.parse(day+'T'+t+':00-03:00');
const {defaults94,defaults95,defaults96,preferences94,selected96,enabled95,financeWindow96,financeKinds96}=H.loader()('lib/notifications94/policy.ts');
const {widgetReturn}=H.loader()('lib/widget/links.ts');
const finance={...defaults96,feeDue:true,billLate:true,time:'06:13'};
const prefs={...defaults94,finance};
const legacy={...defaults94,students:{...defaults95,renew:true}};
A.deepEqual(preferences94(defaults94),defaults94);
A.deepEqual(preferences94(legacy),legacy);
A.deepEqual(selected96(defaults96),[]);
A.equal(enabled95(prefs),true);
A.deepEqual(preferences94({...prefs,finance:{...finance,title:'ignore',amount:100}}),prefs);
A.equal(preferences94({...prefs,finance:null}),null);
A.equal(preferences94({...prefs,days:[1],finance:{...finance,weekly:true,weekday:2}}),null);
for(const change of [{feeDue:1},{billDue:'true'},{received:undefined},{time:'08:2'},{time:'04:59'},{time:'21:00'},
 {mode:'other'},{lead:2},{lead:'3'},{weekday:-1},{weekday:7},{weekday:3.5}])
 A.equal(preferences94({...prefs,finance:{...finance,...change}}),null);
for(const lead of [0,1,3,5,7]) A.equal(preferences94({...prefs,finance:{...finance,lead}}).finance.lead,lead);
const due=(t,other={})=>financeWindow96({...prefs,...other},day,at(t));
A.equal(due('05:00').due,at('06:13'));
A.equal(due('06:14').until,at('06:18'));
A.equal(due('06:18'),null);
A.equal(due('06:13',{pauseUntil:day}),null);
A.equal(due('06:13',{days:[0]}),null);
A.equal(due('06:13',{finance:defaults96}),null);
A.equal(due('20:59',{finance:{...finance,time:'20:59'}}).until,at('21:00'));
A.equal(widgetReturn('/app?avisosFinanceiros=1'),'/app?avisosFinanceiros=1');
for(const unsafe of ['/app?avisosFinanceiros=weekly&next=bad','/app?avisosFinanceiros=unknown','//example.invalid/app?avisosFinanceiros=received','/app?avisosFinanceiros=../login'])
 A.equal(widgetReturn(unsafe),'/app');
async function push(){
 const listeners={},shown=[],opened=[];
 class Fake extends Date{constructor(){super(at('06:13'))}static now(){return at('06:13')}}
 const self={location:{origin:'https://dmp.invalid'},addEventListener(n,fn){listeners[n]=fn},
  registration:{async showNotification(title,opts){shown.push({title,...opts})}},
  clients:{async openWindow(url){opened.push(url)}}};
 vm.runInNewContext(H.read('public/dmp-push94.js'),{self,Date:Fake,Intl,URL});
 async function fire(key,event){const jobs=[];listeners[key]({...event,waitUntil:p=>jobs.push(p)});await Promise.all(jobs)}
 const send=kind=>fire('push',{data:{json:()=>({day,kind,until:at('06:15'),student:'privado',amount:1234.56,url:'x.invalid'})}});
 for (const bad of ['__proto__','constructor','prototype','https://x.invalid/',1,['renew']])await send(bad);
 A.equal(shown.length,0);
 for(const kind of ['financeSummary',...financeKinds96]){
  await send(kind);const n=shown.at(-1);
  A.equal(n.data.kind,kind);A.deepEqual(Object.keys(n.data).sort(),['day','kind']);
  await fire('notificationclick',{notification:{data:n.data,close(){}}});
  const dest='/app?avisosFinanceiros='+kind;A.equal(opened.at(-1),self.location.origin+dest);
  A.equal(widgetReturn(dest),dest);
 }
 A.equal(new Set(shown.map(x=>x.tag)).size,7);A.doesNotMatch(JSON.stringify(shown),/privado|1234|x\.invalid/);
}
async function api(){
 let authorized=false,unlocked=false,session=true,broken=false,reads=0,save;
 const payload={version:1,personalInvoices:[],expenses:[],extraExpenses:[],dsReceipts:{},competences:{},note:'privado'};
 const pool={async query(q){
  A.match(q.trim(),/^SELECT/);
  if(q.includes('FROM dmp_data WHERE id=$1')){
   return {rows:[{payload:{until:unlocked?Date.now()+30000:0}}]};
  }
  if(q.includes('FROM dmp_data')){
   reads++;if(broken)throw Error('hidden');
   return {rows:[{payload}]};
  }
  A.match(q,/s.expires_at>NOW/);return {rows:session?[{prefs}]:[]};
 }};
 const load=H.loader({
  '@/lib/db':{pool},'@/lib/auth':{isAuthorized:async()=>authorized,browserMutationAllowed:()=>true},
  '@/lib/google-calendar':{googleConfigured:()=>false},
  '@/lib/notifications94/push':{subscription94:()=>({})},
  '@/lib/notifications94/store':{ready94:async()=>{},enable94:async(...args)=>{save=args;return true},status94:async()=>({active:true})}
 });
 const {GET}=load('app/api/finance/pin/alerts/route.ts');
 const {POST}=load('app/api/settings/notifications/route.ts');
 const origin='https://dmp.invalid';
 const req=body=>new NextRequest(origin+(body?'/api/settings/notifications':'/api/finance/pin/alerts'),{
   method:body?'POST':'GET',headers:{origin,cookie:'dmp_session=abc','content-type':'application/json','sec-fetch-site':'same-origin'},
   ...(body?{body:JSON.stringify(body)}:{})});
 const post=p=>POST(req({action:'save',prefs:p}));
 A.equal((await GET(req())).status,401);A.equal(reads,0);
 authorized=true;
 A.equal((await GET(req())).status,403);A.equal(reads,0);
 const cross=req();cross.headers.set('sec-fetch-site','cross-site');unlocked=true;
 A.equal((await GET(cross)).status,403);A.equal(reads,0);
 A.equal((await post({...prefs,first:true})).status,409);
 A.equal((await post({...prefs,finance:defaults96})).status,400);
 A.equal((await post(prefs)).status,200);A.equal(save[1],'');A.deepEqual(save[3],prefs);
 const response=await GET(req());A.equal(response.status,200);A.match(response.headers.get('cache-control'),/no-store/);
 const body=await response.json();A.deepEqual(body.selected,['feeDue','billLate']);
 A.equal(body.report.items.length,0);A.equal(body.report.week.balance,0);
 A.doesNotMatch(JSON.stringify(body),/privado|token_hash|csrfToken|google_cipher/);
 session=false;A.equal((await GET(req())).status,401);
 broken=true;const failed=await GET(req());A.equal(failed.status,503);A.doesNotMatch(await failed.text(),/hidden/);
}
Promise.all([api(),push()]).then(()=>console.log('PASS P96 CENTRAL • preferências, PIN, sessão, privacidade e destinos permitidos.'))
.catch(e=>{console.error(e);process.exitCode=1});
