'use strict';
// Standalone Calendar simulation. It never contacts a live calendar.
const A=require('node:assert/strict'), H=require('./p15-harness.cjs'),load=H.loader(),copy=structuredClone;
const {repairCalendar881}=load('lib/schedule86/quinta881.ts');
const {maintenanceHash:hash}=load('lib/calendar/personal-maintenance.ts');
const {InvalidCalendarChange86}=load('lib/schedule86/recovery.ts');
const week=604800000,first=Date.parse('2026-07-30T07:30:00-03:00'),second=Date.parse('2026-08-20T11:30:00-03:00'),
  jan=first+23*week,zone='America/Sao_Paulo',created='2026-01-01T08:00:00Z',updated='2026-12-31T10:01:00.000Z';
const omitted=[0,1,2,5,6,7,9,10,14,15,16,21,22],back=[1,2,3,5,6,7,8,9,10,11,12,13,18,19];
const Real=Date;
global.Date=class extends Real {constructor(...args){super(...(args.length?args:['2026-12-31T15:00:00Z']));}static now(){return Real.parse('2026-12-31T15:00:00Z')}};
const date=t=>({dateTime:new Date(t).toISOString(),timeZone:zone}),rr='RRULE:FREQ=WEEKLY;BYDAY=TH';
function make(){
 const mk=(id,t,minutes=30)=>({id,etag:'v-'+id,created,updated,status:'confirmed',eventType:'default',organizer:{self:true},summary:id,start:date(t),end:date(t+minutes*60000),recurrence:[rr]});
 const a=mk('a',first),b=mk('b',second),n7=mk('n7',jan-1800000,60),n10=mk('n10',jan+9000000,60);
 const b2={...copy(b),id:'replacement',etag:'same-version',recurrence:[rr+';COUNT=20']};
 const occ=(m,i)=>{
   const e=copy(m);delete e.recurrence;
   const t=Date.parse(e.start.dateTime)+i*week;
   return {...e,id:m.id+'_'+i,recurringEventId:m.id,originalStartTime:date(t),start:date(t),end:date(Date.parse(e.end.dateTime)+i*week)};
 };
 const kids=new Map();
 for(const i of [...omitted,8,18]){
   const e=occ(a,i);
   if(omitted.includes(i))e.status='cancelled';
   else {e.summary='historical '+i;e.extendedProperties={private:{notes:'test'+i}};}
   kids.set(e.id,e);
 }
 const fingerprints=Object.fromEntries([...kids.values()].map(({etag,updated,sequence,...e})=>[e.id,hash(e)]));
 const state={createdAt:'2026-12-31T10:00:00Z',progress:{5:{completed:[n7.etag]},6:{childHashes:{0:fingerprints}},7:{completed:[n10.etag]}}};
 const close=(m,skips,until)=>({kind:'patch',id:m.id,before:copy(m),body:{recurrence:[rr+';UNTIL='+until]},
   exceptions:skips.map(i=>({id:m.id+'_'+i,etag:m.etag,original:Date.parse(m.start.dateTime)+i*week,status:'cancelled'}))});
 const insert=m=>({kind:'insert',id:m.id,body:copy(m)});
 const scope={digest:hash('approve'),old7:close(a,omitted,'20270107T102959Z'),old11:close(b,back,'20270107T142959Z'),new7:insert(n7),new10:insert(n10)};
 scope.old7.exceptions.push(...[8,18].map(i=>({id:'a_'+i,etag:a.etag})));
 b.status='cancelled';b.recurrence=['RRULE:FREQ=DAILY;COUNT=1'];
 const masters=[a,b,b2,n7,n10],written=[],cfg={};let receipt;
 function list(m){
   const count=m===n7||m===n10?4:m===b2?20:m===a&&m.recurrence[0]===rr?31:23;
   const events=Array.from({length:count},(_,i)=>kids.get(m.id+'_'+i)||occ(m,i)).filter(e=>e.status!=='cancelled');
   return copy(events);
 }
 const all=()=>[...masters,...kids.values()];
 const api={
  async list(params,path){
    if(path){
      const m=masters.find(x=>path==='/'+x.id+'/instances'); A.ok(m);A.equal(params.timeZone,zone);
      return list(m);
    }
    if(params.singleEvents==='true'){
      const w=masters.filter(m=>m.status!=='cancelled').flatMap(list);
      return w.filter(e=>Date.parse(e.start.dateTime)>=Date.parse(params.timeMin)&&Date.parse(e.start.dateTime)<Date.parse(params.timeMax));
    }
    A.equal(params.showDeleted,'true');return copy(all());
  },
  async read(id){return copy(all().find(e=>e.id===id)||null);},
  async patch(id,body,etag){
    A.ok(receipt&&receipt.checksum===hash(receipt.backup));A.ok(![b.id,n7.id,n10.id,b2.id].includes(id));
    if(id===a.id){
      A.deepEqual(Object.keys(body),['recurrence']);A.equal(body.recurrence[0],rr+';UNTIL=20270104T025959Z');
      A.equal(etag,a.etag);A.ok(receipt.intent);
      if(cfg.fail400===true||cfg.fail400===1&&body.recurrence.length===1)throw new InvalidCalendarChange86('pedido inválido',true);
      if(cfg.split){
        a.status='cancelled';a.updated=new Date().toISOString();a.etag='split';
        masters.push({...copy(a),id:'replacement7',status:'confirmed',recurrence:body.recurrence});
      }else{
        a.recurrence=body.recurrence;a.etag='closed';
        if(cfg.regenerate){for(const [k,v] of kids)if(v.recurringEventId===a.id)kids.delete(k);a.updated=new Date().toISOString();}
      }
    }else{
      const e=masters.flatMap(list).find(e=>e.id===id);A.ok(e,id);A.equal(etag,e.etag);
      const i=Number(id.split('_')[1]);
      if(e.recurringEventId===b2.id) {A.ok(back.includes(i));A.deepEqual(body,{status:'cancelled'});}
      else {A.equal(e.recurringEventId,cfg.regenerate?'a':'replacement7');A.ok(omitted.includes(i)||[8,18].includes(i));}
      if(cfg.pause===i)throw Error('offline');
      kids.set(id,{...e,...body,etag:'new-'+i});
    }
    written.push(id);
    if(cfg.lost)throw Error('reply lost');
  }
 };
 const run=()=>repairCalendar881(scope,state,api,copy(receipt),async r=>{if(cfg.db)throw Error('backup failed');receipt=copy(r);},hash(['b','replacement',Date.parse(created)]));
 return {api,list,masters,written,kids,cfg,run,scope,state,get receipt(){return receipt}};
}
async function main(){
 for(const mode of [{},{lost:true},{fail400:1},{split:true},{split:true,lost:true},{regenerate:true}]){
   const x=make();Object.assign(x.cfg,mode);
   const r=await x.run();A.deepEqual(r.verified,[6,8]);
   A.equal(x.written.filter(v=>v.startsWith('replacement_')).length,14);
   A.equal(x.written.filter(v=>v==='a').length,1);
   A.equal(x.list(x.masters[2]).length,6);
   const h=x.list(x.masters[mode.split?5:0]);A.equal(h.length,10);
   A.deepEqual(h.filter(e=>e.summary!=='a').map(e=>e.summary),['historical 8','historical 18']);
   const before=copy(x.written);await x.run();A.deepEqual(x.written,before);
 }
 const partial=make();partial.cfg.pause=8;await A.rejects(partial.run);A.ok(partial.written.length>0);
 partial.cfg.pause=-1;await partial.run();A.equal(new Set(partial.written).size,15);A.equal(partial.written.length,15);
 const blocked=make();blocked.cfg.fail400=true;await A.rejects(blocked.run,/7h30/);A.equal(blocked.written.length,14);
 blocked.cfg.fail400=false;await blocked.run();A.equal(blocked.written.length,15);
 for(const change of [x=>x.cfg.db=true,x=>x.masters[2].id='unknown',x=>x.masters[1].status='confirmed',x=>x.masters[2].updated='2026-12-29T21:25:00Z',
   x=>x.masters[2].attendees=[{self:false}],x=>x.masters[2].recurrence=[rr+';COUNT=21'],
   x=>x.masters[3].etag='changed',x=>x.masters[4].summary='other',x=>x.kids.get('a_8').summary='external edit',
   x=>x.kids.set('replacement_1',{...x.list(x.masters[2])[1],summary:'special'})]){
    const x=make();change(x);await A.rejects(x.run);A.deepEqual(x.written,[]);
 }
 console.log('PASS P88.1 • 14 cancelamentos, 6 aulas mantidas, 10 aulas antigas de 7h30, duas alterações pontuais, divisão da série, resposta perdida, HTTP 400, retomada e bloqueios.');
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{global.Date=Real;});
