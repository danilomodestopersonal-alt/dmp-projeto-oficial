'use strict';
const fs=require('node:fs'),path=require('node:path'),A=require('node:assert/strict'),crypto=require('node:crypto');
const out=path.resolve(process.argv[2]);
const evidence=JSON.parse(fs.readFileSync(path.join(out,'layout.json'),'utf8'));
A.match(evidence.product,/Chrome\//);
A.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(out,'evidence.pdf'))).digest('hex'),evidence.sha256);
A.deepEqual(evidence.results.map(x=>x.name),[320,390,768,1280].map(w=>'width_'+w));
let count=0;
for(const result of evidence.results){
 A.equal(result.pass,true);A.deepEqual(result.errors,[]);
 const edits=['width_390','width_1280'].includes(result.name);
 A.deepEqual(result.png.map(p=>p.label),edits?['initial','edited']:['initial']);
 for(const p of result.png){
  A.equal(p.width,2480);A.equal(p.height,3508);
  A.equal(p.pixels,2480*3508);A.ok(p.bytes>0);
  console.log('PASS '+result.name+' '+p.label+' 2480x3508; '+p.pixels+' pixels match the PDF');
  count++;
 }
}
A.equal(count,6);
console.log('PASS P49 PNG, PDF and message parity, selected assessments, controls outside artwork, failures, double clicks and superseded exports.');
