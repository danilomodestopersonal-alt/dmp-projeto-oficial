'use strict';
const A=require('node:assert/strict'),cp=require('node:child_process'),fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path');
const {functions}=require('./p46-harness.cjs'),{base,files}=require('./p53-approved-files.json');
const root=path.join(__dirname,'..');
const git=(...args)=>cp.execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:32e6});
const sum=b=>crypto.createHash('sha256').update(b.replace(/\r\n/g,'\n')).digest('hex');
A.equal(base,'6a21a66cce1d994165a58717b7004ecae0071f20');
A.equal(git('rev-parse',base+'^{tree}').trim(),'b7f93c73afdb01b39d2b3f5a5f5fc9d44568b921');
const changes={
 'components/DmpApp.tsx':['DmpApp','refreshCalendarDay','CalendarAgenda','CalendarTodayPanel','Sidebar','TodayHighlights','agendaRequestRange'],
 'components/kids/KidsPage.tsx':['KidsPage','StudentEditor'],
 'components/performance/PerformancePage.tsx':['PerformancePage','ActivityRow']
};
const app=[...Object.keys(changes),'lib/widget/load-v2.ts','lib/widget/workout-card.ts','components/mobile/MobileWeek.tsx','components/mobile/mobile.css'];
const tests=['p52-verified.cjs','p52-chrome.cjs','widget-visual.cjs','p53-approved-files.json','p53-verified.cjs','p53-chrome.cjs','p53-logic.cjs','p53-scope.cjs'].map(n=>'tests/'+n);
A.deepEqual(app.sort(),Object.keys(files).sort());
A.deepEqual(git('diff','--name-only','-z',base).split('\0').filter(Boolean).sort(),app.concat(tests).sort());
git('diff','--check',base);
const stems=new Set();
for(const f of git('ls-files','-z','components','app','lib','types').split('\0').filter(f=>/\.[mc]?[jt]sx?$/i.test(f))){
 const k=f.replace(/\.[mc]?[jt]sx?$/i,'').toLowerCase();A.ok(!stems.has(k),k);stems.add(k);
}
for(const f of app){
 const b=files[f].before?git('show',base+':'+f):'',a=fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
 A.equal(sum(a),files[f].after,f);if(b)A.equal(sum(b),files[f].before,f);
 if(changes[f]){
  const next=functions(a),prev=functions(b);
  A.deepEqual(Object.keys({...prev,...next}).filter(k=>prev[k]!==next[k]).sort(),changes[f].sort(),f);
 }
 if(f==='lib/widget/load-v2.ts'){
  A.equal(a.slice(a.indexOf('import {pool}'),a.indexOf(' const records=')),b.slice(0,b.lastIndexOf(' return {today:')));
  A.equal(a.slice(a.lastIndexOf(',upcomingCommitments:')),b.slice(b.lastIndexOf(',upcomingCommitments:')));
 }
 if(f.endsWith('.css')){
  const rules=a.replace(/\/\*[\s\S]*?\*\//g,'').trim().split('\n').map(x=>x.trim()).filter(Boolean);
  A.equal(rules.shift(),'@media screen and (max-width: 999.98px) {');A.equal(rules.pop(),'}');
  for(const r of rules)A.match(r,/^main:is\(#dmp-home-modern,main\)\[data-m53\][^{}]+\{[^{}]+\}$/);
 }
}
console.log('PASS P53 scope, function inventory, mobile-only CSS, historical tree, Windows names and exact hashes');
