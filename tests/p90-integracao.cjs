'use strict';
// Real routes, preview, change verification, Google planner and executor. The
// only external systems here are a transaction-aware map and a fake calendar.
const A=require('node:assert/strict'),H=require('./p15-harness.cjs'),clone=structuredClone;
const operationId='combined-90-operation-001', from='2099-01-05';
const journal='dmp_schedule86:'+operationId,receipt='dmp_monthly90:'+operationId;
const pending='dmp_schedule86_pending', links='dmp_schedule87_links';
const fee={studentId:'a',from:'2099-02',previous:100,amount:125.25,dueDay:9};
const slot=day=>({day,start:'07:30',end:'08:30'});
const command={kind:'student',studentId:'a',from,slots:[slot(2),slot(4)]};
const profile=(id,name)=>({id,name,status:'ACTIVE',sessions:[],workouts:[],assessments:[],
  weeklyFrequency:'1x por semana',trainingSchedule:'Seg 07:30',schedule86:{from,slots:[slot(1)]},
  monthlyAmount:100,financialActive:true,financeDueDay:9,notes:'preservar'});
const students=[profile('a','Pessoa Alfa'),profile('b','Pessoa Beta')];
function invoice(index,month,paid=false) {
  const {id:studentId,name:studentName}=students[index];
  return {id:'row-'+month+'-'+studentId,studentId,studentName,competence:'2099-'+month,profileManaged:true,
    autoRenew:true,dueDay:9,expectedAmount:100,payments:paid?[{id:'paid',amount:70,date:'2099-03-01'}]:[]};
}
const ledger={version:1,currentCompetence:'2099-01',competences:Object.fromEntries(
  ['01','02','03','04'].map(month=>['2099-'+month,{status:'OPEN'}])),
  personalInvoices:[invoice(0,'01'),invoice(0,'02'),invoice(0,'03',true),invoice(1,'02')],
  expenses:[],expenseIcons90:{'bill:test':'House90'},history:[]};
const row=value=>({rows:value?[value]:[]});
const event=body=>({...clone(body),etag:'"v1"',eventType:'default',status:'confirmed',organizer:{self:true}});
const headers=new Headers({'x-dmp-finance-csrf':'demo-finance','sec-fetch-site':'same-origin'});

async function harness(options={}) {
  let db=new Map([['students',clone(students)],['finance_v1',clone(ledger)]]), backup, locked=false;
  const events=new Map(),googleWrites=[],writes=[];
  const client={
    release(){A.ok(!locked);A.equal(backup,undefined);},
    async query(raw,[k,v]=[]) {
      const sql=raw.trim();
      if(sql==='BEGIN'){A.equal(backup,undefined);backup=clone(db);return row();}
      if(sql==='ROLLBACK'){A.ok(backup);db=backup;backup=undefined;return row();}
      if(sql==='COMMIT'){A.ok(backup);backup=undefined;return row();}
      if(sql.includes('pg_try_advisory_lock')){A.ok(!locked);locked=true;return row({locked});}
      if(sql.includes('pg_advisory_unlock')){A.ok(locked);locked=false;return row();}
      if(sql.startsWith('SELECT payload FROM'))return db.has(k)?row({payload:clone(db.get(k))}):row();
      if(sql.startsWith('INSERT')||sql.startsWith('UPDATE')){
        A.ok([journal,pending,receipt,'students','finance_v1',links].includes(k),k);
        A.ok(locked);if(k!==journal)A.ok(backup,'write outside transaction '+k);
        if(options.rollback&&k==='students'){
          A.ok(db.get(receipt)?.done);A.equal(db.get('finance_v1').history.length,1);
          options.rollback=false;throw Error('simulated roster failure');
        }
        writes.push(k);db.set(k,JSON.parse(v));return row({updated_at:new Date()});
      }
      A.fail(sql);
    },
  };
  function beforeGoogle(id,body){
    A.ok(locked);A.equal(backup,undefined);
    A.equal(db.get(pending)?.operationId,operationId);
    A.equal(db.get(receipt)?.combined,true);A.ok(!db.get(receipt).done);
    A.equal(db.get(journal)?.plan.steps[db.get(journal).attempted].id,id);
    A.doesNotMatch(JSON.stringify(body),/125\.25|monthlyAmount|monthlyRates90|financeDueDay|demo-finance/);
    A.ok(!googleWrites.includes(id),'repeated Google write');
  }
  const api={
    async list(){return clone([...events.values()]);},
    async read(id){return clone(events.get(id)||null);},
    async insert(body){
      beforeGoogle(body.id,body);A.ok(!events.has(body.id));
      if(options.interrupt&&googleWrites.length===1){options.interrupt=false;throw Error('offline');}
      googleWrites.push(body.id);events.set(body.id,event(body));
      if(options.lost){options.lost=false;throw Error('response lost');}
      return clone(events.get(body.id));
    },
    async patch(id,body,etag){
      beforeGoogle(id,body);A.equal(events.get(id)?.etag,etag);
      googleWrites.push(id);events.set(id,{...events.get(id),...clone(body),etag:'"v2"'});
      return clone(events.get(id));
    },
  };
  const load=H.loader({
    '@/lib/db':{pool:{query:client.query,connect:async()=>client}},
    '@/lib/auth':{isAuthorized:async()=>true},
    '@/lib/widget/devices':{sameOrigin:()=>true},
    '../route':{GET:async()=>Response.json({unlocked:true,csrfToken:'demo-finance'})},
    '@/lib/google-calendar':{getGoogleAccessToken:async()=>({accessToken:'test'}),setGoogleCookies:()=>A.fail(),GoogleRefreshError:class extends Error{}},
    '@/lib/schedule86/google862':{googleApi862:()=>api},
  });
  const {gridPlan86}=load('lib/schedule86/grid.ts');
  const seed=await gridPlan86({kind:'all',from},clone(students),api,undefined,'2099-01-02T10:00:00Z');
  for(const step of seed.steps)events.set(step.id,event(step.body));
  db.set(links,clone(seed.links87));
  const monthly=load('app/api/finance/pin/monthly/route.ts'),schedule=load('app/api/students/schedule/route.ts');
  async function send(body,status=200,route=monthly){
    const res=await route.POST({headers,json:async()=>clone(body)}),payload=await res.json();
    A.equal(res.status,status,JSON.stringify(payload));
    A.match(res.headers.get('cache-control')||'',/no-store/);
    return payload;
  }
  async function preview(){
    const r=await send({action:'preview',command,fee});
    A.equal(r.ok,true);A.equal(r.preview.changes,3);
    A.deepEqual(r.feeView,{amount:fee.amount,old:fee.previous,from:fee.from,updated:['2099-02','2099-04'],protected:['2099-03']});
    A.deepEqual(writes,[]);A.deepEqual(googleWrites,[]);
    return {action:'execute',confirmed:true,operationId,digest:r.preview.digest,command,fee};
  }
  return {get:k=>db.get(k),send,preview,schedule,googleWrites,writes,events};
}

function completed(h,paid=false,notes=students[1].notes){
  const [a,b]=h.get('students'),f=h.get('finance_v1');
  A.deepEqual(a.schedule86,{from,slots:command.slots});
  A.equal(a.monthlyAmount,fee.amount);A.equal(a.financeDueDay,9);
  A.deepEqual(a.monthlyRates90,{base:100,changes:[{from:fee.from,amount:fee.amount}]});
  A.equal(a.notes,students[0].notes);A.deepEqual(b,{...students[1],notes});
  A.deepEqual(h.get(links).map(l=>[l.day,l.start,l.ids]).sort(),[[1,'07:30',['b']],[2,'07:30',['a']],[4,'07:30',['a']]]);
  A.equal(h.events.size,3);A.equal(h.googleWrites.length,3);
  A.deepEqual([...h.events.values()].map(e=>e.start.dateTime).sort(),
    ['2099-01-05T07:30:00-03:00','2099-01-06T07:30:00-03:00','2099-01-08T07:30:00-03:00']);
  A.equal(h.get(journal).done,true);A.equal(h.get(receipt).done,true);A.deepEqual(h.get(pending),{});
  A.equal(f.history.length,1);A.equal(f.history[0].amount,fee.amount);
  A.deepEqual(f.expenseIcons90,ledger.expenseIcons90);
  A.equal(f.personalInvoices.length,5);
  for(const i of [0,2,3])A.deepEqual(f.personalInvoices[i],ledger.personalInvoices[i]);
  A.equal(f.personalInvoices[1].expectedAmount,paid?100:fee.amount);
  A.equal(f.personalInvoices[1].payments.length,paid?1:0);
  A.equal(f.personalInvoices[4].competence,'2099-04');A.equal(f.personalInvoices[4].studentId,'a');
  A.equal(f.personalInvoices[4].expectedAmount,fee.amount);
}

async function main(){
  const h=await harness({lost:true}),request=await h.preview();
  const changedPrice={...request,fee:{...fee,amount:195}};
  await h.send(changedPrice,409);
  await h.send({...request,command:{...command,slots:[slot(3)]}},409);
  A.deepEqual(h.writes,[]);A.deepEqual(h.googleWrites,[]);
  const saved=await h.send(request);
  A.equal(saved.done,true);A.deepEqual(saved.data,h.get('students'));completed(h);
  const count=h.writes.length;
  await h.send(request);await h.send(changedPrice,409);
  A.equal(h.writes.length,count);completed(h);

  for(const options of [{rollback:true},{interrupt:true}]){
    const paid=!!options.interrupt;
    const paused=await harness(options),req=await paused.preview();
    await paused.send(req,502);
    A.equal(paused.googleWrites.length,paid?1:3);
    A.deepEqual(paused.get('students'),students);A.deepEqual(paused.get('finance_v1'),ledger);
    A.equal(paused.get(pending).operationId,operationId);A.ok(!paused.get(receipt).done);
    const {pending:notice}=await (await paused.schedule.GET({headers})).json();
    A.equal(notice.hasFee90,true);A.equal(notice.digest,req.digest);A.equal(notice.completed,paid?1:3);
    A.doesNotMatch(JSON.stringify(notice),/125\.25|monthlyAmount|monthlyRates90|financeDueDay|demo-finance/);
    await paused.send(changedPrice,409);
    if(paid)paused.get('finance_v1').personalInvoices[1].payments.push({id:'late',amount:100,date:'2099-02-01'});
    paused.get('students')[1].notes='nova observação';
    if(paid){
      // Simulate a reload. Only the schedule confirmation is public and the
      // price is recovered server-side from the earlier approved receipt.
      const {fee:unused,...resume}=req;
      await paused.send(resume,200,paused.schedule);
    }else await paused.send(req);
    completed(paused,paid,'nova observação');
    const n=paused.writes.length;
    await paused.send(req);
    A.equal(paused.writes.length,n);
    completed(paused,paid,'nova observação');
  }
  console.log('PASS P90 • Horários e mensalidade juntos, confirmação vinculada, gravação atômica, retomada e pagamento entre etapas.');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
