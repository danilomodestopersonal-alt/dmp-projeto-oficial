'use strict';
const H=require('./p15-harness.cjs');
const today='2026-12-08',now=new Date(today+'T12:00:00Z');
function fixture(){
 const ids=['kid-synthetic-brother-a','kid-synthetic-brother-b'];
 const group=(id,weekday)=>({id,name:'Turma sintética '+id,active:true,weekday,startTime:'17:00',endTime:'18:00',category:'ORANGE',teacher:'Professor Teste',updatedAt:'2026-08-01T12:00:00Z',students:ids.map((id,i)=>({id,name:'Synthetic Brother '+(i===0?'A':'B'),active:true,startDate:'2026-08-03'}))});
 const data={version:1,semesterStart:'2026-08-03',semesterEnd:'2026-12-19',updatedAt:now.toISOString(),classes:[group('monday',1),group('saturday',6)],lessons:[],replacements:[],replacementUsages:[]};
 const cancellations=['2026-08-08','2026-09-12','2026-09-14','2026-10-10','2026-11-28','2026-11-30','2026-12-05'];
 for(let t=Date.parse('2026-08-03T12:00:00Z');t<=Date.parse('2026-12-19T12:00:00Z');t+=86400000){const dt=new Date(t),date=dt.toISOString().slice(0,10),g=data.classes.find(g=>g.weekday===dt.getUTCDay());if(!g)continue;const cancelled=cancellations.includes(date);const l={id:g.id+':'+date,classId:g.id,date,kind:'REGULAR',status:cancelled?'CANCELLED':date<=today?'COMPLETED':'SCHEDULED',attendance:Object.fromEntries(ids.map(id=>[id,date==='2026-10-31'?'ABSENT':'PRESENT'])),objective:'OBJETIVO_PRESERVADO',plannedPlan:'',actualPlan:'',notes:'',replacementEligible:cancelled,replacementStatus:cancelled?'PENDING':'NONE',updatedAt:date+'T20:00:00Z'};data.lessons.push(l);if(cancelled)for(const id of ids)data.replacements.push({id:'credit:'+l.id+':'+(date==='2026-08-08'?id.replace('brother-','legacy-'):id),studentId:id,classId:g.id,sourceLessonId:l.id,sourceDate:date,reason:'Aula cancelada com direito à reposição',status:'PENDING'});}
 for(const date of ['2026-09-19','2026-10-03']){const l={id:'extra:'+date,classId:'replacement',date,kind:'REPLACEMENT',status:'COMPLETED',replacementName:'Aula sintética extra',replacementStudentIds:ids,replacementStartTime:'09:00',replacementEndTime:'10:00',attendance:Object.fromEntries(ids.map(id=>[id,'PRESENT'])),objective:'',plannedPlan:'',actualPlan:'',notes:'',replacementEligible:false,replacementStatus:'COMPLETED',updatedAt:date+'T20:00:00Z'};data.lessons.push(l);for(const id of ids)data.replacementUsages.push({id:'replacement-usage:'+l.id+':'+id,studentId:id,lessonId:l.id,date,attendance:'PRESENT',recordedAt:l.updatedAt});}
 return data;
}
module.exports={...H,fixture,today,now,id:'kid-synthetic-brother-a',other:'kid-synthetic-brother-b'};
