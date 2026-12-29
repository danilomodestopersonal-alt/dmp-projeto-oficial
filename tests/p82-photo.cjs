'use strict';
// Real route, image codec, roster deletion and backup logic. Synthetic students
// and an in-memory stand-in for the existing PostgreSQL rows. No network access.
const A=require('node:assert/strict'),sharp=require('sharp'),H=require('./p15-harness.cjs');
const rows=new Map(),empty={rows:[]},result=o=>({rows:[o]});
const students=['demo-token','other'].map(id=>({id,name:'Aluno',status:'ACTIVE',sessions:[],assessments:[],workouts:[]}));
rows.set('students',students);
let snapshot,authorized=true,fail=false;
const known=match=>rows.get('students').some(s=>s.id===JSON.parse(match)[0].id);
const db={release(){},async query(raw,params=[]){
 const sql=raw.trim().replace(/\s+/g,' '),[key,payload,id,revision]=params;
 if(sql==='BEGIN'){snapshot=structuredClone(rows);return empty;}
 if(sql==='ROLLBACK'){rows.clear();for(const [k,v] of snapshot)rows.set(k,v);return empty;}
 if(sql==='COMMIT'||sql.startsWith('LOCK')||sql.includes('pg_advisory_xact_lock'))return empty;
 if(sql.startsWith('SELECT p.payload'))return known(payload)?result({payload:rows.get(key)}):empty;
 if(sql.startsWith('SELECT id FROM dmp_data'))return known(key)?result({id:'students'}):empty;
 if(sql.startsWith('SELECT id, payload, updated_at'))return {rows:[...rows].map(([id,payload])=>({id,payload}))};
 if(sql.startsWith('SELECT payload FROM dmp_data'))return result({payload:rows.get(key)});
 if(sql.startsWith('DELETE FROM dmp_data')){for(const k of key)rows.delete(k);return empty;}
 if(sql.startsWith('INSERT INTO dmp_data')){
   if(key!=='students' && rows.has(key))return empty;
   rows.set(key,JSON.parse(payload));return result({id:key,updated_at:new Date()});
 }
 if(sql.startsWith('UPDATE dmp_data')){
   const prior=rows.get(key);
   if(!prior || prior.studentId!==id || prior.revision!==revision)return empty;
   rows.set(key,JSON.parse(payload));if(fail)throw Error('simulated database failure');return result({id:key});
 }
 throw Error(sql);
}};
const load=H.loader({'@/lib/db':{pool:{query:db.query,connect:async()=>db}},'@/lib/auth':{isAuthorized:async()=>authorized}});
const route=load('app/api/students/photo/route.ts'),{studentPhotoKey}=load('lib/students/photo-key.ts');
const req=(method,id='demo-token',revision='none',body,contentType='image/jpeg')=>{
 const request=new Request('https://synthetic.invalid/api/students/photo?studentId='+encodeURIComponent(id),{
   method,body,headers:{'content-type':contentType,'x-dmp-photo-revision':revision}});
 request.nextUrl=new URL(request.url);
 return route[method](request);
};
const get=async id=>(await req('GET',id)).json();
(async()=>{
 const source=sharp({create:{width:320,height:320,channels:3,background:'#1d6c49'}});
 const jpeg=await source.clone().jpeg().withMetadata().toBuffer();
 authorized=false;
 for(const method of ['GET','PUT','DELETE'])A.equal((await req(method)).status,401);
 authorized=true;
 A.equal((await req('GET','')).status,400);
 A.equal((await req('GET','missing')).status,404);
 A.equal((await req('PUT','missing','none',jpeg)).status,404);
 A.equal((await req('PUT',undefined,'none',jpeg,'image/png')).status,400);
 for(const invalid of [await source.clone().png().toBuffer(),Buffer.alloc(170000),Buffer.from('ffd80000ffd9','hex'),await source.clone().resize(319).jpeg().toBuffer()]){
   A.equal((await req('PUT',undefined,'none',invalid)).status,400);
 }
 A.equal(rows.size,1);
 const before=await get();A.equal(before.revision,'none');A.equal(before.photo,null);
 const put=await req('PUT',undefined,'none',jpeg);
 A.equal(put.status,200);A.match(put.headers.get('cache-control'),/private, no-store/);
 const first=await put.json();
 A.match(first.photo,/^data:image\/jpeg;base64,/);
 const meta=await sharp(Buffer.from(first.photo.split(',')[1],'base64')).metadata();
 A.equal(meta.width,320);A.equal(meta.height,320);A.equal(meta.exif,undefined);
 A.deepEqual(await get(),first);A.equal((await get('other')).photo,null);
 A.equal((await req('PUT',undefined,'none',jpeg)).status,409);
 A.equal((await req('DELETE','other',first.revision)).status,409);
 fail=true;A.equal((await req('PUT',undefined,first.revision,jpeg)).status,503);fail=false;
 A.deepEqual(await get(),first);
 const update=await req('PUT',undefined,first.revision,jpeg);
 A.equal(update.status,200);const second=await update.json();A.notEqual(first.revision,second.revision);
 A.equal((await req('DELETE',undefined,first.revision)).status,409);
 const B=load('lib/backup.ts'),key=studentPhotoKey('demo-token');
 const backup=B.validateRestore(await B.buildBackup('MANUAL'));
 A.equal(backup.rows.find(r=>r.id===key).payload.photo,second.photo);
 A.equal((await req('DELETE',undefined,second.revision)).status,200);
 A.equal((await get()).photo,null);A.equal(rows.get(key).photo,null);
 A.equal((await req('PUT',undefined,(await get()).revision,jpeg)).status,200);
 rows.set(studentPhotoKey('other'),rows.get(key));
 A.equal((await req('GET','other')).status,409);
 rows.delete(studentPhotoKey('other'));
 const roster=load('app/api/data/route.ts'),rev=load('lib/students/revision.ts');
 A.equal((await roster.PUT({json:async()=>students.slice(1),headers:new Headers(await rev.rosterWriteHeaders(students))})).status,200);
 A.equal(rows.has(key),false);A.equal((await req('GET')).status,404);
 console.log('PASS P82 foto • sessão, miniatura JPEG, limites, concorrência, rollback, backup, remoção e isolamento dos alunos.');
})().catch(e=>{console.error(e);process.exitCode=1;});
