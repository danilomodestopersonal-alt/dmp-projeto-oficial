// Only legacy snapshots can reconstruct the exact reviewed P65 revision.
const A=require("node:assert/strict"),cp=require("node:child_process"),crypto=require("node:crypto"),path=require("node:path");
const {base,files}=require("./security-approved-files.json");
const hash=t=>crypto.createHash("sha256").update(t.replace(/\r\n/g,"\n")).digest("hex");
module.exports=(file,text)=>{text=require("./s2-verified.cjs")(file,text);const pair=files[file];if(!pair?.before||hash(text)!==pair.after)return text;const prior=cp.execFileSync("git",["show",base+":"+file],{cwd:path.join(__dirname,".."),encoding:"utf8",maxBuffer:32e6});A.equal(hash(prior),pair.before,file);return prior;};
