'use strict';
const A=require('node:assert/strict'), H=require('./p47-harness.cjs'), React=require('react');
const data=H.fixture();
const group=data.classes[0], other=data.classes[1];
const regular=(id,date,time,category,status='COMPLETED',changes={})=>({
 ...data.lessons[0], id,date,status,attendance:{},kind:'REGULAR',
 classSnapshot:{...group,category,startTime:time,endTime:(Number(time.slice(0,2))+1)+':00'},
 ...changes
});
const extra=(id,date,time,category)=>regular(id,date,time,category,'COMPLETED',{
 kind:'REPLACEMENT',classId:'avulsa',classSnapshot:undefined,replacementStartTime:time,
 replacementEndTime:'19:00',replacementStudentIds:[H.other],replacementCategory:category,
 replacementName:'Reposição avulsa'
});
const rain={cancelReason:'RAIN'};
const invited='guest';
other.students.push({id:invited,name:'Aluna Extra',active:true});
data.lessons=[
 regular('m1','2026-12-14','16:00','RED'),
 regular('m2','2026-12-14','17:00','ORANGE','COMPLETED',{replacementStudentIds:[invited]}),
 regular('t','2026-12-15','16:00','ORANGE','CANCELLED',rain),
 regular('w3','2026-12-16','17:00','ORANGE','CANCELLED',rain),
 regular('w1','2026-12-16','15:00','ORANGE','CANCELLED',rain),
 regular('w2','2026-12-16','16:00','RED','CANCELLED',rain),
 regular('th1','2026-12-17','15:00','YELLOW'),
 regular('th2','2026-12-17','16:00','ORANGE'),
 regular('th3','2026-12-17','17:00','ORANGE'),
 regular('f','2026-12-18','16:00','YELLOW'),
 regular('s1','2026-12-19','08:00','RED'),
 regular('s2','2026-12-19','09:00','ORANGE'),
 regular('s3','2026-12-19','10:00','RED'),
 extra('sun1','2026-12-20','08:00','RED'),extra('sun2','2026-12-20','09:00','ORANGE'),
 regular('white','2026-12-21','15:00','WHITE','SCHEDULED'),
 regular('purple','2026-12-21','16:00','PURPLE','SCHEDULED'),
 regular('green','2026-12-21','17:00','GREEN','HOLIDAY'),
 regular('miss','2026-12-22','16:00','RED','SCHEDULED'),
 {...extra('manual','2026-12-22','11:00','GREEN'),status:'SCHEDULED',replacementEndTime:'12:00'},
 ...['03','10','17','24','31'].map(day=>regular('fifth'+day,'2026-10-'+day,'15:00','RED'))
];
const before=JSON.stringify(data);
let i=0,state=[],tree,opened='',created=false,now=Date.parse('2026-12-20T16:00:00Z'),tick,cleanup;
const mock={...React,useMemo:f=>f(),useState:v=>{
 const key=i++;
 if(!(key in state))state[key]=typeof v==='function'?v():v;
 return [state[key],x=>{state[key]=x}];
},useEffect:f=>{if(!cleanup)cleanup=f()}};
const {Agenda68}=H.loader({react:mock,'@/lib/kids/semesters':{
 ...H.loader()('lib/kids/semesters.ts'),kidsSemesterDay:()=>'2026-12-20'
}})('components/kids/Views68.tsx');
function render(initial=''){i=0;tree=Agenda68({data,initial,open:v=>{opened=v},create:()=>{created=true}})}
function nodes(x=tree){
 if(Array.isArray(x))return x.flatMap(item=>item===undefined?[]:nodes(item));
 if(!x?.props)return [];
 const children=x.props.children;
 return [x,...(children===undefined?[]:nodes(children))];
}
const get=(x,k)=>x.props[k];
const text=x=>Array.isArray(x)?x.map(text).join(''):x?.props?text(x.props.children):typeof x==='string'||typeof x==='number'?String(x):'';
const match=(k,v)=>nodes().find(x=>get(x,k)===v);
const click=node=>{A.ok(node,'button');node.props.onClick();render()};
const button=s=>nodes().find(n=>n.type==='button'&&text(n)===s);
const change=(name,value)=>{const target=match('aria-label',name);A.ok(target,name);target.props.onChange({target:{value}});render()};
const days=()=>nodes().filter(n=>get(n,'data-day'));
const day=d=>match('data-day','2026-12-'+d);
const balls=d=>nodes(day(d)).filter(n=>get(n,'data-ball')).map(n=>[get(n,'data-ball'),get(n,'data-status')]);
const lines=()=>nodes().filter(n=>get(n,'data-lesson70')).map(n=>n.props['data-lesson70']);
const oldNow=Date.now;
try{
 Date.now=()=>now;
 global.window={setInterval:f=>{tick=f;return 1},clearInterval:()=>{tick=null}};
 global.document={addEventListener(){},removeEventListener(){}};
 render();
 A.equal(days().length,7);
 A.match(text(match('data-week70','')), /15 previstas11 realizadas4 canceladas/);
 A.doesNotMatch(text(tree),/chamadas? pendentes?/i);
 A.deepEqual(balls(16),[['ORANGE','CANCELLED'],['RED','CANCELLED'],['ORANGE','CANCELLED']]);
 A.deepEqual(balls(19),[['RED','COMPLETED'],['ORANGE','COMPLETED'],['RED','COMPLETED']]);
 A.deepEqual(balls(20),[['RED','COMPLETED'],['ORANGE','COMPLETED']]);
 A.deepEqual(lines(),['sun1','sun2']);
 click(day(16));A.deepEqual(lines(),['w1','w2','w3']);
 A.equal((text(tree).match(/Chuva/g)||[]).length,3);
 click(match('data-lesson70','w2'));A.equal(opened,'w2');
 click(day(14));change('Situação','Reposições');
 A.deepEqual(lines(),['m2']);
 change('Aluno, turma ou conteúdo','aluna extra');
 A.equal(balls(14).length,1);A.equal(balls(20).length,0);
 change('Turma',other.id);A.deepEqual(lines(),[]);
 click(button('Hoje'));A.deepEqual(lines(),['sun1','sun2']);
 click(match('aria-label','Próximo'));
 A.deepEqual(balls(21),[['WHITE','SCHEDULED'],['PURPLE','SCHEDULED'],['GREEN','HOLIDAY']]);
 now=Date.parse('2026-12-22T14:59:59Z');tick();render();
 A.deepEqual(balls(22),[['GREEN','SCHEDULED'],['RED','SCHEDULED']]);
 now+=1000;tick();render();
 A.deepEqual(balls(22),[['GREEN','SYNC'],['RED','SCHEDULED']]);
 click(day(22));A.match(text(match('data-lesson70','manual')), /Aguardando sincronização/);
 click(button('Mês'));A.equal(days().length,31);
 change('Data da agenda','2026-10-31');A.deepEqual(lines(),['fifth31']);
 A.match(text(match('data-lesson70','fifth31')),/5ª aula do mês/);
 click(button('Semestre'));A.equal(days().length,0);
 change('Situação','Cancelada');A.deepEqual(lines(),['w3','w2','w1','t']);
 click(button('＋ Reposição'));A.ok(created);
 state=[];render('Realizada');A.equal(days().length,0);A.equal(lines().length,16);
 A.equal(JSON.stringify(data),before);
 cleanup();A.equal(tick,null);
 console.log('PASS P70 Agenda, 15 horários, cores repetidas, cancelamentos, avulsas, 5ª aula, agenda e filtros, fuso e sincronização.');
}finally{Date.now=oldNow;delete global.window;delete global.document}
