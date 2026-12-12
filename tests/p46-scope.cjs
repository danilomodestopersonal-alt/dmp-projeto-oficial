'use strict';
const A=require('node:assert/strict'),fs={...require('node:fs'),readFileSync:require('./p47-historical-read.cjs')},cp=require('node:child_process'),crypto=require('node:crypto'),H=require('./p46-harness.cjs'),m=require('./p46-approved-files.json');
const git=(...a)=>cp.execFileSync('git',a,{maxBuffer:32e6}),hash=b=>crypto.createHash('sha256').update(b.includes(0)?b:Buffer.from(b.toString().replace(/\r\n/g,'\n'))).digest('hex');
A.equal(m.base,H.BASE);
A.deepEqual(Object.keys(m.files).sort(),['app/app/widget/page.tsx','components/DmpApp.tsx','components/WidgetStudentAction.tsx','components/kids/KidsPage.tsx','components/navigation/PageNavigation.module.css','components/navigation/PageNavigation.tsx','components/students/StudentNotebook.module.css','lib/students/start-date-display.ts'].sort());
for(const [f,s]of Object.entries(m.files)){A.equal(hash(fs.readFileSync(f)),s.after,f);if(s.before){A.equal(hash(git('show',m.base+':'+f)),s.before,f);const tampered=fs.readFileSync(f,'utf8')+'\n// tampered';A.equal(require('./p46-original-files.cjs')(f,tampered),tampered);}}
let preserved=0;for(const f of git('ls-tree','-r','--name-only',m.base).toString().trim().split('\n')){if(f.startsWith('tests/')||require('./p48-verified.cjs')(f)||require('./p47-approved-files.json').files[f]||m.files[f])continue;A.equal(hash(fs.readFileSync(f)),hash(git('show',m.base+':'+f)),f);preserved++;}
for(const f of [...git('diff','--name-only',m.base).toString().split('\n'),...git('ls-files','--others','--exclude-standard').toString().split('\n')].filter(Boolean))A.ok(f.startsWith('tests/')||require('./p48-verified.cjs')(f)||require('./p47-approved-files.json').files[f]||m.files[f],'Outside P46: '+f);
const before=H.functions(H.old('components/DmpApp.tsx')),after=H.functions(fs.readFileSync('components/DmpApp.tsx','utf8'));
for(const [name,body]of Object.entries(before))if(!['Header','StudentProfileIdentity','DmpApp','WeatherPage'].includes(name))A.equal(after[name],body,name);
A.equal(after.WeatherPage.replace('<BackButton onClick={onBack}/>','<button className="secondary" onClick={onBack}>← Voltar</button>'),before.WeatherPage);
A.equal(after.StudentProfileIdentity.replace('const startDate=studentStartDateDisplay(student.startDate);\n  const months=startDate?monthsSince(student.startDate):null;','const months=monthsSince(student.startDate);').replace('<span className={notebook.startDate}>{startDate?`Desde: ${startDate}`:"Data de início não cadastrada"}</span>','').replace('      <EvolutionReport key={student.id} students={[student]} initialStudent={student.id}/>\n',''),before.StudentProfileIdentity,'only date and report position');
require('./p46-navigation.cjs');
A.equal(git('diff',m.base,'--','app/api','lib/mercado-pago','lib/financeiro','lib/calendar','lib/widget','android-widget','components/evolution','components/financeiro').toString(),'');
A.ok(!fs.existsSync('lib/mercado-pago/release-reserves.ts'));
for(const f of ['components/navigation/PageNavigation.tsx','lib/students/start-date-display.ts'])A.doesNotMatch(H.read(f),/fetch\(|localStorage|sessionStorage|\.query\(|history\.|router\.|new Date/);
console.log('PASS P46 exact scope: 8 presentation files; '+preserved+' production files preserved; all student handlers, P40-P45, finance, MP/P23/P39, Google, Strava, Android, databases and evolution report logic unchanged.');
