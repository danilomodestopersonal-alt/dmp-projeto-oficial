'use strict';
// Grade semanal real com eventos sintéticos, sem chamadas ao Google.
const assert = require('node:assert/strict');
const {renderToStaticMarkup} = require('react-dom/server');
const {loader} = require('./p15-harness.cjs');
const {Week52} = loader({
  react: {useRef: current => ({current}), useState: init => [init()], useEffect() {}, useLayoutEffect() {}},
  './AgendaAbsence79.module.css': {row: 'row', name: 'name', absent: 'absent'}
})('components/desktop/AgendaWeek52.tsx');

const day = '2026-12-23';
const people = ['Ana Lima', 'Bruno Martins da Costa', 'Carla Albuquerque de Souza'].map((name, id) => ({name, id: String(id)}));
const event = (id, start, end) => ({id, summary: 'Aula ' + id, start: day + 'T' + start + ':00-03:00', end: day + 'T' + end + ':00-03:00'});
const events = [event('solo', '05:30', '06:30'), event('dupla', '06:30', '07:30'),
  event('trio', '07:30', '08:30'), event('fixo', '07:30', '08:00')];
const before = JSON.stringify({events, people});
const info = e => {
  const ids = {solo: ['0'], dupla: ['1'], trio: ['0','2'], fixo: []}[e.id];
  return {people: people.slice(0, {solo: 1, dupla: 2, trio: 3, fixo: 0}[e.id]),
    fixed: e.id === 'fixo', absent: s => ids.includes(s.id)};
};

for (const compact of [true, false]) {
  const opened = [], students = [], buttons = [];
  const tree = Week52({events, days:[day], info, compact, today:day, connected:false,
    open:e => opened.push(e.id), student:id => students.push(id)});
  function walk(node) {
    if (Array.isArray(node)) return node.forEach(walk);
    if (!node?.props) return;
    if (node.type === 'button') buttons.push(node);
    walk(node.props.children);
  }
  walk(tree);
  const rows = buttons.filter(b => b.props.className?.split(' ').includes('person52'));
  const expected = [[0,true],[0,false],[1,true],[0,true],[1,false],[2,true]];
  assert.equal(rows.length, expected.length);
  rows.forEach((button, i) => {
    const [index, missing] = expected[i];
    const html = renderToStaticMarkup(button);
    assert.equal(html.replace(/<[^>]+>/g,''), people[index].name + (missing ? ' Ausente' : ''));
    assert.equal((html.match(/data-absence79=""/g)||[]).length, Number(missing));
    assert.equal(button.props.type, 'button');
    button.props.onClick();
  });
  assert.deepEqual(students, expected.map(([index]) => people[index].id));
  buttons.filter(b => b.props.className === 'area52').forEach(b => b.props.onClick());
  assert.deepEqual(opened, events.map(e => e.id));
  assert.equal(JSON.stringify({events, people}), before);
}
console.log('PASS P79 • Agenda semanal completa e compacta, nomes, faltas individuais e ações por aluno e evento.');
