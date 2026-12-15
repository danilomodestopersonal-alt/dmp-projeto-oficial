'use strict';
const A=require('node:assert/strict'),cp=require('node:child_process'),fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path');
const {functions}=require('./p46-harness.cjs'),{base,files}=require('./p52-approved-files.json');
const root=path.join(__dirname,'..');
const git=(...args)=>cp.execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:32e6});
const sum=b=>crypto.createHash('sha256').update(b).digest('hex');
A.equal(base,'2d1210630e56ce7748de240dfc15d81b34ac24fb');
A.equal(git('rev-parse',base+'^{tree}').trim(),'0daa5de5f34c8e791e9ce16372e3340b83785320');
const views={
 "components/DmpApp.tsx":["DmpApp","saveSession","CalendarTodayPanel","CalendarAgenda","AddStudentsToCalendarEventModal","GoogleEventForm","chooseStudent","PersonalReportsPage"],
 "components/calendar/CalendarRosterEditor.tsx":["CalendarRosterEditor"],
 "components/kids/KidsPage.tsx":["KidsPage","KidsEvents","Reports"],
 "components/kids/KidsReplacementBalance.tsx":["KidsReplacementOperationSummary"],
 "components/performance/PerformancePage.tsx":["PerformancePage"]
};
const app=[...Object.keys(views),...["desk52.ts","fit52.ts","week52.ts","Kids52.tsx","AgendaWeek52.tsx","Reports52.tsx","Overview52.tsx","p52.css"].map(f=>"components/desktop/"+f)];
const tests=["p51-verified.cjs","widget-visual.cjs","p52-approved-files.json","p52-verified.cjs","p52-fixture.cjs","p52-scope.cjs","p52-logic.cjs","p52-chrome.cjs"].map(s=>"tests/"+s);
A.deepEqual(app.sort(),Object.keys(files).sort());
// A Windows checkout resolves extensionless imports case-insensitively.
// Block ambiguous stems, even if the files have different TS extensions.
const stems=new Map();
for(const f of git('ls-files','-z','components','app','lib','types').split('\0').filter(f=>/\.[mc]?[jt]sx?$/i.test(f))){
 const key=f.replace(/\.[mc]?[jt]sx?$/i,'').toLowerCase();
 A.ok(!stems.has(key),'Colisão entre módulos: '+stems.get(key)+' e '+f);
 stems.set(key,f);
}
const ts=require('typescript'),entry=path.join(root,'components/DmpApp.tsx');
const imports=ts.preProcessFile(fs.readFileSync(entry,'utf8')).importedFiles.map(x=>x.fileName);
for(const name of ['AgendaWeek52','week52']){
 const rel='./desktop/'+name;
 A.ok(imports.includes(rel),'Import ausente: '+rel);
 const target=ts.resolveModuleName(rel,entry,{moduleResolution:ts.ModuleResolutionKind.Bundler,jsx:ts.JsxEmit.Preserve},ts.sys).resolvedModule;
 A.ok(target,'Import nao resolvido: '+rel);
 A.equal(path.relative(root,target.resolvedFileName).split(path.sep).join('/'),'components/desktop/'+name+(name==='week52'?'.ts':'.tsx'));
}
console.log('PASS imports da Agenda e nomes de modulos sem colisao no Windows');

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
  if(file.endsWith("fit52.ts")){
   A.doesNotMatch(raw,/POST|PUT|DELETE|PATCH|Authorization/);
   A.deepEqual(raw.match(/\/api\/[a-z/-]+/g),["/api/google/calendar","/api/appointments","/api/kids"]);
  }else A.doesNotMatch(raw.replace('href="/api/google/auth"',""),/fetch\s*\(|localStorage|sessionStorage|XMLHttpRequest|\/api\/|dangerouslySetInnerHTML/);
  continue;
 }
 const before=git('show',base+':'+file);
 A.equal(sum(before),entry.before,file);
 const old=functions(before),cur=functions(raw);
 A.deepEqual(Object.keys(old).filter(name=>old[name]!==cur[name]).sort(),views[file].slice().sort(),file);
 for(const name of views[file])A.ok(cur[name],name);
 kept+=Object.keys(old).length-views[file].length;
}
const css=fs.readFileSync(path.join(root,'components/desktop/p52.css'),'utf8');
A.equal(css.match(/@media screen and \(min-width:1000px\)/g).length,3);
A.doesNotMatch(css,/@import|url\(|data-desk=(settings|data)/);
console.log('PASS P52',app.length,'arquivos de aplicacao,',tests.length,'de testes,',kept,'funcoes anteriores identicas.');
