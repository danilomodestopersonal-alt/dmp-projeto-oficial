'use strict';
// Static production build, in-memory fixture and generated solid-color JPEGs.
const assert = require('node:assert/strict');
const run = require('./p63-home.cjs');

function setup() {
  const roster = window.__data['/api/data'].data;
  const names = ['AAA Silva','AAB Melo','AAC Lopes','AAD Castro','AAE Souza','AAF Nome '+ 'Comprido'.repeat(7)];
  names.forEach((name,i) => { roster[i].name = name; });
  const jpeg = color => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 320;
    const context = canvas.getContext('2d');
    context.fillStyle = color;
    context.fillRect(0,0,320,320);
    return canvas.toDataURL('image/jpeg');
  };
  const state = window.photos83 = {
    db: {demo0:jpeg('#007566'),demo1:jpeg('#1767a7')},
    reads: [], busy:0, peak:0, unexpected:[]
  };
  const original = window.fetch.bind(window);
  window.fetch = async (url,opts={}) => {
    const u = new URL(url.url||url,location.href);
    if (u.pathname !== '/api/students/photo') return original(url,opts);
    if ((opts.method||'GET') !== 'GET' || opts.cache !== 'no-store') state.unexpected.push('request');
    const id = u.searchParams.get('studentId');
    state.reads.push(id);
    state.peak = Math.max(state.peak, ++state.busy);
    try {
      const photo = state.db[id] || null;
      await new Promise((resolve,reject) => {
        const timer = setTimeout(resolve,55);
        opts.signal.addEventListener('abort',() => {
          clearTimeout(timer);
          reject(new DOMException('cancelled','AbortError'));
        }, {once:true});
      });
      if (id === 'demo3') return Response.json({ok:true,studentId:'demo0',photo:state.db.demo0,revision:'wrong'});
      if (id === 'demo4') return Response.json({ok:false},{status:503});
      return Response.json({ok:true,studentId:id,photo,revision:photo?'v1':'none'});
    } finally { state.busy--; }
  };
}

async function check({start,resize,visible,click,wait,inspect,runJS,shot,mouse,touch,delay}) {
  const avatar = '[data-directory-photo]';
  const card = '.compact-student-card';
  const first = 'document.querySelector("[data-directory-photo]")';
  const second = 'document.querySelectorAll("[data-directory-photo]")[1]';
  async function hit(selector,index,desktop) {
    await inspect(([s,i]) => document.querySelectorAll(s)[i].scrollIntoView({block:'center'}),[selector,index]);
    await delay(120);
    const point = await inspect(([s,i]) => {
      const b = document.querySelectorAll(s)[i].getBoundingClientRect();
      return [b.left+b.width/2,b.top+b.height/2];
    },[selector,index]);
    await (desktop ? mouse : touch)(...point);
    await visible('[data-notebook-head] h1');
  }
  for (const width of [1366,390]) {
    const desktop = width >= 1000;
    await resize(width,850);
    await start('kids3');
    assert.equal(await runJS('photos83.reads.length'),0);
    await click('.dashboard-nav-item[aria-label="Alunos"]');
    await visible(avatar+' img');
    await wait(first+'.querySelector("img")?.naturalWidth===320 && '+second+'.querySelector("img")?.naturalWidth===320');
    assert.ok(await runJS(first+'.querySelector("img").src===photos83.db.demo0 && '+second+'.querySelector("img").src===photos83.db.demo1'));
    await wait('photos83.busy===0');
    assert.ok(await runJS('photos83.peak<=3 && new Set(photos83.reads).size<document.querySelectorAll("[data-directory-photo]").length'));
    await shot('p83-alunos-'+width);
    for (const size of (desktop ? [1366,1000] : [390,320])) {
      await resize(size,850);
      const issues = await inspect(() => {
        const errors = [], desk = innerWidth >= 1000;
        if (document.documentElement.scrollWidth > innerWidth+1) errors.push('horizontal');
        for (const row of document.querySelectorAll('.compact-student-card')) {
          const photo = row.querySelector('[data-directory-photo]').getBoundingClientRect();
          const name = row.querySelector('.student-card-headline strong').getBoundingClientRect();
          if (photo.width < (desk?40:48) || photo.width !== photo.height || photo.right>name.left+1) errors.push('photo');
          const buttons = [...row.querySelectorAll('.compact-card-actions button')].map(b=>b.getBoundingClientRect());
          if (buttons.length!==4 || buttons[0].top!==buttons[1].top ||
              (desk ? buttons[2].top!==buttons[0].top : buttons[2].top<buttons[0].bottom)) errors.push('actions');
          if (row.scrollWidth>row.clientWidth+1) errors.push('overflow');
        }
        return errors;
      });
      assert.deepEqual(issues,[],size+' px '+JSON.stringify(issues));
    }
    await resize(width,850);
    await inspect(sel=>document.querySelectorAll(sel)[4].scrollIntoView({block:'center'}),card);
    await wait('photos83.reads.includes("demo4") && photos83.busy===0');
    assert.deepEqual(await inspect(s => [...document.querySelectorAll(s)].slice(2,5).map(e=>e.innerText),avatar),['AL','AC','AS']);
    await hit(avatar,0,desktop);
    assert.equal(await runJS('document.querySelector("[data-notebook-head] h1").textContent'),'AAA Silva');
    await wait('document.querySelector("button[data-student-photo] img")?.src===photos83.db.demo0');
    await runJS('photos83.db.demo0=photos83.db.demo1;true');
    await click('[data-notebook-head] button[title="Voltar"]');
    await visible(avatar);
    await inspect(sel=>document.querySelector(sel).scrollIntoView({block:'center'}),avatar);
    await wait(first+'?.querySelector("img")?.src===photos83.db.demo1');
    await runJS('delete photos83.db.demo0;window.dispatchEvent(new Event("focus"));true');
    await wait('photos83.busy===0 && '+first+'.innerText==="AS"');
    await hit('.student-card-headline strong',1,desktop);
    assert.equal(await runJS('document.querySelector("[data-notebook-head] h1").textContent'),'AAB Melo');
    await wait('document.querySelector("button[data-student-photo] img")?.src===photos83.db.demo1');
    assert.deepEqual(await runJS('[...photos83.unexpected,...window.errors]'),[]);
    console.log('PASS P83 Alunos '+width+' px • fotos, iniciais, erros, carregamento sob demanda e abertura do Caderno.');
  }
}
run(check,setup).catch(error=>{console.error(error.stack||error);process.exitCode=1;});
