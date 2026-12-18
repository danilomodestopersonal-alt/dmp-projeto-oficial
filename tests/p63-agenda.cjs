'use strict';
const A=require('node:assert/strict'), H=require('./p15-harness.cjs'),load=H.loader();
const {visibleDuringKidsBreak}=load('lib/kids/regular-break.ts');
const {widgetAgenda}=load('lib/widget/v2.ts');
const {widgetToday}=load('lib/widget/today.ts');
const {widgetLink,widgetTarget,widgetReturn}=load('lib/widget/links.ts');
const {bridge}=require('./p42-harness.cjs');
const {createKidsSeed}=load('lib/kids/seed.ts');
const day='2027-01-14';
const event=(d,summary='Tênis Kids · Bola Vermelha',id='regular')=>({id,summary,start:d+'T08:00:00-03:00',end:d+'T09:00:00-03:00'});
for(const d of ['2026-12-19','2027-02-01','2027-12-31']){
 A.equal(visibleDuringKidsBreak(event(d)),true);
 A.equal(widgetAgenda([], [event(d)],null,d).length,1);
}
for(const d of ['2026-12-20',day,'2027-01-31']){
 for(const title of ['Tênis Kids · Bola Amarela','Kids Verde','Vermelha','Bola Laranja']){
  A.equal(visibleDuringKidsBreak(event(d,title)),false);
  A.equal(widgetAgenda([], [event(d,title)],null,d).length,0);
  A.equal(widgetToday([], [event(d,title)],null,new Date(d+'T06:00:00-03:00')).next,null);
 }
 for(const title of ['Ana Verde','Compromisso','Kids Verde · Reposição','Festa da turma Kids','Aula avulsa · Kids Amarela'])A.equal(visibleDuringKidsBreak(event(d,title)),true);
}
const source=createKidsSeed();
const g=source.classes[0], replacement={...source.lessons[0],classId:g.id,kind:'REPLACEMENT',date:day,id:'jan',replacementName:'Aula em janeiro',replacementCategory:'RED',replacementStartTime:'13:00',replacementEndTime:'14:00',replacementStudentIds:[g.students[0].id],attendance:{},status:'SCHEDULED'};
source.lessons.push(replacement);
const before=structuredClone(source);
const rows=widgetAgenda([], [event(day)], source,day);
A.deepEqual(rows.map(r=>r.id),['dmp-kids:jan']);
A.equal(rows[0].start,'13:00');
A.equal(widgetToday([], [event(day)],source,new Date(day+'T06:00:00-03:00')).next?.time,'13:00');
A.deepEqual(source,before);
for(const kind of ['kids-home','finance']){
 const url=widgetLink(kind,day);
 A.equal(widgetReturn(url),url);
 const query=url.split('?')[1];
 A.deepEqual(widgetTarget(query),{kind,date:day,id:''});
 for(const extra of ['&id=1','&pin=1','&token=abc','&widget=home','&date=2027-01-15','&next=https://other.invalid'])A.equal(widgetTarget(query+extra),null);
 const targets=[],route=bridge(query,null,{navigateMain:view=>targets.push(view)});
 route.run(); A.deepEqual(targets,[kind==='finance'?'finance':'kids']);
}
const roster=H.read('components/calendar/CalendarRosterEditor.tsx');
const maintenance=H.read('components/calendar/PersonalAgendaTools.tsx');
const execute=maintenance.slice(maintenance.indexOf('async function execute('),maintenance.indexOf('\n',maintenance.indexOf('async function execute(')));
A.ok(execute.length>100);
async function finish(response,kind='roster',restore=false){
 const calls=[],ignore=()=>{};
 const env={lock:{current:false},preview:{digest:'x'},confirm:()=>true,setBusy:ignore,setError:ignore,op:{current:'ok'},setSent:ignore,command:{kind},post:async()=>{if(!response)throw Error();return response;},setDone:ignore,setRestored:ignore,onChanged:ignore,onConfirmed:()=>calls.push('home')};
 const f=new Function(...Object.keys(env),H.compile(execute)+'\nreturn execute;')(...Object.values(env));
 await f(restore);return calls.length;
}
(async()=>{
 A.match(roster,/onConfirmed=\{onRosterConfirmed/);
 A.equal(await finish({confirmed:true}),1);
 for(const args of [[null],[{}],[{confirmed:false}],[{confirmed:true},'repair'],[{confirmed:true,restored:true}],[{confirmed:true},'roster',true]])A.equal(await finish(...args),0);
 console.log('PASS P63 • Agenda, recesso, reposição de janeiro, atalhos sem credenciais e confirmação do último aluno.');
})().catch(e=>{console.error(e);process.exitCode=1;});
