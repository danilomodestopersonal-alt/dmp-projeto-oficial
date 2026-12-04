import {NextRequest,NextResponse} from 'next/server';
import type {PoolClient} from 'pg';
import type {FinanceData} from '@/types/financeiro';
import {pool} from '@/lib/db';
import {isAuthorized} from '@/lib/auth';
import {sameOrigin} from '@/lib/widget/devices';
import {editOtherReceipt,ReceiptEditError} from '@/lib/financeiro/receipt-edit';
export const runtime='nodejs';
export async function POST(request:NextRequest){
 if(!await isAuthorized(request))return NextResponse.json({error:'Sessão inválida. Entre novamente no DMP.'},{status:401});
 if(!sameOrigin(request)||request.headers.get('x-dmp-action')!=='other-receipt-edit'||!request.headers.get('content-type')?.startsWith('application/json'))return NextResponse.json({error:'Origem inválida.'},{status:403});
 const input=await request.json().catch(()=>null);let client:PoolClient|undefined;
 try{
  client=await pool.connect();await client.query('BEGIN');
  const row=(await client.query('SELECT payload,updated_at FROM dmp_data WHERE id=$1 FOR UPDATE',['finance_v1'])).rows[0];
  const data=row?.payload as FinanceData|undefined;
  const account=(await client.query("SELECT payload->>'email' AS email FROM dmp_data WHERE id=$1",['access_v1'])).rows[0];
  if(!data||data.version!==1||!account?.email)throw new ReceiptEditError('Financeiro ou operador indisponível.');
  const retry=data.otherReceiptAudit?.some(a=>a.operationId===input?.operationId);
  if(!retry&&request.headers.get('x-dmp-expected-updated-at')!==new Date(row.updated_at).toISOString())throw new ReceiptEditError('O Financeiro mudou em outra aba. Atualize antes de editar.');
  const next=editOtherReceipt(data,input,String(account.email),new Date().toISOString());
  if(next===data){await client.query('ROLLBACK');return NextResponse.json({ok:true,repeated:true,data,updatedAt:new Date(row.updated_at).toISOString()},{headers:{'Cache-Control':'no-store'}});}
  await client.query('INSERT INTO dmp_data(id,payload,updated_at) VALUES($1,$2,NOW())',['finance_receipt_backup:'+input.operationId,JSON.stringify(data)]);
  const saved=await client.query('UPDATE dmp_data SET payload=$2,updated_at=clock_timestamp() WHERE id=$1 RETURNING updated_at',['finance_v1',JSON.stringify(next)]);
  await client.query('COMMIT');return NextResponse.json({ok:true,data:next,updatedAt:new Date(saved.rows[0].updated_at).toISOString()},{headers:{'Cache-Control':'no-store'}});
 }catch(e){if(client)await client.query('ROLLBACK').catch(()=>{});return NextResponse.json({error:e instanceof ReceiptEditError?e.message:'Não foi possível confirmar a edição. Tente novamente para conferir o resultado.'},{status:e instanceof ReceiptEditError?409:500});}
 finally{client?.release();}
}
