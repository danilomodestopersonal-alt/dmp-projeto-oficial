import { NextRequest, NextResponse } from "next/server";

const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";

export function googleConfigured() {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

export function appOrigin(request: NextRequest) {
  return process.env.APP_URL || request.nextUrl.origin;
}

export function googleRedirectUri(request: NextRequest) {
  return `${appOrigin(request)}/api/google/callback`;
}

export function buildGoogleAuthUrl(request: NextRequest, state: string) {
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID || "",
    redirect_uri: googleRedirectUri(request),
    response_type: "code",
    scope: "https://www.googleapis.com/auth/calendar.events",
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
    state
  });
  return `${GOOGLE_AUTH_URL}?${params.toString()}`;
}

export async function exchangeCode(request: NextRequest, code: string) {
  const response = await fetch(GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID || "",
      client_secret: process.env.GOOGLE_CLIENT_SECRET || "",
      redirect_uri: googleRedirectUri(request),
      grant_type: "authorization_code"
    }),
    cache: "no-store"
  });
  if (!response.ok) throw new Error(`Falha ao conectar Google (${response.status})`);
  return response.json() as Promise<{access_token:string;expires_in:number;refresh_token?:string;scope?:string;token_type?:string}>;
}

export type GoogleAccess = {access_token:string;expires_in:number;refresh_token?:string;scope?:string;token_type?:string};
export class GoogleRefreshError extends Error {
  constructor(public readonly status:number,public readonly reauth:boolean) {
    // Preserve the legacy diagnostic format for existing Widget/Watch callers.
    super(`Falha ao renovar Google (${status})`);
  }
}
export async function refreshAccessToken(refreshToken:string):Promise<GoogleAccess> {
  let response:Response;
  try{
    response=await fetch(GOOGLE_TOKEN_URL,{
      method:"POST",
      headers:{"content-type":"application/x-www-form-urlencoded"},
      body:new URLSearchParams({
        refresh_token:refreshToken,
        client_id:process.env.GOOGLE_CLIENT_ID||"",
        client_secret:process.env.GOOGLE_CLIENT_SECRET||"",
        grant_type:"refresh_token"
      }),
      cache:"no-store",signal:AbortSignal.timeout(15000)
    });
  }catch{throw new GoogleRefreshError(503,false);}
  const token=await response.json().catch(()=>null);
  if(!response.ok)throw new GoogleRefreshError(response.status,response.status===400&&token?.error==="invalid_grant");
  if(typeof token?.access_token!=="string"||!token.access_token||typeof token.expires_in!=="number"||
    !Number.isFinite(token.expires_in)||token.expires_in<=0||
    (token.refresh_token!==undefined&&(typeof token.refresh_token!=="string"||!token.refresh_token)))
    throw new GoogleRefreshError(502,false);
  return token;
}

export function setGoogleCookies(response: NextResponse, token: {access_token:string;expires_in:number;refresh_token?:string}) {
  const secure = process.env.NODE_ENV === "production";
  response.cookies.set("dmp_google_access", token.access_token, {httpOnly:true,secure,sameSite:"lax",path:"/",maxAge:Math.max(60,token.expires_in-60)});
  if (token.refresh_token) response.cookies.set("dmp_google_refresh", token.refresh_token, {httpOnly:true,secure,sameSite:"lax",path:"/",maxAge:60*60*24*365});
}

export async function getGoogleAccessToken(request: NextRequest) {
  const direct = request.cookies.get("dmp_google_access")?.value;
  if (direct) return {accessToken:direct, refreshed:null as null | {access_token:string;expires_in:number}};
  const refresh = request.cookies.get("dmp_google_refresh")?.value;
  if (!refresh) return {accessToken:null,refreshed:null};
  const token = await refreshAccessToken(refresh);
  return {accessToken:token.access_token,refreshed:token};
}
