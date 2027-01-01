'use strict';
const assert = require('node:assert/strict');
const {loader} = require('./p15-harness.cjs');
const {students95,studentDataSQL95} = loader()('lib/notifications94/students95.ts');
const day = '2027-01-04';
const date = n => new Date(Date.parse(day+'T12:00:00Z')+86400000*n).toISOString().slice(0,10);
const defaults = {leadPlan:7, leadAssessment:7, absenceCount:2, assessmentDays:60};
const student = {id:'s1', name:'Pessoa Exemplo', status:'ACTIVE', birthDate:'1988-01-04', startDate:'2025-01-01',
  sessions:[], workouts:[], assessments:[]};
const results = (fields={}, options={}) => students95([{...student,...fields}],day,{...defaults,...options});
const kinds = (fields,options) => results(fields,options).map(a => a.kind).sort();
const has = (kind,fields,options) => kinds(fields,options).includes(kind);

assert.deepEqual(kinds(),['birthday','missingAssessment','missingPlan']);
for (const inactive of [{status:'ARCHIVED'},{status:undefined},{startDate:date(1)},
  {lifecycle:{periods:[{}]}},{lifecycle:{periods:[{resumedOn:date(1)}]}}]) assert.deepEqual(results(inactive),[]);
for (const birthDate of ['2028-01-04','',null,'not-a-date','2000-01-05']) assert.ok(!has('birthday',{birthDate}));
assert.ok(students95([{...student,birthDate:'2000-02-29'}],'2028-02-29',defaults).some(a=>a.kind==='birthday'));
assert.throws(()=>students95([student,student],day,defaults));
assert.throws(()=>students95([student],'2027-02-29',defaults));
assert.deepEqual(results({sessions:null,workouts:null,assessments:null}).map(a=>a.kind),['birthday']);

const period = left => ({id:'a',name:'Treino A',slot:'A',active:true,
  validityMode:'PERIOD',validityStartDate:date(left-20),validityWeeks:3});
const cycle = {id:'b',name:'Treino B',slot:'B',active:true,validityMode:'SESSIONS',
  validityStartDate:date(-20),validitySessionTarget:4};
const renew = (workouts,sessions=[],leadPlan=7) => has('renew',{workouts,sessions},{leadPlan});
assert.ok(renew([period(7)]) && !renew([period(8)]));
assert.ok(renew([period(0)]) && renew([period(-20)]) && !renew([period(2)],[],1));
assert.ok(!renew([{...period(0),validityStartDate:'2026-02-29'}]));
assert.ok(!renew([{...period(0),validityMode:'NONE'}]));
assert.ok(has('missingPlan',{workouts:[{...period(-1),active:false}]}));
assert.ok(!has('missingPlan',{workouts:[{...period(-1),active:false},cycle]}));
const planned = {source:'PLANNED',workoutId:'b',date:date(-2)};
const legacy = {source:'PLANNED',workoutName:'Treino B',date:date(-1)};
assert.ok(!renew([cycle],[planned,{...planned,date:date(2)},{...legacy,date:date(-24)},
  {...planned,source:'FREE'},{...legacy,workoutId:'other'}]));
assert.ok(renew([cycle],[planned,legacy]));
const plans = results({workouts:[cycle,period(1)],sessions:[planned,legacy]}).filter(a=>a.kind==='renew');
assert.equal(plans.length,1);
assert.match(plans[0].detail,/Ficha A .*05\/01\/2027.*Ficha B .*2 sessões/);

const absent = n => ({date:date(n),source:'ABSENCE',absenceMode:'KEEP_OCCURRENCE'});
const cancel = {...absent(-2),absenceMode:'ADVANCE_CANCELLATION'};
const attendance = {date:date(-1),source:'ATTENDANCE'};
const streak = [absent(-3),cancel,absent(-1),absent(-1),absent(1)];
const alert = (sessions,absenceCount=2) => has('absences',{sessions},{absenceCount});
assert.ok(alert(streak) && !alert(streak,3));
assert.ok(!alert([absent(-3),cancel,absent(1)]));
assert.ok(!alert([...streak,attendance]) && !alert([attendance,...streak]));
assert.ok(!alert([...streak,{date:day,source:'FREE'}]));
assert.ok(!alert([...streak,{date:date(-2),source:'PLANNED'}]));
assert.ok(!has('absences',{sessions:streak,lifecycle:{periods:[{resumedOn:date(-2)}]}}));
assert.ok(alert([...streak,absent(-8)],3));

const assessments = (...offsets) => ({assessments:offsets.map(n=>({date:date(n)}))});
assert.ok(has('dueAssessment',assessments(-53)) && !has('dueAssessment',assessments(-52)));
assert.ok(has('dueAssessment',assessments(-60)) && !has('lateAssessment',assessments(-60)));
assert.ok(!has('dueAssessment',assessments(-61)) && has('lateAssessment',assessments(-61)));
assert.ok(!has('lateAssessment',assessments(-99,-2,-150)));
assert.ok(has('dueAssessment',assessments(-87),{assessmentDays:90,leadAssessment:3}));
assert.ok(!has('dueAssessment',assessments(-86),{assessmentDays:90,leadAssessment:3}));
for (const incomplete of [assessments(1,-98),{assessments:[{date:'2026-04-31'}]}])
  assert.ok(!kinds(incomplete).some(v=>v.endsWith('Assessment')));

const data = [{...student,workouts:[cycle],assessments:[],sessions:streak},{...student,id:'s2',name:'Alice Exemplo'}];
const before = structuredClone(data);
const list = students95(data,day,defaults);
assert.deepEqual(data,before);
assert.equal(list[0].id,'s2');
assert.equal(list.length,new Set(list.map(a=>a.id+'-'+a.kind)).size);
for (const a of list) assert.deepEqual(Object.keys(a).sort(),['detail','id','kind','name']);
assert.match(studentDataSQL95,/^SELECT/);
assert.doesNotMatch(studentDataSQL95,/notes|weight|photos|exercises|measurements|phone|payment|monthlyAmount/i);
console.log('PASS P95 • Fichas, sessões, aniversários, faltas, avaliações e cadastros ativos.');
