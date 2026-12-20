'use strict';
const A=require("node:assert/strict"),H=require("./p47-harness.cjs"),R=require("react");
const {renderToStaticMarkup:render}=require('react-dom/server');
const css={__esModule:true,default:new Proxy({},{get:(_,key)=>String(key)})};
const load=H.loader({'./Overview71.module.css':css});
const {Overview71}=load("components/kids/Overview71.tsx");
const {Levels68}=load("components/kids/Views68.tsx");
const data=H.fixture();
const group=(i,category,n,active=true)=>({...data.classes[0],active,id:"g"+i,category,weekday:i+1,
  students:Array.from({length:n},(_,j)=>({id:'p'+i+j,name:'Teste '+j,active:true})),enrolled:n,classCapacity:6,vacancies:Math.max(0,6-n),rate:Math.round(n/6*100)});
data.classes=[group(0,'RED',7),group(1,'ORANGE',4),group(2,'YELLOW',1,false)];
data.classes[1].students[0]=data.classes[0].students[0];
const before=JSON.stringify(data);
function all(el){if(Array.isArray(el))return el.flatMap(all);return el?.props?[el,...all(el.props.children)]:[]}
const txt=el=>Array.isArray(el)?el.map(txt).join(''):el?.props?txt(el.props.children):String(el??'');
const calls=[];
const levels=Levels68({data,open:l=>calls.push(l)});
const choices=all(levels).filter(n=>n.props['data-level71']);
A.deepEqual(choices.map(n=>[n.props['data-level71'],txt(n)]),[
 ['WHITE','Branca0'],['PURPLE','Roxa0'],['RED','Vermelha7'],['ORANGE','Laranja3'],['GREEN','Verde0']]);
choices[2].props.onClick();
const props={active:10,inactive:1,done:8,cancelled:2,scheduled:10,day:'2026-12-20',days:['Dom','Seg','Ter'],
 classes:data.classes.filter(g=>g.active),levels,replacements:null,
 query:'Teste',results:[{id:'aa',name:'Teste',classIds:['g1']}],search:()=>{},
 lessons:[{id:'abc',status:'COMPLETED',kind:'REPLACEMENT',replacementCategory:'RED',attendance:{b:'ABSENT'}}],
 roster:()=>['a','b','a'],time:()=> '08:00',group:()=>undefined,label:{RED:'Vermelha',ORANGE:'Laranja'},
 profile:id=>calls.push(id),openLesson:id=>calls.push(id),agenda:s=>calls.push(s),
 groups:free=>calls.push(free),students:()=>calls.push('kids'),openClass:id=>calls.push(id)};
const tree=Overview71(props);
const buttons=all(tree).filter(n=>n.type==='button');
function click(part){const b=buttons.find(n=>txt(n).includes(part));A.ok(b,part);b.props.onClick()}
for(const s of ['Abrir agenda','Teste','Alunos ativos','Turmas ativas','2Vagas livres','8 realizadas','2 canceladas','1 presença · 1 falta','1 acima do limite','2 vagas'])click(s);
A.deepEqual(calls,['RED','ALL','aa','kids',false,true,'COMPLETED','CANCELLED','abc','g0','g1']);
const html=render(tree);
A.match(html,/92% de ocupação/);
A.doesNotMatch(html,/NaN|undefined/);
A.equal(JSON.stringify(data),before);
data.classes[2].active=true;
A.match(render(R.createElement(Levels68,{data,open:A.fail})),/Bola Amarela, 1 aluno/);
console.log("PASS P71 Visão geral • alunos únicos, vagas por turma, aulas, busca e atalhos");
