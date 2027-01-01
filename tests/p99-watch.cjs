'use strict';
// Render components with in-memory state. No Android device, network, timer or account.
const A=require('node:assert/strict'),H=require('./p15-harness.cjs');
const {renderToStaticMarkup}=require('react-dom/server');
const originalUA=Object.getOwnPropertyDescriptor(globalThis,'navigator');
const setUA=userAgent=>Object.defineProperty(globalThis,'navigator',{configurable:true,value:{userAgent}});
function view(props){
 const state=[];let index=0;
 const hooks={useState(initial){
   const i=index++;
   if(!(i in state))state[i]=initial;
   return [state[i],v=>state[i]=v];
 },useRef(initial){
   const i=index++;
   return state[i]??={current:initial};
 }};
 const {Review99}=H.loader({react:hooks})('components/settings/Review99.tsx');
 const render=()=>{index=0;return Review99(props)};
 function find(name,value){
   function walk(el) {
     if(Array.isArray(el))return el.map(walk).find(Boolean);
     if(!el?.props)return;
     if(Object.hasOwn(el.props,name)&&(value===undefined||el.props[name]===value))return el.props;
     return walk(el.props.children);
   }
   return walk(render());
 }
 const click=(name,value)=>{
   const button=find(name,value);
   A.ok(button&&!button.disabled,name);
   return button.onClick();
 };
 return {click,find,html:()=>renderToStaticMarkup(render())};
}
async function run(){
 const load=H.loader();
 const {widgetReturn}=load('lib/widget/links.ts');
 const path='/app?avisos=1&teste=relogio';
 A.equal(widgetReturn(path),path);A.equal(widgetReturn('/app?avisos=1'),'/app?avisos=1');
 for(const invalid of [path+'&x=1',path+'#a','//example.invalid'+path,'/app?teste=relogio','/app?avisos=1&teste=x'])A.equal(widgetReturn(invalid),'/app');
 const {defaults94}=load('lib/notifications94/policy.ts');
 let calls=0,accept;
 const saved={active:true,prefs:{...defaults94,first:true}};
 const base={busy:false,blocked:false,dirty:true,saved,fromWatch:false,
   send:()=>new Promise(resolve=>{calls++;accept=resolve})};
 setUA('Windows NT 10.0');
 const desktop=view(base);desktop.click('data-watch99');
 A.match(desktop.html(),/celular Android/);A.ok(!desktop.find('data-send99'));
 A.equal(calls,0);
 setUA('Mozilla/5.0 (Linux; Android 15) Chrome Mobile');
 const blocked=view({...base,blocked:true});blocked.click('data-watch99');
 A.ok(!blocked.find('data-send99'));
 const panel=view(base);
 A.equal(panel.find('data-count99')['data-count99'],1);
 A.match(panel.html(),/alterações sem salvar/);
 panel.click('data-expand99');A.match(panel.html(),/Início do dia/);
 panel.click('data-watch99');A.match(panel.html(),/10 segundos/);
 const action=panel.find('data-send99').onClick;
 const pending=action();await action();A.equal(calls,1);
 A.match(panel.html(),/Bloqueie/);
 accept();await pending;
 A.match(panel.html(),/Onde apareceu/);
 A.doesNotMatch(panel.html(),/funcionou neste teste/);
 panel.click('data-result99','phone');A.match(panel.html(),/Galaxy Wearable/);
 panel.click('data-retry99');A.ok(panel.find('data-send99'));
 for(const key of ['watch','none']){
   const opened=view({...base,fromWatch:true});
   A.ok(opened.find('data-result99',key));A.doesNotMatch(opened.html(),/funcionou neste teste/);
   opened.click('data-result99',key);
   A.match(opened.html(),key==='watch'?/confirmou o aviso no relógio/:/conferir o celular/);
 }
 const error=view({...base,send:async()=>{throw Error('Teste indisponível.')}});
 error.click('data-watch99');await error.click('data-send99');
 A.match(error.html(),/Teste indisponível/);A.ok(!error.find('data-result99'));
 A.ok(error.find('data-send99'));A.equal(calls,1);
 console.log('PASS P99 WATCH • celular e notebook, bloqueio, teste, falha, reenvio manual, confirmação e atalho.');
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{
 if(originalUA)Object.defineProperty(globalThis,'navigator',originalUA);
 else delete globalThis.navigator;
});
