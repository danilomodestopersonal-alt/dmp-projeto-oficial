import {hashPassword,verifyPassword} from "@/lib/password";
import {NextRequest,NextResponse} from "next/server";
import {pool} from "@/lib/db";
import {isAuthorized,isValidSessionToken,ensureSessionTable,createSession,sessionCookieOptions} from "@/lib/auth";
import {reserveAuthAttempt} from "@/lib/auth-attempts";
import {alert98,snapshot98,type Snapshot98} from "@/lib/notifications94/security98";
import type {PoolClient} from "pg";
export const runtime="nodejs";
const DATA_ID="access_v1";
const reply=(message:string,status:number,headers:Record<string,string>={})=>NextResponse.json({message},{status,headers:{"Cache-Control":"no-store",...headers}});
export async function GET(request:NextRequest){
  if(!await isAuthorized(request))return reply("Sessão inválida.",401);
  const row=(await pool.query("SELECT payload FROM dmp_data WHERE id=$1",[DATA_ID])).rows[0]?.payload;
  if(!row?.email||!row?.passwordHash)return reply("Acesso não configurado.",409);
  return NextResponse.json({email:String(row.email).toLowerCase()},{headers:{"Cache-Control":"no-store"}});
}
export async function PUT(request:NextRequest){
  let db:PoolClient|undefined;
  let confirmed:Snapshot98|undefined;
  try{
    if(!await isAuthorized(request))return reply("Sessão inválida. Entre novamente no DMP.",401);
    const body=await request.json().catch(()=>null);
    if(!body||typeof body.email!=="string"||typeof body.currentPassword!=="string"||typeof body.newPassword!=="string")return reply("Dados de acesso inválidos.",400);
    const email=body.email.trim().toLowerCase(),currentPassword=body.currentPassword,newPassword=body.newPassword;
    if(!email||email.length>320||!currentPassword||Buffer.byteLength(currentPassword,"utf8")>4096||newPassword.length<12||Buffer.byteLength(newPassword,"utf8")>4096)return reply("Informe o login, a senha atual e uma nova senha de pelo menos 12 caracteres.",400);
    if(!await reserveAuthAttempt("change-access"))return reply("Aguarde um minuto antes de tentar novamente.",429,{"Retry-After":"60"});
    await ensureSessionTable();
    db=await pool.connect();
    await db.query("BEGIN");
    // Serializes credential changes with new login sessions. Recheck the
    // current session after locking, since another request may have revoked it.
    const row=(await db.query("SELECT payload FROM dmp_data WHERE id=$1 FOR UPDATE",[DATA_ID])).rows[0]?.payload;
    if(!await isValidSessionToken(request.cookies.get("dmp_session")?.value,db)){
      await db.query("ROLLBACK");return reply("Sessão inválida.",401);
    }
    if(!row?.passwordHash||!await verifyPassword(currentPassword,row.passwordHash)){
      await db.query("ROLLBACK");return reply("Senha atual inválida.",401);
    }
    await db.query("UPDATE dmp_data SET payload=payload||$2::jsonb,updated_at=NOW() WHERE id=$1",[DATA_ID,JSON.stringify({email,passwordHash:await hashPassword(newPassword)})]);
    const pending=await snapshot98(db,"securityPassword");
    await db.query("DELETE FROM dmp_sessions");
    const token=await createSession(db);
    await db.query("COMMIT");
    confirmed=pending;
    const response=NextResponse.json({ok:true,email},{headers:{"Cache-Control":"no-store"}});
    response.cookies.set("dmp_session",token,sessionCookieOptions);
    return response;
  }catch{
    if(db)await db.query("ROLLBACK").catch(()=>{});
    return reply("Não foi possível atualizar o acesso.",503);
  }finally{
    db?.release();
    if(confirmed)try{await alert98("securityPassword",confirmed);}catch{}
  }
}
