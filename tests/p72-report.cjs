'use strict';
const assert = require('node:assert/strict');
const H = require('./p47-harness.cjs');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
let imageProps;
const load = H.loader({
  '@/lib/db': { pool: { query() { throw Error('DB forbidden'); } } },
  './KidsImage59': props => { imageProps = props; return null; },
});
const page = 'components/kids/KidsPage.tsx';
const src = H.read(page);
const { buildReport, reportHtml, Reports } = load(page, src +
  '\nexports.buildReport=buildReport;exports.reportHtml=reportHtml;exports.Reports=Reports;');
const { kidsStudentReportDocument, kidsStudentReportPeriod } = load('lib/kids/student-report.ts');
const { activeKidsSemester, semesterLabel, newPlan68 } = load('lib/kids/semesters.ts');
const { computeKidsStudentReplacementBalance } = load('lib/kids/replacement-balance.ts');
const { defaultReportMessage, reportText } = load('lib/kids/report-message71.ts');
const expected = '2º semestre de 2026 · Aulas regulares de 03/08/2026 a 19/12/2026';

const originalDate = global.Date;
const originalLocation = global.location;
try {
  // Test a closed January makeup even when the validation runs in December.
  const now = originalDate.parse('2027-01-25T15:00:00Z');
  global.Date = class extends originalDate {
    constructor(...args) { super(...(args.length ? args : [now])); }
    static now() { return now; }
  };
  global.location = { origin: 'https://dmp.invalid' };
  const term = activeKidsSemester(H.fixture(), '2027-01-25');
  assert.equal(term.semesterEnd, '2027-01-31');
  const initial = computeKidsStudentReplacementBalance(term, H.id);
  const example = term.lessons.find(l => l.kind === 'REPLACEMENT');
  for (const date of ['2026-12-20', '2027-01-10']) {
    const lesson = { ...example, id: 'extra:' + date, date, replacementStudentIds: [H.id],
      attendance: { [H.id]: 'PRESENT' }, updatedAt: date + 'T20:00:00Z' };
    term.lessons.push(lesson);
    term.replacementUsages.push({ id: 'replacement-usage:' + lesson.id + ':' + H.id,
      studentId: H.id, lessonId: lesson.id, date, attendance: 'PRESENT', recordedAt: lesson.updatedAt });
  }
  term.plan68 = { ...newPlan68(term), ready: true, end: '2027-06-22' };
  const snapshot = JSON.stringify(term);
  const report = buildReport(term, 'student', H.id);
  assert.equal(report.subtitle, expected);
  assert.equal(buildReport(term, 'student', H.other).subtitle, expected);
  assert.equal(computeKidsStudentReplacementBalance(term, H.id).balance, initial.balance + 2);
  assert.match(report.body, /20\/12\/2026/);
  assert.match(report.body, /10\/01\/2027/);
  assert.match(report.body, /5ª aula do mês/);
  const doc = kidsStudentReportDocument(report, global.location.origin);
  assert.equal(reportHtml(report), doc);
  assert.ok(doc.includes('<p class="report-period">' + expected + '</p>'));
  assert.doesNotMatch(doc.split('</header>')[0], /31\/01\/2027/);
  for (const desktop of [true, false]) {
    imageProps = undefined;
    const view = renderToStaticMarkup(React.createElement(Reports,
      { desktop, data: term, kind: 'student', reportId: H.id }));
    assert.ok(view.includes('<p>' + expected + '</p>'));
    assert.equal(imageProps.period, expected);
    assert.equal(imageProps.semester, semesterLabel(term));
    assert.equal(imageProps.html, kidsStudentReportDocument(report, ''));
  }
  const message = reportText(defaultReportMessage, imageProps.title, imageProps.semester);
  assert.match(message, /2º semestre de 2026/);
  assert.doesNotMatch(message, /31\/01\/2027/);
  assert.equal(JSON.stringify(term), snapshot);
  const next = activeKidsSemester(term, '2027-02-01');
  assert.equal(kidsStudentReportPeriod(next), '1º semestre de 2027 · Aulas regulares de 01/02/2027 a 22/06/2027');
  assert.equal(next.semesterEnd, '2027-07-31');
  assert.equal(buildReport(next.archivedSemesters[0], 'student', H.id).subtitle, expected);
  assert.equal(kidsStudentReportPeriod({ ...term, semesterEnd: '2027-01-30' }), expected);
  assert.equal(kidsStudentReportPeriod({ ...term, semesterEnd: '2026-11-26' }),
    '2º semestre de 2026 · Aulas regulares de 03/08/2026 a 26/11/2026');
} finally {
  global.Date = originalDate;
  if (originalLocation === undefined) delete global.location;
  else global.location = originalLocation;
}
console.log('PASS P72 calendário regular no relatório individual e reposições do recesso preservadas.');
