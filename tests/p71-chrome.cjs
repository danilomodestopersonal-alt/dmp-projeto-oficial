'use strict';
// P63 runs the local build with an isolated browser and simulated APIs.
const A = require('node:assert/strict');
const run = require('./p63-home.cjs');

function setup() {
  const db = window.__data['/api/kids'];
  const k = db.data, sample = k.classes[0], lesson = k.lessons[0];
  k.semesterStart = '2026-08-03';
  k.semesterEnd = '2027-01-31';
  k.classes = Array.from({length:13}, (_, i) => {
    const hour = 14 + Math.floor(i / 5);
    return {
      ...sample, id:'g' + i, name:'Turma ' + i, category:i < 2 ? 'RED' : 'ORANGE',
      weekday:1 + i % 5, startTime:hour + ':00', endTime:(hour + 1) + ':00',
      students:[{
        id:'p' + i, name:i === 0 ? 'Ágata Teste' : 'Aluno ' + i, active:true,
        startDate:k.semesterStart, ...(i === 0 ? {motherName:'Mãe Teste', motherPhone:'11900000001'} : {})
      }]
    };
  });
  // Two red classes share one child. Contacts must survive on both enrolments.
  k.classes[1].students.push({...k.classes[0].students[0]});
  k.lessons = k.classes.map(g => ({
    ...lesson, id:'lesson-' + g.id, classId:g.id, kind:'REGULAR',
    date:'2026-12-' + (13 + g.weekday), attendance:{},
    status:g.weekday === 1 ? 'COMPLETED' : 'SCHEDULED'
  }));

  // Echo the actual PUT payload through P50's in-memory API, including on later reads.
  const mock = window.fetch;
  window.fetch = async (url, options = {}) => {
    if (url === '/api/kids' && options.method === 'PUT') {
      db.data = JSON.parse(options.body);
      window.saved71 = db.data;
    }
    return mock(url, options);
  };
}

async function check({start, resize, visible, click, wait, runJS, inspect, shot}) {
  async function button(name, area = 'nav[data-nav69]') {
    const find = '[...document.querySelectorAll(' + JSON.stringify(area + ' button') +
      ')].find(b=>b.getBoundingClientRect().width && b.textContent.includes(' + JSON.stringify(name) + '))';
    await wait('!!' + find);
    await runJS(find + '.click()');
  }
  async function type(selector, value) {
    await visible(selector);
    // The phone editor switches from its formatted display to raw digits on focus.
    await inspect(s => document.querySelector(s).focus(), selector);
    await inspect(({selector, value}) => {
      const input = document.querySelector(selector);
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, value);
      input.dispatchEvent(new Event('input', {bubbles:true}));
    }, {selector, value});
    await wait('document.querySelector(' + JSON.stringify(selector) + ')?.value === ' + JSON.stringify(value));
  }
  async function fit(label) {
    A.ok(await inspect(() => document.documentElement.scrollWidth <= innerWidth + 1),
      'Rolagem horizontal em ' + label);
  }
  const count = selector => inspect(s => document.querySelectorAll(s).length, selector);
  const red = '[data-categories71] button[data-level71="RED"]';
  const pupil = '[data-pupils71] [data-pupil71="p0"]';
  const search = '[data-pupils71] input[aria-label="Buscar aluno"]';
  const profile = '[data-profile71]';
  const father = profile + ' [data-contact71="father"]';
  const mother = profile + ' [data-contact71="mother"]';
  const contacts = () => inspect(() => ['motherName','motherPhone','fatherName','fatherPhone'].map(name => {
    const value = document.querySelector('[data-profile71] input[name="' + name + '"]').value;
    return name.endsWith('Phone') ? value.replace(/\D/g, '') : value;
  }));

  async function performance(width) {
    // P51 and P55 provide six workouts in December, including two indoor rides.
    const calendar = 'section[aria-label^="Calendário de atividades de "]';
    const today = calendar + ' [data-day71="15/12/2026"] button[data-activity71="SPINNING"]';
    await click('.dashboard-nav-item[aria-label="Performance"]');
    await visible('.desk-sports article svg[data-sport71]');
    await visible(today);
    await runJS('document.fonts.ready.then(()=>true)');
    const result = await inspect(selector => {
      const monthly = document.querySelector(selector);
      const cards = [...document.querySelectorAll('.desk-sports article')];
      const icons = [...monthly.querySelectorAll('button[data-activity71] svg[data-sport71]')];
      const size = node => {
        const r = node.getBoundingClientRect();
        return Math.min(r.width, r.height);
      };
      return {
        total:monthly.querySelector('.month52').textContent,
        cards:cards.map(card => [card.querySelector('svg').dataset.sport71, card.querySelector('strong').textContent]),
        small:cards.every(card => card.getBoundingClientRect().height <= 110),
        cardIcon:Math.min(...cards.map(card => size(card.querySelector('svg')))),
        dayIcon:Math.min(...icons.filter(icon => icon.parentElement.matches(':only-child')).map(size)),
        smallest:Math.min(...icons.map(size)),
        days:icons.map(icon => icon.dataset.sport71).sort(),
        fits:[monthly, ...cards].every(node => node.scrollWidth <= node.clientWidth + 1)
      };
    }, calendar);
    A.equal(result.total, '6 treinos no mês');
    A.deepEqual(result.cards, [
      ['CYCLING','2 treinos'], ['STRENGTH','1 treino'], ['SPINNING','2 treinos'], ['TENNIS','1 treino']
    ]);
    A.deepEqual(result.days, ['CYCLING','CYCLING','SPINNING','SPINNING','STRENGTH','TENNIS']);
    A.ok(result.small && result.fits, 'Cartões e calendário em ' + width + ' px');
    A.ok(result.cardIcon >= (width === 390 ? 26 : 30), 'Ícone do cartão em ' + width + ' px: ' + result.cardIcon);
    A.ok(result.dayIcon >= (width === 390 ? 22 : 26), 'Ícone do dia em ' + width + ' px: ' + result.dayIcon);
    A.ok(result.smallest >= 18, 'Ícone em dia com mais de um treino');
    await fit('Performance ' + width);
    await shot('Performance71-' + width);
    await click(calendar + ' button[aria-label="Mês anterior"]');
    await wait('document.querySelector(".month52")?.textContent === "1 treino no mês"');
    A.equal(await count(calendar + ' button svg[data-sport71="SPINNING"]'), 1);
    await click(calendar + ' button[aria-label="Próximo mês"]');
    await visible(today);
    await click(today);
    const dialog = '[role="dialog"][aria-label="Velocity"]';
    await visible(dialog);
    A.match(await inspect(s => document.querySelector(s).textContent, dialog), /15\/12\/2026/);
    await button('Fechar', dialog);
    await wait('!document.querySelector(' + JSON.stringify(dialog) + ')');
    console.log('PASS P71 • Performance mensal, modalidades e detalhe do treino em ' + width + ' px.');
  }

  for (const width of [390, 1366]) {
    await resize(width, 840);
    await start('kids1');
    await click('.dashboard-nav-item[aria-label="Aulas Kids"]');
    await visible(red);
    await fit('Visão geral ' + width);
    if (width === 1366) {
      const dashboard = '[data-kview="dashboard"]';
      const classes = '[data-kview="classes"]';
      const row = classes + ' [data-table71="classes"] tbody tr[data-group71]';
      await visible(dashboard + ' [data-table71="seats"]');
      A.equal(await count(dashboard + ' [data-table71="seats"] tbody tr[data-group71]'), 13);
      A.equal(await count(dashboard + ' .meters52 button'), 5);
      await shot('Resumo71-' + width);
      await button('Turmas ativas', dashboard + ' .meters52');
      await visible(row);
      A.equal(await count(row), 13, 'Todas as turmas em uma lista');
      A.equal(await count(row + ' [data-load71]'), 13);
      A.ok(await inspect(area => ![...document.querySelectorAll(area + ' button')]
        .some(b => /Anteriores|Próximas/.test(b.textContent)), classes), 'Sem paginação de turmas');
      await click(row + '[data-group71="g12"]');
      await visible(row + '[data-group71="g12"][data-current="true"]');
      await wait('document.querySelector("[data-panel71]")?.textContent.includes("Aluno 12")');
      await fit('Turmas');
      await shot('Turmas71-' + width);
      await button('Visão geral');
      for (const [title, situation] of [['Aulas realizadas','Realizada'], ['Aulas canceladas','Cancelada']]) {
        await button(title, dashboard + ' .meters52');
        const filter = '[data-agenda70] select[aria-label="Situação"]';
        await visible(filter);
        A.equal(await inspect(s => document.querySelector(s).value, filter), situation, title);
        await button('Visão geral');
      }
      await visible(red);
    }

    await click(red);
    await visible('button.line68');
    A.deepEqual(await inspect(() => Array.from(document.querySelectorAll('button.line68 > b:first-child'),
      b => b.textContent).sort()), ['Aluno 1', 'Ágata Teste']);
    await runJS('[...document.querySelectorAll("button.line68")].find(b=>b.textContent.includes("Ágata Teste")).click()');
    await button('Editar cadastro', '.hero68');
    await visible(mother + ' input[name="motherPhone"]');
    await visible(father + ' input[name="fatherName"]');
    const original = ['Mãe Teste', '11900000001', '', ''];
    A.deepEqual(await contacts(), original);
    await type(father + ' input[name="fatherName"]', 'Pai Teste');
    await type(father + ' input[name="fatherPhone"]', '11900000002');
    // Check each destination without following either link.
    await visible(father + ' a[href$="5511900000002"]');
    await visible(mother + ' a[href$="5511900000001"]');
    await visible(profile + ' [data-actions71] [data-save71]');
    A.ok(await inspect(() => {
      const body = document.querySelector('[data-profile71] [data-body71]');
      const save = document.querySelector('[data-profile71] [data-save71]').getBoundingClientRect();
      return body.scrollWidth <= body.clientWidth + 1 && save.top >= 0 && save.bottom <= innerHeight + 1;
    }), 'Campos e rodapé do cadastro em ' + width + ' px');
    await fit('Cadastro ' + width);
    await shot('Cadastro71-' + width);
    await click(profile + ' [data-save71]');
    await wait('!document.querySelector("[data-profile71]")');
    const saved = await inspect(() => window.saved71?.classes.flatMap(g =>
      g.students.filter(s => s.id === 'p0').map(s => [s.motherName, s.motherPhone, s.fatherName, s.fatherPhone])));
    const expected = [...original.slice(0, 2), 'Pai Teste', '11900000002'];
    A.deepEqual(saved, [expected, expected], 'Os dois contatos nas duas turmas');
    await button('Editar cadastro', '.hero68');
    await visible(profile + ' [data-cancel71]');
    A.deepEqual(await contacts(), expected, 'Contatos após reabrir');
    await click(profile + ' [data-cancel71]');
    await wait('!document.querySelector("[data-profile71]")');

    await button('Preparar próximo semestre');
    await click('[data-term69] [data-filter70="ALL-pupils"]');
    await visible(pupil);
    A.equal(await count('[data-pupils71] [data-pupil71]'), 13, 'Uma linha por aluno');
    A.deepEqual(await inspect(s => Array.from(document.querySelectorAll(s + ' [data-slot71]'),
      node => node.dataset.slot71).sort(), pupil), ['g0', 'g1']);
    await fit('Alunos do próximo semestre ' + width);
    await shot('Alunos71-' + width);
    await type(search, 'agata');
    await wait('document.querySelectorAll("[data-pupil71]").length === 1');
    await click(pupil);
    await visible('[data-term69] [data-back71]');
    A.deepEqual(await inspect(() => Array.from(document.querySelectorAll('[data-term69] button[data-group70]'),
      b => b.dataset.group70).sort()), ['g0', 'g1']);
    await click('[data-term69] [data-back71]');
    await visible(pupil);
    A.equal(await inspect(s => document.querySelector(s).value, search), 'agata');
    await click('[data-term69] [data-filter70="RED-pupils"]');
    await visible('[data-term69] [data-filter70="RED-pupils"][aria-pressed="true"]');
    A.deepEqual(await inspect(() => Array.from(document.querySelectorAll('[data-pupils71] [data-pupil71]'),
      b => b.dataset.pupil71).sort()), ['p0', 'p1']);
    A.deepEqual(await inspect(() => window.errors), []);
    console.log('PASS P71 • Painel, cadastro, contatos e alunos da próxima grade em ' + width + ' px.');
    await performance(width);
    A.deepEqual(await inspect(() => window.errors), []);
  }
}

run(check, setup).catch(e => { console.error(e.stack || e); process.exitCode = 1; });
