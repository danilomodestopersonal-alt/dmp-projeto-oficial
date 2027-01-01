'use strict';
const A=require('node:assert/strict');
const H=require('./p15-harness.cjs');
const day='2027-01-04',at=t=>Date.parse(day+'T'+t+':00-03:00'),realNow=Date.now;
let rev=1, time, saved, next, mode, agenda, lookups, warned, removed;
const log=new Set(),messages=[];
const roster=[{id:'a1',name:'Exemplo',status:'ACTIVE',workouts:[],assessments:[],sessions:[],birthDate:'1985-01-04'}];
const empty={version:1,personalInvoices:[],expenses:[],extraExpenses:[],dsReceipts:{},competences:{}};
const model={...empty,
 personalInvoices:[{id:'a',studentName:'Teste',competence:'2027-01',dueDay:4,expectedAmount:30,payments:[{id:'x',date:day,amount:10}]}],
 expenses:[{id:'b',name:'Conta',competence:'2027-01',dueDay:3,expectedAmount:30,payments:[]}]};
const result=(rows=[])=>({rows});
const pool={async query(query,params){
 const sql=query.trim().replace(/\s+/g,' ');
 if(sql.startsWith('DELETE FROM dmp_push_log94') || sql.startsWith('DELETE FROM dmp_push94 n USING'))return result();
 if(sql.startsWith('UPDATE dmp_push94 n SET next_check')){
   A.match(sql,/s.expires_at>NOW/);return result([{revision:rev,destination:'device',prefs:saved,
    done:[...log],google_cipher:(saved.first||saved.extras.personal||saved.extras.kids||saved.extras.appointment||saved.extras.tomorrow)?'with-google':'',warning:warned}]);
 }
 if(sql.includes('FROM dmp_data')){
   if(!sql.includes('finance_v1'))return result([{payload:roster}]);
   lookups++;if(mode==='revoked')rev++;
   if(mode==='broken')throw Error('failure');
   return result([{payload:mode==='empty'?empty:model}]);
 }
 if(sql.startsWith('INSERT INTO dmp_push_log94')){
   A.match(sql,/n.revision=\$1 AND s.expires_at>NOW/);
   const [revision,d,kind]=params;A.equal(d,day);
   if(revision!==rev||log.has(kind))return result();
   log.add(kind);return result([{kind}]);
 }
 if(sql.startsWith('UPDATE dmp_push94 SET next_check=$2')){
   if(params[0]===rev){next=params[1].getTime();warned=params[2]}return result();
 }
 if(sql.startsWith("UPDATE dmp_push94 SET google_cipher=''")){
   saved=JSON.parse(params[1]);warned=params[3];return result();
 }
 if(sql==='DELETE FROM dmp_push94 WHERE revision=$1'){removed=true;return result()}
 throw Error('unexpected query');
}};
class GoogleRefreshError extends Error{reauth=true}
const load=H.loader({
 '@/lib/db':{pool},'@/lib/google-calendar':{GoogleRefreshError},
 '@/lib/widget/devices':{decryptGoogle:()=>'{}'},
 './store':{ready94:async()=>{},signing94:async()=>({})},
 './agenda97':{agenda97:async(d,c,preview,kids,appointments)=>{
   agenda++;A.equal(c,'with-google');A.equal(d,day);if(mode==='reauth')throw new GoogleRefreshError();
   if(mode==='brokenGoogle')throw Error('unavailable');
   if(mode==='revokeGrid')rev++;
   const starts=mode==='cancelled'?[]:[{kind:'personal',at:at('07:30')},{kind:'personal',at:at('07:30')},
     {kind:'personal',at:at('08:00')},{kind:'personal',at:at('08:30')}];
   if (kids)starts.push({kind:'kids',at:at('10:17')});
   if (appointments)starts.push({kind:'appointment',at:at('13:13')});
   return {today:{first:at('07:30'),last:at('09:30'),pending:1},starts,tomorrow:preview && mode!=='empty'};
 }},
 './reminders97':{reminders97:async d=>{
   tasks++;A.equal(d,day);if(mode==='taskError')throw Error('private');if(mode==='revokeTasks')rev++;
   return {starts:mode==='complete'?[]:[at('07:10'),at('08:12'),at('08:12')],today:mode!=='complete',late:mode!=='complete'};
 }},
 './agenda':{agenda94:async(d,c)=>{
   agenda++;A.equal(c,'with-google');if(mode==='reauth')throw new GoogleRefreshError();
   return {first:at('08:43'),last:null,pending:0};
 }},
 './push':{subscription94:()=>({}),destination94:()=>'device',transmit94:async(_sub,_keys,kind,until)=>{
   A.ok(until>time);messages.push(kind);if(mode==='partial')rev++;
   return ['expired','uncertain'].includes(mode)?mode:'accepted';
 }}
});
const {run94}=load('lib/notifications94/worker.ts');
const {defaults94,defaults95,defaults96,defaults97}=load('lib/notifications94/policy.ts');
let tasks;
function reset(extra,base={}){
 saved={...defaults94,...base,extras:{...defaults97,...extra}};
 next=0;log.clear();messages.length=0;agenda=lookups=tasks=0;warned='';mode='ok';removed=false;rev++;
}
async function tick(t){time=at(t);await run94()}
const expect=(...expected)=>A.deepEqual(messages,expected);
async function test(){
 Date.now=()=>time;
 reset({personal:true,appointment:true,kids:true});
 await tick('04:59');saved.pauseUntil=day;await tick('07:15');saved.pauseUntil='';saved.days=[2];await tick('07:15');
 A.equal(agenda,0);saved.days=[1];
 await Promise.all([tick('07:15'),tick('07:15')]);expect('personal');
 await tick('07:16');expect('personal');
 await tick('07:45');await tick('08:15');expect('personal','personal','personal');
 await tick('10:00');A.equal(next,at('10:02'));
 await tick('10:02');await tick('10:03');
 await tick('12:40');A.equal(next,at('12:43'));await tick('12:43');
 expect('personal','personal','personal','kids','appointment');A.equal(tasks,0);A.equal(lookups,0);
 reset({personal:true},{first:true,pending:true});
 await tick('07:00');await tick('07:15');await tick('07:45');await tick('10:00');
 expect('first','personal','pending');
 reset({personal:true});await tick('07:10');mode='cancelled';await tick('07:15');expect();
 reset({personal:true});mode='revokeGrid';await tick('07:15');expect();
 reset({personal:true});mode='uncertain';await tick('07:15');await tick('07:16');expect('personal');
 reset({tomorrow:true,tomorrowTime:'18:08',taskToday:true,taskLate:true,taskTime:'18:09'});
 await tick('18:00');A.equal(next,at('18:08'));A.equal(agenda+tasks,0);
 await tick('18:08');A.equal(next,at('18:09'));await tick('18:09');await tick('18:10');
 expect('tomorrow','tasks');A.equal(tasks,1);A.equal(agenda,1);
 reset({tomorrow:true});mode='empty';await tick('19:00');expect();
 reset({taskTimed:true,taskToday:true,taskLate:true});await tick('07:00');await tick('07:01');expect('tasks');
 await tick('08:00');A.equal(next,at('08:02'));await tick('08:02');await tick('08:03');expect('tasks','taskTimed');A.equal(agenda,0);
 reset({taskTimed:true});mode='complete';await tick('08:02');expect();
 reset({taskTimed:true});mode='revokeTasks';await tick('08:02');expect();
 reset({taskTimed:true});mode='expired';await tick('08:02');A.ok(removed);
 reset({personal:true,taskToday:true,taskTime:'07:15'});mode='taskError';await tick('07:15');expect('personal');
 A.equal(next,at('07:16'));A.doesNotMatch(warned,/private/);mode='ok';await tick('07:16');expect('personal','tasks');
 reset({personal:true,taskToday:true,taskTime:'07:15'});mode='brokenGoogle';await tick('07:15');expect('tasks');
 mode='ok';await tick('07:16');expect('tasks','personal');
 reset({taskTimed:true,personal:true});mode='reauth';await tick('07:15');A.equal(saved.extras.personal,false);A.equal(saved.extras.taskTimed,true);
 await tick('08:02');expect('taskTimed');A.equal(agenda,1);
 reset({taskLate:true,taskTime:'07:15',personal:true},{
  students:{...defaults95,birthday:true,time:'07:15'},finance:{...defaults96,received:true,time:'07:15'}
 });
 await tick('07:15');await tick('07:16');expect('summary','financeSummary','tasks','personal');
 await tick('21:00');A.equal(lookups,1);
}
test().then(()=>console.log('PASS P97 ROTINA • horários, concorrência, fontes independentes, cancelamento e troca de sessão.'))
.catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{Date.now=realNow});
