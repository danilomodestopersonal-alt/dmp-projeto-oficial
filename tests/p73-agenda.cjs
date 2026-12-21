'use strict';
// Offline regression for the actual CalendarTodayPanel and Personal actions.
const A = require('node:assert/strict');
const H = require('./p15-harness.cjs');
const ts = require('typescript');
const {renderToStaticMarkup} = require('react-dom/server');
const source = H.read('components/DmpApp.tsx');
const ast = ts.createSourceFile('home.tsx',source,99,true,ts.ScriptKind.TSX);
const functions = ['CalendarTodayPanel','getCalendarEventStudents','formatCalendarTime','formatSyncTime',
  'calendarEventStatus','formatDate','getStudentWorkoutEntries','completedWorkoutStatusLabel',
  'inferWorkoutSlot','kidsCalendarRequest','normalizeName'];
const body = functions.map(name => ast.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text===name).getText(ast)).join('\n');
const {panel} = H.loader()('components/Agenda73Harness.tsx',`
  import {HomeIcon58} from './Home58';
  import HomeStudentActions from './HomeStudentActions';
  import AttendanceCorrection from './calendar/AttendanceCorrection';
  import {lastConfirmedPresence} from '../lib/home/last-presence';
  import {operationalSession} from '../lib/calendar/absence-policy';
  import {lessonTones} from './desktop/day54';
  import {fixedOccurrences,emptyFixedStore,overlapsFixed} from '../lib/appointments/fixed';
  const useFixedAppointments=()=>({data:emptyFixedStore()}), localDay=()=>'2026-12-21';
  const HomeKidsLessonCard=()=> <section data-kids="true"/>, AbsenceDateCorrections=()=>null;
  const WORKOUT_SLOTS=['A','B','C','D'];
  ${body}
  export {CalendarTodayPanel as panel};
`);
const day='2026-12-21',at=h=>day+'T'+h+':00-03:00';
const names=['Ana Costa','Bruno Martins','Carla Lima','Diego Rocha','Elisa Prado','Fábio Alves',
  'Gabriel Moreira','Helena Silva','Igor Reis','Juliana Castro','Lucas Mendes','Marina Lopes','Rafael Souza'];
const slots=[['05:30',2],['06:30',2],['07:30',3],['08:00',2],['09:30',1],['13:30',2],['18:30',1]];
function sample(statuses=names.map((_,i)=>i<10?'ATTENDANCE':'')){
 const students=names.map((name,i)=>({name,id:'s'+i,phone:i===4?'':'11000000000',workouts:[],
   sessions:[{date:'2026-12-18',source:'ATTENDANCE'}],assessments:i%3?[{date:i%2?'2026-11-15':'2026-08-04'}]:[]}));
 let idx=0;
 const events=slots.map(([time,n],i)=>{
   const group=students.slice(idx,idx+n);idx+=n;
   return {id:'e'+i,start:at(time),end:new Date(Date.parse(at(time))+36e5).toISOString(),summary:'Aula de personal',
     matchedStudentIds:group.map(s=>s.id)};
 });
 const todaySessions=[];
 statuses.forEach((source,i)=>{
   if(!source)return;
   const student=students[i],calendarEvent=events.find(e=>e.matchedStudentIds.includes(student.id));
   const session={id:'t'+i,source,calendarEvent,date:day,completedExercises:[],workoutName:'Treino livre'};
   todaySessions.push({student,session}); student.sessions.unshift(session);
 });
 return {wide:true,desktopUpdated:'11:32',desktopTone:true,lateral:true,students,events,todaySessions,
   status:{configured:true,connected:true},sync:{dailyAt:''},loading:false};
}
function simulate(test){
 const prior=process.env.TZ,now=Date.now;
 try {process.env.TZ='America/Sao_Paulo';Date.now=()=>Date.parse(at('11:32'));return test();}
 finally {Date.now=now;if(prior)process.env.TZ=prior;else delete process.env.TZ;}
}
function verify(){
 const props=sample(),calls=[];
 for(const key of ['onOpenAgenda','onOpenStudent','onStartStudent','onAbsence'])props[key]=(...a)=>calls.push([key,...a]);
 const before=JSON.stringify(props);
 const tree=panel(props),html=renderToStaticMarkup(tree),old=renderToStaticMarkup(panel({...props,lateral:false}));
 const matches=(str,rx)=>(str.match(rx)||[]).length;
 A.equal(matches(html,/class="calendar-slot-student"/g),13);
 A.equal(matches(html,/data-side-time="true"/g),7);
 A.equal(matches(html,/class="calendar-time"/g),7);
 A.equal(matches(html,/class="calendar-whatsapp-button"/g),12);
 A.equal(matches(html,/Treino finalizado/g),10);
 A.equal(matches(html,/class="absence-action compact-action"/g),3);
 A.equal(matches(html,/Próxima aula/g),1);
 A.ok(!html.includes('neste horário'));
 A.ok(old.includes('neste horário')&&!old.includes('hour73'));
 const nodes=[];
 function collect(e){
   if(Array.isArray(e))return e.forEach(collect);
   if(!e?.props)return;
   nodes.push(e);
   if(typeof e.type==='function'&&e.type.name==='HomeStudentActions')collect(e.type(e.props));
   else collect(e.props.children);
 }
 collect(tree);
 const buttons=nodes.filter(e=>e.type==='button');
 const buttonsOf=c=>buttons.filter(e=>e.props.className?.split(' ').includes(c));
 buttonsOf('hour73').forEach((e,i)=>{
    const [time,n]=slots[i],out=renderToStaticMarkup(e);
    A.ok(out.includes('>'+time+'</span>')&&out.includes('<small>'+n+' aluno'+(n===1?'':'s')+'</small>'));
    e.props.onClick(); A.deepEqual(calls.pop(),['onOpenAgenda']);
 });
 A.equal(buttonsOf('hour73').length,7);
 buttonsOf('calendar-slot-student-name')[3].props.onClick(); A.deepEqual(calls.pop(),['onOpenStudent','s3']);
 buttonsOf('home-completed-workout')[9].props.onClick(); A.deepEqual(calls.pop(),['onOpenStudent','s9','history']);
 for(const e of buttonsOf('compact-action').slice(0,4))e.props.onClick();
 A.deepEqual(calls,[['onOpenStudent','s10','history'],['onStartStudent','s10','free'],
   ['onStartStudent','s10','attendance'],['onAbsence',props.students[10],props.events[5]]]);
 A.equal(JSON.stringify(props),before);
 const variants=sample(['ABSENCE','ATTENDANCE']);
 variants.events.push({id:'other',summary:'Fisioterapia',start:at('11:00'),end:at('12:00')},
 {id:'kids',summary:'Tênis Kids Bola Vermelha',start:at('17:00'),end:at('18:00')});
 const mixed=renderToStaticMarkup(panel(variants));
 for(const text of ['Registro pendente','Ausente','Treino finalizado','Fisioterapia','data-kids="true"'])A.ok(mixed.includes(text),text);
 A.equal(matches(mixed,/data-side-time="true"/g),7);
 Date.now=()=>Date.parse(at('13:41'));
 A.ok(renderToStaticMarkup(panel(props)).includes('>Agora<'));
 console.log('PASS P73 • 13 alunos em 7 horários, contagens, grupos mistos, ações, Kids, compromisso e modo anterior.');
}
if(require.main===module)simulate(verify);
module.exports={panel,sample,simulate};
