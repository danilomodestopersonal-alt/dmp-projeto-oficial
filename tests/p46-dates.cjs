'use strict';
const A=require('node:assert/strict'),H=require('./p46-harness.cjs');
const format=H.loader()('lib/students/start-date-display.ts').studentStartDateDisplay;
const valid={'2000-02-29':'29/02/2000','2024-02-29':'29/02/2024','1998-01-01':'01/01/1998','2026-12-06':'06/12/2026','2026-11-30':'30/11/2026','2026-12-31':'31/12/2026','2027-01-01':'01/01/2027'};
for(const zone of ['America/Sao_Paulo','UTC','Pacific/Kiritimati','America/Los_Angeles']){process.env.TZ=zone;for(const [input,expected]of Object.entries(valid))A.equal(format(input),expected,zone);}
for(const bad of [null,undefined,'',0,{},'2026-02-29','1900-02-29','2026-04-31','2026-13-01','2026-00-01','2026-12-00','0000-01-01','06/12/2026','2026-1-01','2026-12-06T00:00:00Z',' 2026-12-06'])A.equal(format(bad),null,String(bad));
const f=H.functions(H.read('components/DmpApp.tsx')),before=H.functions(H.old('components/DmpApp.tsx'));
A.equal(f.monthsSince,before.monthsSince);A.equal(f.formatMonths,before.formatMonths);
class Clock extends Date{constructor(v){super(arguments.length?v:'2026-12-06T15:00:00Z')}}
const months=H.compile(f.monthsSince,{Date:Clock},'monthsSince'),label=H.compile(f.formatMonths,{},'formatMonths');
A.equal(label(months('2025-05-01')),'1 ano e 7 meses');A.equal(months('2026-12-01'),0);A.equal(months('1998-01-01'),347);
console.log('PASS P46 dates: exact civil DD/MM/YYYY, four timezones, leap/month/year edges, invalid/missing dates; existing valid tenure calculation unchanged.');
