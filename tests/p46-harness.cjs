'use strict';
const H=require('./p15-harness.cjs'),ts=require('typescript'),cp=require('node:child_process'),React=require('react');
const BASE='5fd25ff5c14b513460333ff9f095b96764e4aa4d';
const old=f=>cp.execFileSync('git',['show',BASE+':'+f],{cwd:H.root,encoding:'utf8',maxBuffer:32e6});
function functions(s){const ast=ts.createSourceFile('x.tsx',s,99,true,4),out={};function visit(n){if(ts.isFunctionDeclaration(n)&&n.name)out[n.name.text]=n.getText(ast);ts.forEachChild(n,visit)}visit(ast);return out;}
const styles=prefix=>new Proxy({},{get:(_,k)=>prefix+String(k)});
const notebook=styles('nb_'),navigation=styles('nav_'),logoPresentation=styles('logo_');
const load=H.loader({'./PageNavigation.module.css':{__esModule:true,default:navigation}});
const Nav=load('components/navigation/PageNavigation.tsx');
function compile(text,deps={},name){const m={exports:{}};new Function('require','module','exports',...Object.keys(deps),H.compile(text+'\nexports.test='+name))(require,m,m.exports,...Object.values(deps));return m.exports.test;}
const EvolutionReport=compile(functions(H.read('components/evolution/EvolutionReport.tsx')).EvolutionReport,{useState:React.useState},'EvolutionReport');
function components(before=false){const source=before?old('components/DmpApp.tsx'):H.read('components/DmpApp.tsx'),f=functions(source);const names=['StudentProfileIdentity','calculateAge','monthsSince','formatMonths','whatsappLink','inferredWeeklyFrequency','studentFrequencyDisplay','studentScheduleDisplay','looksLikeTrainingSchedule','tabLabel','Header'];
 const deps={AnnualReview:load('components/retrospective/AnnualReview.tsx').default,pauseLabel:load('lib/students/lifecycle.ts').pauseLabel,notebook,logoPresentation,EvolutionReport,PageHeader:Nav.default,studentStartDateDisplay:load('lib/students/start-date-display.ts').studentStartDateDisplay};
 const text=names.map(n=>{if(!f[n])throw Error('Missing '+n);return f[n]}).join('\n');
 return compile(text,deps,'{StudentProfileIdentity,Header,tabLabel}');}
const fixture=()=>({id:'synthetic-p46',name:'Aluno Sintético Sobrenome',status:'ACTIVE',birthDate:'1978-05-12',startDate:'2025-05-01',phone:'11999990000',weeklyFrequency:'2x por semana',trainingSchedule:'Segundas e quartas, 07h',sessions:[],workouts:[],assessments:[]});
module.exports={...H,BASE,old,functions,styles,notebook,Nav,compile,components,EvolutionReport,fixture};
