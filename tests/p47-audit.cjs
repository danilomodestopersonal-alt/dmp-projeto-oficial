'use strict';
// Offline, read-only audit. The input snapshot is kept outside Git and outside the installer.
const A=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto'),H=require('./p47-harness.cjs');
const load=H.loader(),B=load('lib/kids/replacement-balance.ts'),S=load('lib/kids/student-history.ts'),Seed=load('lib/kids/seed.ts');
function audit(data,throughDate){
 const before=JSON.stringify(data),normalized=Seed.normalizeKidsData(structuredClone(data));
 const ids=[...new Set([...data.classes.flatMap(c=>c.students.map(s=>s.id)),...(data.replacements||[]).map(r=>r.studentId),...(data.replacementUsages||[]).map(u=>u.studentId)])];
 const issues=[],administrativeReview=[],pair=new Set(),usagePairs=new Map();
 for(const c of data.replacements||[]){const key=JSON.stringify([c.studentId,c.sourceLessonId]),l=data.lessons.find(l=>l.id===c.sourceLessonId);if(pair.has(key))issues.push({code:'DUPLICATE_CREDIT',studentId:c.studentId,reference:c.id});pair.add(key);if(!l||l.classId!==c.classId||l.date!==c.sourceDate||c.origin!=='INDIVIDUAL_ABSENCE'&&(l.status!=='CANCELLED'||!l.replacementEligible))issues.push({code:'CREDIT_SOURCE',studentId:c.studentId,reference:c.id});}
 for(const u of data.replacementUsages||[]){const key=JSON.stringify([u.studentId,u.lessonId]),l=data.lessons.find(l=>l.id===u.lessonId),external=(data.externalReplacements||[]).find(r=>r.status==='ACTIVE'&&r.studentId===u.studentId&&`external-replacement:${r.id}`===u.lessonId);if(usagePairs.has(key))issues.push({code:'DUPLICATE_USAGE',studentId:u.studentId,reference:u.id});usagePairs.set(key,u);if(!external&&(!l||l.date!==u.date||l.status!=='COMPLETED'||l.attendance[u.studentId]!==u.attendance))issues.push({code:'USAGE_SOURCE',studentId:u.studentId,reference:u.id});}
 for(const l of data.lessons.filter(l=>l.status==="SCHEDULED"&&l.date<throughDate))for(const id of l.replacementStudentIds||[])administrativeReview.push({code:"PAST_REPLACEMENT_NOT_COMPLETED",studentId:id,lessonId:l.id,date:l.date,storedAttendance:l.attendance?.[id]||null,message:"Aula ainda agendada; presença isolada não comprova conclusão. Conferir no cadastro, sem alteração automática."});
 const rows=ids.map(id=>{
  const b=B.computeKidsStudentReplacementBalance(data,id,throughDate),h=S.kidsStudentHistory(data,id,undefined,undefined,new Date(throughDate+'T12:00:00-03:00')),ledger=B.kidsReplacementLedger(b),credits=(data.replacements||[]).filter(c=>c.studentId===id);
  const normalizedBalance=B.computeKidsStudentReplacementBalance(normalized,id,throughDate);
  const signature=b=>JSON.stringify([b.due,b.replaced,b.realized,b.consumedAbsences,b.anticipated,b.unconfirmed,b.events.map(e=>[e.type,e.lessonId,e.date,e.stage]).sort()]);
  if(signature(b)!==signature(normalizedBalance))issues.push({code:'RELOAD_DIFFERENCE',studentId:id});
  A.equal(h.metrics.replaced,b.realized,id+' history/performed');A.equal(h.metrics.pending,ledger.pending.length,id+' history/pending');A.equal(h.rows.filter(r=>r.indicator==='replaced').length,b.realized,id+' detail/performed');A.equal(h.rows.filter(r=>r.indicator==='pending').length,ledger.pending.length,id+' detail/pending');
  A.equal(b.replaced,b.realized+b.consumedAbsences+b.anticipated+b.unconfirmed);A.equal(b.balance,b.replaced-b.due);
  for(const c of credits.filter(c=>c.sourceDate>=data.semesterStart&&c.sourceDate<=throughDate))if(!ledger.due.some(e=>e.lessonId===c.sourceLessonId))issues.push({code:'UNREPRESENTED_CREDIT',studentId:id,reference:c.id});
  if(b.unconfirmed)issues.push({code:'UNCONFIRMED_CONSUMPTION',studentId:id,count:b.unconfirmed});
  return {studentId:id,name:data.classes.flatMap(c=>c.students).find(s=>s.id===id)?.name||id,classes:data.classes.filter(c=>c.students.some(s=>s.id===id)).map(c=>c.id),storedCredits:credits.length,legacyTechnicalKeys:credits.filter(c=>c.origin!=='INDIVIDUAL_ABSENCE'&&!c.id.endsWith(id)).map(c=>c.id),due:b.due,realized:b.realized,consumedAbsences:b.consumedAbsences,anticipated:b.anticipated,unconfirmed:b.unconfirmed,pending:ledger.pending.length,balance:b.balance,attendance:h.metrics,events:b.events};
 });
 A.equal(JSON.stringify(data),before,'Audit never mutates the input');
 return {pass:issues.length===0,throughDate,students:ids.length,classes:data.classes.length,lessons:data.lessons.length,credits:(data.replacements||[]).length,usages:(data.replacementUsages||[]).length,totals:Object.fromEntries(['due','realized','consumedAbsences','anticipated','unconfirmed','pending'].map(k=>[k,rows.reduce((n,r)=>n+r[k],0)])),issues,administrativeReview,rows};
}
if(require.main===module){const input=process.argv[2];if(!input)throw Error('Read-only snapshot required');const bytes=fs.readFileSync(input),snapshot=JSON.parse(bytes),result={...audit(snapshot.data,process.argv[4]||H.today),sourceUpdatedAt:snapshot.updated_at,sourceMd5:snapshot.source_md5,snapshotSha256:crypto.createHash('sha256').update(bytes).digest('hex')};fs.writeFileSync(process.argv[3],JSON.stringify(result,null,2));console.log(JSON.stringify({...result,rows:undefined}));if(!result.pass)process.exitCode=1;}
module.exports={audit};
