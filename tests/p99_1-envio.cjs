'use strict';
const A = require('node:assert/strict');
const H = require('./p15-harness.cjs');

async function run() {
  // São Paulo is still on the preceding day at this UTC instant.
  const now = Date.parse('2027-01-02T01:30:00Z');
  const day = '2027-01-01';
  const sub = {endpoint:'https://example.invalid/test',keys:{auth:'mock',p256dh:'mock'}};
  const keys = {publicKey:'mock-public',privateKey:'mock-private'};
  const calls = [];
  let status = 201;
  const load = H.loader({
    'web-push': {sendNotification: async (destination, payload, options) => {
      calls.push({destination,payload,options});
      if (status >= 400) throw {statusCode:status};
      return {statusCode:status};
    }}
  });
  const {transmit94} = load('lib/notifications94/push.ts');
  const originalNow = Date.now;
  Date.now = () => now;
  try {
    async function send(kind, lifetime, expected = 'accepted') {
      const count = calls.length;
      A.equal(await transmit94(sub, keys, kind, now + lifetime, true), expected);
      A.equal(calls.length, count + (expected === 'late' ? 0 : 1));
      if (expected === 'late') return;
      const {destination,payload,options} = calls[count];
      A.deepEqual(destination, sub);
      A.equal(options.TTL, Math.floor(Math.min(120000, lifetime) / 1000));
      A.equal(options.urgency, 'high');
      A.equal(options.contentEncoding, 'aes128gcm');
      return {payload, options, data:JSON.parse(payload)};
    }

    const ordinary = await send('test', 60000);
    const watch = await send('watchTest', 60000);
    A.equal(ordinary.payload, JSON.stringify({kind:'test',day,until:now + 60000}));
    A.deepEqual(watch.options, ordinary.options);
    A.deepEqual(watch.data, {...ordinary.data,watch:true});
    A.equal((await send('test', 60000)).payload, ordinary.payload);
    A.deepEqual((await send('first', 60000)).data, {kind:'first',day,until:now + 60000});
    A.deepEqual((await send('securityAccess', 60000)).data,
      {kind:'securityAccess',day,until:now + 60000,night:true});

    await send('watchTest', 999, 'late');
    A.deepEqual((await send('watchTest', 1000)).data, {...watch.data,until:now + 1000});
    A.deepEqual((await send('watchTest', 300000)).data, {...watch.data,until:now + 120000});
    for (const [code, result] of [[302,'uncertain'],[404,'expired'],[410,'expired'],[503,'uncertain']]) {
      status = code;
      A.deepEqual((await send('watchTest', 60000, result)).data, watch.data);
    }
    console.log('PASS P99.1 ENVIO • formato do teste comum, indicador do relógio, envio único, prazo e privacidade.');
  } finally {
    Date.now = originalNow;
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
