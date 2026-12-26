'use strict';
const A=require('node:assert/strict'),{loader}=require('./p15-harness.cjs');
const {createElement:h}=require('react'),{renderToStaticMarkup:render}=require('react-dom/server');
const css={__esModule:true,default:new Proxy({},{get:(_,key)=>String(key)})};
const load=loader({'./Compare77.module.css':css,'./Assessments77.module.css':css,'./PerformanceSummaryInsights.module.css':css});
const {default:Summary,PerformanceStreak}=load('components/performance/PerformanceSummaryInsights.tsx');
const Assessment=load('components/performance/Assessments77.tsx').default;
const ops={onOpen:A.fail,onEdit:A.fail,onCreate:A.fail,onDelete:A.fail,onConfigureGoal:A.fail,onEditGoal:A.fail};
const build=(Fn,props)=>{
 const html=render(h(Fn,{...ops,...props}));
 A.doesNotMatch(html,/NaN|Infinity|undefined/);
 return html;
};
const activity=(id,date,durationMinutes=50,distanceKm=0)=>Object.freeze({id,title:id,date,durationMinutes,distanceKm,type:'CYCLING',source:'MANUAL'});
const today='2024-03-02';
const activities=Object.freeze([
 activity('anterior','2024-01-01',65,20),activity('fevereiro','2024-02-29',80,30),
 activity('a','2024-03-01',40),activity('b','2024-03-02',55),activity('c','2024-03-02',445),
 activity('futuro','2024-03-03',25),activity('invalido','2024-02-31',150)
]);
const months=build(Summary,{activities,today,selectedMonth:'2024-02',goals:[]});
A.match(months,/29\/02\/2024/);
A.match(months,/1h20/);
A.match(months,/1h05/);
A.match(months,/\+50%/);
A.match(months,/3 dias ativos/);
A.match(months,/4 treinos · 4 dias sem registro/);
A.match(months,/10h20/);
A.match(months,/29\/02\/2024 a 02\/03\/2024/);
A.doesNotMatch(months,/31\/02\/2024/);
A.equal((months.match(/<circle /g)||[]).length,7);
A.match(months,/width:100%/);
A.match(months,/2 registros de origem/);
A.match(months,/4 registros de origem/);
A.match(months,/3 meses × 3 anteriores/);
A.match(months,/6 meses × 6 anteriores/);
A.match(months,/12 meses × 12 anteriores/);
const blank=build(Summary,{activities:[],today,goals:[]});
A.match(blank,/Mês parcial/);
A.match(blank,/Sem base/);
A.match(blank,/0 dias ativos/);
A.match(blank,/Sem sequência atual/);
const yesterday=build(PerformanceStreak,{today,activities:[activity('s','2024-03-01')]});
A.match(yesterday,/>1 dia</);
A.match(yesterday,/01\/03\/2024/);
const assessments=Object.freeze([
 Object.freeze({date:'2026-02-05',id:'c',weightKg:82,bodyFatPercent:15,waistCm:0}),
 Object.freeze({date:'2026-01-01',id:'a',weightKg:83}),
 Object.freeze({date:'2026-01-22',id:'b',weightKg:82.5,bodyFatPercent:16.2})
]);
const full=build(Assessment,{assessments});
A.match(full,/−|\-0,5 kg/);
A.match(full,/\-1,2 p\.p\./);
A.match(full,/left:60%/);
A.match(full,/Cintura · 0 cm/);
A.match(full,/performance-assessment-a/);
A.match(full,/performance-assessment-b/);
A.match(full,/performance-assessment-c/);
A.match(full,/Desativado/);
A.match(full,/Sem base|—/);
A.doesNotMatch(full,/0 kg/);
const none=build(Assessment,{assessments:[]});
A.match(none,/Registrar avaliação/);A.match(none,/Sem valores registrados/);
const single=build(Assessment,{assessments:assessments.slice(0,1)});
A.match(single,/left:50%/);A.doesNotMatch(single,/polyline|desde /);
const same=build(Assessment,{assessments:[{date:'2025-10-10',id:'a',weightKg:61},{date:'2025-10-10',id:'b',weightKg:61}]});
A.match(same,/10\/10\/2025 · 2/);
A.match(same,/0 kg/);
console.log('PASS P77 • Comparativos, dias distintos, horas, meses encerrados, gráfico por datas, dados ausentes e avaliações.');
