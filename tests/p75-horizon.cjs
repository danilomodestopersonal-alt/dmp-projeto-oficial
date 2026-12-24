'use strict';
const A=require('node:assert/strict'),crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
const {files}=require('./p75-approved-files.json');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file));
for (const [name,pair] of Object.entries(files)) {
 const raw=read(name),content=name.endsWith('.webp')?raw:require('./p76-verified.cjs')(name,raw.toString()).replace(/\r\n/g,'\n');
 A.equal(crypto.createHash('sha256').update(content).digest('hex'),pair.after,name);
}
A.equal(read('public/horizonte75.webp').toString('ascii',8,12),'WEBP');
const {sky75,reading75}=require('./p15-harness.cjs').loader()('components/home/Horizon75.tsx');
for(const [code,day,expected] of [[0,1,'sun'],[1,1,'clouds'],[2,1,'clouds'],[3,1,'overcast'],[45,1,'overcast'],[51,1,'rain'],[61,1,'rain'],[82,0,'rain'],[95,0,'storm'],[99,1,'storm'],[0,0,'night'],[2,0,'night']]) A.equal(sky75(code,!!day)[0],expected);
const now=Date.parse('2026-12-15T23:55:00Z');
const current={temperature_2m:30.6,weather_code:61,wind_speed_10m:10.98,is_day:0};
const hourly={time:[-55,5,65,125,185,245].map(m=>now/1000+m*60),precipitation_probability:[90,0,12,44,21,99]};
A.deepEqual(reading75({current,hourly},now),{temperature:31,description:'Chuva',scene:'rain',rain:44,wind:11});
A.equal(reading75({current:{...current,weather_code:0,is_day:1}},now).scene,'sun');
A.equal(reading75({current:{...current,weather_code:0,is_day:0}},now).scene,'night');
A.equal(reading75({current},now).rain,null);
A.equal(reading75({current:{...current,wind_speed_10m:null}},now).wind,null);
A.equal(reading75({current,hourly:{time:[now/1000],precipitation_probability:[0]}},now).rain,0);
A.throws(()=>reading75({current:{...current,temperature_2m:null}},now));
console.log('PASS P75 • fontes, seis cenas de clima, noite, virada do dia e dados indisponíveis');
