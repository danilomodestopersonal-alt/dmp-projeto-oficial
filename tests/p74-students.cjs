'use strict';
const assert=require('node:assert/strict');
const React=require('react'), {renderToStaticMarkup}=require('react-dom/server');
const H=require('./p15-harness.cjs');
const css={__esModule:true,default:new Proxy({}, {get:(_,key)=>String(key)})};
const load=H.loader({'./Directory74.module.css':css});
const {ageBand, directoryCounts, filterDirectory, initials,isDirectoryFilter}=load('components/students/directory74.ts');
const Toolbar=load('components/students/DirectoryToolbar74.tsx').default;

const day='2026-12-23';
for(const [date,band] of Object.entries({
 '1995-12-24':'under31', '1995-12-23':'thirties', '1985-12-24':'thirties',
 '1985-12-23':'forties','1976-12-23':'forties','1975-12-23':'fifties',
 '1966-12-23':'fifties','1965-12-23':'over60','2027-01-01':'unknown',
 '2026-02-30':'unknown','2024-02-29':'under31','':'unknown','sem data':'unknown'
})) assert.equal(ageBand(date,day),band);
assert.equal(initials(' Ana de Teste '),'AT');
assert.equal(initials('Diogo'),'D');
assert.equal(isDirectoryFilter('constructor'),false);

const rows=Array.from({length:37},(_,index)=>{
 const year=index===0?1999:index<4?1990:index<17?1980:index<21?1970:index<25?1960:0;
 const student={name:index?'Pessoa '+index:'Ágata Teste',status:index<27?'ACTIVE':'ARCHIVED',
  gender:index<16?'MALE':'FEMALE',phone:index?'':'(11) 99999-0000',goal:index?'':'Corrida',
  notes:index?'':'Observação',restrictions:index?'':'Restrição'};
 return {student,band:ageBand(year?year+'-01-02':'',day),entries:index===1?[]:[{}],
   latestAssessment:index===3?undefined:{date:day},needsRenewal:index===2,assessmentExpired:index===4};
});
const counts=directoryCounts(rows);
assert.deepEqual(counts,{ACTIVE:27,ARCHIVED:10,MALE:16,FEMALE:11,
 ages:{under31:1,thirties:3,forties:13,fifties:4,over60:4,unknown:2}});
const list=(filter,query='',status='ACTIVE')=>filterDirectory(rows,status,query,filter);
for(const [filter,n] of Object.entries({...counts.ages,MALE:16,FEMALE:11})) assert.equal(list(filter).length,n);
assert.equal(list(null,'','ARCHIVED').length,10);
assert.equal(list(null).length,27);
for(const [key,i] of Object.entries({noWorkout:1,renew:2,noAssessment:3,expired:4})) assert.deepEqual(list(key),[rows[i]]);
for(const text of ['agata','11999990000','Corrida','observacao','restrição']) assert.deepEqual(list('MALE',text),[rows[0]]);
assert.deepEqual(list('FEMALE','Ágata'),[]);
assert.deepEqual(list(null,'Pessoa 36','ARCHIVED'),[rows[36]]);
const props={counts,filter:null,results:27,status:'ACTIVE',search:'',createLabel:'+ Novo aluno'};
const toolbar=extra=>renderToStaticMarkup(React.createElement(Toolbar,{...props,...extra}));
const html=toolbar();
assert.equal((html.match(/data-filter=/g)||[]).length,12);
assert.equal((html.match(/data-status=/g)||[]).length,2);
assert.match(html,/Novo aluno/);
assert.match(html,/Sem idade/);
assert.doesNotMatch(html,/🎂|👨|👩|📏/);
assert.match(toolbar({filter:'renew',results:1}),/1 aluno encontrado/);
assert.match(toolbar({filter:'renew',results:0}),/Nenhum aluno encontrado/);
assert.doesNotMatch(toolbar({status:'ARCHIVED'}),/Filtros rápidos/);
assert.match(toolbar({status:'ARCHIVED'}),/Alunos inativos/);
console.log('PASS P74-STUDENTS • indicadores, faixas etárias, busca, filtros rápidos e inativos.');
