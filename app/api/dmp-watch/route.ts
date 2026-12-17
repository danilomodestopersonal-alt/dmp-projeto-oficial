import {NextRequest,NextResponse} from "next/server";
import {pool} from "@/lib/db";
import {isAuthorized} from "@/lib/auth";
import {authorize,decryptGoogle,sameOrigin} from "@/lib/widget/devices";
import {dailyGoogle} from "@/lib/widget/google-source";
import {widgetNotes} from "@/lib/widget/notes-source";
import {monthRange} from "@/lib/widget/calendar-month";
import {dayKey} from "@/lib/widget/today";
import {approval,challenge,check,commitmentDates,decodeTicket,Deny,granted,issue,record,snapshot,validDay} from "@/lib/watch14";
import type {Student} from "@/types/models";
import type {PoolClient} from "pg";
import {randomBytes} from "node:crypto";

export const runtime="nodejs";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"no-store, private","Vary":"Authorization, Cookie","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff"};
const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers});
export async function GET(r:NextRequest){
  if(!r.nextUrl.searchParams.has("ativar"))return reply({version:14,protocol:"dmp-watch-14",active:true,sameDayAttendance:true});
  const nonce=randomBytes(16).toString("hex");
  const page=`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Chamada pelo relógio</title><style nonce="${nonce}">
  body{background:#091b17;color:#eefaf7;font:17px/1.45 system-ui;max-width:25em;margin:8vh auto;padding:24px}b{color:#c3fa24}button{border:0;border-radius:28px;padding:15px 20px;background:#c3fa24;color:#092016;font:bold 17px system-ui}code{font: bold 23px monospace;color:#c3fa24;user-select:all}small{color:#bdd2cb}</style>
  <b>DMP WATCH</b><h1>Chamada pelo pulso</h1>
  <p>Autorize apenas se você pediu a ativação no seu DMP Watch. Confira se o identificador abaixo coincide com o do aplicativo.</p>
  <p id="hint"></p><p>Por até 90 dias, você poderá confirmar presença ou ausência nas aulas Personal em andamento. A ativação pelo app 1.5 também autoriza aulas encerradas no mesmo dia. Você pode revogar o dispositivo no DMP.</p>
  <button id="go">Autorizar este dispositivo</button><p id="info" role="status"></p><code id="key"></code>
  <script nonce="${nonce}">
  const ticket=location.hash.slice(1), field=id=>document.getElementById(id);
  history.replaceState(null,'',location.pathname+'?ativar');
  if(!/^[a-f0-9-]{36}\\.\\d{13}\\.[a-f0-9]{64}\\.[a-f0-9]{64}$/.test(ticket)){
    field('go').hidden=true;field('info').textContent='Inicie a ativação no app DMP Watch.';
  }else field('hint').textContent='Identificador '+ticket.split('.')[2].slice(0,6).toUpperCase();
  field('go').onclick=async()=>{
    field('go').disabled=true;
    try{
      const res=await fetch(location.pathname,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'approve',ticket,afterClass:true})});
      if(!res.ok)throw Error();
      field('go').hidden=true;field('key').textContent=(await res.json()).code;
      field('info').textContent='Copie o código abaixo e cole em Concluir ativação no app DMP Watch. Não compartilhe o código.';
    }catch{
      field('info').textContent='Entre no DMP neste navegador e reinicie a ativação no aplicativo. O pedido dura dez minutos.';
    }
  };
  </script></html>`;
  return new NextResponse(page,{headers:{...headers,"Content-Type":"text/html; charset=utf-8","Content-Security-Policy":"default-src 'none'; script-src 'nonce-"+nonce+"'; style-src 'nonce-"+nonce+"'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"}});
}
async function active(id:string,client:PoolClient|typeof pool=pool){
  const q=await client.query("SELECT id FROM dmp_widget_devices WHERE id=$1 AND name LIKE 'DMP Watch%' AND revoked_at IS NULL AND expires_at>clock_timestamp()"+(client===pool?"":" FOR SHARE"),[id]);
  check(q.rows.length===1,403);
}
export async function POST(r:NextRequest){
  let client:PoolClient|undefined;
  try{
    check(r.headers.get("content-type")?.split(";")[0]==="application/json",400);
    const length=Number(r.headers.get("content-length"));check(length>0&&length<2048,400);
    const raw=await r.text();check(raw.length<2048,400);
    const input=JSON.parse(raw),{op,ticket,day}=input;
    if(op==="approve"){
      check(sameOrigin(r)&&await isAuthorized(r),401);
      const c=decodeTicket(ticket,Date.now());await active(c.id);
      check(!c.afterClass||input.afterClass===true,403);
      return reply({code:approval(ticket)});
    }
    const device=await authorize(r);check(device?.google_cipher,401);
    const id:string=device.id;
    await active(id);
    if(op==="begin")return reply({ticket:challenge(id,input.nonce,Date.now(),input.afterClass===true)});
    if(op==="claim")return reply({grant:issue(id,ticket,input.code,Date.now())});
    const canWrite=granted(id,input.grant,Date.now());
    const canWriteFinished=input.afterClass===true&&granted(id,input.grant,Date.now(),true);
    check(["month","day","mark"].includes(op),400);
    check(input.afterClass===undefined||typeof input.afterClass==="boolean",400);
    if(op==="mark"){
      check(canWrite,403);
      check(!input.afterClass||canWriteFinished,403);
      check(["presence","absence"].includes(input.action)&&/^[0-9a-f]{64}$/.test(input.ref),400);
      check(day===dayKey(new Date())&&Date.now()-input.stamp<120000);
    }
    if(op==="month")check(typeof input.month==="string"&&/^20\d\d-(0[1-9]|1[0-2])$/.test(input.month),400);
    else check(validDay(day),400);
    const range=op==="month"?monthRange(input.month):{start:day,end:day,days:1};
    const [google,notes]=await Promise.all([dailyGoogle(decryptGoogle(device.google_cipher),range.start,range.days),
      op==="mark"?Promise.resolve({items:[],status:"skip"}):widgetNotes(range.start,range.days)]);
    if(op==="mark"){
      client=await pool.connect();await client.query("BEGIN");
      await client.query("SET LOCAL lock_timeout = '3s'");
      await active(id,client);
    }
    const query="SELECT id,payload FROM dmp_data WHERE id=ANY($1::text[]) ORDER BY id"+(client?" FOR UPDATE":"");
    const rows=(await (client||pool).query(query,[["students","kids_v1"]])).rows;
    const students=rows.find(x=>x.id==="students")?.payload as Student[];
    const kids=rows.find(x=>x.id==="kids_v1")?.payload||null;
    check(Array.isArray(students),503);
    const data={students,kids,google,notes:notes.items};
    const partial=notes.status==="unavailable";
    if(op==="month"){
      return reply({month:input.month,dates:commitmentDates(data,range.start,range.end),partial});
    }
    if(op==="day"){
      const result={...snapshot(data,day,id,canWrite,Date.now(),input.afterClass===true,canWriteFinished),canWriteFinished,partial};
      check(Buffer.byteLength(JSON.stringify(result))<84000,413);
      return reply(result);
    }
    check(client&&op==="mark"&&granted(id,input.grant,Date.now(),input.afterClass===true),403);
    const updated=record(data,id,input,Date.now());
    const saved=await client.query("UPDATE dmp_data SET payload=$2,updated_at=NOW() WHERE id=$1",["students",JSON.stringify(updated)]);
    check(saved.rowCount===1,503);
    // A slow commit must not carry a late confirmation into the following day.
    const finalTime=Date.now();
    check(dayKey(new Date(finalTime))===day&&finalTime-input.stamp<120000&&granted(id,input.grant,finalTime,input.afterClass===true));
    await client.query("COMMIT");
    return reply({saved:true,action:input.action,ref:input.ref});
  }catch(err){
    if(client)await client.query("ROLLBACK").catch(()=>{});
    return reply({saved:false},err instanceof Deny?err.status:err instanceof SyntaxError?400:503);
  }finally{client?.release();}
}
