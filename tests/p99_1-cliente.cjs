'use strict';
const A = require('node:assert/strict');
const H = require('./p15-harness.cjs');
const saved = new Map(['window','navigator','Notification'].map(k => [k,Object.getOwnPropertyDescriptor(globalThis,k)]));
function expose(key,value) { Object.defineProperty(globalThis,key,{value,configurable:true}); }

async function test() {
  const calls = [];
  const bytes = new Uint8Array(65).fill(4);
  const publicKey = Buffer.from(bytes).toString('base64url');
  const data = {endpoint:'https://example.invalid/test',keys:{auth:'test',p256dh:'test'}};
  const prior = {
    options:{applicationServerKey:bytes.buffer}, toJSON:()=>({...data,extra:'unused'}),
    unsubscribe:async()=>{calls.push('unsubscribe');return true;}
  };
  const manager = {
    async getSubscription(){calls.push('get');return prior;},
    async subscribe(options){
      calls.push('subscribe');
      A.deepEqual(options,{applicationServerKey:bytes,userVisibleOnly:true});
      return prior;
    }
  };
  const active = {state:'activated'};
  const registration = {active,pushManager:manager};
  const permissions = {permission:'granted',requestPermission:async()=>{calls.push('permission');return 'default';}};
  expose('Notification', permissions);
  expose('window',{isSecureContext:true,PushManager:class{},Notification:permissions,setTimeout,clearTimeout});
  expose('navigator',{serviceWorker:{
    async register(file,options) {
      calls.push('register');
      A.equal(file,'/dmp-push94.js');
      A.deepEqual(options,{scope:'/avisos-dmp/',updateViaCache:'none'});
      return registration;
    }
  }});
  const {subscribe94} = H.loader()('components/settings/notificationClient94.ts');
  async function check(refresh,updates){
    calls.length = 0;
    const result = await subscribe94(publicKey,refresh);
    A.deepEqual(result,data);
    A.deepEqual(calls,['register',...(updates?['update']:[]),'get','subscribe']);
  }
  // Test on a browser with an existing subscription, including failed and slow updates.
  await check(true,false);
  for(const update of [async()=>registration,async()=>{throw Error();},()=>{throw Error();},()=>new Promise(()=>{})]){
    registration.update=()=>{calls.push('update');return update();};
    await check(undefined,false);
    await check(false,false);
    await check(true,true);
  }
  registration.installing={state:'installing'};
  await check(true,false);
  registration.installing=null;
  registration.waiting={state:'installed'};
  await check(true,false);
  registration.waiting=null;
  // First subscription must wait for activation.
  registration.active=null;
  registration.installing={
    state:'installing',
    addEventListener(name,callback) {
      A.equal(name,'statechange');
      queueMicrotask(()=>{ this.state='activated';registration.active=this;registration.installing=null;callback(); });
    },
    removeEventListener(name){ A.equal(name,'statechange'); }
  };
  await check(true,false);
  A.equal(registration.active.state,'activated');
  calls.length=0;
  permissions.permission='denied';
  await A.rejects(subscribe94(publicKey,true),/bloqueadas/);
  A.deepEqual(calls,[]);
  permissions.permission='default';
  await A.rejects(subscribe94(publicKey,true),/Permitir/);
  A.deepEqual(calls,['permission']);
  A.match(H.read('components/settings/Notifications94.tsx'),/subscribe94\(saved\.publicKey, action === "watchTest"\)/);
  A.match(H.read('components/settings/Review99.tsx'),/“Teste do relógio” ou “Aviso de teste”/);
  console.log('PASS P99.1 CLIENTE • inscrição preservada, atualização opcional, ativação e permissões.');
}
test().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>{
  for(const [key,desc] of saved) {
    if (desc) Object.defineProperty(globalThis,key,desc);
    else delete globalThis[key];
  }
});
