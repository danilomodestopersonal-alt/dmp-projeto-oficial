'use strict';
const A=require('node:assert/strict');
const H=require('./p15-harness.cjs');
const day='2027-02-01',tomorrow='2027-02-02';
const at=(t,d=day)=>Date.parse(d+'T'+t+':00-03:00');
const event=(id,summary,t,date=day,extra={})=>({id,summary,start:new Date(at(t,date)).toISOString(),
 end:new Date(at(t,date)+3600000).toISOString(),...extra});
const group={id:'g',active:true,category:'RED',startTime:'16:30',endTime:'17:30',students:[]};
const kids=(lessons=[])=>({semesterStart:day,semesterEnd:'2027-06-30',classes:[group],lessons});
const lesson=(id,status,fields={})=>({id,classId:'g',date:day,status,kind:'REGULAR',...fields});
const fixed=(extra={})=>({schema:1,series:[{id:'s',cancelledDates:[],versions:[{
  effectiveFrom:day,startDate:day,startTime:'08:15',endTime:'09:15',weekdays:[1,2],title:'Particular'}],...extra}]});
const students=['Teste Exemplo','Modelo Fictício','Perfil Arquivado'].map((name,i)=>({
 id:'p'+i,name,status:i===2?'ARCHIVED':'ACTIVE',sessions:[]}));
const absent=(s,id,date=day)=>({...s,sessions:[{date,source:'ABSENCE',...(id?{calendarEvent:{id}}:{})}]});
const nil={first:null,last:null,pending:0};
const secret='privado';
async function read({date=day,events=[],roster=students,local=null,store=null,fail='',includeTomorrow=false,
 includeKids=false,includeAppointments=false}={}){
 const queries=[],calls=[];
 const pool={async query(sql,params){
   queries.push({sql,params});
   if(sql.includes("'kids_v1'")){
     if(fail==='kids')throw Error(secret);
     return {rows:local?[{payload:local}]:[]};
   }
   if(sql.includes("'dmp_fixed_appointments_v1'")){
     if(fail==='appointments')throw Error(secret);
     return {rows:store?[{payload:store}]:[]};
   }
   if(!sql.includes("'students'"))throw Error('unexpected read');
   return {rows:[{payload:roster}]};
 }};
 const original=structuredClone({events,roster,local,store});
 const {agenda97}=H.loader({
   '@/lib/db':{pool},'@/lib/widget/devices':{decryptGoogle:v=>v==='cipher'?'grant':''},
   '@/lib/widget/google-source':{dailyGoogle:async(...values)=>{
     calls.push(values);if(fail==='google')throw Error('unavailable');return events;
   }}
 })('lib/notifications94/agenda97.ts');
 const data=await agenda97(date,'cipher',includeTomorrow,includeKids,includeAppointments);
 A.deepEqual(calls,[['grant',date,includeTomorrow?2:1]]);
 A.deepEqual({events,roster,local,store},original);
 A.equal(queries.length,1+Number(includeKids||includeTomorrow)+Number(includeAppointments||includeTomorrow));
 A.deepEqual(queries[0].params,includeTomorrow?[day,tomorrow]:[date]);
 for(const {sql} of queries){
   A.match(sql,/^SELECT /);
   A.doesNotMatch(sql,/\b(INSERT|UPDATE|DELETE|DROP|notes|title|plan|payments|birthDate|monthlyAmount|attendance|phone|photo)\b/i);
 }
 A.doesNotMatch(JSON.stringify(data),/Teste|Exemplo|Modelo|Fictício|Perfil|Arquivado|privado|Particular|cipher|grant/);
 return data;
}
async function run(){
 const early=event('a','Aula Teste Exemplo','07:30');
 const duplicate=event('b','Aula Modelo Fictício','07:30');
 const overlap=event('c','Aula Modelo Fictício','08:00');
 const meeting=event('meet','Particular','08:15');
 const red=event('red','Tênis Kids Vermelha','16:30');
 const allDay={id:'all',summary:'Particular',start:tomorrow,end:'2027-02-03',allDay:true};
 const tomorrowMorning=event('next','Aula Teste Exemplo','07:00',tomorrow);
 const events=[early,duplicate,overlap,meeting,red,allDay,event('hidden','Aula Perfil Arquivado','10:00'),
   event('cancel','Particular','13:05',day,{cancelled:true}),
   event('mirror','Particular','14:13',day,{widgetTodoistTaskId:'todo'}),
   event('empty','Aula Teste Exemplo','15:10',day,{calendarRoster:{rules:[{
     scope:'following',op:'p86-roster',at:10,from:early.start,ids:[],add:[],remove:[],eventId:'empty'
   }]}}),event('odd','Particular','20:41')];
 const result=await read({events,includeKids:true,includeAppointments:true,includeTomorrow:true,store:fixed()});
 A.deepEqual(result,{today:{first:at('07:30'),last:at('09:00'),pending:2},
   starts:[{kind:'personal',at:at('07:30')},{kind:'personal',at:at('08:00')},
     {kind:'appointment',at:at('08:15')},{kind:'kids',at:at('16:30')},{kind:'appointment',at:at('20:41')}],
   tomorrow:true});
 A.deepEqual((await read({events})).starts,result.starts.slice(0,2));
 A.deepEqual(await read({events:[early,duplicate],roster:[absent(students[0],'a'),absent(students[1],'b')],includeAppointments:true}),
  {today:nil,starts:[],tomorrow:false});
 A.deepEqual((await read({events:[early,duplicate],roster:[absent(students[0],'a'),students[1]]})).starts,[{kind:'personal',at:at('07:30')}]);
 A.equal((await read({events:[tomorrowMorning],includeTomorrow:true,roster:[absent(students[0],null,tomorrow)]})).tomorrow,false);
 A.equal((await read({events:[tomorrowMorning],includeTomorrow:true})).tomorrow,true);
 A.equal((await read({events:[allDay],includeTomorrow:true})).tomorrow,true);
 A.equal((await read({events:[{...allDay,cancelled:true}],includeTomorrow:true})).tomorrow,false);
 A.equal((await read({events:[{...allDay,widgetTodoistTaskId:'todo'}],includeTomorrow:true})).tomorrow,false);
 const moved={...event('new','Aula Teste Exemplo','07:41'),originalStartTime:early.start};
 A.deepEqual((await read({events:[moved]})).starts,[{kind:'personal',at:at('07:41')}]);
 for(const status of ['CANCELLED','HOLIDAY','COMPLETED']){
   const local=kids([lesson('x',status)]);
   A.deepEqual((await read({events:[red],includeKids:true,includeAppointments:true,local})).starts,[]);
 }
 const local=kids([lesson('x','SCHEDULED',{teacherSubstitution:{date:day,googleEventIds:['red']}})]);
 A.deepEqual((await read({events:[red],includeKids:true,local})).starts,[]);
 const replacement=lesson('r','SCHEDULED',{kind:'REPLACEMENT',replacementStartTime:'16:30',replacementCategory:'RED'});
 for(const entries of [[],[red]]){
   const slots=await read({events:entries,local:kids([replacement]),includeKids:true});
   A.deepEqual(slots.starts,[{kind:'kids',at:at('16:30')}]);
 }
 A.equal((await read({local:kids([{...replacement,date:tomorrow}]),includeTomorrow:true})).tomorrow,true);
 for(const date of ['2027-01-03','2026-10-12']){
   const source=[event('regular','Kids Laranja','14:00',date),event('extra','Reposição Kids Laranja','15:00',date)];
   A.deepEqual((await read({events:source,date,includeKids:true})).starts,[{kind:'kids',at:at('15:00',date)}]);
 }
 const stored=fixed({cancelledDates:[day]});
 const active=await read({store:stored,includeTomorrow:true,includeAppointments:true});
 A.equal(active.tomorrow,true);A.deepEqual(active.starts,[]);
 A.equal((await read({store:fixed({closedFrom:day}),includeTomorrow:true,includeAppointments:true})).tomorrow,false);
 for (const fail of ['kids','appointments']){
   const partial=await read({events:[early,meeting,allDay],includeTomorrow:true,includeAppointments:true,includeKids:true,fail});
   A.equal(partial[fail+'Error'],true);A.equal(partial.tomorrow,true);
   A.deepEqual(partial.starts,[{kind:'personal',at:at('07:30')},{kind:'appointment',at:at('08:15')}]);
 }
 await A.rejects(read({fail:'google'}),/unavailable/);
 await A.rejects(read({events:[early,early]}),/confirmação/);
 await A.rejects(read({roster:null}),/confirmação/);
}
run().then(()=>console.log('PASS P97 AGENDA • inícios, ausências, exceções, Kids, compromissos fixos, amanhã e leituras isoladas.'))
 .catch(e=>{console.error(e);process.exitCode=1});
