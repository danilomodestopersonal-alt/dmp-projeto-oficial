'use strict';
const A=require('node:assert/strict'),cp=require('node:child_process'),fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path');
const {base,files}=require('./p55-approved-files.json');
const root=path.join(__dirname,'..');
const git=(...args)=>cp.execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:32e6});
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
A.equal(base,'7dd18769b12ddb53818bf5fd12ac1b96a4b51ea9');
A.equal(git('rev-parse',base+'^{tree}').trim(),'4f220eda454a58ef4c308aec4b15e77d29986aa2');
const app=['components/mobile/MobileWeek.tsx','components/p55.css','components/performance/PerformancePage.tsx'];
const test=[50,51,52,53,54,55].map(n=>'tests/p'+n+'-chrome.cjs').concat(['scope.cjs','logic.cjs','approved-files.json','fixture.cjs','close.cjs'].map(s=>'tests/p55-'+s));
test.push("tests/widget-visual.cjs","tests/p54-verified.cjs","tests/p55-verified.cjs");
A.deepEqual(Object.keys(files).sort(),app);
A.deepEqual(git('diff','--name-only','-z',base).split('\0').filter(Boolean).sort(),app.concat(test).sort());
git('diff','--check',base);
const old=f=>git('show',base+':'+f).replace(/\r\n/g,'\n');
for(const f of app){
  if(files[f].before)A.equal(hash(old(f)),files[f].before,f);
  A.equal(hash(read(f)),files[f].after,f);
}
const withoutSpin=s=>s.replace(/  if\(type==="SPINNING"\)return <svg[^]*?<\/svg>;/,'');
A.notEqual(withoutSpin(read(app[2])),read(app[2]));
A.ok(withoutSpin(read(app[2]))===withoutSpin(old(app[2])),'Only spinning artwork may differ');
const mobile=read(app[0]),original=old(app[0]);
for(const line of original.split('\n').filter(l=>/const (key|day|row|title|names|kind)|\.set\(|onClick|\.get\(day\)|info\(event\)|aria-label=\{/.test(l))){
  A.ok(mobile.includes(line.trim()),line);
}
for(const file of test.slice(0,5)){
 const normalize=s=>s.replace(/ async function shutdown\(\)\{[^]*?\n let capture;/,'').replace(file.endsWith('53-chrome.cjs')?/    (?:\/\/ Only the week|const beyond=)[^]*?    const scroller=/:/$^/,'');
 A.ok(normalize(read(file))===normalize(old(file)),file+' altered beyond browser shutdown or week bounds');
}
A.doesNotMatch(read(app[1]),/\b(config|financeiro|settings|data-desk=agenda|week52)\b/i);
console.log('PASS P55 scope: P54, 3 UI files, 14 validation files, fixed hashes and unchanged calendar bindings.');
