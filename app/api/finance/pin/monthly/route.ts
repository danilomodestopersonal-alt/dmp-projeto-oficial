import {NextRequest,NextResponse} from 'next/server';
import {isAuthorized} from '@/lib/auth';
import {sameOrigin} from '@/lib/widget/devices';
import {pool} from '@/lib/db';
import {GET as financeAccess} from '../route';
import {prepareFee90,feeOnly90} from '@/lib/financeiro/monthly90';
import {maintenanceHash,MaintenanceError} from '@/lib/calendar/personal-maintenance';
import {TimeChangeError} from '@/lib/calendar/time-change';
import {preview86,synchronize86} from '@/lib/schedule86/service';
import {getGoogleAccessToken,setGoogleCookies,GoogleRefreshError} from '@/lib/google-calendar';
import {googleApi862} from '@/lib/schedule86/google862';
import type {PoolClient} from 'pg';

export const runtime='nodejs';
const lock='dmp_calendar_time_change';
const json=(data:object,status=200)=>NextResponse.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
const fail=(message:string,status=400)=>json({ok:false,message},status);

// This route shares the HttpOnly trusted-device cookie path with the PIN.
// The schedule-only route never accepts a new price or issues a fee approval.
export async function POST(request:NextRequest){
  if(!await isAuthorized(request))return fail('Entre novamente no DMP.',401);
  if(!sameOrigin(request)||request.headers.get('sec-fetch-site')&&request.headers.get('sec-fetch-site')!=='same-origin')
    return fail('Origem não autorizada.',403);
  const check=await financeAccess(request);
  const auth=await check.json();
  if(!check.ok||!auth.unlocked||!auth.csrfToken||request.headers.get('x-dmp-finance-csrf')!==auth.csrfToken)
    return fail('Desbloqueie o Financeiro para confirmar a mensalidade.',403);
  const input=await request.json().catch(()=>null);
  if(!input||!['preview','execute'].includes(input.action)||!input.fee||input.replaceId!==undefined||
      (input.command!==undefined&&(input.command?.kind!=='student'||input.command?.studentId!==input.fee.studentId)))
    return fail('Confira o aluno e o valor da mensalidade.');
  const {fee,command,operationId,digest}=input;
  if(input.action==='execute'&&(input.confirmed!==true||typeof operationId!=='string'||!/^[a-zA-Z0-9-]{16,80}$/.test(operationId)||
      typeof digest!=='string'||!/^[a-f0-9]{64}$/.test(digest)))return fail('Revise as alterações antes de confirmar.');
  let client:PoolClient|undefined,locked=false;
  let refreshed:Awaited<ReturnType<typeof getGoogleAccessToken>>['refreshed']=null;
  const api=async()=>{
    const google=await getGoogleAccessToken(request);
    if(!google.accessToken)throw new MaintenanceError('Conecte o Google Agenda para mudar os horários.',401);
    refreshed=google.refreshed;
    return googleApi862(google.accessToken);
  };
  const finish=(response:NextResponse)=>{if(refreshed)setGoogleCookies(response,refreshed);return response;};
  try{
    if(input.action==='preview'){
      const change=await prepareFee90(pool,fee);
      const preview=command?await preview86(pool,command,await api(),undefined,change):{digest:maintenanceHash(change)};
      return finish(json({ok:true,preview,feeView:change.view}));
    }
    client=await pool.connect();
    locked=(await client.query('SELECT pg_try_advisory_lock(hashtext($1)) AS locked',[lock])).rows[0]?.locked===true;
    if(!locked)return fail('Aguarde a alteração anterior terminar.',409);
    const data=command?await synchronize86(client,{operationId,digest,command},api,false,fee)
      :await feeOnly90(client,operationId,digest,fee);
    return finish(json({ok:true,done:true,data}));
  }catch(e){
    if(e instanceof MaintenanceError||e instanceof TimeChangeError)return finish(fail(e.message,e.status));
    if(e instanceof GoogleRefreshError)return fail('Confira a conexão com o Google Agenda.',503);
    return finish(fail('Não foi possível confirmar a gravação. Tente novamente com a mesma confirmação.',502));
  }finally{
    if(client){
      let discard=false;
      if(locked)try{await client.query('SELECT pg_advisory_unlock(hashtext($1))',[lock]);}catch{discard=true;}
      client.release(discard);
    }
  }
}
