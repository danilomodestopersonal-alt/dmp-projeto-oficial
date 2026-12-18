import {NextRequest,NextResponse} from "next/server";
import {browserMutationAllowed,revokeSession,sessionCookieOptions} from "@/lib/auth";
export async function POST(request:NextRequest){
  if(!browserMutationAllowed(request))return NextResponse.json({ok:false,message:"Origem inválida."},{status:403,headers:{"Cache-Control":"no-store"}});
  try{
    await revokeSession(request.cookies.get("dmp_session")?.value);
    const response=NextResponse.json({ok:true},{headers:{"Cache-Control":"no-store"}});
    response.cookies.set("dmp_session","",{...sessionCookieOptions,maxAge:0});
    return response;
  }catch{
    // Keep the cookie so the owner can retry server revocation; do not claim logout.
    return NextResponse.json({ok:false,message:"Não foi possível encerrar a sessão. Tente novamente."},{status:503,headers:{"Cache-Control":"no-store"}});
  }
}
