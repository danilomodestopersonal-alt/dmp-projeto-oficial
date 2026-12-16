'use strict';
const A=require('node:assert/strict'),cp=require('node:child_process'),fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path');
const {base,files}=require('./p56-approved-files.json');
const root=path.resolve(__dirname,'..');
const git=(...args)=>cp.execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:32e6});
const hash=s=>crypto.createHash('sha256').update(s.replace(/\r\n/g,'\n')).digest('hex');
const app=['components/DmpApp.tsx','components/appointments/FixedAppointments.tsx','lib/calendar/parallel-read.ts','lib/calendar/roster.ts'];
const tests=['p55-verified.cjs','p56-approved-files.json','p56-verified.cjs','p56-scope.cjs','p56-reads.cjs','p56-chrome.cjs','widget-visual.cjs'].map(n=>'tests/'+n);
A.equal(base,'cc428574f19e00b4f133bcc67909e519d202ab00');
A.equal(git('rev-parse',base+'^{tree}').trim(),'361d31084b3ce9c701192abe1f4d5ac7c79a6fe6');
A.deepEqual(Object.keys(files).sort(),app);
A.deepEqual(git('diff','--name-only','-z',base).split('\0').filter(Boolean).sort(),[...app,...tests].sort());
git('diff','--check',base);
for(const f of app){
 const current=fs.readFileSync(path.join(root,f),'utf8');
 A.equal(hash(current),files[f].after,f);
 if(!files[f].before){A.equal(f,app[2]);A.doesNotMatch(current,/localStorage|sessionStorage|indexedDB|setTimeout|POST|PUT|PATCH/);continue}
 const old=git('show',base+':'+f);
 A.equal(hash(old),files[f].before);
 const writes=s=>s.match(/method\s*:\s*["'](PUT|DELETE|PATCH|POST)["']/gi);
 A.deepEqual(writes(current),writes(old));
 if(f===app[0]){
  for(const name of ['matchCalendarEvents','agendaRequestRange','getCalendarEventStudents','CalendarTodayPanel']){
   const fn=s=>s.split('function '+name+'(')[1].split('\nfunction ')[0];
   A.ok(fn(current));A.ok(fn(current)===fn(old),name);
  }
  A.equal((current.match(/parallelRead\("\/api\/kids"\)/g)||[]).length,3);
  A.equal((current.match(/fetch\(\x60\/api\/google\/calendar\?/g)||[]).length,2); // active interval + original Sunday check
 }
 if(f===app[1])A.equal(current.slice(current.indexOf(' function accept(')),old.slice(old.indexOf(' function accept(')));
 if(f===app[3])A.equal(current.split('export async function attachCalendarRosters')[0],old.split('export async function attachCalendarRosters')[0]);
}
console.log('PASS P56 scope, Git, application hashes, protected writes and identity, no route, styles, DB, dependency or Android changes');
