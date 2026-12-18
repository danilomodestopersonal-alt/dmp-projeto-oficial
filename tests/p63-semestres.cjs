'use strict';
const assert=require('node:assert/strict');
const {loader,json}=require('./p15-harness.cjs');
const load=loader();
const {activeKidsSemester:active,currentKidsOnly,protectKidsSemester:protect,kidsSemesterDay,kidsInRecess}=load('lib/kids/semesters.ts');
const {kidsClassAt,kidsLessonClass,applyKidsClassChange,mergeKidsStudentRegistryGroup}=load('lib/kids/class-history.ts');
const {computeKidsStudentReplacementBalance:balance}=load('lib/kids/replacement-balance.ts');
const {recordCompletedReplacement}=load('lib/kids/replacement-integrity.ts');
const {kidsStudentHistory}=load('lib/kids/student-history.ts');
const {createKidsSeed,normalizeKidsData}=load('lib/kids/seed.ts');
const {runAutomaticAttendance}=load('lib/kids/automatic-attendance-server.ts');
const stamp='2026-12-18T11:00:00.000Z';
const source={version:1,semesterStart:'2026-08-03',semesterEnd:'2026-12-19',updatedAt:stamp,
  classes:['one','two','off'].map((id,index)=>({id,active:index<2,weekday:index+1,name:id,category:'RED',teacher:'Professor',startTime:'09:00',endTime:'10:00',updatedAt:stamp,students:index?[{id:'C',name:'C',active:true}]:['A','B'].map(id=>({id,name:id,active:true,startDate:'2026-08-03'}))})),
  lessons:[{id:'last',classId:'one',kind:'REGULAR',date:'2026-12-14',attendance:{},status:'CANCELLED',replacementEligible:true,updatedAt:stamp},
    {id:'done',classId:'one',kind:'REGULAR',date:'2026-12-07',attendance:{A:'ABSENT',B:'PRESENT'},status:'COMPLETED',updatedAt:stamp},
    {id:'unexpected',classId:'one',kind:'REGULAR',date:'2027-01-04',attendance:{},status:'SCHEDULED',updatedAt:stamp}],
  replacements:[{id:'credit-a',studentId:'A',classId:'one',sourceLessonId:'last',sourceDate:'2026-12-14',status:'PENDING'}],
  automaticAttendanceAudit:[{lessonId:'done',date:'2026-12-07'}],events:[{startDate:'2027-02-03',id:'event'}]
};
const original=structuredClone(source);
const before='2026-12-19',jan='2027-01-15',end='2027-01-31',feb='2027-02-01';
assert.equal(kidsSemesterDay(new Date('2027-02-01T02:59:59Z')),end);
assert.equal(kidsSemesterDay(new Date('2027-02-01T03:00:00Z')),feb);
assert.deepEqual([before,'2026-12-20',jan,end,feb].map(kidsInRecess),[false,true,true,true,false]);
assert.equal(active(source,before).semesterEnd,end);
const winter=active(source,jan);
assert.equal(winter.lessons.length,2);
assert.equal(winter.suspendedRegularLessons[0].id,'unexpected');
assert.equal(active(winter,end),winter);
assert.equal(winter.semesterStart,source.semesterStart);
assert.equal(winter.archivedSemesters,undefined);
assert.equal(balance(winter,'A',end).balance,-1);
assert.throws(()=>protect(winter,{...winter,lessons:source.lessons},jan),/recesso/);
const moved=protect(winter,{...winter,classes:winter.classes.map(g=>{
  const students=structuredClone(g.students);
  if(g.id==='one')students[0].active=false;
  if(g.id==='two')students.push({id:'A',name:'A',active:true,startDate:feb});
  return mergeKidsStudentRegistryGroup(g,{...g,students},jan);
})},jan);
assert.equal(kidsClassAt(moved.classes[0],before).students[0].active,true);
assert.equal(kidsClassAt(moved.classes[0],jan).students[0].active,false);
assert.equal(balance(moved,'A',end).balance,-1);
const makeup={id:'extra',kind:'REPLACEMENT',classId:'replacement',date:jan,replacementCategory:'RED',replacementStartTime:'10:00',replacementEndTime:'11:00',status:'COMPLETED',attendance:{A:'PRESENT',C:'PRESENT'},replacementStudentIds:['A','C'],updatedAt:stamp};
const old=recordCompletedReplacement({...moved,lessons:[...moved.lessons,makeup]},makeup);
assert.deepEqual(['A','B','C'].map(id=>balance(old,id,end).balance),[0,-1,1]);
const oldCopy=structuredClone(old);
const current=active(old,feb);
assert.equal(current.archivedSemesters.length,1);
const archived=current.archivedSemesters[0];
assert.equal(archived.semesterEnd,end);
assert.equal(archived.classes[0].students[0].active,true);
assert.equal(archived.classes[1].students.find(x=>x.id==='A'),undefined);
assert.deepEqual(archived.automaticAttendanceAudit,source.automaticAttendanceAudit);
assert.deepEqual(['A','B','C'].map(id=>balance(archived,id,end).balance),[0,-1,1]);
assert.equal(kidsStudentHistory(archived,'A',archived.semesterStart,end,new Date(feb+'T12:00Z')).metrics.replaced,1);
assert.equal(current.classes[0].students[0].active,false);
assert.equal(current.classes[1].students.find(x=>x.id==='A').active,true);
assert.equal(current.lessons.filter(l=>l.date===feb).length,1);
assert(current.lessons.every(l=>l.date>=feb&&l.date<='2027-06-30'&&l.classId!=='off'&&l.status==='SCHEDULED'));
assert.equal(new Set(current.lessons.map(l=>l.id)).size,current.lessons.length);
assert.deepEqual(current.events,source.events);
assert.deepEqual(['A','B','C'].map(id=>balance(current,id,feb).balance),[0,0,0]);
assert.deepEqual(kidsStudentHistory(current,'A',feb,'2027-06-30',new Date(feb+'T03:00Z')).metrics,{present:0,absent:0,replaced:0,pending:0,cancelled:0});
for(const key of ['automaticAttendanceAudit','externalReplacements','replacementUsages','replacements','absenceAudit','homeAttendanceAudit','replacementRosterAudit'])assert.equal(current[key].length,0);
assert.equal(active(current,'2027-12-31'),current);
assert.deepEqual(current,active(oldCopy,feb));
assert.deepEqual(source,original);
assert.deepEqual(old,oldCopy);
assert(!('archivedSemesters' in currentKidsOnly(current)));
assert(!('suspendedRegularLessons' in currentKidsOnly(old)));
assert.throws(()=>protect(current,old,feb),/semestre mudou/);
assert.throws(()=>protect(current,{...current,lessons:[...current.lessons,makeup]},feb),/consulta/);
assert.deepEqual(protect(current,{...current,archivedSemesters:[{lessons:[]}]},feb).archivedSemesters,[archived]);
const scheduled=applyKidsClassChange(winter,{group:{...winter.classes[0],weekday:4,name:'Quinta'},effectiveFrom:feb},jan);
assert(!scheduled.lessons.some(l=>kidsInRecess(l.date)));
assert.equal(active(scheduled,feb).lessons.find(l=>l.classId==='one').date,'2027-02-04');
assert.equal(active(scheduled,feb).archivedSemesters[0].classes[0].name,'one');
// The return timetable is validated on a new edit, before February lessons exist.
const moveToReturn=(changes,effectiveFrom=feb)=>applyKidsClassChange(winter,{
  group:{...winter.classes[0],weekday:2,...changes},effectiveFrom
},jan);
assert.throws(()=>moveToReturn({}),{code:'CLASS_CONFLICT'});
assert.throws(()=>moveToReturn({teacher:'  Professór ',startTime:'09:30',endTime:'10:30'},end),{code:'CLASS_CONFLICT'});
assert.doesNotThrow(()=>moveToReturn({startTime:'10:00',endTime:'11:00'}));
assert.doesNotThrow(()=>moveToReturn({teacher:'Outro'}));
assert.doesNotThrow(()=>moveToReturn({weekday:3})); // An inactive class does not block this slot.
const overlapping=structuredClone(winter);
const edited=overlapping.classes[0];
edited.weekday=2;
edited.history.push({from:jan,value:{...edited,history:undefined}});
assert.throws(()=>protect(winter,overlapping,jan),{code:'CLASS_CONFLICT'});
const changedStudent=structuredClone(overlapping);
changedStudent.classes[0].students[0].name='Edited';
assert.doesNotThrow(()=>protect(overlapping,changedStudent,jan));
assert.equal(active(overlapping,feb).archivedSemesters.length,1);
const normalized=normalizeKidsData(active(createKidsSeed(),feb));
assert(normalized.lessons.length>0&&normalized.lessons.every(l=>l.date>=feb));
assert(normalized.archivedSemesters[0].lessons.every(l=>l.date<=before));
assert.equal(normalized.archivedSemesters[0].classes.length,normalized.classes.length);
const other={...source,semesterEnd:'2026-10-15'};
assert.equal(active(other,jan),other);

const {createElement}=require('react');
const {renderToStaticMarkup:render}=require('react-dom/server');
const {SemesterPanel,ArchivedClasses}=load('components/kids/SemesterPanel.tsx');
const selector=render(createElement(SemesterPanel,{data:current,selected:archived}));
assert.match(selector,/Somente consulta/);
assert.match(selector,/2º semestre de 2026/);
assert.match(selector,/1º semestre de 2027/);
const list=render(createElement(ArchivedClasses,{data:archived}));
assert.match(list,/Histórico de turmas e alunos/);
assert.match(list,/Pesquisar turma ou aluno/);
assert.doesNotMatch(list,/Salvar|Excluir|Editar/);
const {kidsPeriodReport}=load('lib/kids/semesters.ts');
assert.deepEqual(kidsPeriodReport(old).classes,archived.classes);
const {activeStudentIdsForCategory}=load('lib/kids/replacement-integrity.ts');
assert(activeStudentIdsForCategory(moved,'RED','2026-09-19').includes('A'));

// Exercise the locked job and endpoints against a local fixture. No real DB/network.
(async()=>{
  let db=oldCopy,writes=0,state;
  const client={release(){},async query(sql,args){
    if(sql.startsWith('SELECT pg_try'))return {rows:[{locked:true}]};
    if(sql.includes('SELECT clock_timestamp'))return {rows:[{now:'2027-02-01T03:00:00Z'}]};
    if(sql.startsWith('SELECT payload'))return {rows:[{payload:structuredClone(args[0]==='kids_v1'?db:state),updated_at:stamp}]};
    if(sql.startsWith('UPDATE dmp_data')){writes++;db=JSON.parse(args[1]);return {rows:[]};}
    if(sql.startsWith('INSERT INTO dmp_data')){state=JSON.parse(args[1]);return {rows:[]};}
    assert(/^(BEGIN|COMMIT|ROLLBACK|SET LOCAL)/.test(sql));return {rows:[]};
  }};
  const pool={connect:async()=>client,query:client.query};
  await runAutomaticAttendance(pool);
  await runAutomaticAttendance(pool);
  assert.equal(writes,1);
  assert.equal(db.archivedSemesters.length,1);
  const request={headers:{get:key=>key==='authorization'?'Bearer fixture':stamp},json:async()=>structuredClone(old)};
  const loadApi=loader({'@/lib/db':{pool},'@/lib/auth':{isAuthorized:async()=>true},'next/server':{NextResponse:{json}}});
  const endpoint=loadApi('app/api/kids/route.ts');
  assert.equal((await endpoint.GET(request)).body.data.archivedSemesters,undefined);
  const full=await endpoint.GET({headers:{get:key=>key==='x-dmp-kids-history'?'1':null}});
  assert.equal(full.body.data.archivedSemesters.length,1);
  assert.equal(full.headers.get('Vary'),'x-dmp-kids-history');
  assert.equal((await endpoint.PUT(request)).status,409);
  const previous=process.env.DMP_DS_READ_TOKEN;
  try{
    process.env.DMP_DS_READ_TOKEN='fixture';
    const exported=await loadApi('app/api/integrations/ds/kids/route.ts').GET(request);
    assert.equal(exported.status,200);
    assert.equal(exported.body.data.archivedSemesters,undefined);
    assert(exported.body.data.lessons.every(l=>l.date>=feb));
  }finally{
    if(previous===undefined)delete process.env.DMP_DS_READ_TOKEN;
    else process.env.DMP_DS_READ_TOKEN=previous;
  }
  console.log('PASS P63 • Recesso, avulsas, saldos, virada em São Paulo, turmas, histórico, API, DS e rotina idempotente.');
})().catch(error=>{console.error(error);process.exitCode=1});
