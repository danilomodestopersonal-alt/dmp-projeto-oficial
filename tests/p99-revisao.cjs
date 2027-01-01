'use strict';
const A=require('node:assert/strict');
const H=require('./p15-harness.cjs'), load=H.loader();
const {savedReview99,days99}=load('lib/notifications94/review99.ts');
const {defaults94,defaults95,defaults96,defaults97,defaults98,preferences94,studentKinds95,financeKinds96,securityKinds98}
  =load('lib/notifications94/policy.ts');
const on=(prefs,keys)=>Object.assign({...prefs},Object.fromEntries(keys.map(k=>[k,true])));
const all={
  ...defaults94, first:true,pending:true,before:15,after:60, pauseUntil:'2027-01-18',
  students:on({...defaults95,time:'11:45',mode:'separate'},studentKinds95),
  finance:on({...defaults96,time:'17:35',weekday:6},financeKinds96),
  extras:on({...defaults97,taskLead:0,lessonLead:10,appointmentLead:45},
    ['personal','kids','tomorrow','appointment','taskLate','taskTimed','taskToday']),
  security:on({...defaults98,overnight:true},securityKinds98)
};
const before=JSON.stringify(all);
const saved=savedReview99(preferences94(all),true);
A.equal(saved.count,28);
A.deepEqual(saved.groups.map(g=>[g.id,g.choices.length]),[
  ['agenda',6],['tasks',3],['students',4],['assessments',3],['finance',6],['security',6]]);
A.ok(saved.night);
A.equal(saved.days,'Todos os dias');
A.equal(days99([5,4,3,2,1]),'Segunda a sexta');
A.equal(days99([0,1,4]),'Seg, Qui, Dom');
const choices=saved.groups.flatMap(g=>g.choices);
const when=name=>choices.find(x=>x.title===name)?.when;
A.equal(new Set(choices.map(x=>x.title)).size,28);
A.equal(when('Aulas de Personal'),'10 min antes');
A.equal(when('Compromissos'),'45 min antes');
A.equal(when('Início do dia'),'15 min antes da primeira aula');
A.equal(when('Pendências de presença'),'60 min após a última aula');
A.equal(when('Tarefas com horário'),'Na hora');
A.match(when('Resumo semanal'),/Sáb .*17:35/);
A.match(when('Alunos sem avaliação'),/11:45 .*Por tipo/);
A.match(when('Troca de senha'),/noite/);
A.equal(savedReview99(all,false).count,0);
A.equal(savedReview99(all,false).night,false);
A.equal(savedReview99({...defaults94,security:{...defaults98,overnight:true}},true).night,false);
A.equal(savedReview99({...defaults94,first:true},true).count,1);
A.equal(savedReview99({...defaults94,students:defaults95,finance:defaults96,extras:defaults97,security:defaults98},true).count,0);
for(const [name,defaults,keys] of [['students',defaults95,studentKinds95],['finance',defaults96,financeKinds96],['security',defaults98,securityKinds98],
  ['extras',defaults97,['personal','kids','tomorrow','appointment','taskLate','taskTimed','taskToday']]]){
  for(const key of keys){
    const item=savedReview99({...defaults94,[name]:{...defaults,[key]:true}},true);
    A.equal(item.count,1,key); A.equal(item.groups.length,1,key);
  }
}
A.equal(JSON.stringify(all),before);
A.ok(!JSON.stringify(savedReview99({...all,privateNote:'UNRELATED_VALUE'},true)).includes('UNRELATED_VALUE'));
console.log('PASS P99 REVISÃO • 28 tipos, seis grupos, períodos, preferências P94–P98 e contagem por escolha salva.');
