'use strict';
const A=require('node:assert/strict');
const H=require('./p15-harness.cjs');
const {NextRequest}=require('next/server');
const {randomBytes,createECDH}=require('node:crypto');
const origin='https://dmp-projeto-oficial.onrender.com';
const token=randomBytes(32).toString('hex');
const refresh=randomBytes(32).toString('base64url');
const endpoint='https://fcm.googleapis.com/fcm/send/'+randomBytes(48).toString('base64url')+':'+randomBytes(75).toString('base64url');
const curve=createECDH('prime256v1');curve.generateKeys();
const sub={endpoint,keys:{auth:randomBytes(16).toString('base64url'),p256dh:curve.getPublicKey('base64url')}};
async function test(){
 const web=await import('web-push');
 const key=web.generateVAPIDKeys(),sent=[];
 let code=201,active=false,saved=false,ok=true,permitted=true;
 const loader=H.loader({
  'web-push':{...web,sendNotification:async(subscription,payload,opts)=>{
    // Real library encryption and signing. This test never contacts the push service.
    const req=web.generateRequestDetails(subscription,payload,opts);
    A.equal(req.method,'POST');A.match(req.headers.Authorization,/^vapid /);
    A.equal(req.headers['Content-Encoding'],'aes128gcm');A.ok(req.headers.TTL>0 && req.headers.TTL<=120);
    A.ok(req.body.length>100);A.ok(!req.body.includes(Buffer.from(payload)));
    const content=JSON.parse(payload);A.deepEqual(Object.keys(content).sort(),['day','kind','until']);
    sent.push(content.kind);
    if(code!==201)throw {statusCode:code};
    return {statusCode:code};
  }},
  '@/lib/db':{pool:{}},
  '@/lib/auth-attempts':{reserveAuthAttempt:async scope=>permitted && scope==='push-test94'},
  '@/lib/auth':{browserMutationAllowed:()=>true,isAuthorized:async req=>ok && req.cookies.get('dmp_session')?.value===token},
  '@/lib/google-calendar':{googleConfigured:()=>true},
  '@/lib/notifications94/store':{
   ready94:async()=>{},signing94:async()=>key,
   status94:async(hash,connected)=>({publicKey:key.publicKey,connected,active}),
   enable94:async(hash,cred,subscription,prefs)=>{
    A.notEqual(hash,token);A.equal(cred,refresh);A.deepEqual(subscription,sub);
    A.deepEqual(prefs,settings);saved=true;active=true;return true;
   }
  },
  '@/lib/notifications94/disconnect':{disconnect94:async()=>{active=false}}
 });
 const api=loader('app/api/settings/notifications/route.ts'),{subscription94}=loader('lib/notifications94/push.ts');
 const settings={...loader('lib/notifications94/policy.ts').defaults94,first:true};
 A.deepEqual(subscription94({...sub,extra:true}),sub);
 for(const end of ['https://example.invalid/x','http://fcm.googleapis.com/fcm/send/test','https://fcm.googleapis.com:81/wp/aaaa',
   endpoint+'?q=1',endpoint+'#x',endpoint.replace('googleapis.com/','googleapis.com.invalid/'),endpoint.replace('https://','https://someone@')])
    A.equal(subscription94({...sub,endpoint:end}),null);
 A.equal(subscription94({...sub,keys:{auth:sub.keys.auth,p256dh:'wrong'}}),null);
 async function call(body,status=200,site='same-origin',connected=true){
  const req=new NextRequest(origin+'/api/settings/notifications',{
   method:body?'POST':'GET',headers:{origin,'sec-fetch-site':site,'content-type':'application/json',
    cookie:'dmp_session='+token+(connected?'; dmp_google_refresh='+refresh:'')},
   ...(body?{body:JSON.stringify(body)}:{})
  });
  const res=await api[req.method](req);A.equal(res.status,status);A.match(res.headers.get('cache-control'),/no-store/);
  const out=await res.json(); for(const value of [token,refresh,endpoint,key.privateKey,sub.keys.auth])A.ok(!JSON.stringify(out).includes(value));
  return out;
 }
 const probe={action:'test',subscription:sub,body:'ignore',url:'https://invalid.test'};
 const save={action:'save',subscription:sub,prefs:settings};
 ok=false;await call(null,401);await call(probe,401);ok=true;
 await call(probe,403,'cross-site');await call({action:'save'},400);
 await call({...save,prefs:{...settings,days:[]}},400);await call(save,409,'same-origin',false);
 A.equal((await call(null)).active,false);A.equal(saved,false);A.equal(sent.length,0);
 A.equal((await call(probe)).active,false);A.equal(saved,false);
 A.equal((await call(save)).active,true);A.equal(saved,true);
 A.equal((await call(probe)).active,true);
 permitted=false;await call(probe,429);permitted=true;
 A.deepEqual(sent,['test','test']);code=410;await call(probe,502);code=503;await call(probe,502);
 A.equal((await call({action:'disable'})).active,false);
 console.log('PASS P94 ENVIO • autorização, origem, assinatura local, destino, teste separado, cota, falhas e desativação.');
}
test().catch(e=>{console.error(e);process.exitCode=1});
