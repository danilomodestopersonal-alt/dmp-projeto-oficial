'use strict';
const A=require('node:assert/strict'),cp=require('node:child_process'),H=require('./p15-harness.cjs');
const file='components/DmpApp.tsx',source=H.read(file);
const prior=cp.execFileSync('git',['show','5f6e09f6e28f4435e168b10fdbb014dd789df2ac:'+file],
 {cwd:H.root,encoding:'utf8',maxBuffer:4e6});
function extract(text,from,to){
  const start=text.indexOf(from),end=text.indexOf(to,start);
  A.ok(start>=0&&end>start,from);return text.slice(start,end);
}
const compile=(body,name,env)=>new Function(...Object.keys(env),H.compile(body)+'\nreturn '+name)(...Object.values(env));
const projectRoster=H.loader()('lib/calendar/roster.ts').projectRoster;
const matcher=code=>compile(extract(code,'function normalizeName(value:string)','function getCalendarEventStudents('),'matchCalendarEvents',{projectRoster});
function compare(){
  const names=['Ana Luísa','Ana Souza','Bruna Sickler','Mário Prado','Maria Prado','Bruna Bastos','Graziela Leal',
    'Sandra Sol','Sol Sol','D A Lima','Juliana Reis','Juliana Reis','Paulo João','Pedro Louro','Sônia Rosa'];
  const students=names.map((name,i)=>({id:'s'+i,name,status:i===1?'ARCHIVED':'ACTIVE',
    sessions:[{calendarEvent:{id:'weekly_20261215T073000Z'}}]}));
  const samples=[...names,'Prado','Gra','Bruna','Lima','Mari','Mário','Ana','Sônia e Paulo','Sol','Agenda pessoal','', 'Ana Souza · Pedro Louro'];
  const events=Array.from({length:128},(_,i)=>({
    id:'e'+i,summary:(i%2?'Aula ':'')+samples[i%samples.length],
    start:'2027-01-04T10:30:00Z',description:names[i%names.length],allDay:i%17===0,
    ...(i%3?{recurringEventId:'weekly'}:{}),
    ...(i%5?{}:{calendarRoster:{rules:[{op:'p86-a',at:15,from:'2027-01-04T08:00:00Z',ids:['s4','s6'],remove:[],add:[],scope:'following'}]}})
  }));
  const before=matcher(prior),after=matcher(source);
  for (const list of [students,[],[...students].reverse()]) for (const mode of [false,true])
    A.deepEqual(after(events,list,mode),before(events,list,mode));
}
async function studentsStart(){
  const code=extract(source,'  async function loadStudentsFromCloud()', '  void loadStudentsFromCloud();');
  for(const status of [200,401,403,503,0]){
    const log=[];
    const load=compile(code,'loadStudentsFromCloud',{
      cancelled:false,console:{error(){}},fetch:async(url,opts)=>{
        log.push('cloud');A.equal(url,'/api/data');A.equal(opts.cache,'no-store');
        if(!status)throw Error();return Response.json({data:['fresh']},{status});
      },
      setStudents:()=>log.push('clear'),loadStudents:()=>{log.push('backup');if(!status)throw Error();return ['local'];},
      acceptSavedStudents:value=>log.push(value[0]??'empty'),
      setCloudWritable:value=>log.push('write-'+value),setStudentsUnavailable:value=>log.push('off-'+value),
      setStudentsLoaded:()=>log.push('ready')
    });
    await load();
    A.equal(log[0],'cloud');A.equal(log.at(-1),'ready');
    A.equal(log.includes('backup'),status===0||status===503);
    A.equal(log.includes('write-true'),status===200);
    if(status===200)A.ok(log.includes('fresh'));
    else if(status===503)A.ok(log.includes('local'));
    else A.ok(log.includes('off-true')&&!log.includes('local')&&!log.includes('empty'));
  }
}
async function calendarStart(){
  const part=extract(source,'  async function refreshCalendarDay(', '  async function refreshCalendarWeek(');
  const shown=[],requests=[],warnings=[],sequence={current:0};
  const env={calendarStatus:{connected:true},readLocalStorage:()=>'',calendarLoaded:false,
    readingCalendar:{current:false},calendarLoadSequence:sequence,currentStudents:{current:[]},
    today:()=> '2027-01-04', view:'today', setCalendarEvents:e=>shown.push(e),
    setCalendarFailure:e=>warnings.push(e),setCalendarStatus(){},setCalendarSync(){},setCalendarLoading(){},
    setCoverage(){},setCalendarLoaded(){},writeLocalStorage(){},matchCalendarEvents:events=>events,
    visibleDuringKidsBreak:()=>true,console:{error(){}},
    fetch:async(url,opts)=>{A.equal(opts.cache,'no-store');requests.push(url);return Response.json({events:[{id:'new'}]})}
  };
  const read=compile(part,'refreshCalendarDay',env);
  const url='/api/google/calendar?date=2027-01-01&days=45';
  const response=()=>Promise.resolve(Response.json({events:[{id:'initial'}]}));
  await read(true,{url,response:response()});
  A.equal(requests.length,0);A.equal(shown.at(-1)[0].id,'initial');
  await read(true,{url:url+'0',response:response()});
  A.deepEqual(requests,[url]);A.equal(shown.at(-1)[0].id,'new');
  let release;
  const pending=read(true,{url,response:new Promise(resolve=>release=resolve)});
  await read(true);
  release(Response.json({events:[{id:'wrong'}]}));await pending;
  A.equal(shown.length,3);A.equal(shown.at(-1)[0].id,'new');
  await read(true,{url,response:Promise.resolve(null)});
  A.match(warnings.at(-1),/atualizar/);A.equal(shown.length,3);
  await read(true,{url,response:Promise.resolve(Response.json({events:[]}))});
  A.deepEqual(shown.at(-1),[]);
}
(async()=>{
  compare();await studentsStart();await calendarStart();
  for(const name of ['PerformancePage','FinanceiroPage','KidsPage','BackupCenter'])A.ok(source.includes('const '+name+' = dynamic('));
  A.match(source,/sharedKids=\{homeKidsCardData\}/);
  console.log('PASS P100 INICIO • abertura, falha de conexão, acesso vencido, ordem das respostas, alunos e séries iguais à P99.1.');
})().catch(e=>{console.error(e);process.exitCode=1;});
