'use strict';
const A=require('node:assert/strict'),H=require('./p15-harness.cjs');
const load=H.loader(),{annualReview}=load('lib/retrospective/annual.ts');
const pad=n=>String(n).padStart(2,'0');
const student=(counts=[],startDate='2025-01-01')=>({
 name:'Marina Almeida',id:'synthetic-annual',startDate,
 sessions:counts.flatMap((n,i)=>Array.from({length:n},(_,j)=>({
  id:'S'+i+'-'+j,date:'2026-'+pad(i+1)+'-'+pad(j+1),source:'ATTENDANCE',notes:'PRIVATE TEST',
  completedExercises:[],workoutName:'PRIVATE TRAINING'
 }))),assessments:[],phone:'PRIVATE TEL',financialActive:true
});
const example=()=>({...student([7,9,10,7,9,6,5,12,9,10,8,4]),assessments:[
 {id:'last',date:'2026-11-28',leanMass:48.5,weight:65.1,bodyFatPercent:23.5,notes:'PRIVATE TEST'},
 {id:'first',date:'2026-01-05',leanMass:46.2,weight:68.1,bodyFatPercent:25.8},
 {id:'middle',date:'2026-07-11',weight:66.8}
]});
const review=(s,until='2026-12-31')=>{const snapshot=JSON.stringify(s),d=annualReview(s,until);
 A.equal(JSON.stringify(s),snapshot);A.equal(d.months.length,12);
 A.equal(d.total,d.months.reduce((t,m)=>t+(m.count||0),0));
 A.doesNotMatch(JSON.stringify(d),/PRIVATE|pior|fracasso|ausência|falta|cancelamento|ranking/i);
 return d;
};
function run(){
 const s=example(),d=review(s);
 A.equal(d.total,96);A.equal(d.best.label,'Agosto');A.equal(d.best.count,12);
 A.equal(d.quiet.label,'Dezembro');A.equal(d.quiet.count,4);A.match(d.peakText,/todos os meses/);
 A.deepEqual(d.months.map(x=>x.count),[7,9,10,7,9,6,5,12,9,10,8,4]);
 A.equal(d.comparison.from,'05/01/2026');A.equal(d.comparison.to,'28/11/2026');A.equal(d.comparison.items.length,3);
 A.equal(d.comparison.items[0].before,'46,2 kg');A.equal(d.comparison.items[1].after,'23,5%');
 const cut=review(student([2,2,1,2,6,2,0,3],'2026-05-04'),'2026-08-02');
 A.deepEqual(cut.months.map(m=>m.count),[null,null,null,null,3,2,0,2,null,null,null,null]);
 A.equal(cut.total,7);A.equal(cut.quiet.index,6);A.equal(cut.quietTitle,'Julho');A.match(cut.quietText,/agosto/);
 const recent=review(student([0,0,0,0,0,0,0,0,0,0,1,1],'2026-11-01'));
 A.match(recent.peakText,/começo/);A.equal(recent.quiet,null);A.equal(recent.comparison,null);
 const steady=review(student(Array(12).fill(4)));A.equal(steady.total,48);A.equal(steady.quiet,null);
 A.equal(steady.quietTitle,'Ritmo constante');A.equal(steady.peakLabel,'Um dos seus destaques');
 A.match(review(student([1,0,0,1])).peakText,/diferentes meses/);
 const none=review(student());A.equal(none.best,null);A.equal(none.quiet,null);
 A.equal(none.total,0);A.ok(none.months.every(m=>m.count===0));A.equal(none.comparison,null);
 const missing=review(student([0,0,1],''));A.ok(!missing.hasStart);A.equal(missing.months[1].count,null);
 const unknown=review(student([],''));A.ok(unknown.months.every(m=>m.count===null));
 const incomplete=student([1]);incomplete.assessments=[{id:'1',date:'2026-03-02',weight:72}];
 A.equal(review(incomplete).comparison,null);
 incomplete.assessments.push({date:'2026-09-30',leanMass:40,weight:null});
 A.equal(review(incomplete).comparison,null);
 incomplete.assessments[1].weight=75;
 incomplete.assessments.push({date:'2025-12-30',weight:99},{date:'2026-12-20',weight:81});
 const partial=review(incomplete,'2026-12-12');A.equal(partial.comparison.items.length,1);A.equal(partial.comparison.items[0].after,'75,0 kg');
 A.equal(review({...incomplete,startDate:'2026-04-12'},'2026-12-12').comparison,null);
 incomplete.assessments.push({date:'2026-09-30',weight:74});A.equal(review(incomplete,'2026-12-12').comparison,null);
 const cases=student(),day={source:'ATTENDANCE',date:'2026-06-02'};
 cases.sessions=[
  {source:'ABSENCE'},{status:'CANCELLED'},{status:'canceled'},{status:'PENDING'},{status:'SCHEDULED'},
  {calendarEvent:{cancelled:true}},{calendarEvent:{status:'cancelled'}},{date:'2026-02-31'},
  {date:'2025-12-31'},{date:'2027-01-01'},{date:'2026-12-13'},
  {source:'PLANNED'},{source:'FREE',startedAt:'08:00'},{source:'FUTURE_TYPE'},
  {source:'ATTENDANCE'},{source:'IMPORTED'},{source:'PLANNED',finishedAt:'08:00'},
  {source:'FREE',finishedAt:'12:00'},{source:undefined,completedExercises:[{name:'squat'}]}
 ].map((s,i)=>({...day,id:'test'+i,...s}));
 A.equal(review(cases,'2026-12-12').total,5);
 const same={...day,id:'one',calendarEvent:{id:'e1'}};
 const paired={...same,id:'two',source:'FREE',finishedAt:'10:00'};
 const grouped=[same,same,paired,{...same,id:'three',date:'2026-06-09'},{...day,id:'four'}];
 A.equal(review({...cases,sessions:grouped}).total,3);
 A.equal(review({...cases,sessions:[same,{...paired,source:'ABSENCE'}]}).conflicts,1);
 A.equal(review({...cases,sessions:[same,{...same,date:'2026-08-03'}]}).conflicts,1);
 const {civilToday}=load('lib/evolution/model.ts');
 A.equal(civilToday(new Date('2027-01-01T02:45:00Z')),'2026-12-31');
 A.equal(review(s,'2027-01-01').until,'31/12/2026');
 console.log('PASS P48: synthetic profiles, totals and calendar, ties, enrollment, real-session rules, event identity, privacy, dates, comparable endpoints, no mutations.');
}
if(require.main===module)run();
module.exports={example,student,review,load};
