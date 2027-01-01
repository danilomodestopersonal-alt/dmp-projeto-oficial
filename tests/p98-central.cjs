'use strict';
const A=require('node:assert/strict'),vm=require('node:vm');
const H=require('./p15-harness.cjs'),load=H.loader();
const {defaults94,defaults98,preferences94,enabled95,needsGoogle97,withoutGoogle97,allowed98,allowed95}=load('lib/notifications94/policy.ts');
const {widgetReturn}=load('lib/widget/links.ts');
const day='2027-01-01',at=t=>Date.parse(day+'T'+t+':00-03:00');
const legacy=preferences94(defaults94);
A.ok(!Object.hasOwn(legacy,'security') && !enabled95(legacy));
const make=changes=>preferences94({...legacy,security:{...defaults98,...changes}});
A.equal(make({key:true}).security.key,true);
A.equal(make({key:'yes'}),null);A.equal(make({overnight:1}),null);
A.equal(make({protection:undefined}),null);
A.equal(preferences94({...legacy,security:null}),null);
A.ok(!enabled95(make({overnight:true})));
A.deepEqual(make({overnight:true}).security,defaults98);
const sessions='/app?seguranca=1',keys='/app?seguranca=chaves';
const kinds={
 securityAccess:['access',sessions],securityAttempts:['attempts',sessions],securityPassword:['password',sessions],
 securityKeyAdded:['key',keys],securityKeyRemoved:['key',keys],securityEnabled:['protection',keys],
 securityDisabled:['protection',keys],securityCodes:['protection',keys],securityRecovery:['recovery',keys]
};
for (const [kind,[pref,target]] of Object.entries(kinds)){
 const p=make({[pref]:true}),night=make({[pref]:true,overnight:true});
 A.ok(enabled95(p)&& !needsGoogle97(p));
 A.deepEqual(withoutGoogle97({...p,first:true}),p);
 A.ok(allowed98(p,kind,at('05:00'))&&allowed98(p,kind,at('20:59')));
 for(const t of ['00:00','04:59','21:00','23:59']){
   A.ok(!allowed98(p,kind,at(t))&&allowed98(night,kind,at(t)));
   A.ok(!allowed95({...night,first:true},at(t)));
   A.ok(!allowed98({...night,days:[1]},kind,at(t)));
   A.ok(!allowed98({...night,pauseUntil:day},kind,at(t)));
 }
 A.ok(!allowed98(legacy,kind,at('11:00')));
 for(const [other,[toggle]] of Object.entries(kinds))A.equal(allowed98(p,other,at('07:00')),toggle===pref);
 A.equal(widgetReturn(target),target);
}
for(const value of ['/app?seguranca=1&next=abc','/app?seguranca=0','/app?seguranca=chaves#x','//x.invalid/app?seguranca=1'])A.equal(widgetReturn(value),'/app');
let now=at('15:00');const events={},shown=[],urls=[];
class LocalTime extends Date{constructor(...args){super(...(args.length?args:[now]))}static now(){return now;}}
const self={location:{origin:'https://dmp.invalid'},registration:{showNotification:(t,p)=>shown.push([t,p])},
 clients:{openWindow:u=>urls.push(u)},addEventListener:(name,fn)=>events[name]=fn};
vm.runInNewContext(H.read('public/dmp-push94.js'),{self,Intl,Date:LocalTime,URL});
function show(kind,x={}) {
 const count=shown.length;
 events.push({data:{json:()=>({kind,day,until:now+60000,unsafe:'private text',...x})},waitUntil(){}});
 return shown.length>count;
}
for(const [kind,[,target]] of Object.entries(kinds)){
 A.ok(show(kind));
 const [title,body]=shown.at(-1);
 A.ok(title.startsWith('DMP'));
 A.deepEqual(Object.keys(body.data).sort(),['day','kind']);
 A.ok(!JSON.stringify(body).includes('private text'));
 events.notificationclick({notification:{data:body.data,close(){}},waitUntil(){}});
 A.equal(urls.at(-1),self.location.origin+target);
}
now=at('21:10');
A.ok(!show('securityAccess'));A.ok(!show('securityAccess',{night:'true'}));
A.ok(show('securityAccess',{night:true}));
A.ok(!show('personal',{night:true}));A.ok(!show('billLate',{night:true}));
A.ok(!show('securityAccess',{night:true,day:'2026-12-31'}));
A.ok(!show('securityAccess',{night:true,until:now}));A.ok(!show('securityFake',{night:true}));
A.ok(show('test'));
console.log('PASS P98 CENTRAL • seis opções, horários, pausa, privacidade, destinos e escolhas anteriores.');
