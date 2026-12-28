'use strict';
const assert=require('node:assert/strict');
const React=require('react');
const {renderToStaticMarkup:html}=require('react-dom/server');
const css={__esModule:true,default:new Proxy({},{get:(_,key)=>String(key)})};
const load=require('./p15-harness.cjs').loader({'./Monthly71.module.css':css,'./PerformancePage.module.css':css});
const {dayWorkouts}=load('components/desktop/day54.ts');
const {workouts73,WorkoutTile73}=load('components/home/Workouts73.tsx');
const {panel,sample,simulate}=require('./p73-agenda.cjs');
const gym={id:'p80',type:'STRENGTH',date:'2026-12-28',title:'Treino A',source:'MANUAL',durationMinutes:40};
const exercises=n=>Array.from({length:n},(_,i)=>({id:'item'+i,name:'Movimento '+i,block:'A',sets:'5',reps:'10',load:''}));
function tile(...activities){
  const snapshot=JSON.stringify(activities);
  const workouts=workouts73(dayWorkouts(activities,[]),[]);
  const markup=html(React.createElement(WorkoutTile73,{workouts}));
  assert.equal(JSON.stringify(activities),snapshot);
  return {markup,workouts};
}
for(const n of [1,6,12]){
  const activity={...gym,strengthExercises:exercises(n)};
  const {workouts,markup}=tile(activity);
  const expected=n===1?'1 exercício':n+' exercícios';
  assert.equal(workouts[0].exerciseLabel,expected);
  assert.match(workouts[0].details,/40 min/);
  assert.match(markup,/strength75.*fill="#104735".*Musculação.*exercises80.*<svg.*<path/s);
  assert.ok(markup.includes('>'+expected+'<'));
  assert.doesNotMatch(markup,/40 min|M8 4\.2/);
  assert.ok(tile({...activity,durationMinutes:null}).markup.includes(expected));
}
const blank=[null,{},{name:" "},{name:"\x00\x7f"},{name:"\n"}];
assert.equal(tile({...gym,strengthExercises:[...blank,...exercises(1)]}).workouts[0].exerciseLabel,'1 exercício');
for(const row of [gym,{...gym,strengthExercises:[]},{...gym,strengthExercises:blank}]){
  assert.match(tile(row).markup,/40 min/);
  assert.doesNotMatch(tile(row).markup,/exercício/);
}
const ride={...gym,id:'bike',type:'CYCLING',cyclingKind:'SPEED',title:'Ciclovia',distanceKm:30.04};
assert.match(tile({...gym,strengthExercises:exercises(6)},ride).markup,/Speed.*30,04 km.*40 min/s);
assert.match(tile({...ride,title:'Velocity',cyclingKind:'INDOOR',distanceKm:0}).markup,/Spinning.*40 min/s);
assert.match(tile({...gym,type:'PILATES'}).markup,/Pilates.*40 min/s);

simulate(()=>{
  const props=sample([]);
  const calls=[];
  for(const k of ['onOpenAgenda','onStartStudent','onPresenceAt','onOpenStudent','onAbsence'])props[k]=(...args)=>calls.push([k,...args]);
  const buttons=[];
  const collect=node=>{
    if(Array.isArray(node))return node.forEach(collect);
    if(!node?.props)return;
    if(typeof node.type==='function'&&node.type.name==='HomeStudentActions')return collect(node.type(node.props));
    if(node.type==='button'&&node.props['data-home-presence'])buttons.push(node);
    collect(node.props.children);
  };
  collect(panel(props));
  assert.equal(buttons.length,props.students.length);
  for(const [i,button] of buttons.entries()){
    const student=props.students[i];
    const lesson=props.events.find(e=>e.matchedStudentIds.includes(student.id));
    button.props.onClick({stopPropagation:()=>calls.push(['stop'])});
    assert.deepEqual(calls.splice(0),[['stop'],['onPresenceAt',student.id,lesson]]);
  }
});
console.log('PASS P80 • Home • contagem de exercícios, duração nos detalhes, demais modalidades e 13 alunos em 7 horários.');
