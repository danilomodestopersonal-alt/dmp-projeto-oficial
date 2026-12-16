// Only for the historical Performance snapshot. Preserve the exact prior SVG,
// checking the two full file hashes and rejecting any difference outside it.
const A=require('node:assert/strict'),cp=require('node:child_process'),crypto=require('node:crypto'),path=require('node:path');
const {base,files}=require('./p55-approved-files.json');
const hash=t=>crypto.createHash('sha256').update(t).digest('hex');
module.exports=function previous(file,text){
 text=require('./p56-verified.cjs')(file,text);
 if(file!=='components/performance/PerformancePage.tsx')return text;
 const current=text.replace(/\r\n/g,'\n');
 if(hash(current)!==files[file].after)return text;
 const old=cp.execFileSync('git',['show',base+':'+file],{cwd:path.join(__dirname,'..'),encoding:'utf8',maxBuffer:32e6}).replace(/\r\n/g,'\n');
 A.equal(hash(old),files[file].before);
 const svg=/  if\(type==="SPINNING"\)return <svg[^]*?<\/svg>;/;
 const reconstructed=current.replace(svg,old.match(svg)[0]);
 A.equal(hash(reconstructed),files[file].before,'Performance outside the icon changed');
 return reconstructed;
};
