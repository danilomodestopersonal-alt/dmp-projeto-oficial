// A historical snapshot may cross P65 only for the exact bytes of both revisions.
const A=require('node:assert/strict'),cp=require('node:child_process'),crypto=require('node:crypto'),path=require('node:path');
const {base,files}=require('./p65-approved-files.json');
const hash=t=>crypto.createHash('sha256').update(t.replace(/\r\n/g,'\n')).digest('hex');
function previous(file,text){
 text=require("./security-verified.cjs")(file,text);
 const pair=files[file];
 if(!pair||!pair.before||hash(text)!==pair.after)return text;
 const old=cp.execFileSync('git',['show',base+':'+file],{cwd:path.join(__dirname,'..'),encoding:'utf8',maxBuffer:32e6});
 A.equal(hash(old),pair.before,file);
 return old;
}
module.exports=previous;
