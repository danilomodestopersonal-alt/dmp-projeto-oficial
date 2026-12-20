'use strict';
const A=require('node:assert/strict'),H=require('./p47-harness.cjs');
const data=H.fixture();
function child(id,name,active=true){return {id,name,active}}
const a=child('a','Ágata Pereira Melo'),b=child('b','Bento'),c=child('c','Bento');
const group=(id,weekday,category,students,active=true)=>({
  ...data.classes[0],id,weekday,active,category,students,name:'Turma '+id,startTime:'16:00',endTime:'17:00'
});
const extra=Array.from({length:7},(_,n)=>child('z'+n,'Zeta '+n));
data.plan68={start:'2027-02-01',end:'2027-06-30',deadline:'2027-07-31',ready:false,classes:[
  group('sat',6,'RED',[a,c,child('out','Fora',false)]),
  group('wed',3,'ORANGE',[a,child('o','Laranja')]),
  group('mon',1,'RED',[a,b]),group('thu',4,'RED',extra),
  group('fri',5,'YELLOW',[child('y','Amarela')]),
  group('inactive',2,'GREEN',[a,child('i','Inativo')],false)
]};
const original=JSON.stringify(data);
let cursor,tree;
const state=[];
const react={...require('react'),useEffect:()=>{},useState(init){
  const i=cursor++;
  if(!(i in state))state[i]=typeof init==='function'?init():init;
  return [state[i],value=>{state[i]=typeof value==='function'?value(state[i]):value}];
}};
const {PlanView68}=H.loader({react})('components/kids/Term69.tsx');
function render(){cursor=0;tree=PlanView68({data,back:()=>A.fail(),save:()=>A.fail()})}
function walk(x){
  if(Array.isArray(x))return x.flatMap(walk);
  return x?.props?[x,...walk(x.props.children)]:[];
}
const query=(attr,node=tree)=>walk(node).filter(n=>n.props[attr]!==undefined);
const ids=(attr,node)=>query(attr,node).map(n=>n.props[attr]);
const text=x=>Array.isArray(x)?x.map(text).join(''):x?.props?text(x.props.children):['number','string'].includes(typeof x)?String(x):'';
function click(attr,value=''){
  const node=query(attr).find(n=>n.props[attr]===value);
  A.ok(node,attr+'='+value);node.props.onClick();render();
}
function search(value){
  const box=walk(tree).find(n=>n.type==='input'&&n.props['aria-label']==='Buscar aluno');
  A.ok(box);box.props.onChange({target:{value}});render();
}
const filter=value=>click('data-filter70',value);
const rows=()=>ids('data-pupil71');
const slots=id=>ids('data-slot71',query('data-pupil71').find(n=>n.props['data-pupil71']===id));
render();
filter('ALL-pupils');
A.equal(query('data-pupils71').length,1);
A.deepEqual(rows(),['a','b','c','o',...extra.map(s=>s.id)]);
A.deepEqual(slots('a'),['mon','wed','sat']);
filter('RED-pupils');
A.deepEqual(rows(),['a','b','c',...extra.map(s=>s.id)]);
A.deepEqual(slots('a'),['mon','sat']);
A.equal(query('data-group70').length,0);
search('BENTO');A.deepEqual(rows(),['b','c']);
search('melO agata');A.deepEqual(rows(),['a']);
click('data-pupil71','a');
A.deepEqual(ids('data-group70'),['mon','wed','sat']);
click('data-group70','wed');
A.match(text(tree),/Transferir/);
click('data-back71');
A.deepEqual(rows(),['a']);
search('sem resultados');A.match(text(tree),/Nenhum aluno encontrado/);
search('');A.equal(rows().length,10);
filter('GREEN-pupils');A.match(text(tree),/Nenhum aluno matriculado/);
filter('ORANGE-pupils');A.deepEqual(rows(),['a','o']);
filter('clear');A.deepEqual(ids('data-group70'),['mon','wed','thu','fri','sat','inactive']);
A.doesNotMatch(text(tree),/Alterações não salvas/);
A.equal(JSON.stringify(data),original);
console.log('PASS P71 próxima grade, busca, homônimos, matrículas por nível, horários e retorno sem alterar o rascunho');
