import { ECDH, createHash } from "node:crypto";
import { sendNotification, type PushSubscription, type VapidKeys } from "web-push";
import { clock94, type Kind94, type StudentKind95, type FinanceKind96, type Kind97, type SecurityEvent98 } from "./policy";

// Only browser push services, never a caller-supplied destination or message.
// Reject ambiguous URLs including credentials, non-default ports and redirects.
function provider(endpoint:string) {
  return /^https:\/\/fcm\.googleapis\.com\/(?:fcm\/send|wp)\/[\w:=-]{12,2048}$/.test(endpoint) ||
    /^https:\/\/updates\.push\.services\.mozilla\.com\/wpush\/v[12]\/[\w=-]{12,2048}$/.test(endpoint) ||
    /^https:\/\/web\.push\.apple\.com\/[\w=-]{12,2048}$/.test(endpoint);
}
function decoded(value:unknown,length:number) {
  if (typeof value !== "string" || !/^[A-Za-z0-9_-]{20,90}$/.test(value)) return null;
  const b = Buffer.from(value,"base64url");
  return b.length === length && b.toString("base64url") === value ? b : null;
}
export function subscription94(input:unknown): PushSubscription | null {
  if (!input || typeof input !== "object") return null;
  const {endpoint,keys} = input as PushSubscription;
  if (typeof endpoint !== "string" || endpoint.length > 2200 || !provider(endpoint) ||
      !decoded(keys?.auth,16)) return null;
  const key = decoded(keys?.p256dh,65);
  if (key?.[0] !== 4) return null;
  try { ECDH.convertKey(key, "prime256v1"); } catch { return null; }
  return {endpoint, keys:{auth:keys.auth,p256dh:keys.p256dh}};
}
export const destination94 = (s: PushSubscription) => createHash("sha256").update(s.endpoint).digest("hex");
export async function transmit94(
  sub: PushSubscription, keys: VapidKeys, kind: Kind94 | StudentKind95 | "summary" | FinanceKind96 | "financeSummary" | Kind97 | SecurityEvent98 | "test" | "watchTest", limit: number, overnight=false
): Promise<"accepted"|"expired"|"uncertain"|"late"> {
  const now = Date.now();
  const until = Math.min(limit, now + 2 * 60_000);
  const ttl = Math.floor((until - now) / 1000);
  if (ttl < 1) return "late";
  try {
    const {day,hour}=clock94(now);
    const night=overnight && kind.startsWith("security") && (hour<5 || hour>=21);
    // A phone with the earlier worker only recognises "test". Keep one
    // message so every version can display it without a second attempt.
    const payload = kind === "watchTest"
      ? {kind:"test",day,until,watch:true}
      : {kind,day,until,...(night?{night:true}:{})};
    const receipt = await sendNotification(sub, JSON.stringify(payload), {
      TTL: ttl, timeout: 8000, urgency:"high", contentEncoding:"aes128gcm",
      vapidDetails: {...keys, subject:"https://dmp-projeto-oficial.onrender.com/"}
    });
    return receipt.statusCode >= 200 && receipt.statusCode < 300 ? "accepted" : "uncertain";
  } catch (e) {
    // The library's raw error includes the private endpoint. Do not log it.
    const code = (e as {statusCode?:number})?.statusCode;
    return code === 404 || code === 410 ? "expired" : "uncertain";
  }
}
