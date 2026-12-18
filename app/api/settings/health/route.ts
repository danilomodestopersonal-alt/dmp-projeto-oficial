import {isAuthorized} from "@/lib/auth";
import {pool} from "@/lib/db";
import {NextRequest,NextResponse} from "next/server";

export const runtime="nodejs";
export const dynamic="force-dynamic";

export async function GET(request:NextRequest){
  if(!await isAuthorized(request))return NextResponse.json({ok:false},{status:401});
  const [roster,backup]=await Promise.allSettled([
    pool.query("SELECT updated_at FROM dmp_data WHERE id=$1",["students"]),
    pool.query("SELECT created_at FROM dmp_backups ORDER BY created_at DESC LIMIT 1")
  ]);
  const dataOk=roster.status==="fulfilled";
  const backupOk=backup.status==="fulfilled";
  return NextResponse.json({
    database:dataOk,updatedAt:dataOk?roster.value.rows[0]?.updated_at??null:null,
    backup:backupOk,latestBackup:backupOk?backup.value.rows[0]?.created_at??null:null
  },{headers:{"Cache-Control":"private, no-store"}});
}
