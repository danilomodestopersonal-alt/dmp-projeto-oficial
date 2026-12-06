'use strict';
const A=require('node:assert/strict'),React=require('react'),{renderToStaticMarkup:render}=require('react-dom/server'),H=require('./p46-harness.cjs'),{walk,text}=require('./p42-harness.cjs');
const {StudentProfileIdentity,Header}=H.components(),student=H.fixture(),snapshot=JSON.stringify(student);let calls=[];
const props={student,onEdit:()=>calls.push('edit'),onRegisterWorkout:()=>calls.push('workout'),onRegisterAttendance:()=>calls.push('attendance')};
const tree=StudentProfileIdentity(props),nodes=walk(tree);
for(const [label,key]of [['Registrar treino','workout'],['Registrar presença','attendance'],['Editar cadastro','edit']]){const b=nodes.find(n=>n.type==='button'&&text(n)===label);A.ok(b);b.props.onClick();A.equal(calls.at(-1),key);}
const wa=nodes.find(n=>n.type==='a');A.match(wa.props.href,/wa.me\/5511999990000/);A.equal(wa.props.target,'_blank');
const report=nodes.find(n=>n.type===H.EvolutionReport);A.deepEqual(report.props.students,[student]);A.equal(report.props.initialStudent,student.id);A.equal(report.key,student.id);
for(const start of ['2025-05-01','1998-01-01','2026-12-06','','2026-02-30']){const html=render(React.createElement(StudentProfileIdentity,{...props,student:{...student,startDate:start}}));A.match(html,/<h1>Aluno Sintético Sobrenome<\/h1>/);A.match(html,/Relatório de Evolução/);A.match(html,start&&start!=='2026-02-30'?/Desde: /:/Data de início não cadastrada/);A.doesNotMatch(html,/Invalid Date|NaN/);}
const header=Header({title:'Caderno do aluno',back:()=>calls.push('back')});A.equal(header.type,H.Nav.default);const h=H.Nav.default(header.props),back=walk(h).find(n=>n.type===H.Nav.BackButton);const b=H.Nav.BackButton(back.props);b.props.onClick();A.equal(calls.at(-1),'back');A.equal(b.props.type,'button');
A.ok(!walk(H.Nav.default({title:'Página'})).some(n=>n.type===H.Nav.BackButton));
const link=H.Nav.BackLink({href:'/app?home=1',children:'Voltar ao DMP',label:'Voltar para o DMP'});A.equal(link.props.href,'/app?home=1');A.equal(link.props['aria-label'],'Voltar para o DMP');A.equal(link.props.onClick,undefined);
A.equal(JSON.stringify(student),snapshot);console.log('PASS P46 actual components: all actions, report props/key, WhatsApp, missing date, no student mutation, Back callback/link/accessibility.');
