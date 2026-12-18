import {createHash,randomBytes,scrypt,timingSafeEqual} from "node:crypto";

// Keep the existing format and parameters until a rollback-compatible
// versioned migration is approved. Strict decoding prevents empty/truncated hashes.
const KEY_LENGTH=64;
const SCRYPT=/^scrypt\$[a-f0-9]{32}\$[a-f0-9]{128}$/i;
const LEGACY=/^[a-f0-9]{64}$/i;
function derive(value:string,salt:Buffer):Promise<Buffer>{
  return new Promise((resolve,reject)=>scrypt(value,salt,KEY_LENGTH,{N:16384,r:8,p:1,maxmem:32*1024*1024},(error,key)=>error?reject(error):resolve(key)));
}
export function legacyPasswordHash(value:string){
  return createHash("sha256").update(value,"utf8").digest("hex");
}
export async function hashPassword(value:string){
  const salt=randomBytes(16);
  const key=await derive(value,salt);
  return "scrypt$"+salt.toString("hex")+"$"+key.toString("hex");
}
export async function verifyPassword(value:string,storedHash:string){
  if(typeof value!=="string"||Buffer.byteLength(value,"utf8")>4096||typeof storedHash!=="string")return false;
  if(LEGACY.test(storedHash)){
    return timingSafeEqual(Buffer.from(storedHash,"hex"),Buffer.from(legacyPasswordHash(value),"hex"));
  }
  if(!SCRYPT.test(storedHash)||!storedHash.startsWith("scrypt$"))return false;
  try{
    const [,salt,expected]=storedHash.split("$");
    return timingSafeEqual(await derive(value,Buffer.from(salt,"hex")),Buffer.from(expected,"hex"));
  }catch{return false;}
}
export function needsPasswordUpgrade(storedHash:string){return LEGACY.test(storedHash);}
