'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),cp=require('node:child_process');
const manifest=require('./p48-approved-files.json'),approved=require('./p48-verified.cjs');
const git=(...args)=>cp.execFileSync('git',args,{encoding:'utf8',maxBuffer:40e6});
const original='93b03733a0eda0d174251fce5e351b7ea6a51792';
A.equal(manifest.base,original);
const allowed=['components/DmpApp.tsx','components/retrospective/AnnualReview.tsx','components/retrospective/AnnualReview.module.css',
 'components/retrospective/preview.ts','lib/retrospective/annual.ts','lib/retrospective/pdf.ts'].sort();
A.deepEqual(Object.keys(manifest.files).sort(),allowed);
const changed=[git('diff','--name-only','-z',original),git('ls-files','-z','--others','--exclude-standard')].join('').split('\0').filter(Boolean);
A.deepEqual(changed.filter(p=>!p.startsWith('tests/')).sort(),allowed);
for(const f of changed.filter(x=>x.startsWith('tests/'))){
 if(['tests/p49-approved-files.json','tests/p49-scope.cjs','tests/p49-browser.cjs','tests/p49-png.cjs'].includes(f))continue;
 A.match(f,/^tests\/(p48-(approved-files\.json|(browser|chrome|data|loader|pdf|scope|verified)\.cjs)|p(29|3[0-8]|37b|4[0-7])-scope\.cjs|p46-harness\.cjs|p47-(original-files|historical-read)\.cjs|widget-visual\.cjs)$/);
}
const read=f=>fs.readFileSync(f,'utf8').replace(/\r\n/g,'\n');
for(const f of allowed){
 A.ok(approved(f));if(f==='components/DmpApp.tsx')continue;
 A.doesNotMatch(read(f),/localStorage|sessionStorage|indexedDB|https?:|\/api\/|\.query\(|sendBeacon|whatsapp|innerHTML|dangerouslySetInnerHTML|\.saveStudent\b/i);
 if(!f.endsWith('preview.ts'))A.doesNotMatch(read(f),/fetch\(/);
}
const preview=read('components/retrospective/preview.ts');
A.deepEqual(Array.from(preview.matchAll(/local\("([^"]+)"\)/g),m=>m[1]),['/fonts/dmp-evolution-inter.ttf','/logo-danilo.jpg']);
A.equal(preview.match(/fetch\(/g).length,1);A.match(preview,/fetch\(path\)/);
const app=allowed[0],base=git('show',original+':'+app),current=read(app);
A.equal(current,base.replace('import EvolutionReport from "@/components/evolution/EvolutionReport";',
 '$&\nimport AnnualReview from "@/components/retrospective/AnnualReview";')
 .replace('      <EvolutionReport key={student.id} students={[student]} initialStudent={student.id}/>',
 '$&\n      <AnnualReview key={"annual-" + student.id} student={student}/>'));
A.equal(approved.original(app,current),base);
A.equal(approved.original(app,current+' '),current+' ');
A.ok(!fs.existsSync('lib/mercado-pago/release-reserves.ts'));
git('diff','--check',original);
console.log('PASS P48 scope: 5 new application files, 2 lines in DmpApp, isolated tests. P47 and existing reports preserved.');
