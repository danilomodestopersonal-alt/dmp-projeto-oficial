'use strict';
// Somente o build local e o calendário fictício do teste P63.
const assert = require('node:assert/strict');
const run = require('./p63-home.cjs');

function setup() {
  const data = window.__data;
  const students = data['/api/data'].data;
  const events = data['/api/google/calendar'].events;
  // A P63 muda o nome no cadastro após gerar o título da aula em trio.
  events.find(e => e.id === 'ev1').summary = 'Aula ' + [2,3,4].map(i => students[i].name).join(' e ');
  for (const [id,index] of [['ev1',4], ['ev2',5], ['long',6]]) {
    const event = events.find(e => e.id === id);
    students[index].sessions.unshift({...students[0].sessions[0], id:'absence79-'+index,
      date:event.start.slice(0,10), calendarEvent:{...event}});
  }
}

async function check({start,resize,visible,click,inspect,runJS,shot}) {
  for (const width of [1536, 1000, 390]) {
    await resize(width, 844);
    await start('kids3');
    await click('.dashboard-nav-item[aria-label="Agenda"]');
    if (width < 1000) {
      await visible('.week55 .m53-event em');
      const state = await inspect(() => [
        document.querySelectorAll('.week52,[data-absence79]').length,
        document.querySelectorAll('.week55 .day57').length,
        [...document.querySelectorAll('.week55 .m53-event em')].filter(e => e.textContent === 'Ausente').length,
        document.documentElement.scrollWidth <= innerWidth + 1,
        window.errors
      ]);
      assert.deepEqual(state, [0,7,5,true,[]]);
      await shot('Agenda79-celular');
      continue;
    }
    await visible('.person52 [data-absence79]');
    for (let mode = 0; mode < 2; mode++) {
      if (mode) {
        await click('.cal52 .row52:first-child > button:first-of-type');
        await runJS('document.querySelector(".person52 [data-absence79]").scrollIntoView({block:"center"})');
      }
      const result = await inspect(async () => {
        await document.fonts.ready;
        const errors = [...window.errors];
        const box = el => el.getBoundingClientRect();
        const tags = [...document.querySelectorAll('.person52 [data-absence79]')];
        const labels = [];
        for (const badge of tags) {
          const row = badge.closest('.person52'), name = row.firstElementChild;
          const event = row.closest('.event52');
          const b = box(badge), r = box(row), n = box(name), e = box(event);
          labels.push(name.textContent);
          if (badge.textContent !== 'Ausente' || row.textContent !== name.textContent + ' Ausente') errors.push('texto');
          if (row.tagName !== 'BUTTON' || row.disabled || row.tabIndex < 0) errors.push('ação');
          const edge = e.right-parseFloat(getComputedStyle(event).paddingRight)-parseFloat(getComputedStyle(event).borderRightWidth);
          if (Math.abs(b.right-edge) > 1 || Math.abs(b.right-r.right) > 1 || b.width < 1 || b.height < 1 || b.bottom > e.bottom+1 ||
              n.left < e.left-1 || n.right > e.right+1 || b.right > e.right+1 ||
              (n.right > b.left+1 && n.bottom > b.top+1)) errors.push('geometria de '+name.textContent);
          if (getComputedStyle(badge).color === getComputedStyle(name).color ||
              getComputedStyle(badge).backgroundColor === 'rgba(0, 0, 0, 0)') errors.push('cor');
        }
        const groups = [...document.querySelectorAll('.event52[data-kind="Personal"]')];
        if (groups.some(group => group.scrollWidth > group.clientWidth+1 || group.scrollHeight > group.clientHeight+1)) errors.push('corte');
        if (document.documentElement.scrollWidth > innerWidth+1) errors.push('rolagem na página');
        const sizes = groups.filter(group => group.querySelector('[data-absence79]')).map(group =>
          [group.querySelectorAll('.person52').length,group.querySelectorAll('[data-absence79]').length]).sort();
        return {errors, labels:labels.sort(), sizes, mode:document.querySelector('.cal52 .row52 > button').textContent};
      });
      assert.match(result.mode, mode ? /Grade completa/ : /Grade compacta/);
      assert.deepEqual(result.errors, [], width+' '+result.mode+' '+JSON.stringify(result.errors));
      assert.deepEqual(result.sizes, [[1,1],[2,1],[3,2],[4,1]]);
      assert.deepEqual(result.labels, ['Adriana Cristina de Albuquerque Monteiro','Ana Costa','Janaina Macari','Lia Castro','Sylvia Cardoso']);
      await shot('Agenda79-'+width+'-'+mode);
    }
    await click('.person52 [data-absence79]');
    await visible('.student-profile-page');
    assert.deepEqual(await runJS('window.errors'), []);
  }
  console.log('PASS P79 • Agenda em Chrome, 1536, 1000 e 390 px, dois modos de grade, etiquetas, nomes e perfil.');
}

run(check,setup).catch(error => { console.error(error); process.exitCode=1; });
