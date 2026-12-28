'use strict';
// Local production build, intercepted fixture calls only. Test actual pointer
// hit detection including the square corners beyond the visual border radius.
const assert=require('node:assert/strict');
const run=require('./p63-home.cjs');

function setup(mode){
  const db=window.__data,students=db['/api/data'].data;
  const event=db['/api/google/calendar'].events.find(e=>e.id==='ev1');
  event.summary='Aula '+[2,3,4].map(i=>students[i].name).join(' e ');
  students[2].sessions=students[2].sessions.filter(s=>s.date!=='2026-12-15');
  const strengthExercises=Array.from({length:mode==='kids1'?1:6},(_,i)=>({
    id:'move'+i,block:'A',name:'Movimento '+i,sets:'4',reps:'10',load:''
  }));
  db['/api/performance'].data.activities=[{id:'s80',title:'Treino de força',
    date:'2026-12-15',source:'MANUAL',type:'STRENGTH',durationMinutes:40,strengthExercises}];
  const request=window.fetch;
  window.changes80=[];
  window.fetch=async(url,init={})=>{
    const key=new URL(url.url||url,location.href).pathname;
    if(['/api/data','/api/google/absence'].includes(key)&&['POST','PUT','PATCH','DELETE'].includes(init.method)){
      const data=JSON.parse(init.body);
      window.changes80.push([key,data]);
      if(key==='/api/google/absence')return Response.json({message:'Teste local de ausência'},{status:409});
      db[key].data=data;
    }
    return request(url,init);
  };
  window.screens80={panels:0,agenda:0,clicks:0};
  const seen=new WeakSet();
  document.addEventListener('click',e=>{
    if(e.isTrusted&&e.target.closest('[data-home-presence]'))window.screens80.clicks++;
  },true);
  new MutationObserver(()=>{
    for(const el of document.querySelectorAll('.attendance-panel,main[data-desk=agenda],.cal52')){
      if(seen.has(el))continue;
      seen.add(el);
      window.screens80[el.matches('.attendance-panel')?'panels':'agenda']++;
    }
  }).observe(document,{childList:true,subtree:true});
}

async function check({start,resize,wait,visible,click,runJS,inspect,shot,mouse,touch}){
  const card='[data-home-metric=workouts]';
  for(const n of [1,6]){
    await resize(1536,864);
    await start(n===1?'kids1':'kids3');
    await visible(card+' .exercises80 svg');
    for(const width of [1000,1366,1536,1920]){
      await resize(width,900);
      const r=await inspect(async selector=>{
        await document.fonts.ready;
        const card=document.querySelector(selector),box=card.getBoundingClientRect();
        const label=card.querySelector('.exercises80'),rect=label.getBoundingClientRect();
        return {text:label.textContent,accessible:card.getAttribute('aria-label'),inside:
          rect.left>=box.left-1&&rect.right<=box.right+1&&rect.top>=box.top-1&&rect.bottom<=box.bottom+1&&
          !!card.querySelector('.strength75 svg circle[fill="#104735"]')&&box.height<=80,errors:window.errors};
      },card);
      const expected=n===1?'1 exercício':'6 exercícios';
      assert.equal(r.text,expected);
      assert.ok(r.accessible.includes(expected)&&!r.accessible.includes('40 min'));
      assert.ok(r.inside,width+'px • '+JSON.stringify(r));
      assert.deepEqual(r.errors,[]);
    }
    await click(card);
    await visible('.workouts54 .workoutName73');
    assert.match(await runJS('document.querySelector(".workouts54").innerText'),/40 min/);
    await click(card);await wait('!document.querySelector(".workouts54")');
  }
  async function hit({hour,student,selector='button[data-home-presence]',x=0,y=0,phone=false}){
    await visible('button[data-home-presence]');
    const point=await inspect(async({hour,student,selector,x,y})=>{
      await document.fonts.ready;
      const article=[...document.querySelectorAll('.calendar-today-panel article.calendar-multi-row')].find(el=>
        el.querySelector('.calendar-time')?.textContent.trim()===hour);
      const name=window.__data['/api/data'].data[student].name;
      const row=[...article.querySelectorAll('.calendar-slot-student')].find(el=>
        el.querySelector('.calendar-slot-student-name').textContent.trim()===name);
      const button=selector==='.hour73'?article.querySelector(selector):row.querySelector(selector);
      button.scrollIntoView({behavior:'instant',block:'center',inline:'nearest'});
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      const b=button.getBoundingClientRect();
      const coordinate=(d,a,z)=>d<0?Math.ceil(a):d>0?Math.ceil(z)-1:Math.round((a+z)/2);
      const px=coordinate(x,b.left,b.right),py=coordinate(y,b.top,b.bottom);
      const top=document.elementFromPoint(px,py);
      return {px,py,name,valid:top?.closest('button')===button,actual:top?.className};
    },{hour,student,selector,x,y});
    assert.ok(point.valid,JSON.stringify({hour,student,selector,x,y,point}));
    await (phone?touch:mouse)(point.px,point.py);
    return point.name;
  }
  const group={hour:'06:30',student:4},single={hour:'07:30',student:5};
  const points=[[0,0],[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]];
  let count=0;
  for(const target of [group,single]){
    await resize(target===group?1536:1366,900);
    for(const [x,y] of points){
      const name=await hit({...target,x,y});
      await visible('.attendance-panel .finish-button');
      const state=await inspect(()=>({
        ...window.screens80,
        title:document.querySelector('.app-page .topbar strong').textContent,
        time:document.querySelector('[data-attendance-time]')?.dataset.attendanceTime,
        writes:window.changes80.length,errors:window.errors
      }));
      count++;
      assert.deepEqual(state,{panels:count,agenda:0,clicks:count,title:name+' — Presença',time:target.hour,writes:0,errors:[]});
      if(count===1)await shot('P80-Presenca');
      await click('.app-page .topbar button');
      await visible('.calendar-today-panel');
    }
  }
  // Verify a second student in the same lesson. Save only in the in-memory fixture.
  await hit({...group,student:2});
  await visible('.attendance-panel .finish-button');
  assert.deepEqual(await runJS('window.changes80'),[]);
  await click('.attendance-panel .finish-button');
  await wait('window.changes80.length===1');
  const saved=await inspect(()=>{
    const [key,data]=window.changes80[0],session=data[2].sessions[0];
    return [key,session.source,session.date,session.calendarEvent?.id,session.calendarEvent?.start];
  });
  assert.deepEqual(saved,['/api/data','ATTENDANCE','2026-12-15','ev1','2026-12-15T06:30:00-03:00']);
  for(const [selector,destination] of [
    ['.home-workouts-open','.student-history-stack'],
    ['.calendar-student-actions button:first-child','.free-session-layout'],
    ['.absence-action',null],
    ['.hour73','.cal52']
  ]){
    await start('kids3');
    await hit({...group,selector});
    if(destination)await visible(destination);
    else{
      await wait('window.changes80.length===1');
      assert.deepEqual(await runJS('window.changes80.map(([key,d])=>[key,d.studentId,d.event.id])'),
        [['/api/google/absence','demo4','ev1']]);
    }
    assert.equal(await runJS('window.screens80.panels'),0,selector);
    assert.deepEqual(await runJS('window.errors'),[],selector);
  }
  await resize(390,844);
  await start('kids3');
  await visible('main[data-m53=today]');
  let taps=0;
  for(const [x,y] of [[0,0],[-1,-1],[1,-1],[-1,1],[1,1]]){
    const target=taps%2?single:group;
    const name=await hit({...target,x,y,phone:true});
    await visible('.attendance-panel .finish-button');
    assert.equal(await runJS('document.querySelector(".app-page .topbar strong").textContent'),name+' — Presença');
    assert.equal(await runJS('document.querySelector("[data-attendance-time]").dataset.attendanceTime'),target.hour);
    assert.deepEqual(await runJS('window.changes80'),[]);
    taps++;
    assert.deepEqual(await runJS('window.screens80'),{panels:taps,clicks:taps,agenda:0});
    await click('.app-page .topbar button');await visible('.calendar-today-panel');
  }
  assert.deepEqual(await runJS('window.errors'),[]);
  console.log('PASS P80 • Meus treinos em 4 larguras, 18 cliques com mouse, 5 toques em 390 px, aula individual, trio, confirmação isolada e ações vizinhas.');
}
run(check,setup).catch(error=>{console.error(error.stack||error);process.exitCode=1});
