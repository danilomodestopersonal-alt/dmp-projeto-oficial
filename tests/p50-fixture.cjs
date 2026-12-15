// Browser-only fixture for a private local copy of the production build.
module.exports=function setup(mode='normal'){
 const clock=Date.parse('2026-12-15T08:35:00Z'),Original=Date;
 window.Date=class extends Original{constructor(...parts){super(...(parts.length?parts:[clock]))}static now(){return clock}};
 const today='2026-12-15',month='2026-12',stamp=new Date().toISOString();
 const names=['Ana Costa','Lucas Reis','Maria Melo','Caio Prado','Paulo Alves','Lia Castro','Adriana Mendes de Albuquerque e Silva Monteiro','Bruno Lins','Daniela Peixoto','Fernanda Rocha','Geraldo Maia','Helena Lopes','Igor Lima','Julia Martins','Karina Lima','Laura Silva','Marcelo Sousa','Olivia Ribeiro','Pedro Maia','Sara Melo','Tânia Pires'];
 const students=mode==='empty'?[]:names.map((name,i)=>({
  id:'demo'+i,name,phone:'11900000000',gender:i%2?'MALE':'FEMALE',birthDate:'19'+(65+i)+'-02-12',startDate:'2024-10-15',status:i>18?'ARCHIVED':'ACTIVE',financialActive:i<12,monthlyAmount:600,financeDueDay:10,goal:'Condicionamento físico',restrictions:i===6?'Atenção ao ombro direito e à mobilidade do quadril.':'',notes:i===0?'Rever a sequência do treino de força.':'',
  sessions:['2026-12-10','2026-12-08','2026-11-17','2026-09-14','2026-08-02'].map((date,j)=>({id:'s'+i+'-'+j,date,workoutName:j===1?'Ausência':'Treino A',source:j===1?'ABSENCE':'ATTENDANCE',completedExercises:[]})),
  assessments:i%4===3?[]:['2026-05-13',i%2?'2026-12-05':'2026-09-23'].map((date,j)=>({id:'a'+i+'-'+j,date,measurements:{},photos:[],notes:'',weight:80+j,bodyFatPercent:21-j,leanMass:63+j})),
  workouts:i%3===1?[]:[{id:'w'+i,name:'Treino A',slot:'A',validityMode:'PERIOD',validityWeeks:4,validityStartDate:'2026-09-02',protocol:'CONVENTIONAL',notes:'Nos intervalos, fazer abdominais.',active:true,createdAt:'2026-09-02',date:'2026-09-02',exercises:['Supino reto','Supino inclinado com halter','Desenvolvimento com halter','Tríceps na polia'].map((name,j)=>({id:'x'+j,name,sets:'3',reps:'10 a 12',load:'20',notes:''}))}]
 }));
 const events=Array.from({length:3},(_,i)=>({id:'ev'+i,start:today+'T0'+(5+i)+':30:00-03:00',end:today+'T0'+(6+i)+':30:00-03:00',summary:'Aula '+names.slice(i*2,i*2+2).join(' e ')}));
 events.push({id:'kids1',summary:'Tênis Kids Bola Laranja',start:today+'T16:00:00-03:00',end:today+'T17:00:00-03:00'},{id:'e1',summary:'Fisioterapia',start:today+'T10:00:00-03:00',end:today+'T11:00:00-03:00'},{id:'e2',summary:'Aula Ana Costa e Lucas Reis',start:'2026-12-16T05:30:00-03:00',end:'2026-12-16T06:30:00-03:00'});
 const kids={version:1,classes:mode==='empty'?[]:[{id:'k',name:'Bola Laranja',category:'ORANGE',weekday:2,startTime:'16:00',endTime:'17:00',teacher:'Danilo',active:true,updatedAt:stamp,students:['Sofia Ramos','Miguel Rocha','Gabriela Assis da Fonseca de Alvarenga','Theo Dias','Laura Marques'].map((name,i)=>({id:'kid-demo'+i,name,active:true,startDate:'2026-08-01'}))}],lessons:mode==='empty'?[]:[{id:'k1',date:today,classId:'k',status:'SCHEDULED',attendance:{},updatedAt:stamp}],replacementCredits:[],replacementUsages:[]};
 const activities=mode==='empty'?[]:Array.from({length:21},(_,i)=>({id:'perf'+i,source:'MANUAL',date:month+'-'+String(1+i%14).padStart(2,'0'),title:i<5?'Pedal':i<13?'Treino de força':i<18?'Velocity':'Bike indoor',type:i<5||i>=13?'CYCLING':'STRENGTH',cyclingKind:i<2?'MTB':i<5?'SPEED':i<13?null:'INDOOR',distanceKm:i<5?[28,29.9,40,30,30][i]:null,durationMinutes:i<5?65:i>=9&&i<13?50:45,createdAt:stamp,updatedAt:stamp}));
 const paid=(id,amount)=>[{id:'p'+id,date:'2026-12-10',amount}];
 const finance={version:1,currentCompetence:month,competences:{'2026-11':{status:'CLOSED'},[month]:{status:'OPEN'}},dsPercent:0.48,rankingByCompetence:{[month]:1200},eventsByCompetence:{[month]:800},dsOpeningBalances:{[month]:0},dsKids:[],dsReceipts:{[month]:paid('ds',900)},personalInvoices:students.slice(0,12).map((s,i)=>({id:'inv'+i,studentId:s.id,studentName:s.name,profileManaged:true,competence:month,dueDay:10,expectedAmount:600,payments:i<4?paid('in'+i,i===3?300:600):[]})),
 expenses:['Condomínio','Internet','Seguro do carro','Pintura da casa','Academia','Curso'].map((name,i)=>({id:'exp'+i,name,competence:month,kind:['RECURRING','RECURRING','INSTALLMENT','VARIABLE'][i%4],dueDay:i+1,expectedAmount:350+i*20,payments:i<3?paid('exp'+i,350+i*20):[],installmentCurrent:i===2?8:null,installmentTotal:i===2?10:null})),
 extraExpenses:[1,2].map(i=>({id:'extra'+i,date:'2026-12-12',amount:25.5,category:'Alimentação',description:'Café da manhã',competence:month})),categories:['Alimentação'],history:[]};
 const mp={ok:true,connected:true,configured:{settlement:true,release:true},balance:5800,lastSync:mode==='old'?'2026-11-12T12:00:00Z':stamp,pending:false,counts:{review:1,processed:1,automatic:1,technical:0,historical:0,autoReady:0},reports:{settlement:{status:'available'},release:{status:'available'}},learnedRules:[],financeConnected:true,financeContext:{competence:month,categories:['Alimentação'],personal:[],expenses:[]},movements:[0,1].map(i=>({id:'txn'+i,fingerprint:'demoMP'+i,date:stamp,dateKey:today,description:i?'Recebimento demonstrativo':'Cafeteria',detail:'Relatório de Liberações',kind:i?'IN':'OUT',amount:i?120:18.9,status:i?'REVIEW':'PROCESSED',processedAutomatic:!i,category:'Alimentação',reason:'Amostra de teste',confidence:1,suggestedTarget:i?'OTHER_RECEIPT':'EXTRA'}))};
 if(mode==="absence")students[0].sessions.unshift({id:"absence",date:today,source:"ABSENCE",absenceMode:"KEEP_OCCURRENCE",calendarEvent:events[0],workoutName:"Ausência",completedExercises:[]});
 if(mode==="tennis")activities.push(...[90,45].map((durationMinutes,i)=>({id:"tennis"+i,type:"TENNIS",source:"MANUAL",date:today,durationMinutes,title:i?"Partida":"Aula",createdAt:stamp})));
 if(mode==="negative")finance.expenses[0].expectedAmount=25000;
 if(mode==="unknown"){mp.movements=[];mp.lastSync=null;}
 if(mode==="empty")mp.movements=[];
 const payload={
  '/api/routine':{today,data:{schema:1,revision:1,files:[],drafts:[],versions:[],marks:[],days:[],operations:[]}},
  '/api/student-files':{data:['Avaliação física','Ficha de treino A','Relatório de evolução'].map((name,i)=>({name:name+'.pdf',id:'file'+i,studentId:'demo0',category:'REPORT',mimeType:'application/pdf',date:'2026-11-08',notes:'Documento fictício',size:14800}))},
  '/api/appointments':{data:{schema:1,revision:0,series:[],operations:[]}},'/api/workout-templates':{data:[]},'/api/settings/profile':{data:{}},'/api/google/absence':{data:[]},
  '/api/data':{data:students},'/api/kids':{data:kids},'/api/finance':{data:finance,updatedAt:stamp},'/api/finance/pin':{unlocked:true,until:clock+1e7},
  '/api/google/status':{connected:true,configured:true},'/api/google/calendar':{events:mode==='empty'?events.slice(-1):events},'/api/notes':{data:[{id:'1',title:'Conferir horários da semana',text:'Confirmar a programação de sexta',priority:2,dueDate:today}]},
  '/api/performance':{data:{activities,goals:[],assessments:[],gears:[]}},'/api/mercado-pago':mp,'/api/spotify/player':{connected:true,active:true,track:{name:'Música para treinar',artist:'Artista de teste'},progressMs:35000,durationMs:180000}
 };
 localStorage.clear();sessionStorage.clear();
 localStorage.setItem('dmp_oficial_v2_2026',JSON.stringify(students));localStorage.setItem('dmp_finance_v1',JSON.stringify(finance));
 window.attempts=[];window.__data=payload;window.errors=[];
 window.addEventListener('error',e=>window.errors.push(e.message));window.addEventListener('unhandledrejection',e=>window.errors.push(String(e.reason)));
 window.fetch=async(url,options={})=>{
  const key=new URL(url.url||url,location.href).pathname;
  window.attempts.push([key,options.method||'GET']);
  if(mode==='error'&&['/api/performance','/api/mercado-pago'].includes(key))return Response.json({ok:false,error:'Consulta indisponível'},{status:503});
  if(mode==='wait'&&['/api/performance','/api/mercado-pago'].includes(key))return new Promise(()=>{});
  return Response.json({ok:true,...(payload[key]||{data:null})});
 };
 window.confirm=()=>false;
};
