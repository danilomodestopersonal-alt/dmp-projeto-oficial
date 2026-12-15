// Used only by an isolated local browser. P50 supplies the stub, fake clock and fetch.
module.exports=function scenarios(mode){
 const mock=window.__data,env=mock['/api/performance'].data;
 for(const lesson of mock['/api/kids'].data.lessons)Object.assign(lesson,{objective:'',plannedPlan:'',actualPlan:'',notes:'',replacementEligible:false,replacementStatus:'NONE'});
 Object.assign(mock['/api/kids'].data,{semesterStart:'2026-07-01',semesterEnd:'2026-12-31'});
 const stubFetch=window.fetch;window.playerActions=[];
 window.fetch=async(url,options={})=>{
  if(url==='/api/spotify/player'&&options.method==='POST'){
   const {action}=JSON.parse(options.body);window.playerActions.push(action);
   if(['play','pause'].includes(action))mock[url].isPlaying=action==='play';
  }
  return stubFetch(url,options);
 };
 mock['/api/spotify/player'].isPlaying=false;
 Object.defineProperty(navigator,'geolocation',{configurable:true,value:{
   getCurrentPosition(ok,err){
    if(mode==='pending')return;
    if(mode==='denied')return err({code:1});
    ok({coords:{latitude:0,longitude:0}});
   }
 }});
 mock['/v1/forecast']={current:{temperature_2m:28,wind_speed_10m:13,weather_code:2},hourly:{time:['2026-12-15T09:00'],precipitation_probability:[9]}};
 if(mode==='empty'){
  mock['/api/notes'].data=[];mock['/api/spotify/player']={connected:false};return;
 }
 if(mode==='long'){
  mock['/api/notes'].data[0].title='Organizar a programação dos próximos dois meses e retornar as mensagens '+ 'X'.repeat(60);
  mock['/api/spotify/player'].track.name='Nome longo '.repeat(14);
 }
 env.gears=[{id:'b90',name:'Speed demo',cyclingKind:'SPEED'}];
 const ride={source:'STRAVA',type:'CYCLING',date:'2026-12-15',cyclingKindSource:'GEAR',cyclingKind:'SPEED',stravaSportType:'Ride',distanceKm:50,durationMinutes:100,gearId:'b90',title:'Pedalada matinal',createdAt:new Date().toISOString()};
 env.activities=[
  {...ride,id:'road'},
  {...ride,id:'track',date:'2026-12-06',title:'Velocity',distanceKm:0,durationMinutes:43},
  {...ride,id:'mtb',date:'2026-12-14',cyclingKind:'MTB',cyclingKindSource:'SPORT',stravaSportType:'MountainBikeRide',distanceKm:20},
  {...ride,id:'old',date:'2026-11-20',title:'Bike indoor',durationMinutes:36},
  {type:'STRENGTH',id:'s',title:'Força',date:'2026-12-07',durationMinutes:60},
  {type:'TENNIS',id:'t',title:'Jogo',date:'2026-12-07',durationMinutes:75}
 ];
 if(mode==='long')env.activities.push({...ride,id:'long',title:'Percurso com intervalos fortes e recuperação em estrada plana '.repeat(3)});
 if(mode==='mixed')env.activities.push({...ride,id:'spin',title:'SPÍN',durationMinutes:32},{...ride,id:'question',title:'Ride',cyclingKind:'OTHER',gearId:null,cyclingKindSource:'UNKNOWN',date:'2026-12-10'});
};
