import {NextRequest,NextResponse} from 'next/server';
import type {PoolClient} from 'pg';
import {isAuthorized} from '@/lib/auth';
import {sameOrigin} from '@/lib/widget/devices';
import {pool} from '@/lib/db';
import {GoogleRefreshError,getGoogleAccessToken,setGoogleCookies} from '@/lib/google-calendar';
import {MaintenanceError} from '@/lib/calendar/personal-maintenance';
import {TimeChangeError} from '@/lib/calendar/time-change';
import {agenda89,fix881,apply88,inspectOrFinish862,pending86,pull87,preview86,synchronize86} from '@/lib/schedule86/service';
import {googleApi862} from '@/lib/schedule86/google862';

export const runtime = 'nodejs';
const lock = 'dmp_calendar_time_change';
const json = (body:object,status=200) => NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
const fail = (message:string,status:number) => json({ok:false,message},status);
const unauthorized = () => fail('Entre novamente no DMP.',401);
function errorResponse(error:unknown) {
  if(error instanceof MaintenanceError || error instanceof TimeChangeError) return fail(error.message,error.status);
  if(typeof GoogleRefreshError === 'function' && error instanceof GoogleRefreshError)
    return error.reauth ? fail('Conecte o Google novamente.',401) : fail('Google indisponível. Tente novamente.',503);
  return fail('Não foi possível confirmar a sincronização. Consulte a operação pendente e tente novamente.',502);
}

export async function GET(request:NextRequest) {
  if(!await isAuthorized(request)) return unauthorized();
  try {return json({ok:true,pending:await pending86(pool)});}
  catch(error) {return errorResponse(error);}
}

export async function POST(request:NextRequest) {
  if(!await isAuthorized(request)) return unauthorized();
  if(!sameOrigin(request)) return fail('Origem não autorizada.',403);
  const input = await request.json().catch(()=>null);
  if(!input || !['preview','execute','inspect','finish','pull','apply88','fix881','agenda89'].includes(input.action)) return fail('Pedido inválido.',400);
  if(input.replaceId!==undefined&&(typeof input.replaceId!=='string'||!/^[a-zA-Z0-9-]{16,80}$/.test(input.replaceId)))
    return fail('Identificação da prévia inválida.',400);
  if((input.action === 'execute' || input.action==='apply88' || input.action==='fix881') && (input.confirmed !== true ||
    typeof input.operationId !== 'string' || !/^[a-zA-Z0-9-]{16,80}$/.test(input.operationId) ||
    typeof input.digest !== 'string' || !/^[a-f0-9]{64}$/.test(input.digest)))
    return fail('Confira e confirme a prévia dos horários.',400);

  const special=input.action==='inspect'||input.action==='finish';
  if(special&&(!input.replaceId||input.action==='inspect'&&input.confirmed!==undefined||
    input.action==='finish'&&(input.confirmed!==true||typeof input.digest!=='string'||!/^[a-f0-9]{64}$/.test(input.digest))))
    return fail('Confira a série das 9h antes de confirmar.',400);
  let client:PoolClient|undefined, locked = false;
  let refreshed:Awaited<ReturnType<typeof getGoogleAccessToken>>['refreshed'] = null;
  const getApi = async () => {
    const auth = await getGoogleAccessToken(request);
    if(!auth.accessToken) throw new MaintenanceError('Conecte o Google Agenda nesta sessão.',401);
    refreshed = auth.refreshed;
    return googleApi862(auth.accessToken);
  };
  const finish = (response:NextResponse) => {
    if(refreshed) setGoogleCookies(response,refreshed);
    return response;
  };
  try {
    if(input.action === 'preview') return finish(json({ok:true,preview:await preview86(pool,input.command,await getApi(),input.replaceId)}));
    client = await pool.connect();
    locked = (await client.query('SELECT pg_try_advisory_lock(hashtext($1)) AS locked',[lock])).rows[0]?.locked === true;
    if(!locked) return fail('Outra alteração da agenda está em andamento. Aguarde.',409);
    if(input.action==='agenda89'){
      if(Object.keys(input).length!==1)return fail('Pedido inválido.',400);
      return finish(json({ok:true,...await agenda89(client,getApi)}));
    }
    if(input.action==='pull')return finish(json({ok:true,...await pull87(client,getApi)}));
    if(special){
      const check=await inspectOrFinish862(client,input.replaceId,await getApi(),input.action==='finish'?input.digest:undefined);
      return finish(json({ok:true,check}));
    }
    if(input.action==='fix881')return finish(json({ok:true,...await fix881(client,input,getApi)}));
    if(input.action==='apply88')return finish(json({ok:true,...await apply88(client,input,getApi)}));
    const data = await synchronize86(client,input,getApi);
    return finish(json({ok:true,done:true,data}));
  } catch(error) {return finish(errorResponse(error));}
  finally {
    if(client) {
      let discard = false;
      if(locked) {
        try {await client.query('SELECT pg_advisory_unlock(hashtext($1))',[lock]);}
        catch {discard = true;}
      }
      client.release(discard);
    }
  }
}
