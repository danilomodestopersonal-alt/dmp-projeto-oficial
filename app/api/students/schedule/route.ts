import {NextRequest,NextResponse} from 'next/server';
import type {PoolClient} from 'pg';
import {isAuthorized} from '@/lib/auth';
import {sameOrigin} from '@/lib/widget/devices';
import {pool} from '@/lib/db';
import {GoogleRefreshError,getGoogleAccessToken,setGoogleCookies} from '@/lib/google-calendar';
import {MaintenanceError,personalCalendarApi} from '@/lib/calendar/personal-maintenance';
import {TimeChangeError} from '@/lib/calendar/time-change';
import {pending86,preview86,synchronize86} from '@/lib/schedule86/service';
import {scheduleRequest86} from "@/lib/schedule86/recovery";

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
  if(!input || !['preview','execute'].includes(input.action)) return fail('Pedido inválido.',400);
  if(input.replaceId!==undefined&&(typeof input.replaceId!=='string'||!/^[a-zA-Z0-9-]{16,80}$/.test(input.replaceId)))
    return fail('Identificação da prévia inválida.',400);
  if(input.action === 'execute' && (input.confirmed !== true ||
    typeof input.operationId !== 'string' || !/^[a-zA-Z0-9-]{16,80}$/.test(input.operationId) ||
    typeof input.digest !== 'string' || !/^[a-f0-9]{64}$/.test(input.digest)))
    return fail('Confira e confirme a prévia dos horários.',400);

  let client:PoolClient|undefined, locked = false;
  let refreshed:Awaited<ReturnType<typeof getGoogleAccessToken>>['refreshed'] = null;
  const getApi = async () => {
    const auth = await getGoogleAccessToken(request);
    if(!auth.accessToken) throw new MaintenanceError('Conecte o Google Agenda nesta sessão.',401);
    refreshed = auth.refreshed;
    return personalCalendarApi(auth.accessToken,scheduleRequest86);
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
