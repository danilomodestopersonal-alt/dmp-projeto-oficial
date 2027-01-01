'use strict';
const A=require('node:assert/strict');
const vm=require('node:vm');
const H=require('./p15-harness.cjs');
const {plan94,defaults94,preferences94,clock94,minute94}=H.loader()('lib/notifications94/policy.ts');
const day='2027-01-04', at=t=>Date.parse(day+'T'+t+':00-03:00');
const active={...defaults94, first:true,pending:true};
const agenda={first:at('05:30'),last:at('19:30'),pending:3};
const plan=(t,p=active,data=agenda)=>plan94(p,day,data,at(t));
const kinds=(...args)=>plan(...args).sends.map(s=>s.kind);
A.deepEqual(kinds('05:00',defaults94),[]);
A.equal(clock94(Date.parse('2027-01-05T02:30:00Z')).day,day);
A.deepEqual(kinds('05:00'),['first']);
A.deepEqual(kinds('05:04'),['first']);
A.deepEqual(kinds('05:05'),[]);
A.deepEqual(kinds('05:30'),[]);
A.deepEqual(kinds('04:59'),[]);
A.deepEqual(kinds('05:00',active,{...agenda,first:at('05:29')}),[]);
A.deepEqual(kinds('05:00',{...active,days:[3]}),[]);
A.deepEqual(kinds('05:00',{...active,pauseUntil:day}),[]);
A.deepEqual(kinds('05:00',{...active,pauseUntil:'2027-01-03'}),['first']);
A.deepEqual(kinds('05:00',{...active,first:false}),[]);
A.deepEqual(kinds('05:00',active,{first:null,last:null,pending:0}),[]);
A.equal(plan('06:29',active,{...agenda,first:at('07:30')}).next,at('06:30'));
A.equal(plan('06:30',active,{...agenda,first:at('07:11')}).next,at('06:41'));
A.deepEqual(kinds('19:59'),[]);
A.deepEqual(kinds('20:00'),['pending']);
A.deepEqual(kinds('20:00',active,{...agenda,pending:0}),[]);
A.deepEqual(kinds('20:00',{...active,pending:false}),[]);
A.deepEqual(kinds('20:00',active,{...agenda,last:at('20:00')}),[]);
A.deepEqual(kinds('20:30',{...active,after:60}),['pending']);
A.deepEqual(kinds('21:00',active,{...agenda,last:at('20:30')}),[]);
A.equal(plan('20:59',active,{...agenda,last:at('20:29')}).sends[0].until,at('21:00'));
A.deepEqual(preferences94(active),active);
for (const change of [{days:[]},{days:[1,1]},{days:[9]},{pauseUntil:'2027-02-30'},{after:5},{before:'30'},{pending:1}])
  A.equal(preferences94({...active,...change}),null);

async function worker(){
 const listeners={},seen=[],opened=[];
 let now=at('05:00'),closed=0;
 class Clock extends Date{constructor(){super(now)}static now(){return now}}
 const self={location:{origin:'https://dmp.invalid'},addEventListener(id,f){listeners[id]=f},
  registration:{async showNotification(title,details){seen.push({title,...details})}},
  clients:{async openWindow(link){opened.push(link)}}};
 vm.runInNewContext(H.read('public/dmp-push94.js'),{self,URL,Date:Clock,Intl});
 A.deepEqual(Object.keys(listeners).sort(),['install','notificationclick','push']);
 async function fire(name,input){
  const pending=[];listeners[name]({...input,waitUntil(p){pending.push(p)}});await Promise.all(pending);
 }
 const push=(kind,override)=>fire('push',{data:{json:()=>({kind,day,until:now+minute94,...override})}});
 const click=data=>fire('notificationclick',{notification:{data,close(){closed++}}});
 await push('first',{until:now-1});await push('custom');await push('first',{day:'2027-01-05'});
 A.equal(seen.length,0);
 await push('first',{name:'indisponível',url:'https://invalid.test'});await click(seen[0].data);
 now=at('20:00');await push('pending');await click(seen[1].data);
 now=at('21:00');await push('pending');await push('test');await click(seen[2].data);
 A.equal(seen.length,3);A.equal(closed,3);
 A.doesNotMatch(JSON.stringify(seen),/indisponível|invalid\.test/);
 A.deepEqual(opened,['https://dmp.invalid/app?home=1','https://dmp.invalid/app/widget?widget=remaining&date='+day,'https://dmp.invalid/app?home=1']);
 A.ok(seen.every(n=>n.title.startsWith('DMP · ')));
}
worker().then(()=>console.log('PASS P94 AVISOS • fuso, dias, pausa, remarcação, expiração, privacidade e abertura de pendências.'))
.catch(e=>{console.error(e);process.exitCode=1});
