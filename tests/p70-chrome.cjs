'use strict';
// P63 intercepts all requests locally and sets the browser clock to 15/12/2026.
const A = require('node:assert/strict');
const run = require('./p63-home.cjs');

function setup() {
  const k = window.__data['/api/kids'].data;
  const sample = k.classes[0], lesson = k.lessons[0];
  const group = (id, category, weekday, hour, size) => ({
    ...sample, id, category, name: 'Turma ' + id, weekday,
    startTime: hour + ':00', endTime: (hour + 1) + ':00',
    students: Array.from({length:size}, (_, i) => ({
      id: id + '-' + i, name: 'Aluno ' + id + ' ' + i, active: true, startDate: '2026-08-03'
    }))
  });
  k.semesterStart = '2026-08-03';
  k.semesterEnd = '2027-01-31';
  k.classes = [
    group('mon', 'RED', 1, 16, 5), group('tue', 'ORANGE', 2, 16, 6),
    group('early', 'ORANGE', 3, 15, 7), group('mid', 'RED', 3, 16, 0),
    group('late', 'ORANGE', 3, 17, 3), group('thu', 'YELLOW', 4, 16, 2)
  ];
  // One student in two levels, five groups counted, one extra seat in 'early'.
  k.classes[1].students[0] = {...k.classes[0].students[0]};
  k.lessons = k.classes.map(g => ({
    ...lesson, classId:g.id, id:'lesson-' + g.id, kind:'REGULAR',
    date:'2026-12-' + (13 + g.weekday), attendance:{},
    status:g.weekday === 1 ? 'COMPLETED' : g.weekday === 3 ? 'CANCELLED' : 'SCHEDULED',
    ...(g.weekday === 3 ? {cancelReason:'RAIN', replacementEligible:true} : {})
  })).reverse();
}

async function check({start, resize, wait, click, inspect, runJS, visible, shot}) {
  async function tab(name) {
    const select = '[...document.querySelectorAll("nav[data-nav69] button")].find(b=>b.getBoundingClientRect().width && b.textContent.trim()===' + JSON.stringify(name) + ')';
    await wait('!!' + select);
    await runJS(select + '.click()');
  }
  const ids = () => inspect(() => Array.from(document.querySelectorAll('[data-term69] button[data-group70]'), b => b.dataset.group70));
  async function filter(key, expected) {
    const selector = '[data-term69] button[data-filter70="' + key + '"]';
    await click(selector);
    if (key !== 'clear') await visible(selector + '[aria-pressed=true]');
    A.deepEqual(await ids(), expected, key);
  }
  for (const width of [390, 1366]) {
    await resize(width, 840);
    await start('kids1');
    await click('.dashboard-nav-item[aria-label="Aulas Kids"]');
    await tab('Agenda');
    const wed = '[data-agenda70] .cal68 button[data-day="2026-12-16"]';
    await visible(wed);
    await visible('[data-agenda70] [data-legend70]');
    const marks = await inspect(() => {
      const root = document.querySelector('[data-agenda70]');
      const days = Array.from(root.querySelectorAll('.cal68 button[data-day]'));
      const dots = days.flatMap(d => Array.from(d.querySelectorAll('[data-ball]'), m =>
        [d.dataset.day.slice(-2), m.dataset.ball, m.dataset.status]));
      const cancelled = root.querySelector('.cal68 [data-ball="ORANGE"][data-status="CANCELLED"]');
      return [days.length, dots, ['::before', '::after'].every(p => getComputedStyle(cancelled,p).content !== 'none'),
        root.textContent.toLowerCase().includes('chamada pendente')];
    });
    A.deepEqual(marks, [7, [
      ['14','RED','COMPLETED'], ['15','ORANGE','SCHEDULED'],
      ['16','ORANGE','CANCELLED'], ['16','RED','CANCELLED'], ['16','ORANGE','CANCELLED'],
      ['17','YELLOW','SCHEDULED']
    ], true, false]);
    await click(wed);
    await visible(wed + '[aria-pressed=true]');
    A.deepEqual(await inspect(() => Array.from(document.querySelectorAll('[data-agenda70] button[data-lesson70]'),
      b => [b.dataset.lesson70,b.textContent.includes('Chuva')])), [['lesson-early',true],['lesson-mid',true],['lesson-late',true]]);
    await shot('Agenda70-' + width);

    await tab('Preparar próximo semestre');
    await visible('[data-term69] [data-filter70="ALL-occupancy"]');
    const summary = await inspect(() => {
      const root = document.querySelector('[data-term69]');
      return ['pupils','classes','occupancy','free'].map(key =>
        root.querySelector('[data-filter70="ALL-' + key + '"] strong').textContent);
    });
    A.deepEqual(summary, ['20', '5', '70%', '10']);
    await filter('ALL-occupancy', ['early','tue','mon','late','mid']);
    const bars = await inspect(() => Array.from(document.querySelectorAll('[data-term69] button[data-group70]'), b => {
      const meter = b.querySelector('[data-meter70]'), seats = b.querySelector('[data-free70]');
      return [b.dataset.category70, meter.dataset.meter70, meter.querySelector('strong').textContent,
        Number(seats.dataset.free70), meter.getBoundingClientRect().width > 0 && seats.getBoundingClientRect().width > 0];
    }));
    A.deepEqual(bars, [
      ['ORANGE','over','117%',0,true], ['ORANGE','full','100%',0,true],
      ['RED','open','83%',1,true], ['ORANGE','open','50%',3,true], ['RED','open','0%',6,true]
    ]);
    await shot('Ocupacao70-' + width);
    await filter('ALL-free', ['mon','mid','late']);
    await filter('ALL-classes', ['mon','tue','early','mid','late']);
    await filter('ALL-pupils', []);
    A.deepEqual(await inspect(()=>{
      const list=[...document.querySelectorAll('[data-term69] [data-pupil71]')].map(b=>b.dataset.pupil71);
      return [list.length,new Set(list).size];
    }),[20,20]);
    await filter('RED-free', ['mon','mid']);
    await filter('RED-pupils', []);
    A.deepEqual(await inspect(()=>{
      const list=[...document.querySelectorAll('[data-term69] [data-pupil71]')].map(b=>b.dataset.pupil71);
      return [list.length,new Set(list).size];
    }),[5,5]);
    await filter('RED-classes', ['mon','mid']);
    await filter('ORANGE-free', ['late']);
    await filter('GREEN-classes', []);
    await filter('clear', ['mon','tue','early','mid','late','thu']);
    await click('[data-term69] button[data-group70="mon"]');
    await visible('[data-term69] button[data-group70="mon"][aria-expanded=true]');
    console.log('PASS P70 • Agenda por horário, cancelamentos, vagas, ocupação e filtros em ' + width + ' px.');
  }
}

run(check, setup).catch(e => { console.error(e.stack || e); process.exitCode = 1; });
