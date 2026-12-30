'use strict';
// All network operations, including the extra appointment, run inside the P63 fixture.
const assert=require('node:assert/strict');
const run=require('./p63-home.cjs');

function setup(mode){
  const db=window.__data,cal=db['/api/google/calendar'],Clock=Date;
  const stamp=mode==='kids2'?'2027-01-01T01:30:00Z':'2026-12-15T18:30:00-03:00';
  let now=Clock.parse(stamp);
  window.Date=class extends Clock{
    constructor(...parts){super(...(parts.length?parts:[now]))}
    static now(){return now}
  };
  window.time84=stamp=>{now=Clock.parse(stamp)};
  const appointment=(id,day,start,end)=>({id,summary:'Pilates',start:day+'T'+start+'-03:00',end:day+'T'+end+'-03:00'});
  if(mode==='kids0')cal.events=cal.events.filter(e=>e.id!=='all-day');
  if(mode==='kids1')cal.events=[appointment('other-day','2026-12-18','09:00:00','09:45:00')];
  if(mode==='kids2')cal.events=[appointment('new-year','2027-01-01','06:30:00','07:30:00')];
  if(mode==='kids3')cal.events=[];
  if(mode==='kids4')cal.events=[appointment('day-end','2026-12-15','18:00:00','18:30:02'),
    appointment('next-day','2026-12-16','08:00:00','09:00:00')];
  const orig=window.fetch;
  window.fetch=async(input,opts={})=>{
    const path=new URL(input.url||input,location.href).pathname;
    if(path==='/api/google/events'&&opts.method==='POST'){
      const event={...JSON.parse(opts.body),id:'fit84'};
      cal.events.push(event);
      window.fit84=event.start;
      return Response.json({ok:true,event});
    }
    if(path==='/api/google/calendar'&&mode==='kids5')return Response.json({}, {status:503});
    return orig(input,opts);
  };
}
async function check({resize,start,visible,wait,inspect,click,shot,runJS}){
  const rail='.desktop-agenda-rail ',head=rail+'[data-rail84-date]',actions=rail+'[data-rail84-actions] button';
  const stats=()=>inspect(()=>{
    const root=document.querySelector('.agenda-rail-scroll');
    const banner=root.querySelector('[data-rail84-date]');
    const box=e=>e.getBoundingClientRect(),css=e=>getComputedStyle(e);
    const buttons=[...root.querySelectorAll('[data-rail84-actions] button')];
    const card=root.querySelector('article'),first=box(card),controls=box(buttons[0]);
    return {
      date:banner.querySelector('time').dateTime,
      heading:banner.querySelector('span').textContent.trim(),
      first:card.dataset.eventId,
      labels:buttons.map(b=>b.textContent),
      above:box(banner).bottom<=first.top+1&&first.bottom<=controls.top+1,
      contrast:box(banner.querySelector('svg')).width>0&&css(banner).backgroundColor==='rgb(21, 75, 62)'&&css(banner.querySelector('time')).color==='rgb(255, 255, 255)',
      fits:[root,banner,...buttons].every(e=>e.scrollWidth<=e.clientWidth+1)&&banner.scrollHeight<=banner.clientHeight+1&&box(banner).height>=32,
      usable:buttons.every(b=>{const r=box(b);return r.height>=28&&Math.abs(r.y-controls.y)<=1&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}),
      emptyToday:!!root.querySelector('.agenda-rail-day-empty'),errors:window.errors
    };
  });
  for(const width of [1000,1536]){
    await resize(width,800);
    await start('kids0');
    await visible(rail+'[data-event-id="mid"]');
    await visible(head);
    assert.deepEqual(await stats(),{date:'2026-12-16',heading:'Amanhã',first:'mid',
      labels:['Ver hoje','+ Encaixe hoje'],above:true,contrast:true,fits:true,usable:true,emptyToday:false,errors:[]});
    await shot('Foco84-'+width);
  }
  await click(actions,1);
  await visible('.modal input[type=date]');
  assert.equal(await runJS('document.querySelector(".modal input[type=date]").value'),'2026-12-15');
  await inspect(()=>{
    const form=document.querySelector('.modal form');
    function edit(input,value){
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,value);
      input.dispatchEvent(new Event('input',{bubbles:true}));
      input.dispatchEvent(new Event('change',{bubbles:true}));
    }
    edit(form.querySelector('input:not([type])'),'Pilates');
    const times=form.querySelectorAll('input[type=time]');
    edit(times[0],'19:00');edit(times[1],'20:00');
  });
  await click('.modal form button.primary');
  await visible(rail+'[data-event-id="fit84"]');
  assert.equal(await runJS('window.fit84'),'2026-12-15T19:00:00-03:00');
  await visible(rail+'.agenda-rail-day .agenda-rail-encaixe');
  assert.equal(await runJS('document.querySelectorAll("[data-rail84-date],[data-rail84-actions]").length'),0);
  await start('kids1');await visible(rail+'[data-event-id="other-day"]');
  assert.match(await runJS('document.querySelector(".agenda-rail-scroll").innerText'),/Sem horários amanhã\.[\s\S]*sexta-feira[\s\S]*18 dez/i);
  await shot('Foco84-sem-horarios');
  await start('kids2');await visible(rail+'[data-event-id="new-year"]');
  assert.equal((await stats()).date,'2027-01-01');
  await click(actions);
  await visible('main[data-desk=agenda] input[aria-label="Data da agenda"]');
  assert.equal(await runJS('document.querySelector(\'input[aria-label="Data da agenda"]\').value'),'2026-12-31');
  assert.equal(await runJS('history.state.dmpQueries.calendarRange'),'day');
  await start('kids3');await visible(actions);
  await wait('document.querySelector(".agenda-rail-scroll").innerText.includes("Sem horários amanhã.")');
  assert.equal(await runJS('document.querySelectorAll(".agenda-rail-scroll article").length'),0);
  await start('kids4');await visible(rail+'[data-event-id="day-end"]');
  await runJS('window.time84("2026-12-15T18:30:03-03:00")');
  await visible(head);
  assert.equal((await stats()).first,'next-day');
  await start('kids5');
  await wait('document.querySelector(".agenda-rail-scroll").innerText.includes("Agenda indisponível.")');
  assert.doesNotMatch(await runJS('document.querySelector(".agenda-rail-scroll").innerText'),/Sem horários amanhã/);
  await resize(390,844);await start('kids0');
  assert.equal(await runJS('document.querySelectorAll("[data-rail84-date],[data-rail84-actions]").length'),0);
  console.log('PASS P84 • lateral, fim de horário, ano novo, falha, dias livres, encaixe e retorno a hoje.');
}
run(check,setup).catch(error=>{console.error(error.stack||error);process.exitCode=1});
