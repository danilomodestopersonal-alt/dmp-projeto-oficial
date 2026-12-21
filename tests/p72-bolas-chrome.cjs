'use strict';

const A = require('node:assert/strict');
const run = require('./p63-home.cjs');

// Apenas dados sintéticos do navegador isolado, sem gravações.
function setup() {
  const k = window.__data['/api/kids'].data;
  const sample = k.classes[0], lesson = k.lessons[0];
  k.semesterStart = '2026-08-03';
  k.semesterEnd = '2027-01-31';
  k.classes = ['RED', 'ORANGE', 'YELLOW'].map((category, i) => ({
    ...sample, id:'g' + i, name:'Turma ' + i, category,
    weekday:i + 1, startTime:'14:00', endTime:'15:00',
    students:Array.from({length:[2, 10, 1][i]}, (_, j) => ({
      id:'p' + i + '-' + j, name:'Aluno ' + i + ' ' + j, active:true, startDate:k.semesterStart
    }))
  }));
  k.lessons = k.classes.map(g => ({
    ...lesson, id:'lesson-' + g.id, classId:g.id, kind:'REGULAR',
    date:'2026-12-' + (13 + g.weekday), attendance:{}, status:'COMPLETED'
  }));
}

async function check({start, resize, click, visible, runJS, inspect, shot}) {
  const red = '[data-categories71] button[data-level71="RED"]';
  for (const width of [390, 1366]) {
    await resize(width, 840);
    await start('kids1');
    await click('.dashboard-nav-item[aria-label="Aulas Kids"]');
    await visible(red);
    await runJS('document.fonts.ready.then(() => true)');
    const layout = await inspect(() => {
      const bar = [...document.querySelectorAll('[data-categories71]')].find(b => b.clientWidth);
      const buttons = [...bar.querySelectorAll('button[data-level71]')];
      return {
        fits:document.documentElement.scrollWidth <= innerWidth + 1 && bar.scrollWidth <= bar.clientWidth + 1,
        cells:buttons.map(b => {
          const style = getComputedStyle(b), number = b.querySelector('strong'), box = b.getBoundingClientRect();
          const text = document.createRange();
          text.selectNodeContents([...b.childNodes].find(n => n.nodeType === 3 && n.textContent.trim()));
          const label = text.getBoundingClientRect(), count = number.getBoundingClientRect();
          return {id:b.dataset.level71, value:number.textContent, ink:getComputedStyle(number).color,
            touch:box.height >= 44 && box.width >= 44,
            styled:style.display === 'grid' && style.borderLeftWidth === '0px',
            fits:count.right <= box.right && label.left - b.querySelector('svg').getBoundingClientRect().right >= 3
              && count.left - label.right >= 3 && b.scrollWidth <= b.clientWidth + 1};
        })
      };
    });
    A.ok(layout.fits, 'Sem rolagem horizontal');
    A.deepEqual(layout.cells.map(cell => cell.value), ['0', '0', '2', '10', '0', '1']);
    A.notEqual(layout.cells[0].ink, layout.cells[2].ink, 'Diferenciar contagens zeradas');
    for (const cell of layout.cells) {
      A.ok(cell.touch && cell.styled && cell.fits, width + ' px • ' + JSON.stringify(cell));
    }
    await shot('Bolas72-' + width);
    await click(red);
    await visible('button.line68');
    A.deepEqual(await inspect(() => Array.from(document.querySelectorAll('button.line68 > b:first-child'),
      b => b.textContent).sort()), ['Aluno 0 0', 'Aluno 0 1']);
    console.log('PASS P72 • Barra e filtro por bola em ' + width + ' px.');
  }
}
run(check, setup).catch(error => {console.error(error.stack || error);process.exitCode = 1});
