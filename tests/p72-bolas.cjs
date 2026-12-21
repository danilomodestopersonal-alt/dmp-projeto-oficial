'use strict';

const A = require('node:assert/strict');
const H = require('./p47-harness.cjs');
const css = {__esModule:true, default:new Proxy({}, {get:(_, key) => String(key)})};
const {Levels68} = H.loader({'./Overview71.module.css':css})('components/kids/Views68.tsx');
const data = H.fixture();

function group(category, weekday, count) {
  return {...data.classes[0], id:'g' + weekday, category, weekday,
    students:Array.from({length:count}, (_, i) => ({
      id:category + '-' + i, name:'Teste ' + category + ' ' + i, active:true
    }))
  };
}
data.classes = [group('RED', 1, 17), group('ORANGE', 2, 26), group('YELLOW', 3, 1)];
// O mesmo aluno em duas turmas da mesma bola conta uma única vez.
data.classes.push({...group('RED', 4, 0), students:[{...data.classes[0].students[0]}]});
const expected = [
  ['WHITE', 'Branca', 0], ['PURPLE', 'Roxa', 0], ['RED', 'Vermelha', 17],
  ['ORANGE', 'Laranja', 26], ['GREEN', 'Verde', 0], ['YELLOW', 'Amarela', 1]
];
function check(levels) {
  const before = JSON.stringify(data), opened = [];
  const tree = Levels68({data, open:key => opened.push(key)});
  const all = el => Array.isArray(el) ? el.flatMap(all) : el?.props ? [el, ...all(el.props.children)] : [];
  const options = all(tree).filter(el => el.type === 'button');
  A.equal(options.length, levels.length);
  options.forEach((button, i) => {
    const [id, label, count] = levels[i], p = button.props;
    A.equal(p['data-level71'], id);
    A.equal(p['data-empty'], count === 0);
    A.equal(p['aria-label'], 'Bola ' + label + ', ' + count + (count === 1 ? ' aluno' : ' alunos'));
    A.equal(all(button).find(el => el.type === 'strong').props.children, count);
    p.onClick();
  });
  A.deepEqual(opened, levels.map(([id]) => id));
  A.equal(JSON.stringify(data), before);
}
check(expected);
data.classes[2].active = false;
check(expected.slice(0, 5));

const desktop = H.read('components/desktop/Kids71.module.css');
A.doesNotMatch(desktop, /\[data-levels71\][^{]*\{[^}]*all\s*:\s*revert-layer/i);
console.log('PASS P72 • Alunos por bola • contagens únicas, atalhos e exibição de cinco ou seis níveis.');
