// Invented users only. P50 stubs all access to the server.
module.exports=function screen52(mode){
 const d=window.__data,k=d['/api/kids'].data;
 if(!k.classes.length)return;
 const g=k.classes[0],l=k.lessons[0],time='2026-12-15T08:35:00Z';
 k.events=[{id:'e1',startDate:'2026-12-19',endDate:'2026-12-19',name:'Encerramento das aulas Kids',status:'PROGRAMMED',year:2026,type:'OTHER'},{id:'e2',startDate:'2026-11-04',endDate:'2026-11-04',name:'Torneio Kids',status:'COMPLETED',year:2026,type:'OTHER'}];
 for(let i=1;i<5;i++){
   const startTime=['','17:00','09:00','08:00','11:00'][i],id='k'+i,category=['','RED','ORANGE','GREEN','YELLOW'][i];
   const students=['Amanda Melo','Lucas Costa','Paulo Cruz','Giovana Lima','Leo Prado','Julia Alves','Marcelo Ramos'].slice(0,[0,6,7,4,3][i]).map((name,j)=>({id:id+'-'+j,name:name.split(" ")[0]+" "+['','Dias','Melo','Alves','Cruz'][i],active:true,startDate:'2026-08-01'}));
   k.classes.push({...g,id,category,name:'Bola '+['','Vermelha','Laranja','Verde','Amarela'][i],students,weekday:[0,1,6,3,4][i],startTime,endTime:String(+startTime.slice(0,2)+1).padStart(2,'0')+':00'});
   for(let j=0;j<3;j++)k.lessons.push({...l,id:id+'-a'+j,classId:id,date:'2026-12-'+String([0,7,5,9,10][i]+j*7).padStart(2,'0'),status:j===0?'CANCELLED':'SCHEDULED',replacementEligible:j===0});
 }
 k.lessons.push({...l,id:'yesterday',date:'2026-12-08',status:'COMPLETED',attendance:{'kid-demo0':'PRESENT','kid-demo1':'ABSENT'}},
 {...l,id:'holiday',date:'2026-12-22',status:'HOLIDAY'});
 const a=d['/api/data'].data;
 a[1].sessions[0].date="2026-12-02";a[2].sessions[0].date="2026-12-01";a[3].sessions=[];
 a[1].assessments[1].date="2026-10-30";
 d['/api/google/calendar'].events.push({id:'pilates',summary:'Pilates',start:'2026-12-16T11:00:00-03:00',end:'2026-12-16T12:00:00-03:00'});
};
