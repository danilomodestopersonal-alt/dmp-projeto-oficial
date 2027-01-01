import { disconnect94 } from "@/lib/notifications94/disconnect";
import { isAuthorized } from "@/lib/auth";
import { NextRequest } from "next/server";
import { NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  if (!(await isAuthorized(request))) {
    return NextResponse.json(
      { message: "Sessão inválida. Entre novamente no DMP." },
      { status: 401 }
    );
  }
  try { await disconnect94(request, true); }
  catch { return NextResponse.json({message:"Não foi possível interromper os avisos. Tente desconectar novamente."},{status:503}); }
  const response = NextResponse.json({ok:true});
  for (const name of ["dmp_google_access","dmp_google_refresh","dmp_google_state"]) response.cookies.delete(name);
  return response;
}
