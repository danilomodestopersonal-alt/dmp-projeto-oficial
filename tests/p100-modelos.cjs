'use strict';
const A = require('node:assert/strict');
const H = require('./p15-harness.cjs');
const tick = () => new Promise(r => setImmediate(r));
const t1 = '2027-01-01T10:00:00.000Z', t2 = '2027-01-01T10:01:00.000Z';
const sample = [{id:'demo',name:'Exemplo',exercises:[]}];

// Render the real hook with explicit effect lifecycles and an isolated transport.
function fixture() {
  const slots = [], requests = [];
  let index = 0;
  const hooks = {
    useState(initial) {
      const i = index++;
      if (!(i in slots)) slots[i] = initial;
      return [slots[i], value => { slots[i] = value; }];
    },
    useRef(initial) { return slots[index++] ??= {current:initial}; },
    useEffect(run, deps) {
      const i = index++, last = slots[i];
      if (last && deps.every((v,j)=>Object.is(v,last.deps[j]))) return;
      last?.clean?.();
      slots[i] = {deps,clean:run()};
    }
  };
  const fetch = (url, options) => new Promise(resolve => {
    requests.push({url,options,method:options.method || 'GET',
      reply(body,status=200) { resolve(Response.json(body,{status})); }});
  });
  const {useWorkoutTemplates100} = H.loader({react:hooks},fetch)('lib/use-workout-templates100.ts');
  return {requests, render(active=true){ index=0; return useWorkoutTemplates100(active); }};
}
async function run() {
  const source = H.read('components/DmpApp.tsx');
  A.match(source,/useWorkoutTemplates100<PersonalWorkoutTemplate>\(view === "workout-editor"\)/);
  A.match(source,/view === "workout-editor" \? buildExerciseCatalog/);
  A.doesNotMatch(source,/fetch\(["']\/api\/workout-templates/);
  const {render,requests:r} = fixture();
  A.equal(await render(false).save(sample),false);
  A.equal(r.length,0);
  A.equal(await render().save(sample),false);
  A.equal(r[0].url,'/api/workout-templates');
  A.equal(r[0].options.cache,'no-store');
  render(false);
  A.ok(r[0].options.signal.aborted);
  render();
  r[1].reply({ok:true,data:sample,updatedAt:t1});
  r[0].reply({ok:true,data:[],updatedAt:null});
  await tick();
  A.deepEqual(render().items,sample);
  render(false);
  const editor = render();
  A.equal(editor.ready,true);
  A.equal(await editor.save(editor.items),false);
  A.deepEqual(r.map(x=>x.method),['GET','GET']);
  const edited = [{...sample[0],name:'Renomeado'}];
  const first = editor.save(edited);
  A.equal(await editor.save([]),false);
  A.equal(render().ready,false);
  A.equal(r[2].method,'PUT');
  A.equal(r[2].options.headers['X-DMP-Expected-Updated-At'],t1);
  A.deepEqual(JSON.parse(r[2].options.body),edited);
  render(false); // Leaving the editor cannot cancel a pending explicit save.
  r[2].reply({ok:true,updatedAt:t2});
  A.equal(await first,true);
  A.deepEqual(render().items,edited);
  const deletion = render().save([]);
  A.equal(r[3].options.headers['X-DMP-Expected-Updated-At'],t2);
  r[3].reply({ok:false},409);
  A.equal(await deletion,false);
  A.match(render().error,/bloqueada/);
  A.equal(await render().save(sample),false);
  A.equal(r.length,4);
  render().retry(); render();
  A.equal(r[4].method,'GET');
  r[4].reply({ok:true,data:[],updatedAt:null});
  await tick();
  const creation = render().save(sample);
  A.equal(r[5].options.headers['X-DMP-Expected-Updated-At'],undefined);
  r[5].reply({ok:true}); // An unconfirmed version requires re-reading.
  A.equal(await creation,false);
  A.equal(render().ready,false);
  for (const [status,body] of [[401,{}],[500,{}],[200,{ok:true,data:null,updatedAt:t1}],[200,{ok:true,data:sample,updatedAt:null}]]) {
    const bad = fixture();
    bad.render();
    bad.requests[0].reply(body,status);
    await tick();
    A.ok(bad.render().error);
    A.equal(await bad.render().save([]),false);
    A.equal(bad.requests.length,1);
  }
  console.log('PASS P100 MODELOS • leitura só no editor, alterações explícitas, versões, conflito e retomada.');
}
run().catch(e=>{console.error(e);process.exitCode=1;});
