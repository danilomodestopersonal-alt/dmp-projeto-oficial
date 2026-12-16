'use strict';
const {loader,read}=require('./p15-harness.cjs'),A=require('node:assert/strict');
const load=loader(),{reviewDay}=load('lib/widget/review59.ts'),{widgetToday}=load('lib/widget/today.ts');
const date='2026-12-16',time=h=>date+'T'+h+':00-03:00';
const group=(id,summary,h='07:30',end='08:30')=>({id,summary:'Aula '+summary,start:time(h),end:time(end)});
const names=['Sofia Modelo','Nina Exemplo','Carlos Simulado','Camila Ficticia','Alana Teste','Caio Testado'];
const students=names.map((name,i)=>({id:'s'+i,name,status:'ACTIVE',sessions:[],assessments:[]}));
const sessions=(student,source)=>student.sessions.push({source,date,calendarEvent:{id:'g'},id:student.id+'1'});
sessions(students[0],'ATTENDANCE');sessions(students[1],'ABSENCE');
const google=[group('g',names.slice(0,3).join(' e ')),group('c',names[3],'08:30','09:30'),group('k','Kids Laranja'),group('p','Pilates'),group('f',names[4],'17:00','18:00')];
const before=JSON.stringify([google,students]);
function verify(){
 const {lists,ends}=reviewDay(students,google,date);
 const expected=widgetToday(students,google,null,new Date(time('08:50')));
 for(const field of ['programmed','remaining','absent','attended'])A.equal(lists[field].length,expected[field]);
 return [lists.remaining.map(s=>s.id),[...ends].filter(([,e])=>e<=Date.parse(time('08:50'))).map(([id])=>id)];
}
A.deepEqual(verify(),[['s2','s3','s4'],['s2']]);A.equal(JSON.stringify([google,students]),before);
A.equal(reviewDay([],[],date).ends.size,0);
A.equal(reviewDay(students,[{...google[0],cancelled:true}],date).ends.size,0);
A.equal(reviewDay(students,[google[0],google[0]],date).ends.size,0);
A.equal(reviewDay(students,[group('dup',names[2]),google[0]],date).ends.size,1);
sessions(students[2],'ATTENDANCE');A.deepEqual(verify(),[['s3','s4'],[]]);
A.match(read('app/app/widget/page.tsx'),/Para conferir/);
A.match(read('components/performance/PerformancePage.tsx'),/activity.id===openActivityId/);
console.log('PASS P59 quatro listas, zero, em curso, futuras, uma pendencia entre tres, canceladas, repetidas, compromissos, Kids, confirmacao, ID Performance');
