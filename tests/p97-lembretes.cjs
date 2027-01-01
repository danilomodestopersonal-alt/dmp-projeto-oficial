'use strict';
const A = require('node:assert/strict');
const H = require('./p15-harness.cjs');
const file = 'lib/notifications94/reminders97.ts';
const day = '2027-01-04', at = hm => Date.parse(day+'T'+hm+':00-03:00');
const empty = {starts:[],today:false,late:false};
const token = 'local-only-test', inbox = {id:'inbox',inbox_project:true};
const task = (id,date,props={}) => ({id,project_id:'inbox',checked:false,content:'privado',
  description:'privado',due:{date},...props});
const response = body => ({ok:true,json:async()=>body});

function setup(provider) {
  const calls = [];
  const run = H.loader({},async(url,init)=>{
    calls.push({url:new URL(url),init});
    return provider(calls.at(-1).url,calls.length);
  })(file).reminders97;
  return {run,calls};
}
async function items(tasks) {
  return setup(async(_,n)=>response(n===1?[inbox]:tasks)).run(day);
}
async function fail(fn) {
  await A.rejects(fn,err=>err.message==='Não foi possível conferir os lembretes.' &&
    !String(err.stack).includes('privado') && !String(err.stack).includes(token));
}

async function test() {
  const noNetwork = setup(()=>{throw Error('privado')});
  delete process.env.TODOIST_API_TOKEN;
  await fail(()=>noNetwork.run(day));
  process.env.TODOIST_API_TOKEN=token;
  await fail(()=>noNetwork.run('2027-02-29'));
  A.equal(noNetwork.calls.length,0);
  const t=task('one','2027-01-04T05:23:44.500');
  const pages=[
    {results:[{...inbox,id:'old',is_archived:true},{id:'another'}],next_cursor:'p+/='},
    {results:[inbox],next_cursor:null},
    {results:[task('midnight','2027-01-04T03:00:00Z'),t,task('date',day),
      task('prev','2027-01-04T02:59:59.123Z')],next_cursor:'t?/+'},
    {results:[t,task('next','2027-01-05T01:41:00+00:00'),task('same','2027-01-04T08:23Z'),
      task('offset','2027-01-04T10:30:00-02:00'),task('utc','2027-01-04T12:30:00Z')]}
  ];
  const reader=setup((_,n)=>response(pages[n-1]));
  const actual=await reader.run(day);
  A.deepEqual(actual,{starts:['00:00','05:23','09:30','22:41'].map(at),today:true,late:true});
  A.equal(reader.calls.length,4);
  for (const [i,{url,init}] of reader.calls.entries()){
    A.equal(url.origin,'https://api.todoist.com');
    A.equal(url.pathname,i<2?'/api/v1/projects':'/api/v1/tasks');
    A.equal(url.searchParams.get('project_id'),i<2?null:inbox.id);
    A.equal(url.searchParams.get('cursor'),[null,'p+/=',null,'t?/+'][i]);
    A.equal(url.searchParams.get('limit'),'200');
    A.equal(init.method,'GET');A.equal(init.cache,'no-store');A.equal(init.redirect,'error');
    A.equal(init.headers.Authorization,'Bearer '+token);A.ok(init.signal);
    A.equal(init.body,undefined);A.ok(!url.href.includes(token));A.ok(!url.href.includes('privado'));
  }
  A.deepEqual(await items([]),empty);
  A.deepEqual(await items([task('only-day',day)]),{...empty,today:true});
  A.deepEqual(await items([task('recurring',day,{due:{date:day+'T15:01',is_recurring:true}})]),
    {today:true,late:false,starts:[at('15:01')]});
  A.deepEqual(await items([task('old','2026-12-31'),task('pending','2027-01-05')]),{...empty,late:true});
  A.deepEqual(await items([task('utc-prev',day+'T02:59Z')]),{...empty,late:true});
  A.deepEqual(await items([task('utc-next',day+'T23:58-04:00')]),empty);
  A.deepEqual(await items([task('closed',day,{checked:true}),task('gone',day,{is_deleted:true}),
    task('done',day,{is_completed:true}),task('nonInbox',day,{project_id:'other'}),
    task('missing',day,{due:null}),task('bad-hour',day+'T24:00'),
    task('bad-date','2026-02-29'),task('bad-offset',day+'T11:00:00+25:00')]),empty);
  await fail(()=>items([t,{...t,checked:true}]));
  await fail(()=>items([t,{...t,due:{date:day+'T11:30'}}]));
  await fail(()=>setup(()=>{throw Error(token+' privado')}).run(day));
  await fail(()=>setup(()=>response([])).run(day));
  await fail(()=>setup(()=>response([inbox,{...inbox,id:'new'}])).run(day));
  for (const malformed of [null,{},'privado',{results:'bad'},{results:[],next_cursor:1},[null]]) {
    await fail(()=>setup((_,n)=>response(n===1?[inbox]:malformed)).run(day));
  }
  const broken=setup((_,n)=>n===1?response([inbox]):n===2?
    response({results:[t],next_cursor:'next'}):{ok:false,status:503,json:async()=>({message:'privado'})});
  await fail(()=>broken.run(day));
  A.equal(broken.calls.length,3);
  const repeated=setup((_,n)=>response(n===1?[inbox]:{results:[t],next_cursor:'same'}));
  await fail(()=>repeated.run(day));A.equal(repeated.calls.length,3);
  const forever=setup((_,n)=>response({results:[],next_cursor:'page-'+n}));
  await fail(()=>forever.run(day));A.equal(forever.calls.length,50);
  console.log('PASS P97 LEMBRETES • Caixa de entrada, paginação, conclusão, horários locais e privacidade.');
}
const previous=process.env.TODOIST_API_TOKEN;
test().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{
  if(previous===undefined)delete process.env.TODOIST_API_TOKEN;
  else process.env.TODOIST_API_TOKEN=previous;
});
