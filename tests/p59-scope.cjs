'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),cp=require('node:child_process'),crypto=require('node:crypto');
const git=(...args)=>cp.execFileSync('git',args,{encoding:'utf8',maxBuffer:32e6});
const base='14501a3f8ccc0a483abf398feb1cddcb25642685';
const web=['app/app/widget/page.tsx','components/kids/KidsImage59.module.css','components/kids/KidsImage59.tsx','components/kids/KidsPage.tsx','lib/kids/png59.ts','lib/widget/load-v2.ts','lib/widget/review59.ts'];
const {files}=require('./p59-approved-files.json');
A.deepEqual(Object.keys(files).sort(),web.slice().sort());
const expected=web.concat(['widget-improvements.cjs','widget-visual.cjs','p58-verified.cjs','p59-verified.cjs','p59-filter.cjs','p59-browser.cjs','p59-chrome.cjs','p59-approved-files.json','p59-scope.cjs'].map(t=>'tests/'+t)).sort();
A.deepEqual(git('diff','--name-only','-z',base).split('\0').filter(Boolean).sort(),expected);
for(const file of web){
 const source=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
 A.equal(crypto.createHash('sha256').update(source).digest('hex'),files[file].after,file);
 if(file.includes('KidsPage.tsx'))A.equal(source.split('type Report =')[1],git('show',base+':'+file).split('type Report =')[1]);
 if(file.includes('59.ts'))A.doesNotMatch(source,/\bfetch\(|localStorage|sessionStorage|sendBeacon|setInterval|dangerouslySetInnerHTML/);
}
console.log('PASS P59 7 web, 9 testes. Motor A4/PDF, dados, consulta de agenda, P56, P57 e P58 preservados.');
