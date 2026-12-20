'use strict';
const A=require('node:assert/strict'),H=require('./p47-harness.cjs'),load=H.loader();
const S=load('lib/kids/semesters.ts'),R=load('lib/kids/roster69.ts');
const d=H.fixture(),id=H.id;
for(const g of d.classes)for(const child of g.students)Object.assign(child,{monthlyAmount:250,motherPhone:'test-contact',fatherName:'test-guardian'});
d.classes.push({...d.classes[0],id:'tue',name:'Terça',weekday:2,students:[]});
const now=S.activeKidsSemester(d,'2026-12-20'),before=JSON.stringify(now);
const p=R.startRoster(now);
S.checkPlan68(now,{...p,ready:true});
A.equal(p.start,'2027-02-01');
A.ok(!p.ready);
A.deepEqual(p.classes.map(g=>g.students),now.classes.map(g=>g.students));
const old=p.classes[0].students[0];
const moved=R.enroll(p,old,'tue','monday');
A.deepEqual(moved.classes.map(g=>R.isMember(g,id)),[false,true,true]);
A.ok(moved.classes.every((g,i)=>g.students.find(s=>s.id===H.other)===p.classes[i].students.find(s=>s.id===H.other)));
A.deepEqual(R.enroll(p,old,'tue').classes.map(g=>R.isMember(g,id)),[true,true,true]);
A.throws(()=>R.enroll(p,old,'saturday','monday'));
A.throws(()=>R.enroll(moved,old,'monday','missing'));
A.throws(()=>R.enroll({...p,classes:p.classes.map(g=>g.id==='tue'?{...g,weekday:6}:g)},old,'tue','monday'));
const draft=R.tuition(moved,id,365.50);
A.throws(()=>R.tuition(draft,id,-1));
const restored=R.startRoster({...now,plan68:draft});
A.deepEqual(restored,draft);
A.notEqual(restored.classes,draft.classes);
A.equal(JSON.stringify(now),before);
const payload=S.protectKidsSemester(now,{...now,plan68:{...draft,ready:true}},'2026-12-20');
A.deepEqual(payload.classes,now.classes);
A.deepEqual(payload.lessons,now.lessons);
const january=S.activeKidsSemester(payload,'2027-01-31');
A.equal(january.semesterStart,now.semesterStart);
const feb=S.activeKidsSemester(january,'2027-02-01');
A.deepEqual(feb.classes.map(g=>R.isMember(g,id)),[false,true,true]);
for(const g of feb.classes.filter(g=>R.isMember(g,id))){
 const s=g.students.find(x=>x.id===id);
 A.equal(s.monthlyAmount,365.50);A.equal(s.motherPhone,'test-contact');A.equal(s.fatherName,'test-guardian');
}
A.equal(feb.archivedSemesters[0].lessons.length,now.lessons.length);
A.equal(feb.replacementUsages.length,0);
A.equal(feb.replacements.length,0);
A.ok(feb.lessons.some(x=>x.date==='2027-02-02'&&x.classId==='tue'));
A.deepEqual(S.activeKidsSemester(feb,'2027-02-01'),feb);
A.equal(JSON.stringify(now),before);
console.log('PASS P69 grade preenchida, troca de horário, dupla matrícula, conflitos, mensalidade, rascunho, contatos e virada em fevereiro');

// Exercise the actual view through a local set of hooks and a synthetic save.
let cursor=0,state=[],saved,back=0,tree;
const react=require('react');
const mock={...react,useState:init=>{
 const k=cursor++;
 if(!(k in state))state[k]=typeof init==='function'?init():init;
 return [state[k],next=>{state[k]=typeof next==='function'?next(state[k]):next}];
},useEffect:()=>{}};
const {PlanView68}=H.loader({react:mock})('components/kids/Term69.tsx');
const props={data:now,save:async v=>{saved=v;return true},back:()=>back++};
function render(){cursor=0;tree=PlanView68(props)}
function walk(x){
 if(Array.isArray(x))return x.flatMap(walk);
 if(!x?.props)return [];
 return [x,...walk(x.props.children)];
}
function text(x){return Array.isArray(x)?x.map(text).join(''):x?.props?text(x.props.children):typeof x==='string'||typeof x==='number'?String(x):''}
const find=(type,s)=>{const n=walk(tree).find(e=>e.type===type&&text(e).includes(s));A.ok(n,type+' '+s);return n};
function click(s){const n=find('button',s);A.ok(!n.props.disabled);const r=n.props.onClick();render();return r}
function input(type,value){const el=walk(tree).find(e=>e.props.type===type||e.props['aria-label']===type);A.ok(el,type);el.props.onChange({target:{value}});render()}
render();
A.ok(!text(tree).includes('Transferir'));
click('Segunda');click('Transferir');input('Turma de destino','tue');click('Confirmar troca');
A.match(text(tree),/Transferência/);
click('Desfazer');click('Segunda');
A.equal(walk(tree).filter(n=>n.type==='button'&&text(n)==='Transferir').length,2);
const prev=global.confirm;
global.confirm=()=>true;
(async()=>{
 try{
  click('Mensalidade');input('number','390.50');click('Aplicar valor');
  click('Retirar');click('Sábado');click('Retirar');click('Terça');
  click('Incluir aluno');input('Aluno para incluir',id);click('Incluir nesta turma');await click('Salvar rascunho');
  A.equal(back,1);A.ok(!saved.plan68.ready);
  A.equal(saved.plan68.classes[2].students.find(s=>s.id===id).monthlyAmount,390.5);
  A.equal(JSON.stringify(now),before);
  state=[];props.data=saved;render();click('Terça');click('Mensalidade');
  A.equal(walk(tree).find(e=>e.props.type==='number').props.value,'390.5');
  await click('Programar para');A.ok(saved.plan68.ready);
  A.equal(JSON.stringify(now),before);
  console.log('PASS P69 fluxo por turma, desfazer, retirar e reincluir, salvar, reabrir e programar');
 }finally{global.confirm=prev}
})().catch(e=>{console.error(e);process.exitCode=1});
