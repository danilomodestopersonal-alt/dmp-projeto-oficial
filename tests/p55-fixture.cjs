// Synthetic students, contrasting mixed-status rows and the same week for both viewports.
module.exports=function scenario55(){
 const db=window.__data, students=db['/api/data'].data,events=db['/api/google/calendar'].events;
 const activities=db['/api/performance'].data.activities;
 activities.push({...activities.find(a=>a.id==='track'),id:'spin-today',date:'2026-12-15'});
 const names=['Janaina Macari','Alexandre Deboni','Sylvia Cardoso','Ricardo Vidoris','Ana Costa','Lia Castro','Adriana Cristina de Albuquerque Monteiro','Paula Reis'];
 names.forEach((name,i)=>students[i].name=name);
 const lesson=(id,d,h,ids)=>({id,start:'2026-12-'+d+'T'+h+':00-03:00',end:'2026-12-'+d+'T'+String(Number(h.slice(0,2))+1).padStart(2,'0')+h.slice(2)+':00-03:00',summary:'Aula '+ids.map(i=>students[i].name).join(' e '),matchedStudentIds:ids.map(i=>students[i].id)});
 const first=lesson('ev0',15,'05:30',[0,1]),second=lesson('ev1',15,'06:30',[2,3,4]);
 const other=events.filter(e=>['kids1','pilates','e1'].includes(e.id));
 events.splice(0,events.length,first,second,lesson('ev2',15,'07:30',[5]),...other,
    lesson('eve',14,'05:30',[3]),lesson('mid',16,'05:30',[0,2]),lesson('long',16,'06:30',[6,7,8,9]),
    {id:'all-day',start:'2026-12-16',end:'2026-12-17',summary:'Congresso',allDay:true},
    lesson('fri',18,'06:30',[11]),lesson('sun',20,'07:30',[14]),
    lesson('prev',"08",'08:30',[10]),lesson('later',22,'09:30',[9]));
 for(let i=8;i<=21;i++)events.push(lesson('hour'+i,16+i%4,String(i).padStart(2,'0')+':30',[i%6]));
 for(let i=0;i<4;i++)students[i].sessions.unshift({
   id:'status'+i,calendarEvent:{...(i<2?first:second)},date:'2026-12-15',
   source:i%2?'ATTENDANCE':'ABSENCE',workoutName:i%2?'Treino A':'Ausência',absenceMode:'KEEP_OCCURRENCE',completedExercises:[]
 });
};
