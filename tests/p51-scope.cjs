'use strict';
const A=require('node:assert/strict'),cp=require('node:child_process'),fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path');
const {functions}=require('./p46-harness.cjs'),{base,files}=require('./p51-approved-files.json');
const root=path.join(__dirname,'..');
const git=(...args)=>cp.execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:32e6});
const sum=b=>crypto.createHash('sha256').update(b).digest('hex');
A.equal(base,'c052c9e281a0446a66de31511f4b7ca0d26715e1');
A.equal(git('rev-parse',base+'^{tree}').trim(),'135cf9d898f0ef48e0622bc1cda3e8ba63a9a05b');
const views={
 'components/DmpApp.tsx':['DmpApp','Sidebar','TodayHighlights'],
 'components/performance/PerformancePage.tsx':['DmpActivityIcon','PerformancePage'],
 'components/desktop/modalities.ts':['uniqueSessions','monthlyCards']
};
const app=[...Object.keys(views),'components/desktop/p51.css','public/dmp-symbol.svg'];
const tests=['p50-chrome.cjs','p50-verified.cjs','widget-visual.cjs','p51-scope.cjs','p51-month.cjs','p51-approved-files.json','p51-chrome.cjs','p51-fixture.cjs','p51-verified.cjs'].map(f=>'tests/'+f);
A.deepEqual(app.sort(),Object.keys(files).sort());
A.deepEqual(git('diff','--name-only','-z',base).split('\0').filter(Boolean).sort(),[...app,...tests].sort());
A.equal(git('ls-files','--others','--exclude-standard'),'');
git('diff','--check',base);
let kept=0;
for(const file of app){
 const entry=files[file],raw=fs.readFileSync(path.join(root,file),'utf8');
 A.equal(sum(raw.replace(/\r\n/g,'\n')),entry.after,file);
 if(!views[file]){
  A.equal(entry.before,null);
  A.equal(git('ls-tree',base,'--',file),'');
  A.doesNotMatch(raw,/fetch\s*\(|localStorage|sessionStorage|XMLHttpRequest|\/api\/|dangerouslySetInnerHTML/);
  continue;
 }
 const before=git('show',base+':'+file);
 A.equal(sum(before),entry.before,file);
 const old=functions(before),cur=functions(raw);
 A.deepEqual(Object.keys(old).filter(name=>old[name]!==cur[name]).sort(),views[file].slice().sort(),file);
 for(const name of views[file])A.ok(cur[name],name);
 kept+=Object.keys(old).length-views[file].length;
}
const css=fs.readFileSync(path.join(root,'components/desktop/p51.css'),'utf8');
A.ok(css.includes('@media screen and (min-width:1000px)'));
A.doesNotMatch(css,/@import|url\(/);
const symbol=fs.readFileSync(path.join(root,'public/dmp-symbol.svg'),'utf8');
A.doesNotMatch(symbol,/<script|\bonload=|<foreignObject/);
A.equal(symbol.match(/href=/g).length,1);
A.deepEqual(Buffer.from(symbol.match(/base64,([^"]+)/)[1],'base64'),fs.readFileSync(path.join(root,'public/logo-danilo.jpg')));
for(const f of Object.keys(views)){
 const diff=git('diff','-U0',base,'--',f);
 A.doesNotMatch(diff,/^\+[^+].*(?:fetch\s*\(|XMLHttpRequest|\.setItem\(|\.removeItem\(|navigator\.sendBeacon)/m);
}
console.log('PASS P51: P50 tree, 5 application files, 9 test files, original logo bytes, no new IO;',kept,'other existing named functions unchanged.');
