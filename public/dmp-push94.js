/* DMP notifications only. No fetch handler, storage or offline app cache. */
"use strict";
self.addEventListener("install", event => event.waitUntil(self.skipWaiting()));
const copy94 = {
  first: ["Sua agenda de hoje está pronta", "Toque para consultar a primeira aula."],
  pending: ["Presença para conferir", "Toque para revisar o que falta registrar."],
  summary: ["Resumo do dia", "Toque para conferir os avisos dos seus alunos."],
  renew: ["Treinos a renovar", "Toque para conferir as fichas."],
  missingPlan: ["Alunos sem ficha", "Toque para conferir os cadastros."],
  absences: ["Faltas consecutivas", "Toque para conferir os registros."],
  birthday: ["Aniversários de hoje", "Toque para abrir a lista."],
  dueAssessment: ["Avaliações próximas", "Toque para conferir os prazos."],
  lateAssessment: ["Avaliações atrasadas", "Toque para conferir os prazos."],
  missingAssessment: ["Alunos sem avaliação", "Toque para conferir os cadastros."],
  financeSummary: ["Resumo financeiro", "Abra o DMP para conferir os avisos de hoje."],
  feeDue: ["Vencimentos próximos", "Confira as mensalidades no Financeiro."],
  feeLate: ["Mensalidades a conferir", "Abra o Financeiro para ver as pendências."],
  received: ["Recebimentos do dia", "Confira os registros no Financeiro."],
  billDue: ["Contas a vencer", "Abra o Financeiro para conferir os prazos."],
  billLate: ["Contas a conferir", "Abra o Financeiro para ver as pendências."],
  weekly: ["Sua semana no Financeiro", "Confira o resumo dos últimos sete dias."],
  personal: ["Próxima aula de Personal", "Toque para abrir a agenda."],
  kids: ["Próxima aula de Tênis Kids", "Toque para abrir a agenda."],
  appointment: ["Compromisso próximo", "Confira a agenda no DMP."],
  tomorrow: ["Agenda de amanhã", "Toque para conferir os horários."],
  taskTimed: ["Lembrete com horário", "Toque para abrir os lembretes no DMP."],
  tasks: ["Lembretes pendentes", "Confira suas tarefas no DMP."],
  securityAccess: ["Novo acesso ao DMP", "Confira os aparelhos conectados."],
  securityAttempts: ["Tentativas de entrada", "Houve várias tentativas sem sucesso. Confira as sessões."],
  securityPassword: ["Senha alterada", "Confira seu acesso e reative os avisos."],
  securityKeyAdded: ["Chave cadastrada", "Confira suas chaves de acesso."],
  securityKeyRemoved: ["Chave removida", "Confira suas chaves de acesso."],
  securityEnabled: ["Proteção ativada", "Confira a proteção de novos acessos."],
  securityDisabled: ["Proteção desativada", "Confira a proteção de novos acessos."],
  securityCodes: ["Códigos renovados", "Confira a proteção de novos acessos."],
  securityRecovery: ["Acesso por recuperação", "Um código foi usado para entrar no DMP."],
  test: ["Aviso de teste", "O DMP conseguiu avisar você neste aparelho."],
  watchTest: ["Teste do relógio", "Confira este aviso no Galaxy Watch."]
};
const validKind95 = value => typeof value === "string" && Object.prototype.hasOwnProperty.call(copy94,value);
const home94 = "/app?home=1";
function target94(kind, day) {
  if (kind==="watchTest") return "/app?avisos=1&teste=relogio";
  if (validKind95(kind) && kind.startsWith("security"))
    return ["securityAccess","securityAttempts","securityPassword"].includes(kind) ? "/app?seguranca=1" : "/app?seguranca=chaves";
  if (kind==="taskTimed" || kind==="tasks") return "/app?lembretes=1";
  if (["personal","kids","appointment","tomorrow"].includes(kind)) {
    if (typeof day!=="string" || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return home94;
    const ms=Date.parse(day+"T12:00:00Z");
    if (!Number.isFinite(ms) || new Date(ms).toISOString().slice(0,10)!==day) return home94;
    const date=kind==="tomorrow" ? new Date(ms+86400000).toISOString().slice(0,10) : day;
    return "/app?widget=agenda&date="+date;
  }
  if (["financeSummary","feeDue","feeLate","received","billDue","billLate","weekly"].includes(kind))
    return "/app?avisosFinanceiros=" + kind;
  if (validKind95(kind) && !["test","first","pending"].includes(kind)) return "/app/avisos?tipo=" + kind;
  return kind === "pending" && /^\d{4}-\d{2}-\d{2}$/.test(day)
    ? "/app/widget?widget=remaining&date=" + day : home94;
}
self.addEventListener("push", event => {
  let info;
  try { info = event.data.json(); } catch { return; }
  if (!info || !validKind95(info.kind) ||
      typeof info.day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(info.day) ||
      !Number.isFinite(info.until) || info.until <= Date.now()) return;
  const {day} = info;
  // Also accept native watchTest messages that were already in transit.
  const kind = info.kind === "test" && info.watch === true ? "watchTest" : info.kind;
  if (kind !== "test" && kind !== "watchTest") {
    const local = new Intl.DateTimeFormat("sv-SE", {timeZone:"America/Sao_Paulo", year:"numeric",
      month:"2-digit", day:"2-digit", hour:"2-digit", minute:"2-digit", hourCycle:"h23"}).format(new Date());
    const night=kind.startsWith("security") && info.night===true;
    if (local.slice(0,10) !== day || (!night && (+local.slice(11,13) < 5 || +local.slice(11,13) >= 21))) return;
  }
  const [title,body] = copy94[kind];
  const distinct=kind.startsWith("security") || ["personal","kids","appointment","taskTimed","watchTest"].includes(kind) ? "-"+info.until : "";
  event.waitUntil(self.registration.showNotification("DMP · " + title, {
    body, icon:"/icon-192.png", tag:"dmp94-" + kind + "-" + day + distinct, data:{kind,day}
  }));
});
self.addEventListener("notificationclick", event => {
  const {kind,day} = event.notification.data || {};
  event.notification.close();
  // Never navigate an existing tab away from a form in progress.
  event.waitUntil(self.clients.openWindow(new URL(target94(kind,day), self.location.origin).href));
});
