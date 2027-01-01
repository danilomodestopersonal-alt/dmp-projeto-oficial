import {readKeys93, recover93, grant93, hash93, saveKeys93} from "@/lib/key-state93";
import {hashPassword,needsPasswordUpgrade,verifyPassword} from "@/lib/password";
import {NextRequest,NextResponse} from "next/server";
import {pool} from "@/lib/db";
import {browserMutationAllowed,createSession,ensureSessionTable,sessionCookieOptions} from "@/lib/auth";
import {reserveAuthAttempt} from "@/lib/auth-attempts";
import {denied98,login98} from "@/lib/notifications94/security98";
import type {PoolClient} from "pg";
export const runtime="nodejs";
const DATA_ID="access_v1";
const reply=(message:string,status:number,headers:Record<string,string>={})=>NextResponse.json({message},{status,headers:{"Cache-Control":"no-store",...headers}});
export async function POST(request:NextRequest){
  if(!browserMutationAllowed(request))return reply("Origem inválida.",403);
  let db:PoolClient|undefined;
  let notify:(()=>Promise<void>)|undefined;
  try{
    const body=await request.json().catch(()=>null);
    if(!body||typeof body.email!=="string"||typeof body.password!=="string"||
      body.email.length>320||!body.password.length||Buffer.byteLength(body.password,"utf8")>4096)
      return reply("E-mail ou senha inválidos.",400);
    const email=body.email.trim().toLowerCase(),password=body.password;
    if(!await reserveAuthAttempt("login"))return reply("Aguarde um minuto antes de tentar novamente.",429,{"Retry-After":"60"});
    await ensureSessionTable();
    db=await pool.connect();
    await db.query("BEGIN");
    const row=(await db.query("SELECT payload FROM dmp_data WHERE id = $1 FOR UPDATE",[DATA_ID])).rows[0]?.payload;
    if(!row?.email||typeof row.passwordHash!=="string"||!await verifyPassword(password,row.passwordHash)||email!==String(row.email).toLowerCase()){
      await db.query("ROLLBACK");
      notify=denied98;
      return reply("E-mail ou senha inválidos.",401);
    }
    const keys=readKeys93(row);
    if(keys.protected && !recover93(keys,body.recoveryCode)){
      await db.query("ROLLBACK");
      if(typeof body.recoveryCode==="string" && body.recoveryCode.trim())notify=denied98;
      const message=body.recoveryCode?"Código inválido ou já utilizado. Use outro código ou a chave de acesso.":"Use a chave de acesso ou informe um código de recuperação.";
      return NextResponse.json({message,recoveryRequired:true},{status:403,headers:{"Cache-Control":"private, no-store"}});
    }
    if(needsPasswordUpgrade(row.passwordHash)){
      await db.query("UPDATE dmp_data SET payload=payload||$2::jsonb,updated_at=NOW() WHERE id=$1",[DATA_ID,JSON.stringify({passwordHash:await hashPassword(password)})]);
    }
    const token=await createSession(db,request.cookies.get("dmp_session")?.value);
    if(keys.protected){
      grant93(keys,hash93(token));
      await saveKeys93(db,keys);
    }
    await db.query("COMMIT");
    const response=NextResponse.json({user:{id:"dmp-user",name:"Danilo Modesto",email}},{headers:{"Cache-Control":"no-store"}});
    response.cookies.set("dmp_session",token,sessionCookieOptions);
    notify=()=>login98(request,response,keys.protected);
    return response;
  }catch{
    if(db)await db.query("ROLLBACK").catch(()=>{});
    console.error("Falha ao concluir login.");
    return reply("Não foi possível entrar.",503);
  }finally{
    db?.release();
    if(notify)try{await notify();}catch{}
  }
}
