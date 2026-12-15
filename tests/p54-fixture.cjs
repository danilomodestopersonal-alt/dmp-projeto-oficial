module.exports=function scenario54(mode) {
 const mock=window.__data,perf=mock['/api/performance'].data;
 const date="2026-12-15",road=perf.activities[0];
 perf.activities=[road,{id:"muscle",type:"STRENGTH",durationMinutes:45,title:"Força de membros superiores",source:"MANUAL"},
   {...road,id:"spin",title:"Velocity",durationMinutes:36},{...road,id:"trilha",title:"Trilha",cyclingKind:"MTB",distanceKm:21.5},
   {id:"pilates",title:"Solo",type:"PILATES"}].slice(0,Number(mode)).map((a,i)=>({...a,date,createdAt:"2026-12-15T0"+(7-i)+":10:00Z"}));
 const events=mock['/api/google/calendar'].events;
 const first=events.find(e=>e.id==="ev0");
 first.start=date+"T05:00:00-03:00";first.end=date+"T05:30:00-03:00";
 const a=mock["/api/data"].data;
 a[0].sessions.unshift({id:"abs54",calendarEvent:{...first},source:"ABSENCE",workoutName:"Ausência",date,absenceMode:"KEEP_OCCURRENCE",completedExercises:[]});
 if(String(mode)==="5")a[1].sessions.unshift({id:"att54",calendarEvent:{...first},source:"ATTENDANCE",workoutName:"Treino",date,completedExercises:[]});
 const k=mock['/api/kids'].data;
 k.replacements=[];
 for(let group=0;group<14;group++){
   const kids=Array.from({length:6},(_,i)=>{const idx=6*group+i;return {
     id:"child"+idx,name:["Clara","Ana","Lucas","Arthur","Cecília","João"][i]+" Silva "+String(idx+1).padStart(3,"0"),active:true,startDate:"2026-08-01"
   }});
   const g={...k.classes[0],id:"s"+group,name:"Turma "+group,students:kids};
   k.classes.push(g);
   for(const day of ["2026-11-24","2026-12-01","2026-12-08"].slice(0,1+group%3)){
     const l={...k.lessons[0],id:g.id+day,classId:g.id,status:"CANCELLED",date:day,kind:"REGULAR",replacementEligible:true,replacementStatus:"PENDING"};
     k.lessons.push(l);
     for(const c of kids)k.replacements.push({id:"cred"+l.id+"-"+c.id,studentId:c.id,sourceLessonId:l.id,sourceDate:day,classId:g.id,status:"PENDING",reason:"Aula cancelada com direito à reposição"});
   }
 }
 const open=window.open.bind(window);
 window.open=(...args)=>{
   const w=open(...args);
   window.target54=w;
   if(w){
     w.addEventListener('afterprint',e=>{if(e.isTrusted)e.stopImmediatePropagation()});
     w.print=()=>{w.printed54=true};
   }
   return w;
 };
};
