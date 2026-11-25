const H=require('./p43-harness.cjs'),A=H.A,React=require('react'),{renderToStaticMarkup:html}=require('react-dom/server');
const load=H.loader(),home=load('lib/widget/home-source.ts'),policy=load('lib/calendar/absence-policy.ts');
const deps={...policy,React,...home,useFixedAppointments:()=>({data:{}}),fixedOccurrences:()=>[],localDay:()=>H.date,FixedAppointmentRow:()=>null,HomeKidsLessonCard:()=>null,overlapsFixed:()=>false,formatSyncTime:()=>'',formatDate:s=>s,formatRailDate:e=>home.calendarEventDate(e),formatCalendarTime:e=>e.allDay?'Dia todo':new Date(e.start).toLocaleTimeString('pt-BR',{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit'}),getStudentWorkoutEntries:()=>[],completedWorkoutStatusLabel:()=>'',LastPresence:()=>null,HomeStudentActions:load('components/HomeStudentActions.tsx').default,AttendanceCorrection:load('components/calendar/AttendanceCorrection.tsx').default,AbsenceDateCorrections:()=>null,AgendaAppointmentCard:load('components/calendar/AgendaAppointmentCard.tsx').default,localDateKey:d=>policy.absenceLocalDate(d),calendarStudentDisplayName:s=>s.name,calendarEventStatus:()=>''};
const Home=H.component(['CalendarTodayPanel'],deps),Agenda=H.component(['AgendaRangeContent','AgendaEventDetails','AgendaWeekView','agendaWeekDays','agendaStudentAbsent'],deps);
module.exports={Home,Agenda,deps};
if(require.main===module)(async()=>H.clock(H.at,async()=>{
const x=H.environment({events:[H.fixture(H.date,['s0','s1'])]}),r=await x.post(),students=x.db.students,events=home.matchCalendarEvents([H.snapshot(x.remote.get(H.fixture().id))],students),sessions=students.flatMap(student=>student.sessions.map(session=>({student,session}))),snapshot=JSON.stringify({students,events});
const base={status:{configured:true,connected:true},events,students,todaySessions:sessions,sync:{dailyAt:''},onOpenAgenda(){}};
for(const es of [events,[]]){const result=html(React.createElement(Home,{...base,events:es}));A.match(result,/Ana Sintetica/);A.match(result,/Ausente/);A.match(result,/Corrigir ausência/);if(es.length)A.match(result,/Beto Sintetico/)}
for(const range of ['day','week','list']){const tree=Agenda({events,students,range,anchor:H.date}),result=html(React.createElement(Agenda,{events,students,range,anchor:H.date}));A.match(result,/Ana Sintetica/);A.match(result,/Beto Sintetico/);A.equal((result.match(/>Ausente</g)||[]).length,1);A.ok(tree);console.log('PASS P43 real Agenda '+range+' shows selected absence; other student retained');}
const advanced=structuredClone(students);advanced[0].sessions[0].absenceMode='ADVANCE_CANCELLATION';const removed=html(React.createElement(Home,{...base,events:[],students:advanced,todaySessions:[{student:advanced[0],session:advanced[0].sessions[0]}]}));A.doesNotMatch(removed,/Ana Sintetica|>Ausente</);A.match(removed,/Nenhum compromisso hoje/);
A.equal(JSON.stringify({students,events}),snapshot);
// The existing correction control stays available on the Home after a reload.
const correction=H.walk(Home(base)).find(n=>n.type===deps.AttendanceCorrection);A.equal(correction.props.session.id,r.body.session.id);A.equal(correction.props.studentId,'s0');
// New keep records are not offered as legacy pending Google removals.
A.deepEqual(load('lib/calendar/absence-pending.ts').visibleAbsencePending([],students,events,H.date),[]);
console.log('PASS P43 real Home: absent before/after sync, fallback kept, undo target exact, advance cancellations hidden, immutable props.');
}))().catch(e=>{console.error(e);process.exitCode=1});
