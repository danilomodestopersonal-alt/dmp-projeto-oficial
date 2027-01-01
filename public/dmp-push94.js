/* DMP notifications only. No fetch handler, storage or offline app cache. */
"use strict";
self.addEventListener("install", event => event.waitUntil(self.skipWaiting()));
const copy94 = {
  first: ["Sua agenda de hoje está pronta", "Toque para consultar a primeira aula."],
  pending: ["Presença para conferir", "Toque para revisar o que falta registrar."],
  test: ["Aviso de teste", "O DMP conseguiu avisar você neste aparelho."]
};
const home94 = "/app?home=1";
function target94(kind, day) {
  return kind === "pending" && /^\d{4}-\d{2}-\d{2}$/.test(day)
    ? "/app/widget?widget=remaining&date=" + day : home94;
}
self.addEventListener("push", event => {
  let info;
  try { info = event.data.json(); } catch { return; }
  if (!info || !["first","pending","test"].includes(info.kind) ||
      typeof info.day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(info.day) ||
      !Number.isFinite(info.until) || info.until <= Date.now()) return;
  const {kind, day} = info;
  if (kind !== "test") {
    const local = new Intl.DateTimeFormat("sv-SE", {timeZone:"America/Sao_Paulo", year:"numeric",
      month:"2-digit", day:"2-digit", hour:"2-digit", minute:"2-digit", hourCycle:"h23"}).format(new Date());
    if (local.slice(0,10) !== day || +local.slice(11,13) < 5 || +local.slice(11,13) >= 21) return;
  }
  const [title,body] = copy94[kind];
  event.waitUntil(self.registration.showNotification("DMP · " + title, {
    body, icon:"/icon-192.png", tag:"dmp94-" + kind + "-" + day, data:{kind,day}
  }));
});
self.addEventListener("notificationclick", event => {
  const {kind,day} = event.notification.data || {};
  event.notification.close();
  // Never navigate an existing tab away from a form in progress.
  event.waitUntil(self.clients.openWindow(new URL(target94(kind,day), self.location.origin).href));
});
