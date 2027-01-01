'use strict';
// P63 serves only this build over a private CDP pipe. The browser never reaches a real account.
const A = require('node:assert/strict'), run = require('./p63-home.cjs');

function setup() {
  const original = window.fetch;
  const state = window.testSessions92 = { reads: 0, attempts: [], unexpected: [], mode: '', hold: false };
  function dates(start, seen) {
    const createdAt = '2026-12-' + start + ':00Z';
    return { createdAt, expiresAt: new Date(Date.parse(createdAt) + 7 * 86400000).toISOString(),
      lastSeenAt: seen ? '2026-12-' + seen + ':00Z' : null };
  }
  let rows = [
    { ...dates('13T17:34', '14T14:07'), id: 'sid-b', label: 'Firefox · Linux', current: false },
    { ...dates('14T13:12', '15T08:35'), id: 'sid-a', label: 'Chrome · Android', current: true },
    { ...dates('12T10:15'), id: 'sid-c', label: 'Edge · Windows', current: false },
    { ...dates('11T16:00', '13T21:03'), id: 'sid-d', label: 'Safari · iOS', current: false }
  ];
  const secret = 'teste-local-' + Math.random();
  state.fill = valid => {
    document.querySelector('[data-sessions92] form input').value = valid ? secret : 'incorreta';
  };
  state.clean = () => ![document.body.innerText, JSON.stringify(localStorage), JSON.stringify(sessionStorage)]
    .some(text => text.includes(secret));
  window.fetch = async (url, options = {}) => {
    const path = new URL(url.url || url, location.href).pathname;
    const method = options.method || url.method || 'GET';
    if (path === '/api/settings/sessions/seen' && method === 'POST') return Response.json({ ok: true });
    if (path !== '/api/settings/sessions') return original(url, options);
    if (options.cache !== 'no-store') state.unexpected.push('cache');
    if (method === 'GET') {
      const challenge = 'challenge-' + ++state.reads;
      if (state.mode === 'offline') return Response.json({ message: 'Falha simulada.' }, { status: 503 });
      const sessions = state.mode === 'invalid' ? rows.filter(s => !s.current) : rows;
      return Response.json({ sessions, challenge });
    }
    if (method !== 'POST') throw Error('Método inesperado');
    const data = JSON.parse(options.body);
    if (Object.keys(data).sort().join() !== 'challenge,currentPassword,target' ||
        data.challenge !== 'challenge-' + state.reads || data.target === 'sid-a' ||
        !new Headers(options.headers).get('Content-Type')?.includes('application/json')) {
      state.unexpected.push('payload');
    }
    state.attempts.push(data.target);
    if (state.hold) await new Promise(resolve => { state.release = resolve; });
    if (data.currentPassword !== secret) return Response.json({ message: 'Senha incorreta.' }, { status: 403 });
    const before = rows.length;
    rows = rows.filter(s => s.current || (data.target !== 'others' && s.id !== data.target));
    return Response.json({ ok: true, removed: before - rows.length });
  };
}

async function check({ resize, start, visible, click, inspect, runJS, wait, shot }) {
  const root = '[data-sessions92]', toggle = root + ' h2 button';
  const current = root + ' [data-session92="current"]', other = root + ' [data-session92="other"]';
  const single = other + ' > button', all = root + ' ul + button';
  const refresh = root + ' button[aria-disabled]', password = root + ' form input[type=password]';
  const submit = root + ' form button[type=submit]', cancel = root + ' form button[type=button]';
  const state = 'window.testSessions92';
  const text = () => inspect(s => document.querySelector(s).innerText, root);
  const count = s => inspect(selector => document.querySelectorAll(selector).length, s);
  async function fits() {
    const errors = await inspect(selector => {
      const panel = document.querySelector(selector), box = panel.getBoundingClientRect();
      const errors = [];
      if (box.left < -1 || box.right > innerWidth + 1 || panel.scrollWidth > panel.clientWidth + 1) errors.push('largura');
      for (const element of panel.querySelectorAll('button,input,dd,dt')) {
        const r = element.getBoundingClientRect();
        if (r.left < box.left - 1 || r.right > box.right + 1) errors.push(element.tagName);
        if (element.matches('button') && r.height < 43) errors.push('alvo de toque');
      }
      return errors;
    }, root);
    A.deepEqual(errors, []);
  }
  async function capture(s, name) {
    await inspect(selector => document.querySelector(selector).scrollIntoView({ block: 'center', behavior: 'instant' }), s);
    await shot(name);
  }
  async function scenario(width) {
    await resize(width, 844);
    await start('kids3');
    await click('.dashboard-nav-item[aria-label="Configurações"]');
    await visible(toggle);
    A.equal(await runJS(state + '.reads'), 0);
    A.equal(await inspect(s => document.querySelector(s).getAttribute('aria-expanded'), toggle), 'false');
    await click(toggle);
    await visible(current);
    A.equal(await count(other), 3);
    A.equal(await count(current + ' button'), 0);
    A.equal(await count(root + ' li:first-child[data-session92=current]'), 1);
    const initial = await text();
    for (const label of ['Sessão atual', 'Chrome · Android', '14/12', '10:12', '11:07', '21/12', 'Sem registro']) A.ok(initial.includes(label), label);
    A.doesNotMatch(initial, /sid-|challenge-/);
    await fits();
    await capture(root, 'p92-sessoes-' + width);
    if (width < 500) {
      const height = await inspect(s => Math.ceil(document.querySelector(s).getBoundingClientRect().height), root);
      await resize(width, height + 32);
      await capture(root, 'p92-completo-' + width);
      await resize(width, 844);
    }

    // No stale rows on network failure or an untrustworthy response.
    await runJS(state + '.mode="offline"');
    await click(refresh);
    await visible(root + ' [role=alert]');
    A.equal(await count(root + ' li'), 0);
    A.ok((await text()).includes('Tentar novamente'));
    await runJS(state + '.mode="invalid"');
    await click(refresh);
    A.equal(await count(root + ' li'), 0);
    await runJS(state + '.mode=""');
    await click(refresh);
    await visible(single);
    await click(single);
    await visible(password);
    await fits();
    A.equal(await inspect(s => document.activeElement === document.querySelector(s), password), true);
    await runJS(state + '.fill(true)');
    await click(cancel);
    A.equal(await count(password), 0);
    A.equal(await inspect(s => document.activeElement === document.querySelector(s), single), true);

    // Parent disclosure must not retain the form or old session data.
    await click(all);
    await runJS(state + '.fill(true)');
    await inspect(s => { document.querySelector(s).closest('details').open = false; }, root);
    await wait('!document.querySelector(' + JSON.stringify(password) + ')');
    await inspect(s => { document.querySelector(s).closest('details').open = true; }, root);
    await click(toggle);
    await visible(single);
    A.equal(await runJS(state + '.reads'), 5);
    A.deepEqual(await runJS(state + '.attempts'), []);

    await click(single);
    await runJS(state + '.fill(false)');
    await click(submit);
    await visible(root + ' [role=alert]');
    A.match(await text(), /Senha incorreta/);
    A.equal(await count(other), 3);
    await click(single);
    A.equal(await inspect(s => document.querySelector(s).value, password), '');
    await capture(password, 'p92-confirmar-' + width);
    await runJS(state + '.hold=true;' + state + '.fill(true)');
    await click(submit);
    A.ok(await inspect(s => document.querySelector(s).disabled && !document.querySelector(s).value, password));
    await click(submit);
    A.deepEqual(await runJS(state + '.attempts'), ['sid-b', 'sid-b']);
    await runJS(state + '.hold=false;' + state + '.release()');
    await wait(state + '.reads===7');
    await visible(all);
    A.equal(await count(other), 2);
    A.doesNotMatch(await text(), /Firefox/);
    A.match(await text(), /Uma sessão encerrada/);
    await click(all);
    await visible(password);
    A.equal(await inspect(s => document.querySelector(s).value, password), '');
    await fits();
    await runJS(state + '.fill(true)');
    await click(submit);
    await visible(current);
    A.equal(await count(other), 0);
    A.equal(await count(all), 0);
    A.match(await text(), /2 sessões encerradas/);
    A.match(await text(), /única sessão ativa/);
    await click(toggle);
    A.equal(await count(current), 0);
    await click(toggle);
    await visible(current);
    A.equal(await runJS(state + '.reads'), 9);
    A.deepEqual(await runJS(state + '.attempts'), ['sid-b', 'sid-b', 'others']);
    A.deepEqual(await runJS(state + '.unexpected'), []);
    A.equal(await runJS(state + '.clean()'), true);
    A.deepEqual(await runJS('window.errors'), []);
    console.log('PASS P92', width, 'sessão atual, consulta, falhas, senha, cancelamento e encerramento individual e coletivo.');
  }
  for (const width of process.env.COMPACT_TESTS === '1' ? [1024, 320] : [1366, 390]) {
    try { await scenario(width); }
    catch (error) { await shot('p92-erro-' + width); throw error; }
  }
}

run(check, setup).catch(error => { console.error(error.stack || error); process.exitCode = 1; });
