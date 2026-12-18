'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process');
const H=require('./p15-harness.cjs'),load=H.loader(),read=H.read;
const root=path.resolve(__dirname,'..');
const base='0db93385ea904c6e880565917d846a0110d826a3';
const old=name=>cp.execFileSync('git',['show',base+':'+name],{cwd:root,encoding:'utf8',maxBuffer:32e6});
const names=load('lib/imported-data.ts').importedStudents2026;
const finance=load('lib/financeiro/agosto2026.ts').financeSeedAugust2026;
const privKids=load('lib/kids/seed.ts'),coreKids=load('lib/kids/seed-core.ts');
const privatePersonal=load('lib/financeiro/personal-sync.ts'),privateKidsFinance=load('lib/financeiro/kids-sync.ts');
const publicPersonal=load('lib/financeiro/personal-sync-core.ts'),publicKidsFinance=load('lib/financeiro/kids-sync-core.ts');
const privateRoster=privKids.createKidsSeed();
const publicRoster=coreKids.createKidsSeed();
const stripDates=x=> JSON.parse(JSON.stringify(x,(k,v)=>k==='updatedAt'?'timestamp':v));
assert.deepEqual(stripDates(privateRoster),stripDates(load('lib/kids/seed.ts',old('lib/kids/seed.ts')).createKidsSeed()));
assert.ok(privateRoster.classes.some(c=>c.students.length>0));
assert.ok(publicRoster.classes.every(c=>c.students.length===0));
assert.deepEqual(stripDates(publicRoster.lessons),stripDates(privateRoster.lessons));
assert.deepEqual(stripDates(coreKids.normalizeKidsData(privateRoster)),stripDates(privKids.normalizeKidsData(privateRoster)));
for(const file of ['lib/imported-data.ts','lib/financeiro/agosto2026.ts'])assert.equal(read(file),old(file));
const prepared={...finance,currentCompetence:'2026-08'};
const p1=privatePersonal.reconcilePersonalFinance(prepared,[],prepared.currentCompetence),p2=publicPersonal.reconcilePersonalFinance(prepared,[],prepared.currentCompetence,privatePersonal.SEPTEMBER_MIGRATION_PLANS);
assert.deepEqual(p1,p2);
assert.deepEqual(privateKidsFinance.reconcileKidsFinance(prepared,privateRoster),publicKidsFinance.reconcileKidsFinance(prepared,privateRoster,{},privateKidsFinance.aliasPairs));
assert.ok(!read('components/DmpApp.tsx').includes('importedStudents2026'));
assert.ok(!read('components/DmpApp.tsx').includes('financeSeedAugust2026'));
assert.ok(!read('components/financeiro/FinanceiroPage.tsx').includes('financeSeedAugust2026'));
console.log('PASS • Seeds preservados no servidor, calendário original e funções de conciliação parametrizadas.');
(async()=>{
 const overrides={'@/lib/auth':{isAuthorized:async()=>false},'@/lib/db':{pool:{query(){throw Error('Acesso não autorizado ao banco');}}},'next/server':{NextResponse:{json:H.json}}};
 for(const file of ['app/api/finance/route.ts','app/api/kids/route.ts','app/api/data/route.ts','app/api/backup/imported/route.ts']){
  const r=await H.loader(overrides)(file).GET({headers:new Headers()});assert.equal(r.status,401);
 }
 console.log('PASS • Decisões de autenticação reais: APIs de dados, Kids, Financeiro e recuperação bloqueiam sem sessão.');
 if(process.argv.includes('--bundle')){
  const entries=[
   ...names.filter(x=>x.name?.length>=5).map(x=>x.name),
   ...names.flatMap(x=>[x.id,...x.sessions.map(y=>y.id),...x.assessments.map(y=>y.id)]).filter(x=>x?.length>=12),
   ...privateRoster.classes.flatMap(c=>c.students.flatMap(s=>[s.name,s.id])),
   ...privatePersonal.SEPTEMBER_MIGRATION_PLANS.map(x=>x.legacyName),
   ...privateKidsFinance.aliasPairs.flat(),
   ...finance.personalInvoices.map(x=>x.studentName)
  ].filter(x=>typeof x==='string'&&x.length>=7);
  const values=[...new Set(entries)];
  const files=[...['.next/static','public','.next/server/app'].flatMap(d=>fs.readdirSync(path.join(root,d),{recursive:true}).map(f=>path.join(root,d,f)).filter(f=>fs.statSync(f).isFile()&&/\.(js|json|map|html|rsc|txt|svg|css)$/.test(f)&&(!f.includes(path.join('.next','server','app'))||/\.(html|rsc)$/.test(f))))];
  assert.ok(files.some(f=>f.includes(path.join('.next','static'))),'Build ausente');
  const leaks=[];
  for(const file of files){const raw=fs.readFileSync(file,'utf8');const found=values.filter(v=>raw.includes(v));if(found.length)leaks.push({file:path.relative(root,file),count:found.length});}
  assert.deepEqual(leaks,[],'Material histórico nos artefatos públicos (nomes não exibidos).');
  console.log(`PASS • ${files.length} artefatos públicos e ${values.length} marcadores históricos: nenhuma correspondência.`);
 }
})().catch(e=>{console.error(e.message);process.exitCode=1});
