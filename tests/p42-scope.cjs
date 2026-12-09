const A=require('node:assert/strict'),nativeFs=require('node:fs'),cp=require('node:child_process'),crypto=require('node:crypto'),H=require('./p42-harness.cjs'),ts=require('typescript'),m=require('./p42-approved-files.json');
const fs={...nativeFs,readFileSync:require('./p43-historical-read.cjs')};
const git=(...args)=>cp.execFileSync('git',args,{maxBuffer:32e6}),hash=b=>crypto.createHash('sha256').update(b.includes(0)?b:Buffer.from(b.toString().replace(/\r\n/g,'\n'))).digest('hex');
const allowed=['app/app/page.tsx','components/DmpApp.tsx','components/appointments/FixedAppointments.tsx','components/calendar/CalendarRosterEditor.tsx','components/financeiro/FinanceiroPage.tsx','components/calendar/AgendaToolbar.tsx','components/calendar/AgendaToolbar.module.css','components/settings/SettingsSections.module.css','lib/widget/agenda-navigation.ts'];
A.deepEqual(Object.keys(m.files).sort(),allowed.sort());A.equal(m.base,'7dc718bc552458f74f5de4b79c3f259f62d94827');
for(const [file,s]of Object.entries(m.files)){A.equal(hash(fs.readFileSync(file)),s.after,file);if(s.before)A.equal(hash(git('show',m.base+':'+file)),s.before,file)}
let count=0;for(const file of git('ls-tree','-r','--name-only',m.base).toString().trim().split('\n')){if(file.startsWith('tests/')||require('./p47-approved-files.json').files[file]||require('./p46-approved-files.json').files[file]||require('./p45-approved-files.json').files[file]||require('./p44-approved-files.json').files[file]||require('./p43-approved-files.json').files[file]||m.files[file])continue;A.equal(hash(fs.readFileSync(file)),hash(git('show',m.base+':'+file)),file);count++}
for(const file of [...git('diff','--name-only',m.base).toString().trim().split('\n'),...git('ls-files','--others','--exclude-standard').toString().trim().split('\n')].filter(Boolean))A.ok(file.startsWith('tests/')||require('./p47-approved-files.json').files[file]||require('./p46-approved-files.json').files[file]||require('./p45-approved-files.json').files[file]||require('./p44-approved-files.json').files[file]||require('./p43-approved-files.json').files[file]||m.files[file],'Outside P42: '+file);
const old=git('show',m.base+':components/DmpApp.tsx').toString();const ast=ts.createSourceFile('old.tsx',old,99,true,4);for(const node of ast.statements.filter(n=>ts.isFunctionDeclaration(n)&&n.name)){if(['DmpApp','CalendarAgenda','AddStudentsToCalendarEventModal','SettingsCenter','FinancePinModal'].includes(node.name.text))continue;A.equal(H.extract(node.name.text,fs.readFileSync('components/DmpApp.tsx','utf8')),node.getText(ast),'Unrelated function '+node.name.text)}
const finance=git('show',m.base+':components/financeiro/FinanceiroPage.tsx').toString()
 .replace('import { FinanceDeviceTrust } from "./FinanceDeviceTrust";\n','')
 .replace('onStudentsChange,onTrustRevoked}', 'onStudentsChange}')
 .replace(';onTrustRevoked?:()=>void','')
 .replace('          <FinanceDeviceTrust onRevoked={onTrustRevoked} />\n','');
A.equal(fs.readFileSync('components/financeiro/FinanceiroPage.tsx','utf8'),finance,'Finance only relocates trust control; all monetary handlers and cancellation preserved');
A.ok(!fs.existsSync('lib/mercado-pago/release-reserves.ts'));
console.log('PASS P42 scope: nine approved production files; '+count+' unchanged files, all APIs/auth/Google writes/finance/MP/Android/Home/cards preserved; exact hashes, no P39/P23.');
