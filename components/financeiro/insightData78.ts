import { remaining, roundMoney, sum, type financeSummary } from "@/lib/financeiro/calculos";
import { planningAmount } from "@/lib/financeiro/prior-planning";
import type { FinanceData, FinanceHistoryEntry, FinanceCompetenceStatus } from "@/types/financeiro";

export type FinanceLink78 = (
  section: "personal" | "expenses" | "ds" | "mercado-pago" | "extras",
  filter?: "ALL" | "OPEN" | "OVERDUE" | "PAID",
) => void;

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const decimal = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });
export const cash = (n: number) => brl.format(n);
export const signedCash = (n: number) => (n > 0 ? "+ " : "") + cash(n);
export const percent = (value: number | null) => value === null ? "—" : decimal.format(value) + "%";
export const share = (value: number, total: number) => total ? 100 * value / total : null;
export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
export const statusName = (status?: FinanceCompetenceStatus) => status === "CLOSED" ? "Fechada" : status === "REOPENED" ? "Reaberta" : "Aberta";
const zone = "America/Sao_Paulo";
const dateParts = new Intl.DateTimeFormat("pt-BR", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" });
const time = new Intl.DateTimeFormat("pt-BR", { timeZone: zone, hour: "2-digit", minute: "2-digit" });

export function todayISO(at = new Date()) {
  const [d, m, y] = dateParts.format(at).split("/");
  return `${y}-${m}-${d}`;
}

// Civil dates do not represent a UTC midnight in São Paulo.
export function displayDate(iso: string, weekday = false) {
  const d = iso.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return "Data indisponível";
  const value = new Date(d + "T12:00:00Z");
  if (!Number.isFinite(value.getTime()) || value.toISOString().slice(0, 10) !== d) return "Data indisponível";
  if (!weekday) return dateParts.format(value);
  const full = value.toLocaleDateString("pt-BR", { weekday: "long", month: "long", day: "numeric", timeZone: zone });
  return full[0].toUpperCase() + full.slice(1);
}
export function eventTime(iso: string, today?: string) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return displayDate(iso);
  const dt = new Date(iso);
  if (!Number.isFinite(dt.getTime())) return "Data indisponível";
  const dia = today && todayISO(dt) === today ? "Hoje" : dateParts.format(dt);
  return dia + " · " + time.format(dt);
}

export function monthName(month: string, withYear = true) {
  const dt = new Date(month + "-01T12:00:00Z");
  if (!Number.isFinite(dt.getTime())) return month;
  return dt.toLocaleDateString("pt-BR", { month: "long", year: withYear ? "numeric" : undefined, timeZone: zone });
}
export const title = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export function calendarWindow(end: string, size: number) {
  const [y, m] = end.split("-").map(Number);
  return Array.from({length: size}, (_, i) => new Date(Date.UTC(y, m - size + i, 1)).toISOString().slice(0, 7));
}

export function isUnidentifiedPix(row: FinanceHistoryEntry) {
  return row.mercadoPago?.isPix === true && !row.mercadoPago.payerName?.trim();
}

export type Projection78 = { id: string; label: string; detail: string; value: number };
export function projectionLines(data: FinanceData, s: ReturnType<typeof financeSummary>): Projection78[] {
  const rows: Projection78[] = [];
  const add = (id: string, label: string, detail: string, value: number) => {
    if (value) rows.push({id, label, detail, value});
  };
  for (const item of s.personal) add("p-" + item.id, item.studentName, "Personal", remaining(item.expectedAmount, item.payments));
  for (const item of s.expenses) add("e-" + item.id, item.name, "Despesa", -remaining(item.expectedAmount, item.payments));
  // DS debits count only when included by the existing planning rule.
  if (s.dsBalance > 0 || s.manualPlanning.ds < 0) add("ds", "DS Tênis", "Acerto", s.dsBalance);
  for (const item of s.manualPlanning.rows) {
    if (item.kind === "DS_CREDIT" || item.kind === "DS_DEBT") continue;
    const incoming = item.kind === "PERSONAL" || item.kind === "OTHER_CREDIT";
    add("a-" + item.id, item.reason, "Origem em " + monthName(item.originCompetence), planningAmount(data, item) * (incoming ? 1 : -1));
  }
  // Keep the official projected result, even when the server supplies a new
  // adjustment not itemised by the monthly lists.
  const adjustment = roundMoney(s.projectedResult - sum(rows.map(r => r.value)));
  if (adjustment) add("other", "Diferença da projeção", "Outros ajustes do planejamento", adjustment);
  return rows;
}

export type Slice78 = {label: string; value: number};
export function chartGroups(items: Slice78[]) {
  if (items.length <= 6) return items;
  return [...items.slice(0, 5), {label:"Demais categorias", value:sum(items.slice(5).map(item => item.value))}];
}

// A single Pix may be split across multiple invoices, each with a history row.
export function countPix78(items: FinanceHistoryEntry[]) {
  return new Set(items.filter(isUnidentifiedPix).map(row => {
    const pix = row.mercadoPago!;
    if (pix.fingerprint) return "fp:" + pix.fingerprint;
    if (pix.bankTransferId) return "bank:" + pix.bankTransferId;
    if (pix.sourceId) return "source:" + pix.sourceId;
    return "row:" + row.id;
  })).size;
}
