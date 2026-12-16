'use strict';
const A=require('node:assert/strict'),cp=require('node:child_process'),fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path');
const {base,files}=require('./p57-approved-files.json');
const root=path.resolve(__dirname,'..');
const git=(...args)=>cp.execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:32e6});
const hash=s=>crypto.createHash('sha256').update(s.replace(/\r\n/g,'\n')).digest('hex');
const app=["components/DmpApp.tsx", "components/Velocity57.tsx", "components/desktop/AgendaWeek52.tsx", "components/mobile/MobileWeek.tsx", "components/p57.css", "components/performance/PerformancePage.tsx", "components/weekScroll57.ts"];
const tests=["tests/p51-chrome.cjs", "tests/p53-chrome.cjs", "tests/p54-chrome.cjs", "tests/p55-chrome.cjs", "tests/p55-logic.cjs", "tests/p56-verified.cjs", "tests/p57-approved-files.json", "tests/p57-chrome.cjs", "tests/p57-month.cjs", "tests/p57-scope.cjs", "tests/p57-verified.cjs", "tests/widget-visual.cjs"];
A.equal(base,'e0c8e3c875f13caec2000a2037b69ddacfe22fd5');
A.equal(git('rev-parse',base+'^{tree}').trim(),'9e5604694dfcb29e05ba7ba52829831f79348675');
A.deepEqual(Object.keys(files).sort(),app);
A.deepEqual(git('diff','--name-only','-z',base).split('\0').filter(Boolean).sort(),[...app,...tests].sort());
git('diff','--check',base);
for(const f of app){
 const current=fs.readFileSync(path.join(root,f),'utf8');
 A.equal(hash(current),files[f].after,f);
 if(!files[f].before){A.ok(/57\.(tsx?|css)$/.test(f));A.doesNotMatch(current,/localStorage|sessionStorage|indexedDB|setTimeout|POST|PUT|PATCH/);continue}
 const old=git('show',base+':'+f);
 A.equal(hash(old),files[f].before);
 const writes=s=>s.match(/method\s*:\s*["'](PUT|DELETE|PATCH|POST)["']/gi);
 A.deepEqual(writes(current),writes(old));
 if(f===app[0]){
  for(const name of ['matchCalendarEvents','agendaRequestRange','getCalendarEventStudents']){
   const fn=s=>s.split('function '+name+'(')[1].split('\nfunction ')[0];
   A.ok(fn(current));A.ok(fn(current)===fn(old),name);
  }
  A.equal((current.match(/parallelRead\("\/api\/kids"\)/g)||[]).length,3);
  A.equal((current.match(/fetch\(\x60\/api\/google\/calendar\?/g)||[]).length,2); // active interval + original Sunday check
 }
}
console.log('PASS P57 exact scope and Git hashes. P56 reads, protected writes and student mapping preserved.');
