import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { isAuthorized } from "@/lib/auth";
import { pool } from "@/lib/db";
import { studentPhotoKey } from "@/lib/students/photo-key";
import sharp from "sharp";

export const runtime = "nodejs";
const maxBytes = 160 * 1024;
const edge = 320;
const prefix = "data:image/jpeg;base64,";
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const headers = {"Cache-Control":"private, no-store", "X-Content-Type-Options":"nosniff"};
const fail = (status:number,error:string) => NextResponse.json({ok:false,error},{status,headers});
const missing = () => fail(404,"Aluno não encontrado.");
const denied = () => fail(401,"Entre novamente no DMP.");

function student(request:NextRequest) {
  const ids=request.nextUrl.searchParams.getAll("studentId");
  const id=ids[0];
  if(ids.length!==1 || !id || id!==id.trim() || id.length>256 || /[\u0000-\u001f\ufffd]/.test(id)) return null;
  return {id, key:studentPhotoKey(id), match:JSON.stringify([{id}])};
}

// Read only the single portrait. No photos are added to the roster, widget,
// reports or assessment exports. A missing student may never read an orphan row.
export async function GET(request:NextRequest) {
  if(!await isAuthorized(request)) return denied();
  const s=student(request);
  if(!s) return fail(400,"Informe o aluno.");
  try {
    const result=await pool.query(
      `SELECT p.payload FROM dmp_data r LEFT JOIN dmp_data p ON p.id=$1
       WHERE r.id='students' AND r.payload::jsonb @> $2::jsonb`, [s.key,s.match]);
    if(!result.rows.length) return missing();
    const row=result.rows[0].payload;
    if(row && (row.studentId!==s.id || !uuid.test(row.revision) ||
      (row.photo!==null && (typeof row.photo!=="string" || !row.photo.startsWith(prefix) ||
       row.photo.length>maxBytes*1.4)))) return fail(409,"Confira a foto cadastrada.");
    return NextResponse.json({ok:true,studentId:s.id,photo:row?.photo??null,revision:row?.revision??"none"},{headers});
  } catch {
    return fail(503,"Não foi possível consultar a foto.");
  }
}

// Bound the request even when streamed without Content-Length. Decode only the
// small browser crop and discard metadata before persisting any bytes.
async function readCrop(request:NextRequest):Promise<string|null> {
  if(request.headers.get("content-type")?.split(";")[0]!=="image/jpeg" ||
      Number(request.headers.get("content-length"))>maxBytes || !request.body) return null;
  const reader=request.body.getReader();
  const parts:Uint8Array[]=[];
  let total=0;
  try {
    for(;;) {
      const {value,done}=await reader.read();
      if(done) break;
      total+=value.length;
      if(total>maxBytes){await reader.cancel();return null;}
      parts.push(value);
    }
    const source=Buffer.concat(parts,total);
    if(total<4 || source.readUInt16BE(0)!==0xffd8 || source.readUInt16BE(total-2)!==0xffd9) return null;
    const image=sharp(source,{limitInputPixels:edge*edge,failOn:"warning"});
    const meta=await image.metadata();
    if(meta.format!=="jpeg" || meta.width!==edge || meta.height!==edge) return null;
    return prefix+(await image.jpeg({quality:88}).toBuffer()).toString("base64");
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

async function change(request:NextRequest,remove:boolean) {
  if(!await isAuthorized(request)) return denied();
  const s=student(request);
  if(!s) return fail(400,"Informe o aluno.");
  const expected=request.headers.get("x-dmp-photo-revision");
  if(!expected || (expected!=="none" && !uuid.test(expected)) || (remove && expected==="none"))
    return fail(428,"Reabra a foto antes de alterar.");
  const photo=remove ? null : await readCrop(request);
  if(!remove && !photo) return fail(400,"Foto inválida. Selecione a imagem novamente.");
  const record={studentId:s.id,photo,revision:randomUUID()};
  const client=await pool.connect().catch(()=>null);
  if(!client) return fail(503,"Não foi possível conectar. Tente novamente.");
  try {
    await client.query("BEGIN");
    const roster=await client.query(
      "SELECT id FROM dmp_data WHERE id='students' AND payload::jsonb @> $1::jsonb FOR SHARE",[s.match]);
    if(!roster.rows.length) {await client.query("ROLLBACK");return missing();}
    // Compare-and-set covers both first upload and edits from another device.
    // A removed image leaves only a revision so backup restores also clear it.
    const payload=JSON.stringify(record);
    const result=expected==="none"
      ? await client.query(
          "INSERT INTO dmp_data(id,payload,updated_at) VALUES ($1,$2,NOW()) ON CONFLICT(id) DO NOTHING RETURNING id",
          [s.key,payload])
      : await client.query(
          `UPDATE dmp_data SET payload=$2, updated_at=NOW()
           WHERE id=$1 AND payload->>'studentId'=$3 AND payload->>'revision'=$4 RETURNING id`,
          [s.key,payload,s.id,expected]);
    if(!result.rows.length){
      await client.query("ROLLBACK");
      return fail(409,"A foto mudou em outro dispositivo. Reabra o perfil.");
    }
    await client.query("COMMIT");
    return NextResponse.json({ok:true,...record},{headers});
  } catch {
    await client.query("ROLLBACK").catch(()=>{});
    return fail(503,"Não foi possível salvar a foto. Tente novamente.");
  } finally {client.release();}
}
export function PUT(request:NextRequest){return change(request,false);}
export function DELETE(request:NextRequest){return change(request,true);}
