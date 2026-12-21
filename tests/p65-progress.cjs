'use strict';
const A=require('node:assert/strict');
const ts=require('typescript');
const {renderToStaticMarkup}=require('react-dom/server');
const {loader,read}=require('./p15-harness.cjs');
process.env.TZ='America/Sao_Paulo';

// Exercise the production pairing of the summary and the central agenda,
// including the day's real session filter, calendar matching and slot order.
const path='components/DmpApp.tsx',app=read(path);
const ast=ts.createSourceFile(path,app,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
const code=name=>ast.statements.find(s=>ts.isFunctionDeclaration(s)&&s.name?.text===name).getText(ast);
function section(source,start,end){
  const i=source.indexOf(start),j=source.indexOf(end,i);
  A.ok(i>=0&&j>i,start);
  return source.slice(i,j);
}
const today=code('TodayHighlights');
const source=`
  import {operationalSession} from "@/lib/calendar/absence-policy";
  import {daySegments65,DayProgress64} from "./home/DayProgress64";
  ${['normalizeName','kidsCalendarRequest','getCalendarEventStudents','formatCalendarTime'].map(code).join('\n')}
  export function project(events,students,todayKey){
    ${section(app,'const todaySessions = students.flatMap','const plannedCount =')}
    const sessions=todaySessions,fixed=[];
    ${section(code('CalendarTodayPanel'),'const displayEvents:', 'const tones=')}
    ${section(today,'const timed=events','const kids=timed')}
    const bar=${section(today,'<DayProgress64','/>')}/>;
    return {bar,agenda:displayEvents.filter(e=>!e.allDay).flatMap(e=>getCalendarEventStudents(e,students).map(s=>s.id)),
      programmed,remaining:remaining.length,attended:attended.length};
  }`;
const {project}=loader()(path,source);
const date='2026-12-18';
const slot=(id,h,ids)=>({id,start:date+'T'+h+':00-03:00',matchedStudentIds:ids.split(''),summary:'Aula'});
const first=slot('first','05:30','a'),pair=slot('pair','06:30','cb'),late=slot('late','15:00','e');
const morning=slot('morning','07:30','d'),evening=slot('evening','17:30','f');
const events=[evening,morning,pair,first,late,{...slot('kids','11:00','k'),summary:'Tênis Kids Laranja'},
  {id:'all',allDay:true,start:date,matchedStudentIds:['k']},slot('meeting','13:30','')];
const names={a:'Ana',b:'Bruno',c:'Cristina',d:'Débora',e:'Elisa',f:'Felipe',g:'Guto',k:'Kids'};
const session=(id,source,calendarEvent,extra={})=>({id,source,calendarEvent,date,...extra});
const records=[session('e','ABSENCE',late,{absenceMode:'KEEP_OCCURRENCE',finishedAt:date+'T07:00:00-03:00'}),
  session('b','ATTENDANCE',pair),session('a','PLANNED',first),session('c','ABSENCE',pair),
  session('k','ATTENDANCE',undefined,{date:'2026-12-17'})];
function check(list,entries,order,states){
  const students=Object.keys(names).reverse().map(id=>({id,name:names[id],sessions:entries.filter(e=>e.id===id)}));
  const before=JSON.stringify([students,list]);
  const {bar,agenda,programmed,remaining,attended}=project(list,students,date);
  A.equal(JSON.stringify([students,list]),before,'mutação dos dados');
  const {segments}=bar.props;
  A.equal(segments.map(s=>s.id).join(''),order);
  A.deepEqual(segments.map(s=>s.status),states?states.split(' '):[]);
  A.deepEqual([...new Set(agenda)],segments.filter(s=>s.time!=='Sem horário').map(s=>s.id),'ordem central');
  A.equal(segments.length,programmed);
  A.equal(segments.filter(s=>s.status==='attended').length,attended);
  const html=renderToStaticMarkup(bar);
  if(!programmed)A.equal(html,'');
  else {
    A.ok(html.includes('aria-valuenow="'+(programmed-remaining)+'"'));
    A.equal((html.match(/tabindex="0"/gi)||[]).length,programmed);
    A.deepEqual([...html.matchAll(/data-status="([^"]+)"/g)].map(m=>m[1]),states.split(' '));
  }
  return html;
}
check([],[],'','');
const pattern='attended absent attended pending absent pending';
const html=check(events,records,'acbdef',pattern);
for(const text of ['1º · 05:30 · Ana · Presença','2º · 06:30 · Cristina · Ausência','3º · 06:30 · Bruno · Presença',
  '4º · 07:30 · Débora · Pendente','5º · 15:00 · Elisa · Ausência','4 de 6 com registro','67%'])A.ok(html.includes(text),text);
check([...events].reverse(),[...records].reverse(),'acbdef',pattern);
check(events.filter(e=>e!==late),records,'acbdef',pattern);
check(events.filter(e=>e!==late),records.map(r=>r.id==='e'?{...r,absenceMode:'ADVANCE_CANCELLATION'}:r),
  'acbdf','attended absent attended pending pending');
check([...events,slot('again','12:30','c')],[...records,records[0],records[1]],'acbdef',pattern);
check(events,records.map(r=>r.id==='c'?{...r,source:'ATTENDANCE'}:r),'acbdef','attended attended attended pending absent pending');
check(events.map(e=>e===pair?{...pair,matchedStudentIds:['b']}:e),records,'abcdef','attended attended absent pending absent pending');
check([...events,slot('A','07:30','g')],records,'acbgdef','attended absent attended pending pending absent pending');
const legacy=check(events,[...records,session('g','FREE')],'gacbdef','attended '+pattern);
A.ok(legacy.includes('1º · Sem horário · Guto · Presença'));
A.ok(legacy.includes('2º · 05:30 · Ana · Presença'));
console.log('PASS P65 • Barra por aluno, horários compartilhados, pendências, correções, faltas e contagens da agenda.');
