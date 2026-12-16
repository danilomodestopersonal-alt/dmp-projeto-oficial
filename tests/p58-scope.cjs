'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),cp=require('node:child_process'),crypto=require('node:crypto'),path=require('node:path');
const root=path.resolve(__dirname,'..'),git=(...a)=>cp.execFileSync('git',a,{cwd:root,encoding:'utf8',maxBuffer:32e6});
const {base,files}=require('./p58-approved-files.json');
A.equal(base,'797d3d8a5b91c27f39725c163dd070a3ae468544');
A.equal(git('rev-parse',base+'^{tree}').trim(),'821836c96d4155ff3572a27592aedf0b8e1d90d8');
const app=['components/DmpApp.tsx','components/Home58.tsx','components/p58.css'];
A.deepEqual(Object.keys(files),app);
const tests=['p34-rail.cjs','p57-verified.cjs','p58-approved-files.json','p58-verified.cjs','p58-scope.cjs','p58-views.cjs','p58-chrome.cjs','widget-visual.cjs'].map(x=>'tests/'+x);
A.deepEqual(git('diff','--name-only','-z',base).split('\0').filter(Boolean).sort(),[...app,...tests].sort());
git('diff','--check',base);
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
const sha=t=>crypto.createHash('sha256').update(t).digest('hex');
for(const f of app)A.equal(sha(read(f)),files[f].after,f);
const d=read(app[0]),prev=git('show',base+':'+app[0]);
A.equal(sha(prev),files[app[0]].before);
A.equal(require('./p58-verified.cjs')(app[0],d),prev);
const between=(s,a,b)=>s.split(a)[1].split(b)[0];
for(const [a,b]of [['async function refreshCalendarDay','async function refreshCalendarWeek'],['const projectedCalendarEvents','<header className="dashboard-topbar">'],['const kids=timed','const commitmentsCard='],['const fixed=ownById.get(event.id);','const changed=date!==previousDate'],['<article className={agendaRail.card}', 'function beginPanelResize'],['<div className="mini-month-actions">','function DesktopAgendaRail']]){
 const x=between(prev,a,b);A(x.length>80&&prev.includes(b),a);A.ok(x===between(d,a,b),a)
}
const requests=s=>s.match(/(?:fetch|parallelRead)\([^\n)]*|method\s*:\s*["']\w+["']/g);
A.deepEqual(requests(d),requests(prev));
A.doesNotMatch(read(app[1]),/fetch|localStorage|useEffect|setTimeout|setInterval/);
A.doesNotMatch(read(app[2]),/\.agenda-rail-(group|scroll)|\.mini-month-days|\burl\(/);
console.log('PASS P58 exact scope and hashes. P56 reads, P57 activity totals, sidebar entries & calendar actions unchanged.');
