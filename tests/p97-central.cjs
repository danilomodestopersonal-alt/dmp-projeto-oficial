'use strict';
const A=require('node:assert/strict'),vm=require('node:vm');
const {NextRequest}=require('next/server');
const H=require('./p15-harness.cjs');
const {preferences94,defaults94,defaults95,defaults96,defaults97,starts97,needsGoogle97,enabled95,withoutGoogle97,windows97}=H.loader()('lib/notifications94/policy.ts');
const {widgetReturn}=H.loader()('lib/widget/links.ts');
const day='2027-12-31',at=t=>Date.parse(day+'T'+t+':00-03:00');
const legacy={...defaults94,finance:{...defaults96,billDue:true},students:{...defaults95,renew:true}};
const extras={...defaults97,personal:true,kids:true,appointment:true,tomorrow:true,taskTimed:true,taskToday:true,taskLate:true};
const prefs={...defaults94,extras};
A.deepEqual(preferences94(legacy),legacy);
A.equal(enabled95({...defaults94,extras:defaults97}),false);
A.equal(needsGoogle97(prefs),true);
A.equal(needsGoogle97(withoutGoogle97(prefs)),false);
A.equal(enabled95(withoutGoogle97(prefs)),true);
A.deepEqual(preferences94({...legacy,extras:{...extras,content:'private'}}),{...legacy,extras});
for(const delta of [{personal:1},{kids:'true'},{taskToday:undefined},{taskLead:12},{taskLead:null},
 {lessonLead:0},{appointmentLead:0},{taskTime:'7:00'},{tomorrowTime:'04:59'},{tomorrowTime:'21:00'},{taskTime:'08:60'}])
 A.equal(preferences94({...prefs,extras:{...extras,...delta}}),null);
for(const lead of [5,10,15,30,45,60]) A.ok(preferences94({...prefs,extras:{...extras,lessonLead:lead,appointmentLead:lead,taskLead:lead}}));
const items=[{kind:'personal',at:at('07:30')},{kind:'personal',at:at('07:30')+14000},
 {kind:'personal',at:at('08:00')},{kind:'kids',at:at('07:30')},{kind:'appointment',at:at('07:45')},
 {kind:'taskTimed',at:at('07:25')},{kind:'personal',at:NaN},{kind:'kids',at:at('07:30')+86400000}];
const plan=(hour,p=prefs,done=[])=>starts97(p,day,at(hour),done,items,at('07:30'));
const kinds=r=>r.sends.map(i=>i.kind);
A.equal(plan('07:10').next,at('07:15'));
A.deepEqual(kinds(plan('07:15')),['personal','kids','appointment','taskTimed']);
A.deepEqual(kinds(plan('07:15',{...prefs,first:true})),['kids','appointment','taskTimed']);
A.deepEqual(kinds(plan('07:17',prefs,plan('07:15').sends.map(i=>i.key))),[]);
A.deepEqual(kinds(plan('07:20')),[]);
A.deepEqual(kinds(plan('07:45')),['personal']);
A.deepEqual(kinds(plan('07:15',{...prefs,pauseUntil:day})),[]);
A.deepEqual(kinds(plan('07:15',{...prefs,days:[1]})),[]);
A.deepEqual(kinds(plan('07:25',{...prefs,extras:{...extras,taskLead:0}})),['taskTimed']);
const early=start=>starts97({...prefs,first:true},day,at('05:00'),[],[{kind:'personal',at:at(start)}],at(start));
A.deepEqual(kinds(early('05:14')),[]);
A.deepEqual(kinds(early('05:15')),['personal']);
A.equal(windows97(prefs,day,at('06:00'),[]).tasks.due,at('07:00'));
A.equal(windows97(prefs,day,at('06:00'),['tasks']).tasks,null);
A.equal(windows97(prefs,day,at('19:05'),[]).tomorrow,null);
A.equal(windows97({...prefs,extras:{...extras,tomorrowTime:'20:59'}},day,at('20:59'),[]).tomorrow.until,at('21:00'));

async function push(){
 const events={},shown=[],opened=[];
 class Clock extends Date{constructor(...args){super(...(args.length?args:[at('07:15')]))}static now(){return at('07:15')}}
 const self={location:{origin:'https://dmp.invalid'},addEventListener(k,cb){events[k]=cb},
   registration:{showNotification:(title,options)=>shown.push({title,...options})},clients:{openWindow:url=>opened.push(url)}};
 vm.runInNewContext(H.read('public/dmp-push94.js'),{self,Date:Clock,Intl,URL});
 const fire=async(k,e)=>{const pending=[];events[k]({...e,waitUntil:v=>pending.push(v)});await Promise.all(pending)};
 const deliver=(kind,until=at('07:16'))=>fire('push',{data:{json:()=>({day,kind,until,title:'privado',taskId:'secreto',url:'https://teste.invalid'})}});
 for(const kind of ['personal','kids','appointment','tomorrow','tasks','taskTimed']){
   await deliver(kind);const current=shown.at(-1);A.equal(current.data.kind,kind);
   A.deepEqual(Object.keys(current.data).sort(),['day','kind']);
   await fire('notificationclick',{notification:{data:current.data,close(){}}});
   const route=kind.startsWith('task')?'/app?lembretes=1':'/app?widget=agenda&date='+(kind==='tomorrow'?'2028-01-01':day);
   A.equal(opened.at(-1),self.location.origin+route);A.equal(widgetReturn(route),route);
 }
 await deliver('kids',at('07:17'));await deliver('invalid');await deliver('personal',at('07:14'));
 A.equal(shown.length,7);A.equal(new Set(shown.map(x=>x.tag)).size,7);
 A.doesNotMatch(JSON.stringify(shown),/privado|secreto|teste.invalid/);
 for(const url of ['/app?lembretes=1&url=https://teste.invalid','/app?lembretes=2','//teste.invalid/app?lembretes=1'])
   A.equal(widgetReturn(url),'/app');
}
async function api(){
 const prev=process.env.TODOIST_API_TOKEN;
 let authorized=true,saved;
 const load=H.loader({
   '@/lib/db':{pool:{}},'@/lib/auth':{isAuthorized:async()=>authorized,browserMutationAllowed:()=>true},
   '@/lib/google-calendar':{googleConfigured:()=>true},'@/lib/notifications94/push':{subscription94:()=>({})},
   '@/lib/notifications94/store':{ready94:async()=>{},enable94:async(...v)=>{saved=v;return true},status94:async()=>({active:true})}
 });
 const {POST}=load('app/api/settings/notifications/route.ts');
 const origin='https://dmp.invalid';
 const post=(p,g=false,site='same-origin')=>POST(new NextRequest(origin+'/api/settings/notifications',{
  method:'POST',headers:{origin,'content-type':'application/json','sec-fetch-site':site,
  cookie:'dmp_session=test'+(g?'; dmp_google_refresh=sample':'')},body:JSON.stringify({action:'save',prefs:p})}));
 try{
  delete process.env.TODOIST_API_TOKEN;
  A.equal((await post(prefs,true)).status,409);
  A.equal((await post(legacy)).status,200);
  process.env.TODOIST_API_TOKEN='private-test-string';
  A.equal((await post(prefs)).status,409);
  A.equal((await post(prefs,true,'cross-site')).status,403);
  A.equal((await post(prefs,true)).status,200);A.equal(saved[1],'sample');
  const reply=await post(withoutGoogle97(prefs));A.equal(reply.status,200);
  const body=await reply.json();A.equal(body.todoist,true);A.doesNotMatch(JSON.stringify(body),/private-test-string/);
  A.equal(saved[1],'');A.deepEqual(saved[3],withoutGoogle97(prefs));
  authorized=false;A.equal((await post(prefs,true)).status,401);
 } finally{if(prev===undefined)delete process.env.TODOIST_API_TOKEN;else process.env.TODOIST_API_TOKEN=prev;}
}
Promise.all([push(),api()]).then(()=>console.log('PASS P97 CENTRAL • antecedência, silêncio, destinos, fuso e preferências independentes.'))
.catch(e=>{console.error(e);process.exitCode=1});
