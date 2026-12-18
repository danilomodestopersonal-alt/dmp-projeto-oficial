'use strict';
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const id=v=>typeof v==='string'&&v.trim().length>0&&v===v.trim();
function validRoster(value){
  if(!Array.isArray(value))return false;
  const students=new Set(),sessions=new Set();
  for(const s of value){
    if(!object(s)||!id(s.id)||students.has(s.id)||typeof s.name!=='string'||!s.name.trim()||
      !['ACTIVE','ARCHIVED'].includes(s.status)||!Array.isArray(s.sessions)||!Array.isArray(s.workouts)||!Array.isArray(s.assessments))return false;
    students.add(s.id);
    for(const [list,seen,valid] of [
      [s.sessions,sessions,item=>typeof item.date==='string'&&typeof item.workoutName==='string'&&Array.isArray(item.completedExercises)],
      [s.workouts,new Set(),item=>typeof item.name==='string'&&Array.isArray(item.exercises)],
      [s.assessments,new Set(),item=>typeof item.date==='string'&&object(item.measurements)&&Array.isArray(item.photos)]
    ]){
      for(const item of list){if(!object(item)||!id(item.id)||seen.has(item.id)||!valid(item))return false;seen.add(item.id);}
    }
  }
  return true;
}
module.exports={validRoster};
