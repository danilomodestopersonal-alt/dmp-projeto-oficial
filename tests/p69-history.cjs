'use strict';
const A = require('node:assert/strict');
const H = require('./p47-harness.cjs');
const React = require('react');
const {renderToStaticMarkup:render} = require('react-dom/server');
const load = H.loader();
const {Timeline68} = load('components/kids/Timeline68.tsx');
const {computeKidsStudentReplacementBalance} = load('lib/kids/replacement-balance.ts');
const id = H.id;
const draw = (data, student=id) => {
  const before = JSON.stringify(data);
  const html = render(React.createElement(Timeline68,{data,id:student}));
  A.equal(JSON.stringify(data), before, 'histórico é somente leitura');
  return html.replace(/<style>[\s\S]*?<\/style>/g, '');
};
const part = (html, key) => html.match(new RegExp('<section class="rh69-'+key+'">([\\s\\S]*?)</section>'))?.[1] || '';
const dates = html => [...html.matchAll(/<time dateTime="([^"]+)"/gi)].map(x=>x[1]);
const DateBase = Date;
try {
  global.Date = class extends DateBase {
    constructor(...params) {super(...(params.length ? params : ['2026-12-20T12:00:00Z']));}
    static now(){return new DateBase('2026-12-20T12:00:00Z').getTime();}
  };
  const data = H.fixture();
  const sample = data.lessons.find(l=>l.date==='2026-09-12');
  sample.cancelReason='RAIN';
  sample.classSnapshot = {...data.classes[1],startTime:'08:00'};
  const normal = data.lessons.find(l=>l.date==='2026-09-05');
  normal.attendance[id]='ABSENT';
  const b = computeKidsStudentReplacementBalance(data,id);
  const html = draw(data), left = part(html,'due'), right = part(html,'used');
  A.ok(left && right);
  A.equal(dates(left).length,b.due);
  A.equal(dates(right).length,b.replaced);
  A.deepEqual(dates(left),dates(left).sort().reverse());
  A.deepEqual(dates(right),dates(right).sort().reverse());
  A.match(left,/12\/09\/2026.*?08:00.*?Aula cancelada · Chuva/);
  A.doesNotMatch(html,/05\/09\/2026/);
  A.doesNotMatch(left,/Falta na reposição/);
  A.doesNotMatch(right,/Aula cancelada/);
  A.match(right,/31\/10\/2026.*?Falta na reposição.*?5ª aula do mês/);
  A.match(right,/3 presenças · 1 falta/);
  A.match(html,/3 a repor/);
  A.match(draw(data,'empty'),/Sem registros no semestre/);
  normal.absenceReplacementRights = {[id]:true};
  A.match(part(draw(data),'due'),/05\/09\/2026.*?Falta com crédito/);
  A.doesNotMatch(part(draw(data,H.other),'due'),/05\/09\/2026/);

  const special = H.fixture();
  special.lessons=[];special.replacements=[];special.replacementUsages=[];
  const extra = (key,time,status,attendance={})=>({id:key,classId:'replacement',kind:'REPLACEMENT',status,date:'2026-10-11',replacementStartTime:time,replacementStudentIds:[id],attendance});
  special.lessons.push(extra('r1','08:00','COMPLETED',{[id]:'PRESENT'}),extra('r2','15:00','COMPLETED',{[id]:'ABSENT'}),extra('r3','10:00','SCHEDULED'),extra('r4','11:00','COMPLETED'));
  special.lessons.push({...extra('old','07:00','COMPLETED',{[id]:'ABSENT'}),date:'2026-08-02'},{...extra('late','17:00','COMPLETED',{[id]:'ABSENT'}),date:'2026-12-20'});
  special.replacements.push({id:'reserved',studentId:id,origin:'INDIVIDUAL_ABSENCE',classId:'monday',sourceLessonId:'src',sourceDate:'2026-08-08',destinationLessonId:'r3',status:'SCHEDULED',scheduledDate:'2026-10-11'});
  const out = draw(special), made = part(out,'used'), waiting = part(out,'waiting');
  A.match(out,/-2 · antecipadas/);
  A.deepEqual(dates(made),['2026-10-11','2026-10-11']);
  A.ok(made.indexOf('15:00') < made.indexOf('08:00'));
  A.match(made,/1 presença · 1 falta/);
  A.match(waiting,/10:00.*?Reposição agendada/);
  A.match(waiting,/11:00.*?Chamada a conferir/);
  A.equal(dates(waiting).length,2);
  A.doesNotMatch(out,/02\/08\/2026|20\/12\/2026/);
  special.externalReplacements=[{id:'other',studentId:id,date:'2026-09-01',time:'09:45',teacher:'Teste',status:'ACTIVE',category:'RED'}];
  special.replacementUsages.push({id:'x',lessonId:'external-replacement:other',studentId:id,date:'2026-09-01',attendance:'PRESENT'});
  A.match(part(draw(special),'used'),/09:45.*?Outro professor · Teste/);
  special.externalReplacements[0].status='VOID';
  A.doesNotMatch(draw(special),/Outro professor/);

  const future = H.fixture();
  future.replacements=[];future.replacementUsages=[];future.semesterEnd='2026-12-31';
  future.lessons=['01','08','15','22','29'].map(day=>({id:'r'+day,classId:'monday',status:'SCHEDULED',date:'2026-12-'+day,attendance:{}}));
  const ahead = draw(future);
  A.match(part(ahead,'waiting'),/29\/12\/2026.*?Reposição agendada · 5ª aula do mês/);
  A.match(ahead,/0 · Em dia/);
  A.equal(part(ahead,'used'),'');
  console.log('PASS P69 histórico em duas colunas, créditos, chamada, faltas, quinta aula, antecipação, agendamentos e outros professores');
} finally {global.Date=DateBase;}
