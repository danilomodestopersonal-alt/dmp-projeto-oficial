'use strict';
// Chrome isolado da P63. Os três horários incluem dupla, trio misto e aula individual.
const assert = require('node:assert/strict');
const run = require('./p63-home.cjs');

function setup(){
  // P63 troca um nome após montar o título. O DMP identifica o grupo pelo título.
  const students = window.__data['/api/data'].data;
  const event = window.__data['/api/google/calendar'].events.find(e=>e.id==='ev1');
  event.summary = 'Aula '+[2,3,4].map(i=>students[i].name).join(' e ');
}

async function check({resize, start, visible, wait, inspect, shot}) {
  for (const [width, height] of [[1366, 768], [1536, 864], [390, 844]]) {
    const desktop = width >= 1000;
    await resize(width, height);
    await start('kids3');
    await visible('main[' + (desktop ? 'data-desk' : 'data-m53') + '=today]');
    await wait('document.querySelectorAll(".calendar-today-panel .calendar-slot-student").length >= 6');
    await visible('.calendar-slot-student > .status-chip.absent');
    const result = await inspect(async desktop => {
      await document.fonts.ready;
      await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done())));
      const all = (el, selector) => [...el.querySelectorAll(selector)];
      const rect = el => el.getBoundingClientRect();
      const errors = [...window.errors];
      const check = (ok, message) => { if (!ok) errors.push(message); };
      const slots = all(document, '.calendar-today-panel .calendar-multi-row:has(.calendar-slot-students)');
      const summary = [];
      check(document.documentElement.scrollWidth <= innerWidth + 1, 'Rolagem horizontal');
      check(all(document, '.hour73').length === (desktop ? slots.length : 0), 'Quantidade de horários laterais');
      check(all(document, '[data-side-time]').length === (desktop ? slots.length : 0), 'Escopo do layout');
      for (const slot of slots) {
        const time = slot.querySelector('.calendar-time').textContent.trim();
        const list = slot.querySelector('.calendar-slot-students');
        const rows = all(list, ':scope > .calendar-slot-student');
        const pending = rows.filter(row => !row.querySelector(':scope > .status-chip'));
        summary.push([time, rows.length, pending.length]);
        if (!desktop) continue;
        const hour = slot.querySelector('button.hour73');
        check(!!hour, time + ' sem botão lateral');
        if (!hour) continue;
        const count = rows.length + (rows.length === 1 ? ' aluno' : ' alunos');
        check(hour.querySelector('small')?.textContent.trim() === count, time + ' contagem');
        check(hour.querySelector('.calendar-time')?.textContent.trim() === time, time + ' horário');
        const h = rect(hour), l = rect(list);
        check(h.width > 0 && h.right <= l.left + 1 && h.top <= rect(rows[0]).top + 1 &&
          h.bottom >= rect(rows.at(-1)).bottom - 1, time + ' posição da coluna lateral');
        for (const row of pending) {
          const buttons = all(row, 'button.compact-action').filter(b => rect(b).width && rect(b).height);
          check(buttons.map(b => b.textContent.trim()).join('|') === 'Histórico|Registrar|Presença|Ausência',
            time + ' ações pendentes');
        }
        for (const [i, row] of rows.entries()) {
          const r = rect(row);
          check(!i || rect(rows[i - 1]).bottom <= r.top + 1, time + ' linhas sobrepostas');
          const fields = all(row, 'button,.last52,.home-assessment-badge').filter(el => rect(el).width && rect(el).height);
          for (const [j, el] of fields.entries()) {
            const a = rect(el);
            check(a.left >= r.left - 1 && a.right <= r.right + 1 && a.top >= r.top - 1 && a.bottom <= r.bottom + 1,
              time + ' fora da linha ' + el.className);
            for (const other of fields.slice(0, j)) {
              const b = rect(other);
              check(a.right <= b.left + 1 || b.right <= a.left + 1 || a.bottom <= b.top + 1 || b.bottom <= a.top + 1,
                time + ' sobreposição ' + el.className + ' e ' + other.className);
            }
          }
        }
      }
      return {errors, summary};
    }, desktop);
    await shot('P73-Agenda-' + width);
    assert.deepEqual(result.summary, [['05:30', 2, 0], ['06:30', 3, 1], ['07:30', 1, 1]], width + ' px • grupos e pendências');
    assert.deepEqual(result.errors, [], width + ' px • ' + JSON.stringify(result.errors));
    console.log('PASS P73 • Agenda de hoje • ' + width + ' px • ' + (desktop ? 'horário lateral e ações' : 'celular preservado'));
  }
}
run(check,setup).catch(error => { console.error(error.stack || error); process.exitCode = 1; });
