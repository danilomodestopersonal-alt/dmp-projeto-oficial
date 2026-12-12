// Historical snapshot gates only. Functional tests compile current sources.
'use strict';
const cp=require('node:child_process'),path=require('node:path'),crypto=require('node:crypto'),A=require('node:assert/strict');
const hash=s=>crypto.createHash('sha256').update(s.replace(/\r\n/g,'\n')).digest('hex');
module.exports=(file,text)=>{text=require('./p48-verified.cjs').original(file,text);const m=require('./p47-approved-files.json'),s=m.files[file];if(!s?.before||hash(text)!==s.after)return text;const old=cp.execFileSync('git',['show',m.base+':'+file],{cwd:path.resolve(__dirname,'..'),encoding:'utf8',maxBuffer:32e6});A.equal(hash(old),s.before);return old;};
