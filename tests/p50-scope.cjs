'use strict';
const A=require('node:assert/strict'),cp=require('node:child_process'),fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path');
const {functions}=require('./p46-harness.cjs'),{base,files}=require('./p50-approved-files.json');
const root=path.join(__dirname,'..');
const git=(...args)=>cp.execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:32e6});
const sum=b=>crypto.createHash('sha256').update(b).digest('hex');
A.equal(base,'35513d4a0c290a63da53ca8b48867020bb484fbd');
A.equal(git('rev-parse',base+'^{tree}').trim(),'1bacbb572b932d6db34b0cecaf07f5a6724dd78f');
const views={
 'components/DmpApp.tsx':['DmpApp','CalendarTodayPanel','Sidebar','TodayHighlights','StudentProfileIdentity','StudentMiniLineChart','StudentDashboardComplete','StudentFinancePanel','WorkoutSlotsPanel'],
 'components/financeiro/FinanceSummaryView.tsx':['FinanceSummaryView'],
 'components/financeiro/FinanceiroPage.tsx':['FinanceiroPage','ExpenseList'],
 'components/performance/PerformancePage.tsx':['PerformancePage'],
 'components/mercado-pago/MercadoPagoTestPage.tsx':['MercadoPagoTestPage']
};
const app=[...Object.keys(views),...['Consultation.tsx','Workspace.tsx','workspace.css','modalities.ts'].map(f=>'components/desktop/'+f)];
const tests=['p46-layout.cjs','p46-navigation.cjs','p48-verified.cjs','widget-visual.cjs','p50-scope.cjs','p50-month.cjs','p50-approved-files.json','p50-chrome.cjs','p50-fixture.cjs','p50-verified.cjs'].map(f=>'tests/'+f);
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
console.log('PASS P50: exact P49, 9 application files and 10 tests, all application hashes verified;',kept,'unchanged named functions, including navigation, writes and calculations.');
