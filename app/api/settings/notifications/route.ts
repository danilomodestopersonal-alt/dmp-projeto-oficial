import type { NextRequest } from "next/server";
import { isAuthorized } from "@/lib/auth";
import { reserveAuthAttempt } from "@/lib/auth-attempts";
import { googleConfigured } from "@/lib/google-calendar";
import { expired92, localPost92, reply92, sessionHash92 } from "@/lib/sessions92";
import { enabled95, preferences94, needsGoogle97, needsTasks97 } from "@/lib/notifications94/policy";
import { subscription94, transmit94 } from "@/lib/notifications94/push";
import { enable94, ready94, signing94, status94 } from "@/lib/notifications94/store";
import { disconnect94 } from "@/lib/notifications94/disconnect";
import { remember98 } from "@/lib/notifications94/security98";

export const runtime = "nodejs";
const failed = () => reply92({message:"Não foi possível conferir as notificações. Reabra esta seção."},503);
const bad = () => reply92({message:"Confira os avisos, os horários e os dias escolhidos."},400);
const hashOf = (req:NextRequest) => sessionHash92(req.cookies.get("dmp_session")!.value);
const grant = (req:NextRequest) => googleConfigured() && req.cookies.get("dmp_google_refresh")?.value;

async function snapshot(req:NextRequest,message?:string) {
  const state = await status94(hashOf(req), !!grant(req));
  return state ? reply92({...state,todoist:!!process.env.TODOIST_API_TOKEN?.trim(),message}) : expired92();
}
export async function GET(req:NextRequest) {
  try {
    if (!await isAuthorized(req)) return expired92();
    await ready94();
    return await snapshot(req);
  } catch { return failed(); }
}

export async function POST(req:NextRequest) {
  try {
    if (!localPost92(req)) return reply92({message:"Abra o DMP para alterar os avisos."},403);
    if (!await isAuthorized(req)) return expired92();
    if (Number(req.headers.get("content-length")) > 8192) return bad();
    const raw = await req.text();
    if (raw.length > 8192) return bad();
    let body;
    try { body = JSON.parse(raw); } catch { return bad(); }
    if (!["test","save","disable"].includes(body?.action)) return bad();
    await ready94();
    if (body.action === "disable") {
      await disconnect94(req);
      return await snapshot(req,"Avisos desligados neste aparelho.");
    }
    const sub = subscription94(body.subscription);
    if (!sub) return reply92({message:"Não reconheci a inscrição deste navegador. Tente pelo Chrome atualizado."},400);
    if (body.action === "test") {
      if (!await reserveAuthAttempt("push-test94"))
        return reply92({message:"Aguarde um minuto antes de testar de novo."},429);
      const pair = await signing94();
      if (!await isAuthorized(req)) return expired92();
      const result = await transmit94(sub,pair,"test",Date.now()+60_000);
      if (result !== "accepted") return reply92({message:result === "expired"
        ? "Inscrição expirada. Desligue os avisos e ative novamente."
        : "O serviço de notificações não confirmou o teste. Confira a conexão e tente de novo."},502);
      return await snapshot(req,"Teste enviado. Confira as notificações deste aparelho.");
    }
    const prefs = preferences94(body.prefs);
    if (!prefs || !enabled95(prefs)) return bad();
    if (needsTasks97(prefs) && !process.env.TODOIST_API_TOKEN?.trim())
      return reply92({message:"Confira a conexão do Todoist antes de ativar os lembretes."},409);
    const requiresAgenda = needsGoogle97(prefs);
    const refresh = requiresAgenda ? grant(req) : "";
    if (requiresAgenda && !refresh) return reply92({message:"Conecte o Google Agenda neste aparelho antes de ativar os avisos."},409);
    if (!await enable94(hashOf(req),refresh || "",sub,prefs)) return expired92();
    const saved=await snapshot(req,"Preferências salvas neste aparelho.");
    if(saved.ok && prefs.security?.access) remember98(saved);
    return saved;
  } catch { return failed(); }
}
