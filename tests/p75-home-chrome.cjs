'use strict';
const A=require('node:assert/strict'),run=require('./p63-home.cjs');
function setup(mode){
 const db=window.__data;
 db['/api/performance'].data.activities=[{id:'gym75',type:'STRENGTH',date:'2026-12-15',source:'MANUAL',title:'Treino de força',durationMinutes:40,createdAt:'2026-12-15T13:00:00Z'}];
 db['/v1/forecast']={current:{temperature_2m:31,wind_speed_10m:11,weather_code:61,is_day:1},hourly:{time:[Date.parse('2026-12-15T09:00:00Z')/1000],precipitation_probability:[44]}};
 Object.defineProperty(navigator,'geolocation',{configurable:true,value:{
  getCurrentPosition:(success,fail)=>mode==='kids1'?fail({code:1}):success({coords:{latitude:0,longitude:0}})
 }});
}
async function check({resize,start,visible,wait,click,inspect,runJS,shot,delay}){
 await resize(1536,864);await start('kids3');await visible('.horizon75 [data-sky=rain]');
 await visible('[data-home-metric=workouts] .strength75 svg');await visible('.tile73 .duration75');
 const problems=[];
 for(const width of [1000,1024,1050,1100,1152,1200,1280,1366,1536,1920]){
  await resize(width,840);await delay(320);
  const state=await inspect(async()=>{
   await document.fonts.ready;
   const $=s=>document.querySelector(s),rect=s=>$(s).getBoundingClientRect(),css=s=>getComputedStyle($(s));
   const errors=[...window.errors],check=(condition,message)=>{if(!condition)errors.push(message)};
   const day=rect('.date58'),weather=rect('.horizon75'),name=rect('.date58 strong'),stamp=rect('.date58 b');
   const glyph=$('.strength75 svg'),climate=$('.horizon75');
   check(glyph.querySelector('circle')?.getAttribute('fill')==='#104735'&&!!$('.tile73 .duration75 svg')&&$('.tile73').innerText.includes('40 min'),'musculação');
   check(climate.innerText.includes('31°C')&&climate.innerText.includes('Chuva')&&climate.innerText.includes('44%')&&climate.innerText.includes('11 km/h'),'previsão');
   check(css('.header-weather-meta span').color==='rgb(225, 246, 232)','contraste da chuva e do vento');
   check(css('.horizon75 [data-sky]').backgroundImage.includes('/horizonte75.webp'),'cena');
   check(stamp.width>0&&$('.date58 b').textContent==='HOJE'&&rect('.weekday-suffix74').width>0&&css('.weekday-suffix74').fontSize===css('.date58 strong').fontSize,'dia completo');
   check(day.right<=weather.left+1&&name.right<weather.left+1&&Math.abs(day.height-weather.height)<1,'alinhamento do dia');
   check(rect('.whatsapp-shortcut').right<=rect('.dashboard-topbar').right+1,'último atalho');
   for(const s of ['.horizon75','.date58','.today-heading','.tile73']){
     const el=$(s);check(el.scrollWidth<=el.clientWidth+2&&el.scrollHeight<=el.clientHeight+2,s+' cortado');
   }
   return {errors,details:['.today-heading','.date58','.horizon75','.header-clock','.spotify-shortcut','.whatsapp-shortcut'].map(s=>[s,Math.round(rect(s).x),Math.round(rect(s).width)])};
  });
  if(width===1536||width===1000||state.errors.length)await shot('P75-'+width);
  if(state.errors.length)problems.push({width,...state});
  console.log(width,JSON.stringify(state));
 }
 A.deepEqual(problems,[]);
 await inspect(async()=>{const img=new Image();img.src='/horizonte75.webp';await img.decode()});
 await click('.horizon75');await wait('!document.querySelector(".horizon75")');
 await start('kids1');await visible('.horizon75 small');
 await wait('document.querySelector(".horizon75").innerText.includes("Permita")');
 A.deepEqual(await runJS('window.errors'),[]);
 console.log('PASS P75 • data, previsão, musculação e acesso ao clima');
}
run(check,setup).catch(e=>{console.error(e.stack||e);process.exitCode=1});
