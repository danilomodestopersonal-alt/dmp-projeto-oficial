'use strict';
// Only synthetic fixtures. The PNG renderer consumes this exact PDF.
const A = require('node:assert/strict');
const fs = require('node:fs');
const { PDFParse } = require('pdf-parse');
const { student, review, load } = require('./p48-data.cjs');
const { annualPdf } = load('lib/retrospective/pdf.ts');
const assets = {font:fs.readFileSync('public/fonts/dmp-evolution-inter.ttf'),logo:fs.readFileSync('public/logo-danilo.jpg')};
const assess = (...assessments) => review({...student([1,2,3]),assessments},'2026-12-30');
const may = {id:'one', date:'2026-05-15', leanMass:50.9, bodyFatPercent:36.9, weight:80.7, notes:'PRIVATE', photos:['PRIVATE']};
const dec = {id:'two', date:'2026-12-04', leanMass:48.2, bodyFatPercent:30.9, weight:69.8};
const invalid = [{date:'2025-12-31',weight:983},{date:'2026-12-31',weight:984},
  {date:'2026-02-29',weight:985},{date:'2026-09-01',weight:0,leanMass:Infinity,muscleMass:-1,bodyFatPercent:101}];
async function text(data,include=true,body=data.message){
  const pdf=new PDFParse({data:await annualPdf(data,body,include,assets)});
  try{
    const result=await pdf.getText();
    A.equal(result.total,1);
    const raw=result.text.replace(/\s+/g,' ');
    A.ok(raw.includes('Danilo Modesto')&&raw.includes('Boas Festas e Feliz 2027!'));
    A.doesNotMatch(raw,/PRIVATE|undefined|NaN|Infinity|�/);
    return raw;
  }finally{await pdf.destroy()}
}
async function run(){
  const none=assess(...invalid);
  const single=assess(...invalid,may);
  const pair=assess(dec,...invalid,{date:'2026-07-01',weight:77},may);
  A.equal(none.singleAssessment,null);A.equal(none.comparison,null);
  A.equal(single.comparison,null);
  A.equal(pair.singleAssessment,null);
  A.equal(single.singleAssessment.date,'15/05/2026');
  A.deepEqual(single.singleAssessment.items.map(m=>m.value),['50,9 kg','36,9%','80,7 kg']);
  A.deepEqual(pair.comparison.items.map(m=>m.difference),['−2,7 kg','−6 pontos percentuais','−10,9 kg']);
  for(const data of [none,single,pair]){
    const hidden=await text(data,data===none);
    A.doesNotMatch(hidden,/avaliaç|15\/05|04\/12| kg|%|pontos percentuais/i);
  }
  const one=await text(single);
  for(const word of ['Sua avaliação','15/05/2026','50,9 kg','36,9%','80,7 kg'])A.equal(one.split(word).length,2,word);
  A.doesNotMatch(one,/Suas avaliações|alteração|pontos percentuais|04\/12|\+/);
  const two=await text(pair);
  for(const date of ['15/05','04/12'])A.equal(two.split(date).length,4,date);
  for(const item of pair.comparison.items)
    for(const word of [item.label,item.before,item.after,item.difference])A.ok(two.includes(word),word);
  // Multiple readings on one day must never create a fictitious trend.
  const conflict=assess(may,{...may,id:'duplicate',weight:79});
  A.equal(conflict.comparison,null);
  A.deepEqual(conflict.singleAssessment.items.map(m=>m.value),['50,9 kg','36,9%']);
  A.equal(assess(may,{...dec,id:may.id}).comparison,null);
  const onlyWeight=assess({date:may.date,weight:72});
  A.deepEqual(onlyWeight.singleAssessment.items,[{label:'Peso',value:'72,0 kg'}]);
  A.doesNotMatch(await text(onlyWeight),/Massa magra|Gordura corporal|0,0 kg/);
  const disjoint=assess({date:may.date,weight:72},{date:dec.date,leanMass:54});
  A.equal(disjoint.comparison,null);A.equal(disjoint.singleAssessment.date,'04/12/2026');
  A.doesNotMatch(await text(disjoint),/72,0 kg|15\/05/);
  const partial=assess(may,{...dec,weight:null,bodyFatPercent:37.9,leanMass:50.9});
  A.deepEqual(partial.comparison.items.map(x=>x.difference),['Sem alteração','+1 ponto percentual']);
  A.doesNotMatch(await text(partial),/Peso|80,7 kg/);
  const extreme=assess({...may,weight:999,bodyFatPercent:99.999},{...dec,weight:0.01,bodyFatPercent:0.001});
  const letter='Linha um.\nLinha dois.\nLinha três.\nLinha quatro.\nLinha cinco.';
  A.ok((await text(extreme,true,letter)).includes('Linha cinco.'));
  A.ok((await text(pair,true,'A'.repeat(50)+'\n'+letter.slice(letter.indexOf('\n')+1))).includes('Linha cinco.'));
  console.log('PASS P85 • nenhuma avaliação, data única, comparação, variações, datas, duplicatas e privacidade em uma página.');
}
run().catch(e=>{console.error(e);process.exitCode=1});
