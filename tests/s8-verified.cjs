// Reconstruct historical snapshots only when both byte hashes match the reviewed revisions.
const A=require("node:assert/strict"),cp=require("node:child_process"),crypto=require("node:crypto"),path=require("node:path");
const {base,files}=require("./s8-approved-files.json");
const hash=t=>crypto.createHash("sha256").update(t.replace(/\r\n/g,"\n")).digest("hex");
module.exports=(file,text)=>{text=require("./p68-verified.cjs")(file,text);text=require("./p66-verified.cjs")(file,text);text=require("./mp1-verified.cjs")(file,text);const pair=files[file];if(!pair?.before||hash(text)!==pair.after)return text;const previous=cp.execFileSync("git",["show",base+":"+file],{cwd:path.join(__dirname,".."),encoding:"utf8",maxBuffer:32e6});A.equal(hash(previous),pair.before,file);return previous;};
