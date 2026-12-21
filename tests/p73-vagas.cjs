'use strict';
const A = require('node:assert/strict');
const H = require('./p15-harness.cjs');
const React = require('react');
const {renderToStaticMarkup:render} = require('react-dom/server');
const style = {__esModule:true,default:new Proxy({}, {get:(_,key)=>String(key)})};
const load = H.loader({
  react:{...React,useRef:current=>({current}),useEffect:()=>{}},
  './Kids71.module.css':style,'./Overview71.module.css':style
});
const file = 'components/desktop/Kids52.tsx';
const {GroupTable71} = load(file,H.read(file)+'\nexport {GroupTable71};');
const {Overview71} = load('components/kids/Overview71.tsx');
const days = ['domingo','segunda','terça','quarta','quinta','sexta','sábado'];
const label = {RED:'Vermelha',ORANGE:'Laranja',YELLOW:'Amarela'};
const all = node => Array.isArray(node) ? node.flatMap(all) : node?.props ? [node,...all(node.props.children)] : [];

for(const n of [0,1,13,32]){
  const rows = Array.from({length:n},(_,i)=>{
    const enrolled = [5,6,7][i%3], hour = String(8+i%6).padStart(2,'0');
    return {id:'g'+i,name:'Grupo '+i,teacher:'Teste',category:Object.keys(label)[i%3],
      weekday:1+Math.floor(i/6),startTime:hour+':00',classCapacity:6,
      enrolled,vacancies:Math.max(0,6-enrolled),rate:Math.round(100*enrolled/6)};
  });
  const before = JSON.stringify(rows);
  const called = [],open = id=>called.push(id);
  const desktop = GroupTable71({rows,days,label,open,compact:true});
  const phone = Overview71({classes:rows,days,label,openClass:open,lessons:[],query:'',
    day:'2026-12-21',done:0,cancelled:0,scheduled:0,active:0,inactive:0});
  const list = all(phone).find(n=>n.props.className==='list');
  A.equal(desktop.props['data-table71'],'seats');
  for(const [element,isRow] of [[desktop,node=>node.type==='tr'&&node.props['data-group71']],
    [list,node=>node.type==='button']]){
    const targets=all(element).filter(isRow),html=render(element);
    A.equal(targets.length,n);
    if(!n)A.match(html,/Nenhuma turma/);
    if(n>=3)for(const label of ['1 vaga','Lotada','1 acima do limite'])A.ok(html.includes(label));
    A.doesNotMatch(html,/Próximas|Anteriores/);
    targets.forEach(t=>t.props.onClick());
    A.deepEqual(called.splice(0),rows.map(r=>r.id));
  }
  if(n>=3)for(const pct of ['83%','100%','117%'])A.ok(render(desktop).includes(pct));
  A.equal(JSON.stringify(rows),before);
}

const desktop=H.read('components/desktop/Kids71.module.css');
const mobile=H.read('components/kids/Overview71.module.css');
for(const rule of [desktop.match(/\.root \.seats \.table\s*\{([^}]+)\}/)?.[1],
                   mobile.match(/^\.list\s*\{([^}]+)\}/m)?.[1]]){
  A.match(rule,/max-height:\s*none/);
  A.match(rule,/overflow:\s*visible/);
  A.doesNotMatch(rule,/overflow(-y)?:\s*(scroll|auto|hidden|clip)/);
}
A.match(desktop,/\.root \.table\s*\{[^}]*overflow:\s*auto/,'Preservar a lista da aba Turmas');
console.log('PASS P73 • Vagas por turma • 0, 1, 13 e 32 turmas, vagas e atalhos no computador e celular.');
