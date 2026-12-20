'use strict';
const A = require('node:assert/strict');
const H = require('./p15-harness.cjs');
const { reportTemplate, reportText, defaultReportMessage } = H.loader()('lib/kids/report-message71.ts');

const prior = 'Olá, tudo bem? 😊\n\nSegue o relatório individual de {aluno}, referente ao {semestre}, com as informações de frequência, aulas realizadas e reposições.\n\nQualquer dúvida, estou à disposição!\n\nDanilo Modesto\nDS Tennis 🎾';
for (const saved of [null, '', prior, prior.replaceAll('\n','\r\n'), prior.replace(/ 😊| 🎾/gu, ''), prior.replace(/😊|🎾/gu, ''), defaultReportMessage]) {
  A.equal(reportTemplate(saved), defaultReportMessage);
}
for (const custom of ['Olá {aluno}!\n\n{semestre}', prior + '\nAté breve!', prior.replace('Segue', 'Confira')]) {
  A.equal(reportTemplate(custom), custom);
}

const semester = '2º semestre de 2026';
const text = reportText(defaultReportMessage, 'Relatório de Álvaro Teste', semester);
A.equal(text, [
  'Olá, tudo bem?',
  'Encerramos as aulas do 2º semestre de 2026 e estou enviando o relatório individual de Álvaro, com o resumo das aulas realizadas, presenças, faltas e reposições durante o semestre.',
  'Aproveito para agradecer pela confiança e pela parceria ao longo deste ano. Foi um prazer acompanhar a evolução e o desenvolvimento de cada criança dentro das quadras.',
  'Desejo a toda a família boas férias e um ótimo final de ano!',
  'Qualquer dúvida, estou à disposição.',
  'Professor Danilo Modesto\nDS Tennis',
].join('\n\n'));
A.doesNotMatch(text, /\p{Extended_Pictographic}|\uFFFD/u);
A.equal(decodeURIComponent(encodeURIComponent(text)), text);
A.equal(reportText('{aluno}, {semestre} — {aluno}', 'Relatório de Nome Teste', '1º semestre de 2027'), 'Nome, 1º semestre de 2027 — Nome');
console.log('PASS P71 mensagem padrão, assinatura, parágrafos, aluno e semestre, modelos anteriores e personalizados.');
