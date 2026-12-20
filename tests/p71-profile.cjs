'use strict';
const A = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const H = require('./p47-harness.cjs');
const { displayPhone71, profileChanges71 } = H.loader()('lib/kids/profile71.ts');

const mobile = '1' + '1900000000';
const landline = '1' + '130000000';
A.equal(displayPhone71(mobile), '(11) 90000-0000');
A.equal(displayPhone71(landline), '(11) 3000-0000');
A.equal(displayPhone71('+55' + mobile), '+55 (11) 90000-0000');
A.equal(displayPhone71('55' + landline), '+55 (11) 3000-0000');
for (const raw of ['', '12345678', '123456789', '+1 000 000 0000', '12-345 ramal 9']) {
  A.equal(displayPhone71(raw), raw);
}

// Usa o editor real com dados sintéticos e estado local, sem abrir links ou gravar no servidor.
const code = fs.readFileSync(path.join(__dirname, '..', 'components/kids/KidsPage.tsx'), 'utf8');
const editor = code.slice(code.indexOf('function StudentEditor('), code.indexOf('function Reports('));
const whats = code.slice(code.indexOf('function whatsappNumber('), code.indexOf('function fetchKidsWithHistory('));
const js = ts.transpileModule(whats + editor + '\nexports.Editor=StudentEditor;', {
  compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX},
}).outputText;
const data = H.fixture();
const one = data.classes[0].students[0], two = data.classes[1].students[0];
Object.assign(one, {motherName:'Teste A', motherPhone:'+55' + mobile, fatherPhone:'', fatherName:'',
  primaryContact:'MOTHER', financialResponsible:'A', dueDay:7, monthlyAmount:110.5, billingMode:'INSTALLMENTS', installmentCount:2});
Object.assign(two, {fatherName:'Teste B', fatherPhone:landline, primaryContact:'FATHER', financialResponsible:'B', startDate:'2026-09-01'});
const original = structuredClone(data);
const state = [];
let cursor, saved, closed = 0;
const env = {
  useState(initial) {
    const slot = cursor++;
    if (!(slot in state)) state[slot] = initial;
    return [state[slot], patch => {state[slot] = typeof patch === 'function' ? patch(state[slot]) : patch}];
  },
  useEffect() {}, displayPhone71, profileChanges71,
  kidsStudentHistory:()=>({rows:[],metrics:{present:3,absent:2,pending:1,replaced:2,cancelled:3}}),
  kidsInRecess:()=>false, kidsSemesterDay:()=>H.today, matchesHistoryFilter:()=>true, formatDate:d=>d,
  styles:{}, editor71:{}, categoryLabel:{ORANGE:'Laranja'}, weekdayLabel:[],
  CategoryDot:()=>null, KidsStudentReplacementBalance:()=>null,
};
const test = {};
new Function('exports', 'require', ...Object.keys(env), js)(test, require, ...Object.values(env));
function render(phone = false) {
  cursor = 0;
  const all = [];
  function visit(n) {
    if (Array.isArray(n)) return n.forEach(visit);
    if (!n?.props) return;
    all.push(n);
    visit(n.props.children);
  }
  visit(test.Editor({...data, data, phone, studentId:H.id, onClose:()=>closed++, onSave:c=>saved=c}));
  return all;
}
const field = name => render().find(n=>n.props.name===name).props;
const click = attr => render().find(n=>attr in n.props).props.onClick();
const edit = (name, value) => field(name).onChange({target:{value}});
A.deepEqual(render().filter(n=>'data-contact71' in n.props).map(n=>n.props['data-contact71']), ['mother','father']);
A.equal(render().filter(n=>n.type==='details').length, 4);
A.equal(render().find(n=>'data-billing71' in n.props).props.open, true);
A.equal(render(true).find(n=>'data-billing71' in n.props).props.open, false);
A.equal(field('motherPhone').value, '+55 (11) 90000-0000');
field('motherPhone').onFocus();
A.equal(field('motherPhone').value, one.motherPhone);
field('motherPhone').onBlur();
A.ok(render().some(n=>n.props.href==='https://wa.me/55' + mobile));
A.ok(render().some(n=>n.props.href==='tel:+55' + mobile));
edit('studentName','Criança de teste');
click('data-save71');
for (const [i, group] of saved.entries()) {
  const member = group.students[0];
  for (const key of ['motherName','motherPhone','fatherName','fatherPhone','primaryContact','financialResponsible','startDate','active']) {
    A.equal(member[key], original.classes[i].students[0][key], key);
  }
  A.deepEqual(group.students[1], original.classes[i].students[1]);
  A.equal(member.name, 'Criança de teste');
}
edit('fatherPhone','123456789');
A.ok(render().some(n=>n.props.children==='Falta o DDD para usar o WhatsApp.'));
A.equal(render().filter(n=>n.props.href?.startsWith('https://wa.me/')).length, 1);
edit('fatherPhone', mobile);
edit('fatherName', 'Teste C');
click('data-save71');
for (const group of saved) {
  A.equal(group.students[0].fatherPhone, mobile);
  A.equal(group.students[0].fatherName, 'Teste C');
}
saved = null;
click('data-cancel71');
A.equal(closed, 1);
A.equal(saved, null);
A.deepEqual(data, original);
console.log('PASS P71-PROFILE | Editor, responsáveis, atalhos e preservação de contatos.');
