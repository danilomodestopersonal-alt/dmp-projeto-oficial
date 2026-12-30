'use strict';
// Use the real handlers against synthetic settings, with no live sessions or network.
const A=require('node:assert/strict'),H=require('./p15-harness.cjs');
const key='retrospective_2026_whatsapp_v1';
const people=[{id:'test-id',name:'Aluno',status:'ACTIVE',sessions:[],assessments:[],workouts:[]}], records=new Map([['students',structuredClone(people)],['profile_settings_v1',{birthdayMessage:'Parabéns!'}]]);
let calls=0,authorized=true,offline=false;
const db={async query(query,values=[]){
  calls++;
  if(offline)throw Error('simulated outage');
  if(query.includes('SELECT id, payload, updated_at'))return {rows:[...records].map(([id,payload])=>({id,payload}))};
  const [id,data,expected]=values;
  A.equal(id,key);
  const prior=records.get(id);
  if(query.startsWith('SELECT payload FROM dmp_data'))return {rows:prior?[{payload:prior}]:[]};
  if(query.startsWith('INSERT INTO dmp_data')){
    A.match(query,/ON CONFLICT\(id\) DO NOTHING/);
    if(prior)return {rows:[]};
  }else{
    A.match(query,/UPDATE dmp_data SET payload=\$2.+WHERE id=\$1 AND payload->>'revision'=\$3/);
    if(!prior||expected!==prior.revision)return {rows:[]};
  }
  const row=JSON.parse(data);
  A.deepEqual(Object.keys(row).sort(),['caption','revision']);
  records.set(id,row);
  return {rows:[{id}]};
}};
const load=H.loader({'@/lib/db':{pool:db},'@/lib/auth':{isAuthorized:async()=>authorized}});
const route=load('app/api/settings/annual-caption/route.ts');
const send=(method='GET',rev,body,ct='application/json')=>{
  const headers=new Headers({'content-type':ct});
  if(rev!==undefined)headers.set('x-dmp-caption-revision',rev);
  return route[method](new Request('https://synthetic.invalid/api/settings/annual-caption',{method,headers,body}));
};
const put=(rev,caption)=>send('PUT',rev,JSON.stringify({caption}));
const get=async()=>{const response=await send();A.equal(response.status,200);A.match(response.headers.get('cache-control'),/private, no-store/);return response.json();};
(async()=>{
  authorized=false;
  for(const verb of ['GET','PUT','DELETE'])A.equal((await send(verb)).status,401);
  A.equal(calls,0);
  authorized=true;
  A.deepEqual(await get(),{ok:true,caption:null,revision:'none'});
  for(const invalid of [undefined,null,'',false,'   ','a'.repeat(1001),'\u0000','a\ud800']){
    A.equal((await put('none',invalid)).status,400);
  }
  for(const body of ['{bad',' '.repeat(9000),JSON.stringify({caption:'ok',student:'other'})]){
    A.equal((await send('PUT','none',body)).status,400);
  }
  A.equal((await send('PUT','none','{"caption":"ok"}','text/plain')).status,400);
  A.equal((await put(undefined,'teste')).status,428);
  A.equal((await send('DELETE','none')).status,428);
  A.equal((await put('bad','teste')).status,428);
  A.ok(!records.has(key));
  const message='Treinos de 2026 💪\n\nBoa virada! 🥂';
  const first=await put('none','  '+message.replaceAll('\n','\r\n')+' ');
  A.equal(first.status,200);
  const one=await first.json();
  A.equal(one.caption,message);A.equal(one.revision.length,36);
  A.deepEqual(await get(),one);
  A.equal((await put('none','stale')).status,409);
  const updated=await put(one.revision,'é'.repeat(1000));
  A.equal(updated.status,200);
  const two=await updated.json();
  A.notEqual(two.revision,one.revision);
  A.equal((await put(one.revision,'stale')).status,409);
  A.equal((await send('DELETE',one.revision)).status,409);
  offline=true;
  for(const res of [await send(),await put(two.revision,'novo'),await send('DELETE',two.revision)]){
    A.equal(res.status,503);A.doesNotMatch(await res.text(),/simulated outage/);
  }
  offline=false;
  A.deepEqual(await get(),two);
  const B=load('lib/backup.ts'),backup=B.validateRestore(await B.buildBackup('MANUAL'));
  A.equal(backup.rows.find(r=>r.id===key).payload.caption,two.caption);
  const reset=await send('DELETE',two.revision);
  A.equal(reset.status,200);
  const restored=await reset.json();
  A.equal(restored.caption,null);A.notEqual(restored.revision,two.revision);
  A.deepEqual(await get(),restored);
  A.equal((await put(two.revision,'stale')).status,409);
  A.equal((await put(restored.revision,message)).status,200);
  A.equal((await get()).caption,message);
  A.deepEqual(records.get('students'),people);
  A.deepEqual(records.get('profile_settings_v1'),{birthdayMessage:'Parabéns!'});
  records.set(key,{caption:123,revision:two.revision});
  A.equal((await send()).status,503);
  console.log('PASS P84 mensagem padrão • autenticação, texto, emoji, parágrafos, concorrência, backup, restauração e isolamento.');
})().catch(e=>{console.error(e);process.exitCode=1;});
