'use strict';
const assert = require('node:assert/strict');
const {loader} = require('./p15-harness.cjs');
const load = loader();
const {schedule76, weekdays76} = load('components/students/schedule76.ts');
const React = require('react');
const {renderToStaticMarkup} = require('react-dom/server');
const Header = load('components/students/NotebookHeader76.tsx').default;

assert.deepEqual(weekdays76, ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']);
const regular = 'Segundas e Quartas 7h30';
const parsed = {raw: regular, time:'07:30', frequency:'2x por semana', days:['Seg','Qua'], details:''};
assert.deepEqual(schedule76(regular, '2x semana'), parsed);
assert.deepEqual(schedule76('', regular), parsed);
assert.deepEqual(schedule76('Segunda-feira e quarta-feira às 07:30', '2 vezes na semana'),
  {...parsed, raw:'Segunda-feira e quarta-feira às 07:30'});
assert.deepEqual(schedule76('Terças, Quintas e Sábados 06h').days, ['Ter','Qui','Sáb']);
assert.equal(schedule76('Terças, Quintas e Sábados 06h').time, '06:00');
assert.deepEqual(schedule76('Seg a sex às 18h').days, weekdays76.slice(0, 5));
assert.deepEqual(schedule76('Sáb e Dom 9:05').days, ['Sáb','Dom']);
assert.deepEqual(schedule76('Sextas 17h', 'Quinzenal').frequency, 'Quinzenal');
assert.equal(schedule76(undefined,'3x semana').frequency,'3x por semana');
assert.equal(schedule76('Seg e Qua 9h','3x semana').frequency, '3x por semana');
assert.deepEqual(schedule76(), {raw:'', days:[], time:'', details:'', frequency:''});
assert.deepEqual(schedule76('Disponível no segundo semestre').days, []);
for (const text of ['Seg 07:30 / Qua 08:00', 'Ter 08:00 e 18:30', 'Sex 7h30 até 8h15',
  'Sábado às 10h (quinzenal)', 'Horário a combinar', 'Qua 24:70', 'Seg às 26h']) {
  const info = schedule76(text);
  assert.equal(info.details, text);
  assert.equal(info.time, '');
}
const render = changes => renderToStaticMarkup(React.createElement(Header, {
  name:'Aluno Teste', status:'Ativo', active:true, age:44, date:'15/09/2025', duration:'1 ano e 3 meses',
  schedule:regular, whatsapp:'https://wa.me/5500000000000', area:'history', onBack:()=>{}, ...changes
}));
const html = render({});
assert.equal((html.match(/data-notebook-day=/g) || []).length, 7);
assert.equal((html.match(/data-notebook-day="[^"]+" data-active="true"/g) || []).length, 2);
assert.match(html,/Desde 15\/09\/2025 \(1 ano e 3 meses\)/);
assert.match(html,/07:30/);
assert.match(html,/2x por semana/);
assert.match(html,/aria-current="page".*?<strong>Histórico<\/strong>/);
assert.equal((html.match(/aria-current=/g) || []).length, 1);
assert.match(html,/Editar cadastro/);
assert.match(html,/aria-label="Registrar presença"/);
assert.match(html,/Registrar treino/);
assert.match(html,/WhatsApp/);
const alternative = render({schedule:'Seg 07:30 / Qua 08:00', age:null, date:'', whatsapp:null, active:false, status:'Inativo'});
assert.match(alternative,/>Seg 07:30 \/ Qua 08:00</);
assert.match(alternative,/Inativo/);
assert.doesNotMatch(alternative,/wa\.me|NaN|undefined/);
console.log('PASS P76 Caderno • horários, semana, agenda livre, identidade, atalhos e navegação.');
