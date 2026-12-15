'use strict';
// The historical comparisons may cross P48 only for the exact reviewed bytes.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto'),A=require('node:assert/strict');
const root=path.resolve(__dirname,'..'), m=require('./p48-approved-files.json');
const hash=text=>crypto.createHash('sha256').update(text.replace(/\r\n/g,'\n')).digest('hex');
function approved(file) {
 const f=m.files[file];
 if(!f)return false;
 const change=require('./p49-approved-files.json').files[file];
 if(change)A.equal(change.before,f.after,file);
 A.equal(hash(fs.readFileSync(path.join(root,file),'utf8')),change?change.after:f.after,file);
 return true;
}
approved.original=(file,text)=>{
 text=require('./p50-verified.cjs')(file,text);
 const f=m.files[file];
 if(!f?.before||hash(text)!==f.after)return text;
 const before=cp.execFileSync('git',['show',m.base+':'+file],{cwd:root,maxBuffer:32e6,encoding:'utf8'});
 A.equal(hash(before),f.before,file);return before;
};
module.exports=approved;
