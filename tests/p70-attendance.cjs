'use strict';
const assert=require('node:assert/strict'), load=require('./p47-harness.cjs').loader();
const {consolidateKidsAttendance:run,settleAddedMakeups70:save}=load('lib/kids/automatic-attendance.ts');
const {computeKidsStudentReplacementBalance:balance}=load('lib/kids/replacement-balance.ts');
const before='2026-12-14T20:59:59.999Z', end='2026-12-14T21:00:00.000Z';
function fixture(){
  const group=(id,weekday,ids)=>({id,weekday,name:'Turma '+id,category:'ORANGE',active:true,startTime:'17:00',endTime:'18:00',
    students:ids.map(id=>({id,name:'Aluno '+id,active:true,startDate:'2026-08-03'}))});
  return {version:1,semesterStart:'2026-08-03',semesterEnd:'2027-01-31',updatedAt:before,
    classes:[group('home',1,['r1','r2']),group('other',4,['e1','e2'])],
    lessons:[{id:'mixed',classId:'home',date:'2026-12-14',kind:'REGULAR',status:'SCHEDULED',
      replacementStudentIds:['e1','e2'],replacementStatus:'NONE',replacementEligible:false,
      attendance:{r2:'ABSENT',e2:'ABSENT'},updatedAt:before}],
    replacements:[],replacementUsages:[]};
}
function close(data, a=before, b=end) {
  const snapshot=structuredClone(data), early=run(data,undefined,a);
  assert.equal(early.changed,false);
  const done=run(data,early.state,b);
  assert.deepEqual(data,snapshot);
  assert.ok(done.changed,JSON.stringify(done.state.diagnostics));
  const again=run(done.data,done.state,b);
  assert.equal(again.changed,false);
  assert.deepEqual(again.data,done.data);
  return done.data;
}
{
  const data=fixture();
  data.replacements.push({id:'link',studentId:'e2',sourceLessonId:'origin',sourceDate:'2026-12-03',classId:'other',reason:'Chuva',destinationLessonId:'mixed',scheduledDate:'2026-12-14',status:'SCHEDULED'});
  const done=close(data);
  assert.deepEqual(done.lessons[0].attendance,{r1:'PRESENT',r2:'ABSENT',e1:'PRESENT',e2:'ABSENT'});
  assert.equal(done.lessons[0].status,'COMPLETED');
  assert.equal(done.replacementUsages.length,2);
  assert.equal(done.replacements[0].status,'COMPLETED');
  assert.equal(done.replacements[0].attendance,'ABSENT');
  assert.deepEqual(done.automaticAttendanceAudit[0].addedStudentIds,['r1','e1']);
  for(const [id,realized,missing] of [['e1',1,0],['e2',0,1],['r1',0,0],['r2',0,0]]){
    const result=balance(done,id,'2026-12-15');
    assert.equal(result.replaced,realized+missing,id);
    assert.equal(result.realized,realized,id);
    assert.equal(result.consumedAbsences,missing,id);
  }
  console.log('PASS • Aula mista, fim em São Paulo, vínculo, faltas e baixa única.');
}
{
  const data=fixture(), l=data.lessons[0];
  Object.assign(l,{id:'replacement-lesson-jan',date:'2027-01-10',kind:'REPLACEMENT',replacementStartTime:'09:00',replacementEndTime:'10:00',replacementCategory:'RED',attendance:{}});
  const jan='2027-01-10T13:00:00Z';
  const done=close(data,'2027-01-10T12:59:59Z',jan);
  assert.deepEqual(done.lessons[0].attendance,{e1:'PRESENT',e2:'PRESENT'});
  assert.equal(balance(done,'e1','2027-01-10').realized,1);
  const previous={...data,lessons:[]};
  assert.equal(save(previous,data,'2027-01-10T12:59:59Z').lessons[0].status,'SCHEDULED');
  const late=save(previous,data,'2027-01-11T01:00:00Z');
  assert.equal(late.replacementUsages.length,2);
  assert.deepEqual(save(late,late,jan),late);
  assert.deepEqual(save(data,data,jan),data);
  console.log('PASS • Avulsa de janeiro, horário próprio, lista exclusiva e lançamento posterior.');
}
{
  const data=fixture();
  data.lessons=[3,10,17,24,31].map((d,i)=>({...data.lessons[0],date:'2026-08-'+String(d).padStart(2,'0'),
    id:'a'+i,attendance:{},replacementStudentIds:i===4?['e1']:[],status:i===4?'SCHEDULED':'COMPLETED'}));
  const done=close(data,'2026-08-31T20:59:59Z','2026-08-31T21:00:00Z');
  for(const id of ['r1','r2','e1']){
    const b=balance(done,id,'2026-09-01');
    assert.equal(b.replaced,1);assert.equal(b.realized,1);
  }
  assert.equal(done.replacementUsages.length,1);
  console.log('PASS • 5ª aula com aluno de outra turma, sem duplicidade.');
}
{
  for(const changes of [{status:'CANCELLED'},{status:'HOLIDAY'},{replacementRosterLocked:true},{replacementStudentIds:['e1','e1']},
    {replacementStudentIds:['unknown']},{replacementStudentIds:['r1']},{attendance:{missing:'ABSENT'}}]){
    const d=fixture();Object.assign(d.lessons[0],changes);
    assert.equal(run(d,run(d,undefined,before).state,end,before).changed,false);
  }
  const d=fixture(), prior=run({...d,lessons:[]},undefined,before).state;
  assert.equal(run(d,undefined,end).changed,false);
  assert.equal(run(d,prior,end).changed,false);
  assert.equal(run(d,prior,end,before).changed,true);
  assert.equal(run(d,prior,end,end).changed,false);
  const old=fixture();old.lessons[0].replacementStudentIds=['e2'];
  assert.equal(save(old,d,end).replacementUsages.length,2);
  d.lessons.push({...d.lessons[0],id:'duplicate'});
  assert.equal(run(d,prior,end,before).changed,false);
  console.log('PASS • Cancelada, feriado, conflito, revisão histórica e encaixe entre ciclos.');
}
{
  const h=require('./p47-harness.cjs'), data=h.fixture();
  const previous=data.lessons.find(l=>l.date==='2026-08-31'&&l.kind==='REGULAR');
  assert.ok(previous);
  const duplicate={...previous,id:'replacement-lesson-duplicate',status:'SCHEDULED',kind:'REPLACEMENT',attendance:{},
    replacementCategory:'ORANGE',replacementStudentIds:[h.id],replacementStartTime:'17:00',replacementEndTime:'18:00'};
  const saved=save(data,{...data,lessons:[...data.lessons,duplicate]},end);
  assert.equal(saved.lessons.at(-1).status,'SCHEDULED');
  assert.equal(balance(saved,h.id,'2026-12-15').replaced,balance(data,h.id,'2026-12-15').replaced);
  console.log('PASS • Reposição sobre a 5ª aula do próprio aluno não recebe segunda baixa.');
}
