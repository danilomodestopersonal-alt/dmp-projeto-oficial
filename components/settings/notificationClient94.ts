"use client";

import type { Preferences94 as Prefs94 } from "@/lib/notifications94/policy";
export type { Prefs94 };

export type State94 = {
  todoist?: boolean;
  publicKey: string;
  connected: boolean;
  active: boolean;
  prefs: Prefs94;
  warning: string;
  expiresAt: string;
  message?: string;
};

const path = "/api/settings/notifications";
const scope = "/avisos-dmp/";
const unsupported = "Use o Chrome atualizado em uma janela normal para receber avisos.";
const failed = "Não foi possível confirmar. Confira a conexão e reabra Notificações.";

export function permission94() {
  if (!window.isSecureContext || !("serviceWorker" in navigator) ||
    typeof window.PushManager === "undefined" || typeof window.Notification === "undefined" ||
    typeof Notification.requestPermission !== "function") return "unsupported" as const;
  return Notification.permission;
}

export async function request94(input?: object): Promise<State94> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 30000);
  try {
    const response = await fetch(path, {
      ...(input ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input) } : {}),
      credentials: "same-origin", cache: "no-store", redirect: "error", signal: controller.signal
    }).catch(() => null);
    if (!response) throw Error(failed);
    const data = await response.json().catch(() => null);
    if (!response.ok) throw Error(typeof data?.message === "string" ? data.message : failed);
    if (!data || typeof data.active !== "boolean" || typeof data.connected !== "boolean" ||
      !Array.isArray(data.prefs?.days) || typeof data.publicKey !== "string") throw Error(failed);
    return data;
  } finally { clearTimeout(timer); }
}

// The worker has its own scope and never controls /app. serviceWorker.ready
// would wait for a controller associated with the current document instead.
async function activated(registration: ServiceWorkerRegistration) {
  const worker = registration.installing || registration.waiting || registration.active;
  if (!worker) throw Error("Não foi possível preparar os avisos. Tente novamente.");
  if (worker.state === "activated") return;
  await new Promise<void>((resolve, reject) => {
    const finish = (ok: boolean) => {
      window.clearTimeout(timer);
      worker.removeEventListener("statechange", check);
      if (ok) resolve();
      else reject(Error("O navegador não ativou os avisos. Tente novamente."));
    };
    const check = () => {
      if (worker.state === "activated") finish(true);
      else if (worker.state === "redundant") finish(false);
    };
    const timer = window.setTimeout(() => finish(false), 15000);
    worker.addEventListener("statechange", check);
    check();
  });
}

export async function subscribe94(publicKey: string, refreshWatch = false) {
  let permission = permission94();
  if (permission === "unsupported") throw Error(unsupported);
  if (permission === "default") permission = await Notification.requestPermission().catch(() => "default" as const);
  if (permission !== "granted") throw Error(permission === "denied"
    ? "Notificações bloqueadas. Permita os avisos nas configurações do site e reabra esta seção."
    : "Para receber avisos, selecione Permitir quando o navegador pedir.");

  try {
    const encoded = publicKey.replace(/-/g, "+").replace(/_/g, "/");
    const key = Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
    if (key.length !== 65) throw Error();
    const registration = await navigator.serviceWorker.register("/dmp-push94.js", { scope, updateViaCache: "none" });
    if (refreshWatch && registration.active?.state === "activated") {
      // The active worker already understands the compatible test. A slow
      // or failed update must not delay the request or drop a subscription.
      if (!registration.installing && !registration.waiting && typeof registration.update === "function") {
        try { void registration.update().catch(() => undefined); } catch { /* active worker retained */ }
      }
    } else {
      await activated(registration);
    }
    // Only our dedicated registration can be renewed after a server key rotation.
    const manager = registration.pushManager;
    const prior = await manager.getSubscription();
    const existing = prior?.options?.applicationServerKey;
    if (existing && (existing.byteLength !== key.length || new Uint8Array(existing).some((byte, i) => byte !== key[i]))) {
      await prior.unsubscribe();
    }
    const subscription = await manager.subscribe({ applicationServerKey: key, userVisibleOnly: true });
    const { endpoint, keys } = subscription.toJSON();
    if (!endpoint || !keys?.auth || !keys.p256dh) throw Error();
    return { endpoint, keys: { auth: keys.auth, p256dh: keys.p256dh } };
  } catch (e) {
    if (e instanceof Error && e.name === "InvalidStateError")
      throw Error("Não foi possível renovar os avisos. Reabra esta seção e tente de novo.");
    throw Error("Não foi possível preparar os avisos. Confira a permissão do site e a conexão.");
  }
}

export async function currentSubscription94() {
  if (!("serviceWorker" in navigator)) return null;
  const registration = await navigator.serviceWorker.getRegistration(scope);
  if (registration?.scope === new URL(scope, location.origin).href) {
    return registration.pushManager.getSubscription();
  }
  return null;
}
