'use strict';
const fs=require('node:fs'),cp=require('node:child_process'),A=require('node:assert/strict'),crypto=require('node:crypto');
const manifest=require('./p49-approved-files.json'),base='ec2241de46ab02beaa0b4e4a3697385320050b81';
const git=(...args)=>cp.execFileSync('git',args,{maxBuffer:32e6,encoding:'utf8'});
const before=file=>git('show',base+':'+file);
const read=file=>fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
const hash=t=>crypto.createHash('sha256').update(t).digest('hex');
A.equal(manifest.base,base);
const files=['AnnualReview.module.css','AnnualReview.tsx','preview.ts'].map(f=>'components/retrospective/'+f);
const tests=['p48-browser.cjs','p48-scope.cjs','p48-verified.cjs','p49-approved-files.json','p49-browser.cjs','p49-png.cjs','p49-scope.cjs'].map(f=>'tests/'+f);
A.deepEqual(Object.keys(manifest.files).sort(),files.slice().sort());
const changed=(git('diff','--name-only','-z',base)+git('ls-files','-z','--others','--exclude-standard')).split('\0').filter(Boolean);
A.deepEqual(changed.sort(),[...files,...tests].sort());
for(const name of files){
 A.equal(hash(before(name)),manifest.files[name].before,name);
 A.equal(hash(read(name)),manifest.files[name].after,name);
 A.doesNotMatch(read(name),/localStorage|sessionStorage|indexedDB|https?:|\/api\/|\.query\(|sendBeacon|whatsapp|innerHTML|dangerouslySetInnerHTML/i);
}
for(const name of ['lib/retrospective/annual.ts','lib/retrospective/pdf.ts','components/DmpApp.tsx','tests/p48-approved-files.json','tests/p48-pdf.cjs','tests/p48-data.cjs','package.json','package-lock.json']){
 A.equal(hash(read(name)),hash(before(name)),name+' unchanged');
}
const [css,editor,render]=files.map(read);
A.ok(render.startsWith(before(files[2]).trimEnd()),'original PDF preview intact');
A.equal(render.match(/annualPdf\(/g).length,1);
A.equal(render.match(/fetch\(/g).length,1);
A.match(render,/canvas\.toBlob\(resolve,"image\/png"\)/);
A.match(editor,/exportPng\(pdf,job.signal\)/);A.match(editor,/Baixar PDF/);A.match(editor,/Baixar imagem/);
A.match(css,/\.downloads\s*\{display:grid;grid-template-columns:1fr 1fr/);
A.equal(git('diff',base,'--','lib','app','android-widget','public','components/DmpApp.tsx'),'');
git('diff','--check',base);
console.log('PASS P49: 3 retrospective UI files only and 7 test files. Annual data, PDF, app, dependencies and integrations unchanged.');
