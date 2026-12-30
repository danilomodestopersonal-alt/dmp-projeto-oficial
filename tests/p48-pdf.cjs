'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),A=require('node:assert/strict');
const {PDFDocument}=require('pdf-lib'),{PDFParse}=require('pdf-parse');
const {example,review,student,load}=require('./p48-data.cjs'),{annualPdf,LayoutError}=load('lib/retrospective/pdf.ts');
const out=path.resolve(process.argv[2]||fs.mkdtempSync(path.join(os.tmpdir(),'p48-')));
fs.mkdirSync(out,{recursive:true});
const brand={font:fs.readFileSync('public/fonts/dmp-evolution-inter.ttf'),logo:fs.readFileSync('public/logo-danilo.jpg')};
async function test(name,data,health=true,message=data.message){
 const bytes=await annualPdf(data,message,health,brand),doc=await PDFDocument.load(bytes);
 A.equal(doc.getPageCount(),1);const page=doc.getPage(0);
 A.ok(Math.abs(page.getWidth()-595.28)<.1&&Math.abs(page.getHeight()-841.89)<.1);
 fs.writeFileSync(path.join(out,name+'.pdf'),bytes);
 const parser=new PDFParse({data:bytes.slice()});
 try{
  const raw=(await parser.getText()).text.replace(/\s+/g,' ');
  for(const token of [data.name,'Seu Ano em Treinos','Mês a mês',data.peakTitle,data.quietTitle,'Danilo Modesto','PERSONAL TRAINER','Boas Festas e Feliz 2027!',message,...data.months.map(x=>x.label.slice(0,3))])
   A.ok(raw.includes(token.replace(/\s+/g,' ').trim()),token+' missing: '+raw);
  A.doesNotMatch(raw,/PRIVATE|falta|ausênci|cancelad|fracasso|pior|undefined|\bNaN\b|ranking|�/i);
  A.equal(raw.includes('Suas avaliações'),!!(health&&data.comparison));
  A.equal(raw.includes('Sua avaliação'),!!(health&&data.singleAssessment));
  if(health&&data.comparison)for(const x of data.comparison.items)for(const s of [x.label,x.before,x.after])A.ok(raw.includes(s),s);
  else if(health&&data.singleAssessment){
    A.ok(raw.includes(data.singleAssessment.date));
    for(const {label,value} of data.singleAssessment.items)A.ok(raw.includes(label)&&raw.includes(value));
  }else A.doesNotMatch(raw,/ kg|Gordura corporal/);
 }finally{await parser.destroy()}
 console.log('PASS PDF '+name+' · A4 · 1 page · '+data.total);
}
(async()=>{
 const d=review(example(),'2026-12-12');
 await test('Marina',d);
 await test('private',d,false,'Vamos juntos em 2027, Marina! Obrigado pela confiança.');
 await test('zero',review(student()));
 await test('recent',review(student([0,0,0,0,0,0,0,0,0,1,0,1],'2026-10-01')));
 await test('partial',review({...example(),startDate:'2026-05-03'},'2026-09-15'));
 await test('steady',review(student(Array(12).fill(6))));
 await test('long',review({...example(),name:'Marina Almeida da Silva Fernandes de Oliveira Marques e Castro'}),true,'Parabéns por cada treino e por cuidar de você. '.repeat(6).trim());
 await test('unknown',review(student([],'')));
 for(const s of ['', '   ', 'a'.repeat(321),'😄','1\n2\n3\n4\n5\n6'])await A.rejects(()=>annualPdf(d,s,true,brand),LayoutError);
 await A.rejects(()=>annualPdf({...d,conflicts:1},d.message,true,brand),LayoutError);
 console.log('PASS P48 invalid message, conflicting history and overflows blocked.');
})().catch(e=>{console.error(e);process.exitCode=1});
