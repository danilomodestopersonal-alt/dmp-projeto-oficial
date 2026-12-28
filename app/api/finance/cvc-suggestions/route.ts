import {NextRequest,NextResponse} from "next/server";
import {isAuthorized} from "@/lib/auth";
import {pool} from "@/lib/db";
import {cvcInvoice80, type CvcPreference80} from "@/lib/mercado-pago/cvc80";

export const runtime="nodejs";
export const dynamic="force-dynamic";

// The DMP account has one finance_v1 ledger. This separate preference has no
// effect on that document, its revision, the statement or reconciliation rules.
const preferenceKey="finance_v1_cvc_suggestions_202608";
const reply=(body:object,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"no-store, private"}});

function preference(value:unknown):CvcPreference80|null {
  if(!value || typeof value!=="object") return null;
  const {expenseId,hidden}=value as Partial<CvcPreference80>;
  return typeof expenseId==="string" && expenseId.trim() && expenseId.length<=256 && typeof hidden==="boolean"
    ? {expenseId,hidden} : null;
}

export async function GET(request:NextRequest){
  if(!await isAuthorized(request)) return reply({ok:false},401);
  try {
    const {rows}=await pool.query("SELECT payload FROM dmp_data WHERE id=$1",[preferenceKey]);
    return reply({ok:true,preference:preference(rows[0]?.payload)});
  } catch {return reply({ok:false},503);}
}

export async function POST(request:NextRequest){
  if(!await isAuthorized(request)) return reply({ok:false},401);
  if(request.headers.get("x-dmp-action")!=="cvc-suggestions" ||
    (request.headers.has("sec-fetch-site") && request.headers.get("sec-fetch-site")!=="same-origin")) return reply({ok:false},403);
  if(request.headers.get("content-type")?.split(";")[0].trim().toLowerCase()!=="application/json") return reply({ok:false},415);
  const next=preference(await request.json().catch(()=>null));
  if(!next) return reply({ok:false},400);
  let client;
  try {
    client=await pool.connect();
    await client.query("BEGIN");
    const {rows}=await client.query("SELECT payload FROM dmp_data WHERE id=$1 FOR SHARE",["finance_v1"]);
    const bills=rows[0]?.payload?.expenses;
    if(!Array.isArray(bills) || cvcInvoice80(bills)!==next.expenseId) {
      await client.query("ROLLBACK");
      return reply({ok:false},409);
    }
    await client.query(`INSERT INTO dmp_data(id,payload,updated_at) VALUES ($1,$2,clock_timestamp())
      ON CONFLICT(id) DO UPDATE SET payload=EXCLUDED.payload,updated_at=EXCLUDED.updated_at`,
      [preferenceKey,JSON.stringify(next)]);
    await client.query("COMMIT");
    return reply({ok:true,preference:next});
  } catch {
    if(client) await client.query("ROLLBACK").catch(()=>{});
    return reply({ok:false},503);
  } finally {client?.release();}
}
