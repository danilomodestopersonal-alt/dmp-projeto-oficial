'use strict';
const assert=require('node:assert/strict'), H=require('./p15-harness.cjs');
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server'),ts=require('typescript');
const src=H.read('components/DmpApp.tsx');
const ast=ts.createSourceFile('dmp.tsx',src,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
const extract=name=>ast.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text===name).getText(ast);
const code=extract('HistoryPanel')+'\n'+extract('sessionSourceLabel')+'\nreturn HistoryPanel';
const {isRealizedSession}=H.loader()('lib/calendar/session-history.ts');
const day='2026-12-23';
const FixedDate=class extends Date{constructor(value){super(value===undefined?day+'T12:00:00Z':value)}};
const make=(id,source,date,focus='')=>({id,source,date,focus,workoutName:'Ficha '+id,notes:'Observação '+id,completedExercises:[]});
const strength={...make('A','FREE',day,'Força e mobilidade'),completedExercises:[{id:'ex',name:'Agachamento',sets:'3',reps:'12',load:'15 kg'}]};
const student={name:'Pessoa teste',assessments:[{id:'a1',date:'2026-12-10'}],sessions:[
 strength,make('B','ATTENDANCE','2026-12-21'),make('C','IMPORTED','2026-12-01'),make('D','PLANNED','2026-10-15'),
 make('E','ABSENCE','2026-12-19'),make('F','PLANNED','2026-12-28'),{...make('G','FREE',day),status:'CANCELLED'}
]};
function screen({query='',type='ALL',period='ALL',person=student}={}){
 const state=[null,query,type,period,null,false];
 const deps={exports:{},React,isRealizedSession,Date:FixedDate,today:()=>day,
  useState:()=>[state.shift(),()=>{}],normalizeName:v=>v.toLowerCase(),
  dateOffset:(value,days)=>new Date(Date.parse(value)+86400000*days).toISOString().slice(0,10),
  formatDate:s=>s.split('-').reverse().join('/'),assessmentSorted:s=>s.assessments,
  consultationStyles:{trigger:'trigger'},RecordsConsultation:()=>null,exportStudentSessionsCsv(){}};
 const Panel=new Function('require',...Object.keys(deps),H.compile(code))(require,...Object.values(deps));
 return renderToStaticMarkup(React.createElement(Panel,{student:person}));
}
const snapshot=structuredClone(student),html=screen();
for(const label of ['Histórico inteligente','Últimos 30 dias','Histórico de sessões','4 sessões','Exportar CSV','Força e mobilidade','Agachamento','Abrir treino','Usar hoje','Editar','Excluir registro']) assert(html.includes(label),label);
assert.equal((html.match(/<details /g)||[]).length,4);
assert.equal((html.match(/aria-label="(Buscar sessão|Tipo de sessão|Período das sessões)"/g)||[]).length,3);
for(const [label,n] of [['Registros',3],['Atendimentos',3],['Ausências',1],['Avaliações',1]]) assert(html.includes('<span>'+label+'</span><strong>'+n+'</strong>'));
assert.doesNotMatch(html,/Observação [EFG]/);
assert.match(screen({period:'30'}),/>3 sessões</);
assert.match(screen({type:'FREE',query:'Agachamento'}),/>1 sessão</);
assert.match(screen({type:'IMPORTED',period:'30'}),/Observação C/);
assert.match(screen({type:'ATTENDANCE',query:'Agachamento'}),/Nenhuma sessão encontrada/);
assert.match(screen({person:{sessions:[],assessments:[]}}),/Nenhum registro/);
assert.deepEqual(student,snapshot);
console.log('PASS P74-HISTORY • contagem, filtros, resumos, ações e preservação dos registros realizados.');
