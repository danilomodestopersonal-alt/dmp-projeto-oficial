import {readSeries100} from "@/lib/calendar/read-series100";
import {attachCalendarRosters} from "@/lib/calendar/roster";
import { isAuthorized } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";
import { getGoogleAccessToken, googleConfigured, setGoogleCookies, refreshAccessToken, GoogleRefreshError, type GoogleAccess } from "@/lib/google-calendar";

export async function GET(request: NextRequest) {
  if (!(await isAuthorized(request))) {
    return NextResponse.json(
      { message: "Sessão inválida. Entre novamente no DMP." },
      { status: 401 }
    );
  }
  if (!googleConfigured()) return NextResponse.json({error:"not_configured"},{status:503});
  let refreshed:GoogleAccess|null=null;
  const reply=(body:unknown,status=200)=>{
    const response=NextResponse.json(body,{status,headers:{"Cache-Control":"no-store"}});
    if(refreshed)setGoogleCookies(response,refreshed);
    return response;
  };
  try {
    const access=await getGoogleAccessToken(request);
    let accessToken=access.accessToken;
    refreshed=access.refreshed;
    let refreshAttempted=Boolean(refreshed);
    if (!accessToken) return reply({error:"not_connected"},401);
    // At most one renewal per read, shared by simultaneous recurring-series GETs.
    let renewal:Promise<void>|undefined;
    const googleRead=async(url:string):Promise<Response>=>{
      const read=(token:string)=>fetch(url,{headers:{authorization:`Bearer ${token}`},cache:"no-store",signal:AbortSignal.timeout(15000)});
      const used=accessToken!;
      let response=await read(used);
      if(response.status===401){
        if(used!==accessToken)return read(accessToken!);
        if(renewal){await renewal;return read(accessToken!);}
        if(!refreshAttempted){
          refreshAttempted=true;
          const token=request.cookies?.get("dmp_google_refresh")?.value;
          if(!token)throw new GoogleRefreshError(401,true);
          renewal=(async()=>{refreshed=await refreshAccessToken(token);accessToken=refreshed.access_token;})();
          await renewal;
          response=await read(accessToken!);
        }
      }
      return response;
    };

    const date = request.nextUrl.searchParams.get("date") || new Intl.DateTimeFormat("en-CA", {
      timeZone:"America/Sao_Paulo", year:"numeric", month:"2-digit", day:"2-digit"
    }).format(new Date());
    const requestedDays = Number(request.nextUrl.searchParams.get("days") || "1");
    // A agenda anual precisa consultar um intervalo maior que as duas semanas
    // usadas na tela Hoje. O limite de 370 cobre um ano completo com folga.
    const days = Math.min(370, Math.max(1, Number.isFinite(requestedDays) ? Math.floor(requestedDays) : 1));

    const start = new Date(`${date}T00:00:00-03:00`);
    const end = new Date(start.getTime() + days * 24 * 60 * 60 * 1000 - 1);
    const params = new URLSearchParams({
      timeMin:start.toISOString(),
      timeMax:end.toISOString(),
      singleEvents:"true",
      orderBy:"startTime",
      maxResults:"250",
      timeZone:"America/Sao_Paulo"
    });

    const items:any[] = [];
    let pageToken = "";
    let pages = 0;
    const seen=new Set<string>();

    do {
      const pageParams = new URLSearchParams(params);
      if (pageToken) pageParams.set("pageToken", pageToken);

      const google = await googleRead(`https://www.googleapis.com/calendar/v3/calendars/primary/events?${pageParams.toString()}`);
      if (!google.ok) return reply({error:"google_error",status:google.status},502);
      const data=await google.json();
      if(!data||typeof data!=="object"||(!Array.isArray(data.items)&&!(data.kind==="calendar#events"&&data.items===undefined))||
        (data.nextPageToken!==undefined&&typeof data.nextPageToken!=="string"))
        return reply({error:"calendar_invalid_response"},502);
      if(Array.isArray(data.items))items.push(...data.items);
      pageToken=data.nextPageToken||"";
      pages+=1;
      if(pageToken){if(seen.has(pageToken)||pages>=20)return reply({error:"calendar_incomplete"},503);seen.add(pageToken);}
    } while(pageToken);
    const active=items.filter(event=>event.status!=="cancelled");
    const parents=await readSeries100(active,accessToken);
    const rosterItems=await attachCalendarRosters(active,async id=>{
      const parent=parents.get(id);
      if(parent)return parent;
      const r=await googleRead("https://www.googleapis.com/calendar/v3/calendars/primary/events/"+encodeURIComponent(id));
      if(!r.ok)throw Error("Série indisponível");
      return r.json();
    });
    const events = rosterItems.map((event:any) => ({
      id:event.id,etag:event.etag,calendarRoster:event.calendarRoster,
      summary:event.summary || "Sem título",
      description:event.description || "",
      start:event.start?.dateTime || event.start?.date || "",
      end:event.end?.dateTime || event.end?.date || "",
      allDay:Boolean(event.start?.date),
      htmlLink:event.htmlLink || "",
      location:event.location || "",
      recurrence:event.recurrence || [],
      recurringEventId:event.recurringEventId || "",
      originalStartTime:event.originalStartTime?.dateTime || event.originalStartTime?.date || ""
    }));
    return reply({events,range:{date,days}});
  } catch(error) {
    if(error instanceof GoogleRefreshError&&error.reauth){
      const response=NextResponse.json({error:"reauth_required",message:"A autorização do Google expirou. Reconecte sua agenda."},{status:401,headers:{"Cache-Control":"no-store"}});
      response.cookies.set("dmp_google_access","",{path:"/",maxAge:0});
      response.cookies.set("dmp_google_refresh","",{path:"/",maxAge:0});
      return response;
    }
    // Never erase authorization or present a partial or failed read as an empty agenda.
    return reply({error:"calendar_failed",message:"Não foi possível consultar a Agenda agora."},503);
  }
}
