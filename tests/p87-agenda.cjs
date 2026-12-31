'use strict';
const assert=require('node:assert/strict');
const {loader}=require('./p15-harness.cjs');

async function test(){
 const day='2027-01-04';
 const students=['Ana Rocha','Lia Pereira','Antônio Almeida','Luan Barros','Maria Silva'].map((name,i)=>({id:'s'+i,name,status:'ACTIVE',sessions:[]}));
 const roster={students,ids:['s0','s1','s2','s3']};
 const original=JSON.stringify(roster);
 const lecture=(start,end,summary='Aula · Maria Silva',date=day)=>({id:'slot',summary,start:date+'T'+start+':00-03:00',end:date+'T'+end+':00-03:00'});
 let events=[],lessons=[],series=[];
 const {checkSlot}=loader({},async (url,options)=>{
  assert.equal(options.method,undefined);
  if(url==='/api/appointments')return Response.json({data:{series}});
  if(url==='/api/kids')return Response.json({data:{lessons,classes:[]}});
  assert.match(url,/^\/api\/google\/calendar\?date=2027-01-04&days=\d+$/);
  return Response.json({events,range:{date:day,days:Number(url.split('=').pop())}});
 })('components/desktop/fit52.ts');
 const verify=(start='08:00',until='',group=roster)=>checkSlot(day,start,'09:00',until,!!until,group);
 events=[lecture('07:30','08:30'),lecture('08:30','09:30')];
 await verify();
 await assert.rejects(verify('07:30'),/Conflito/);
 await assert.rejects(verify('08:30'),/Conflito/);
 await assert.rejects(verify('08:15'),/horário/);
 await assert.rejects(verify('08:00','',{students,ids:['s4']}),/Conflito/);
 await assert.rejects(verify('08:00','',{students,ids:[]}),/Conflito/);
 events=[lecture('07:30','08:30','Aula · Ana Rocha','2027-01-11')];
 await assert.rejects(verify('08:00','2027-01-18'),/11\/01\/2027/);
 events=[lecture('08:30','09:30','Consulta')];
 await assert.rejects(verify(),/Consulta/);
 events=[{...events[0],cancelled:true}];
 await verify();
 lessons=[{id:'kids1',date:day,status:'PROGRAMMED',replacementStartTime:'07:30',replacementEndTime:'08:30'}];
 await assert.rejects(verify(),/Aula Kids/);
 lessons=[];
 series=[{id:'block',cancelledDates:[],versions:[{effectiveFrom:day,startDate:day,startTime:'08:30',endTime:'09:30',weekdays:[1],title:'Reunião'}]}];
 await assert.rejects(verify(),/Reunião/);
 series=[];
 events=[{id:'holiday',start:day,end:'2027-01-05',summary:'Feriado',allDay:true}];
 await assert.rejects(verify('22:30'),/Feriado/);
 events=[];
 await verify('22:30');
 await assert.rejects(verify('23:00'),/horário/);
 assert.equal(JSON.stringify(roster),original);
 console.log('PASS P87 • Encaixe de quatro alunos, inícios a cada meia hora, duplicidade, recorrência, Kids, fixos e limites do dia.');
}
test().catch(error=>{console.error(error);process.exitCode=1;});
