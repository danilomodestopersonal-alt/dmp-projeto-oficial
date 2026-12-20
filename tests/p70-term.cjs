'use strict';
const A=require('node:assert/strict'),H=require('./p47-harness.cjs');
const C=H.loader()('lib/kids/capacity70.ts');
const original=H.fixture();
function group(id,category,weekday,n,active=true){
  const students=Array.from({length:n},(_,i)=>({id:id+'-'+i,name:'Teste '+i,active:true}));
  return {...original.classes[0],id,name:'Turma modelo '+id,category,weekday,students,active};
}
const groups=[
  group('one','RED',1,5),group('two','RED',2,7),group('three','RED',3,6),
  group('four','ORANGE',4,4),group('five','PURPLE',5,0),
  group('six','YELLOW',6,3),group('off','GREEN',0,4,false)
];
groups[0].students.push({id:'paused',name:'Inativo',active:false});
groups[1].students[0]=groups[0].students[0];
groups[3].students[0]=groups[0].students[0];
const stats=C.capacity70(groups);
A.equal(stats.groups.length,5);
A.equal(stats.pupils,20);
A.equal(C.capacity70(groups,'RED').pupils,17);
A.equal(C.capacity70(groups,'ORANGE').pupils,4);
A.equal(stats.used,22);
A.equal(stats.capacity,28);
A.equal(stats.percent,79);
A.equal(stats.free,7);
A.equal(C.capacity70([]).percent,0);
A.equal(C.load70(group('white','WHITE',1,1)).percent,25);
A.equal(C.load70(group('green','GREEN',2,5)).percent,125);
A.deepEqual(C.levels70,['WHITE','PURPLE','RED','ORANGE','GREEN']);

// Synthetic draft deliberately differs from today's roster.
original.plan68={start:'2027-02-01',end:'2027-06-30',deadline:'2027-07-31',ready:false,classes:groups};
const before=JSON.stringify(original);
let cursor=0,tree;
const state=[];
const react={...require('react'),useEffect:()=>{},useState(init){
  const i=cursor++;
  if(!(i in state))state[i]=typeof init==='function'?init():init;
  return [state[i],next=>{state[i]=typeof next==='function'?next(state[i]):next}];
}};
const {PlanView68}=H.loader({react})('components/kids/Term69.tsx');
function render(){cursor=0;tree=PlanView68({data:original,back:()=>A.fail(),save:()=>A.fail()})}
function walk(x){
  if(Array.isArray(x))return x.flatMap(walk);
  return x?.props?[x,...walk(x.props.children)]:[];
}
const text=x=>Array.isArray(x)?x.map(text).join(''):x?.props?text(x.props.children):['number','string'].includes(typeof x)?String(x):'';
const query=(attr,node=tree)=>walk(node).filter(n=>n.props[attr]!==undefined);
const get=(key)=>query('data-filter70').find(n=>n.props['data-filter70']===key);
const click=n=>{A.ok(n?.props.onClick);n.props.onClick();render()};
const button=t=>walk(tree).find(n=>n.type==='button'&&text(n)===t);
const rows=()=>query('data-group70').map(x=>x.props['data-group70']);
const choose=(key,expected)=>{
  click(get(key));
  A.deepEqual(rows(),expected,key);
  if(key!=='clear')A.equal(get(key).props['aria-pressed'],true);
};
render();
A.equal(query('data-filter70').length,19);
A.deepEqual(rows(),groups.map(g=>g.id));
A.match(text(get('ALL-pupils')),/^20/);
A.match(text(get('ALL-occupancy')),/^79%/);
A.match(text(get('ALL-free')),/^7/);
A.equal(get('YELLOW-free'),undefined);
choose('ALL-occupancy',['two','three','one','four','five']);
A.deepEqual(query('data-meter70').map(n=>[n.props['data-meter70'],text(n)]),[
  ['over','7/6117%'],['full','6/6100%'],['open','5/683%'],['open','4/667%'],['open','0/40%']
]);
A.deepEqual(query('data-free70').map(text),['0 vagas','0 vagas','1 vaga','2 vagas','4 vagas']);
choose('ALL-free',['one','four','five']);
choose('ALL-pupils',[]);
A.equal(query('data-pupil71').length,20);
A.equal(new Set(query('data-pupil71').map(n=>n.props['data-pupil71'])).size,20);
choose('ALL-classes',['one','two','three','four','five']);
choose('RED-free',['one']);
choose('RED-pupils',[]);
A.equal(query('data-pupil71').length,17);
A.equal(new Set(query('data-pupil71').map(n=>n.props['data-pupil71'])).size,17);
choose('WHITE-free',[]);
A.match(text(tree),/Nenhuma turma ativa/);
choose('PURPLE-classes',['five']);
choose('clear',groups.map(g=>g.id));
A.doesNotMatch(text(tree),/Alterações não salvas/);

choose('RED-free',['one']);
click(query('data-group70')[0]);
click(button('Editar turma'));
const select=walk(tree).find(n=>n.type==='select'&&n.props.value==='RED');
select.props.onChange({target:{value:'PURPLE'}});render();
A.equal(rows().length,7);
A.equal(query('data-group70')[0].props['aria-expanded'],true);
A.match(text(get('ALL-free')),/^6/);
A.equal(query('data-meter70')[0].props['data-meter70'],'over');
const oldConfirm=global.confirm;
try{
  global.confirm=()=>true;
  click(button('Desativar'));
  A.ok(button('Ativar'));
  A.ok(text(get('ALL-classes')).startsWith('4'));
  click(button('Ativar'));
  A.ok(button('Desativar'));
  A.ok(text(get('ALL-classes')).startsWith('5'));
}finally{global.confirm=oldConfirm}
A.equal(JSON.stringify(original),before);
console.log('PASS P70 painel da próxima grade, alunos únicos, lotação por horário, sete filtros, edição e isolamento');
