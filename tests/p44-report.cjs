'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const H=require('./p15-harness.cjs');
const BASE='1ac548c4ab7d0d93043824367bde36b9c530acca';
function fixture(copies=1){
 const student={id:'synthetic-alice',name:'Alice Santos · exemplo sintético',active:true,startDate:'2026-08-01'};
 const data={version:1,semesterStart:'2026-08-01',semesterEnd:'2026-11-30',classes:[],lessons:[],replacements:[],events:[],replacementUsages:[],externalReplacements:[]};
 for(let c=0;c<copies;c++){
  const group={id:'synthetic-group-'+c,name:'Turma Laranja '+(c+1),weekday:2,startTime:'17:00',endTime:'18:00',category:'ORANGE',teacher:'Danilo Modesto',students:[structuredClone(student)],active:true,updatedAt:'2026-08-01T12:00:00Z'};
  data.classes.push(group);
  for(let i=0;i<16;i++){
   const date=`2026-${String(8+Math.floor(i/4)).padStart(2,'0')}-${String(3+(i%4)*7).padStart(2,'0')}`;
   data.lessons.push({id:`synthetic-${c}-${i}`,classId:group.id,date,status:i<13?'COMPLETED':'CANCELLED',attendance:{[student.id]:i<8?'PRESENT':'ABSENT'},objective:'OBJETIVO_NAO_IMPRIMIR_'+i,actualPlan:'CONTEUDO_NAO_IMPRIMIR_'+i,plannedPlan:'Plano preservado',notes:'Nota preservada',replacementEligible:true,replacementStatus:i<13?'NONE':'PENDING',cancelReason:i===13?'RAIN':'OTHER',cancelReasonOther:'Professor ausente',updatedAt:date+'T20:00:00Z'});
  }
  for(let i=0;i<3;i++)data.lessons.push({id:`synthetic-replacement-${c}-${i}`,classId:group.id,date:`2026-11-${18+i}`,status:'COMPLETED',kind:'REPLACEMENT',replacementStartTime:'09:00',replacementEndTime:'10:00',replacementStudentIds:[student.id],attendance:{[student.id]:'PRESENT'},objective:'OBJETIVO_REPOSICAO_NAO_IMPRIMIR',plannedPlan:'',actualPlan:'CONTEUDO_REPOSICAO_NAO_IMPRIMIR',notes:'',replacementEligible:false,replacementStatus:'COMPLETED',updatedAt:'2026-11-22T12:00:00Z'});
 }
 return data;
}
function functions(source){
 return H.loader({'@/lib/db':{pool:{query(){throw Error('DB FORBIDDEN');}}}})('components/kids/KidsPage.tsx',source+';exports.p44={buildReport,reportHtml};').p44;
}
function run(output){
 const current=functions(H.read('components/kids/KidsPage.tsx'));
 const previous=functions(cp.execFileSync('git',['show',BASE+':components/kids/KidsPage.tsx'],{encoding:'utf8',maxBuffer:4e6}));
 const R=H.loader()('lib/kids/student-report.ts'),B=H.loader()('lib/kids/replacement-balance.ts'),S=H.loader()('lib/kids/student-history.ts');
 const cases=[];const check=(name,fn)=>{fn();cases.push({name,pass:true});console.log('PASS '+name)};
 const id='synthetic-alice',data=fixture(),before=JSON.stringify(data),report=current.buildReport(data,'student',id);
 check('Alice equivalent: exact existing 3/3/0 and 8/5/3/62/3/0',()=>{
  A.deepEqual(S.kidsStudentHistory(data,id).metrics,{present:8,absent:5,pending:0,replaced:3,cancelled:3});
  const b=B.computeKidsStudentReplacementBalance(data,id);A.deepEqual([b.due,b.replaced,b.balance],[3,3,0]);
  const values=[...report.body.matchAll(/<strong>([^<]+)<\/strong><span>([^<]+)<\/span>/g)].map(m=>[m[2],m[1]]);
  A.deepEqual(values,[['Aulas a repor','3'],['Aulas repostas','3'],['Saldo atual','0'],['Presenças','8'],['Faltas','5'],['Aulas canceladas','3'],['Frequência','62%'],['Reposições realizadas','3'],['Reposições pendentes','0']]);
 });
 check('Exact section order and all six detailed events, hours and categories',()=>{
  A.deepEqual([...report.body.matchAll(/<h2>(.*?)<\/h2>/g)].map(m=>m[1]),['Saldo de reposições','Indicadores das aulas','Aulas a repor','Aulas repostas','Turmas']);
  A.equal((report.body.match(/data-event-id=/g)||[]).length,6);A.match(report.body,/17:00–18:00/);A.match(report.body,/09:00–10:00/);A.match(report.body,/Chuva/);A.match(report.body,/Tênis Kids · Bola Laranja/);
 });
 check('Objectives, contents and duplicated timeline absent only from student report',()=>{
  A.doesNotMatch(report.body,/Objetivos e conteúdos|OBJETIVO_NAO|CONTEUDO_NAO|OBJETIVO_REPOSICAO|CONTEUDO_REPOSICAO|Histórico da criança/);
  A.equal(JSON.stringify(data),before);A.equal(current.buildReport(data,'student',id).text,previous.buildReport(data,'student',id).text);
  A.deepEqual(current.buildReport(data,'class',data.classes[0].id),previous.buildReport(data,'class',data.classes[0].id));
 });
 check('Consumed absence preserves balance and exact official label',()=>{
  const d=fixture();d.lessons.find(l=>l.kind==='REPLACEMENT').attendance[id]='ABSENT';const snap=JSON.stringify(d),r=current.buildReport(d,'student',id);
  A.match(r.body,/Reposição consumida · falta registrada/);A.equal(JSON.stringify(d),snap);A.equal(B.computeKidsStudentReplacementBalance(d,id).replaced,3);
 });
 check('Snapshot hours and missing hours remain truthful',()=>{
  const d=fixture(),l=d.lessons.find(l=>l.status==='CANCELLED');l.classSnapshot={...structuredClone(d.classes[0]),startTime:'08:00',endTime:'09:00'};
  A.match(current.buildReport(d,'student',id).body,/08:00–09:00/);
  const b=B.computeKidsStudentReplacementBalance(d,id);b.events[0].lessonId='unknown-no-source';
  A.match(R.kidsStudentReportBody(d,b,{present:0,absent:0,cancelled:0,rate:0,replaced:0,pending:0},[]),/class="report-time-cell">—<\/td>/);
 });
 check('Long text and HTML-special characters preserved and escaped',()=>{
  const d=fixture();d.classes[0].name='Turma <script>alert(1)</script> & nome muito longo '.repeat(4);d.lessons.find(l=>l.status==='CANCELLED').cancelReasonOther='<img src=x onerror=alert(1)>';
  const r=current.buildReport(d,'student',id);A.doesNotMatch(r.body,/<script>alert|<img src=x/);A.match(r.body,/&lt;script&gt;/);A.ok(r.body.includes('nome muito longo'));
 });
 const variants={alice:fixture(),empty:fixture(),two_groups:fixture(2),many_records:fixture(12),long_text:fixture(2),consumed:fixture()};
 variants.empty.lessons=[];variants.consumed.lessons.find(l=>l.kind==='REPLACEMENT').attendance[id]='ABSENT';
 variants.long_text.classes[0].students[0].name='Aluno com nome completo longo para conferir o cabeçalho sem cortes';
 variants.long_text.classes.forEach(g=>g.name='Turma com nome completo e modalidade detalhada para testar quebras de linha');
 check('Every record retained for empty, multiple groups and high volume',()=>{
  for(const [name,d]of Object.entries(variants)){const snap=JSON.stringify(d),r=current.buildReport(d,'student',id),b=B.computeKidsStudentReplacementBalance(d,id);A.equal((r.body.match(/data-event-id=/g)||[]).length,b.events.length,name);A.equal(JSON.stringify(d),snap);A.equal(r.text,previous.buildReport(d,'student',id).text);}
 });
 if(output){fs.mkdirSync(output,{recursive:true});for(const [name,d]of Object.entries(variants)){
  const r=current.buildReport(d,'student',id);let html=R.kidsStudentReportDocument(r,'http://127.0.0.1:3444');
  fs.writeFileSync(path.join(output,name+'.html'),html);
 }
 global.location={origin:'http://127.0.0.1:3444'};
 fs.writeFileSync(path.join(output,'before.html'),previous.reportHtml(previous.buildReport(data,'student',id)));
 fs.writeFileSync(path.join(output,'fixture.json'),JSON.stringify(data,null,2));
 fs.writeFileSync(path.join(output,'P44_RELATORIO.json'),JSON.stringify({pass:true,cases,syntheticOnly:true},null,2));}
 console.log('PASS P44 REPORT: '+cases.length+' cases; no real records or writes.');
}
if(require.main===module)run(process.argv[2]);
module.exports={fixture,functions,BASE,run};
