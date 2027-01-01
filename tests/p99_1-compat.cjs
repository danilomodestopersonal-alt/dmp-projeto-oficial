'use strict';

// Run the exact shipped workers. No browser profile, real account or push service.
const A = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const cwd = path.resolve(__dirname, '..');
const file = 'public/dmp-push94.js';
const historical = tree => execFileSync('git', ['show', tree + ':' + file], {cwd, encoding:'utf8'});
const workers = [
  ['P98', historical('bfc1e9f793fc228f681bf1001cc2b748866aecae')],
  ['P99', historical('e26779c9f37f9993be5e83d336225b881056fae0')],
  ['P99.1', fs.readFileSync(path.join(cwd, file), 'utf8')]
];
const origin = 'https://dmp.invalid';
const day = '2027-01-01';
const now = Date.parse(day + 'T22:00:00-03:00');
class Clock extends Date {
  constructor(...args) { super(...(args.length ? args : [now])); }
  static now() { return now; }
}
const normal = {title:'DMP · Aviso de teste', kind:'test', path:'/app?home=1'};
const watch = {title:'DMP · Teste do relógio', kind:'watchTest', path:'/app?avisos=1&teste=relogio'};
const compatible = {kind:'test', watch:true, day, until:now + 60_000};
const legacy = {kind:'watchTest', day, until:now + 60_000};
const common = {kind:'test', day, until:now + 60_000};

for (const [version, source] of workers) {
  const events = {}, shown = [], links = [];
  const self = {
    location:{origin},
    addEventListener(type, handler) { events[type] = handler; },
    registration:{showNotification(title, options) { shown.push({title, options}); }},
    clients:{openWindow(url) { links.push(url); }}
  };
  vm.runInNewContext(source, {self, Date:Clock, Intl, URL}, {filename:version + '/' + file});
  function deliver(message, expected) {
    const previous = shown.length;
    const label = version + ' ' + message.kind;
    events.push({data:{json:() => ({...message})}, waitUntil() {}});
    A.equal(shown.length - previous, expected ? 1 : 0, label + ' notification count');
    if (!expected) return;
    const {title, options} = shown.at(-1);
    A.equal(title, expected.title, label);
    A.ok(typeof options.body === 'string' && options.body.length > 0);
    A.deepEqual(Object.keys(options.data).sort(), ['day','kind'], label);
    A.equal(options.data.kind, expected.kind);
    A.equal(options.data.day, day);
    A.doesNotMatch(JSON.stringify({title,options}), /PRIVATE_MARKER|other\.invalid/);
    const before = links.length;
    let closed = false;
    events.notificationclick({notification:{data:options.data, close() { closed = true; }}, waitUntil() {}});
    A.equal(closed, true);
    A.deepEqual(links.slice(before), [origin + expected.path], label + ' destination');
    return options;
  }

  // P98 ignores P99's watchTest entirely. All three versions recognize the
  // compatible envelope, even at night, without issuing a second message.
  const expected = version === 'P99.1' ? watch : normal;
  const old = version === 'P98' ? null : watch;
  const options = deliver(compatible, expected);
  const forged = deliver({...compatible, title:'PRIVATE_MARKER', body:'PRIVATE_MARKER',
    url:'https://other.invalid', data:{student:'PRIVATE_MARKER'}, tag:'PRIVATE_MARKER'}, expected);
  A.equal(forged.body, options.body);
  deliver(common, normal);
  deliver(legacy, old);
  for (const flag of [false, 'true', 1]) deliver({...common, watch:flag}, normal);
  for (const [message, display] of [[common, normal], [legacy, old], [compatible, expected]]) {
    deliver({...message, until:now + 1}, display);
    for (const until of [now - 1, now, undefined, 'future', Infinity]) deliver({...message, until}, null);
    deliver({...message, day:'bad-date'}, null);
  }
  // No extra field can turn an unrelated event into a manual test.
  for (const kind of ['unknown', 'personal', 'billLate', 'securityAccess'])
    deliver({...compatible, kind}, null);
}
console.log('PASS P99.1 COMPAT • P98, P99 e P99.1, aviso único, privacidade, destino, prazo e teste comum.');
