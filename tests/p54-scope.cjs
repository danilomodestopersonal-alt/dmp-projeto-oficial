'use strict';
const A=require('node:assert/strict'),cp=require('node:child_process'),fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path');
const {functions}=require('./p46-harness.cjs'),{base,files}=require('./p54-approved-files.json');
const root=path.join(__dirname,'..');
const git=(...args)=>cp.execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:32e6});
const sum=b=>crypto.createHash('sha256').update(b.replace(/\r\n/g,'\n')).digest('hex');
A.equal(base,'fb9638244c67b65cc5f22bf0eac9581e48108c70');
A.equal(git('rev-parse',base+'^{tree}').trim(),'5a77b5a453533f7aaea5be8368cda38dddade6a7');
const changes={
 'components/DmpApp.tsx':['DmpApp','CalendarTodayPanel','DesktopAgendaRail','TodayHighlights'],
 'components/desktop/Kids52.tsx':['Kids52'],
 'components/home/HomeKidsLessonCard.tsx':['HomeKidsLessonCard']
};
const app=[...Object.keys(changes),'components/desktop/day54.ts','components/desktop/PendingList54.tsx','components/desktop/p54.css'];
const tests=['p34-rail.cjs','p40-agenda.cjs','p51-chrome.cjs','p53-verified.cjs','widget-visual.cjs',
 'p54-approved-files.json','p54-verified.cjs','p54-chrome.cjs','p54-fixture.cjs','p54-logic.cjs','p54-scope.cjs'].map(n=>'tests/'+n);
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
 if(f.endsWith('Kids52.tsx')){
  for(const key of ['const attention=','const stats=','const repLessons=']){
    const line=t=>t.split('\n').find(l=>l.includes(key));A.ok(line(a));A.equal(line(a),line(b));
  }
 }
 if(f.endsWith('p54.css')){
  A.doesNotMatch(a,/data-m53|data-desk=(settings|data)|\.(slot52|event52|hour52|grid52)\b/);
  A.match(a,/min-width:1000px/);
 }
 if(f.endsWith('HomeKidsLessonCard.tsx')){
  const actions=t=>t.slice(t.indexOf('async function markAttendance'),t.indexOf('return <article'));
  A.equal(actions(a),actions(b));
 }
}
A.equal(git('diff','--name-only',base,'--','lib','android-widget','components/mobile','app','types','package.json','package-lock.json'),'');
console.log('PASS P54 function inventory, desktop styling, immutable sources, Windows stems, history and hashes.');
