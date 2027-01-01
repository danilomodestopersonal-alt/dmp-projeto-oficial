import type { NextRequest } from "next/server";
import { setTimeout as delay } from "node:timers/promises";
import { isAuthorized } from "@/lib/auth";
import { pool } from "@/lib/db";
import { reserveAuthAttempt } from "@/lib/auth-attempts";
import { googleConfigured } from "@/lib/google-calendar";
import { expired92, localPost92, reply92, sessionHash92 } from "@/lib/sessions92";
import { enabled95, preferences94, needsGoogle97, needsTasks97 } from "@/lib/notifications94/policy";
import { destination94, subscription94, transmit94 } from "@/lib/notifications94/push";
import { enable94, ready94, signing94, status94 } from "@/lib/notifications94/store";
import { disconnect94 } from "@/lib/notifications94/disconnect";
import { remember98 } from "@/lib/notifications94/security98";

export const runtime = "nodejs";
const failed = () => reply92({message:"Não foi possível conferir as notificações. Reabra esta seção."},503);
const bad = () => reply92({message:"Confira os avisos, os horários e os dias escolhidos."},400);
const hashOf = (req:NextRequest) => sessionHash92(req.cookies.get("dmp_session")!.value);
const grant = (req:NextRequest) => googleConfigured() && req.cookies.get("dmp_google_refresh")?.value;

// A manual test can run before activation. If this session or this endpoint
// already has a subscription, both must still match after the screen-lock delay.
async function watchBinding99(hash:string, destination:string) {
  const {rows} = await pool.query<{revision:string|null; matches:boolean}>(
    `SELECT n.revision, (n.revision IS NULL OR
        (n.token_hash=s.token_hash AND n.destination=$2 AND n.subscription_cipher<>'')) AS matches
       FROM dmp_sessions s LEFT JOIN dmp_push94 n
         ON n.token_hash=s.token_hash OR n.destination=$2
      WHERE s.token_hash=$1 AND s.expires_at>NOW()`, [hash,destination]);
  return {valid:rows.length===1 && rows[0].matches, revision:rows[0]?.revision};
}
const changed99 = () => reply92({message:"A inscrição mudou. Reabra Notificações e confira os avisos deste aparelho."},409);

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
    if (!["test","watchTest","save","disable"].includes(body?.action)) return bad();
    await ready94();
    if (body.action === "disable") {
      await disconnect94(req);
      return await snapshot(req,"Avisos desligados neste aparelho.");
    }
    const sub = subscription94(body.subscription);
    if (!sub) return reply92({message:"Não reconheci a inscrição deste navegador. Tente pelo Chrome atualizado."},400);
    const watch = body.action === "watchTest";
    if (watch || body.action === "test") {
      if (!await reserveAuthAttempt("push-test94"))
        return reply92({message:"Aguarde um minuto antes de testar de novo."},429);
      const before = watch ? await watchBinding99(hashOf(req),destination94(sub)) : null;
      if (before) {
        if (!before.valid) return changed99();
        // No transaction or database client is held while the phone is locked.
        await delay(10_000);
      }
      const pair = await signing94();
      if (!await isAuthorized(req)) return expired92();
      if (before) {
        const current = await watchBinding99(hashOf(req),destination94(sub));
        if (!current.valid || current.revision !== before.revision) return changed99();
      }
      const result = await transmit94(sub,pair,watch ? "watchTest" : "test",Date.now()+60_000);
      if (result !== "accepted") return reply92({message:result === "expired"
        ? "Inscrição expirada. Desligue os avisos e ative novamente."
        : "O serviço de notificações não confirmou o teste. Confira a conexão e tente de novo."},502);
      return await snapshot(req,watch
        ? "Teste aceito pelo serviço de notificações. Confira o celular e o relógio."
        : "Teste enviado. Confira as notificações deste aparelho.");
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
