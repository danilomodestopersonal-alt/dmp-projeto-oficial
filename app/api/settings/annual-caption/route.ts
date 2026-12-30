import {randomUUID} from "node:crypto";
import {NextRequest, NextResponse} from "next/server";
import {isAuthorized} from "@/lib/auth";
import {pool} from "@/lib/db";

export const runtime = "nodejs";

// One preference for the personal DMP, never a field on a student or an assessment.
const key = "retrospective_2026_whatsapp_v1";
const headers = {"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const fail = (status:number,error:string) => NextResponse.json({ok:false,error},{status,headers});
const denied = () => fail(401,"Entre novamente no DMP.");
const unavailable = () => fail(503,"Não foi possível acessar a mensagem padrão.");
const success = (caption:string|null,revision:string) =>
  NextResponse.json({ok:true,caption,revision},{headers});
const valid = (text:unknown):text is string => typeof text==="string" && text.length<=1000 &&
  !!text.trim() && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ud800-\udfff]/u.test(text);

export async function GET(request:NextRequest) {
  try {
    if(!await isAuthorized(request)) return denied();
    const result=await pool.query("SELECT payload FROM dmp_data WHERE id=$1",[key]);
    if(!result.rows.length) return success(null,"none");
    const data=result.rows[0].payload;
    if(!data || typeof data.revision!=="string" || !uuid.test(data.revision) ||
        (data.caption!==null && !valid(data.caption))) return unavailable();
    return success(data.caption,data.revision);
  } catch {return unavailable();}
}

async function readCaption(request:NextRequest) {
  // 1,000 UTF-16 units fit even if each one was escaped in JSON.
  const limit=8192;
  if(!request.body || request.headers.get("content-type")?.split(";")[0].trim()!=="application/json" ||
     Number(request.headers.get("content-length"))>limit) return null;
  const reader=request.body.getReader();
  try {
    const chunks:Uint8Array[]=[];
    let size=0;
    for(;;) {
      const {done,value}=await reader.read();
      if(done) break;
      size+=value.byteLength;
      if(size>limit){await reader.cancel();return null;}
      chunks.push(value);
    }
    const data=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(Buffer.concat(chunks)));
    if(!valid(data?.caption) || Object.keys(data).length!==1) return null;
    return data.caption.replace(/\r\n?/g,"\n").trim();
  } catch {return null;}
  finally {reader.releaseLock();}
}

async function write(request:NextRequest,restore:boolean) {
  try {
    if(!await isAuthorized(request)) return denied();
    const expected=request.headers.get("x-dmp-caption-revision");
    if(!expected || (expected!=="none" && !uuid.test(expected)) || (restore && expected==="none"))
      return fail(428,"Consulte a mensagem padrão antes de alterar.");
    const caption=restore ? null : await readCaption(request);
    if(!restore && caption===null) return fail(400,"Escreva uma mensagem de até 1.000 caracteres.");
    // Keep a revision on reset too, so a stale tab cannot overwrite a newer edit.
    const revision=randomUUID(), payload=JSON.stringify({caption,revision});
    const saved=expected==="none"
      ? await pool.query(
          "INSERT INTO dmp_data(id,payload,updated_at) VALUES($1,$2,NOW()) ON CONFLICT(id) DO NOTHING RETURNING id",
          [key,payload])
      : await pool.query(
          "UPDATE dmp_data SET payload=$2, updated_at=NOW() WHERE id=$1 AND payload->>'revision'=$3 RETURNING id",
          [key,payload,expected]);
    if(!saved.rows.length) return fail(409,"A mensagem padrão mudou em outro dispositivo.");
    return success(caption,revision);
  } catch {return unavailable();}
}

export function PUT(request:NextRequest){return write(request,false);}
export function DELETE(request:NextRequest){return write(request,true);}
