'use strict';
const A=require('node:assert/strict'),fs={...require('node:fs'),readFileSync:require('./p45-historical-read.cjs')},cp=require('node:child_process'),crypto=require('node:crypto'),ts=require('typescript');
const m=require('./p44-approved-files.json'),git=(...a)=>cp.execFileSync('git',a,{maxBuffer:32e6});
const hash=b=>crypto.createHash('sha256').update(b.includes(0)?b:Buffer.from(b.toString().replace(/\r\n/g,'\n'))).digest('hex');
A.equal(m.base,'1ac548c4ab7d0d93043824367bde36b9c530acca');
A.deepEqual(Object.keys(m.files).sort(),['components/kids/KidsPage.tsx','lib/kids/student-report.ts']);
for(const [f,s] of Object.entries(m.files)){A.equal(hash(fs.readFileSync(f)),s.after,f);if(s.before)A.equal(hash(git('show',m.base+':'+f)),s.before,f);}
let preserved=0;for(const f of git('ls-tree','-r','--name-only',m.base).toString().trim().split('\n')){
 if(f.startsWith('tests/')||require('./p48-verified.cjs')(f)||require('./p47-approved-files.json').files[f]||require('./p46-approved-files.json').files[f]||require('./p45-approved-files.json').files[f]||m.files[f])continue;A.equal(hash(fs.readFileSync(f)),hash(git('show',m.base+':'+f)),f);preserved++;
}
for(const f of [...git('diff','--name-only',m.base).toString().trim().split('\n'),...git('ls-files','--others','--exclude-standard').toString().trim().split('\n')].filter(Boolean))A.ok(f.startsWith('tests/')||require('./p48-verified.cjs')(f)||require('./p47-approved-files.json').files[f]||require('./p46-approved-files.json').files[f]||require('./p45-approved-files.json').files[f]||m.files[f],'Outside P44: '+f);
const before=git('show',m.base+':components/kids/KidsPage.tsx').toString(),after=fs.readFileSync('components/kids/KidsPage.tsx','utf8');
const funcs=s=>new Map(ts.createSourceFile('page.tsx',s,99,true,4).statements.filter(ts.isFunctionDeclaration).map(n=>[n.name.text,n.getText()]));
const old=funcs(before),now=funcs(after);A.equal(old.size,now.size);
for(const [name,body]of old)if(!['buildReport','reportHtml','printReport'].includes(name))A.equal(now.get(name),body,'Unrelated function: '+name);
const classPart=s=>s.slice(0,s.indexOf('  const occurrences =')).replace('  const eligible = (lesson: KidsLesson) => lesson.status !== "HOLIDAY";\n','');
A.equal(classPart(old.get('buildReport')),classPart(now.get('buildReport')),'Class report unchanged');
for(const line of ['const history=kidsStudentHistory(data,id);','const {present,absent,cancelled,pending,replaced}=history.metrics;','const rate=present+absent?Math.round(present/(present+absent)*100):0;','const studentReplacementBalance = computeKidsStudentReplacementBalance(data, id);'])A.ok(now.get('buildReport').includes(line),'Official calculation preserved: '+line);
const moduleCode=fs.readFileSync('lib/kids/student-report.ts','utf8');
A.doesNotMatch(moduleCode,/\bfetch\s*\(|\.query\s*\(|localStorage|sessionStorage|\.splice\(|\.sort\(|\.push\(/);
A.doesNotMatch(moduleCode,/max-height:\s*\d+[^}]*overflow|line-clamp|text-overflow|overflow:\s*hidden/);
A.ok(!fs.existsSync('lib/mercado-pago/release-reserves.ts'));
console.log('PASS P44 SCOPE: two presentation files; '+preserved+' other production files exact; all other Kids functions and calculations preserved; no P39/P23.');
