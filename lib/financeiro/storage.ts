import type {SeptemberMigrationPlan} from "./personal-sync-core";
import type {KidsAliases} from "./kids-sync-core";
import { initializeDsOpeningBalances } from "./operacoes";
import type { FinanceData, FinanceHistoryEntry } from "@/types/financeiro";

type FinanceReconciliation = {personal:readonly SeptemberMigrationPlan[];kids:KidsAliases};
const reconciliationRules = new WeakMap<FinanceData,FinanceReconciliation>();
export function readFinanceReconciliation(data:FinanceData):FinanceReconciliation {return reconciliationRules.get(data) || {personal:[],kids:[]};}

const pendingDsOpeningInitialization = new WeakSet<FinanceData>();
export function hasPendingDsOpeningInitialization(data: FinanceData) { return pendingDsOpeningInitialization.has(data); }

const STORAGE_KEY = "dmp_finance_v1";
const CLOUD_VERSION_KEY = "dmp_finance_cloud_updated_at";

function hasCurrentShape(value: unknown): value is FinanceData {
  if (!value || typeof value !== "object") return false;
  const data = value as Partial<FinanceData>;
  return data.version === 1
    && typeof data.currentCompetence === "string"
    && !!data.competences
    && typeof data.competences === "object"
    && typeof data.dsPercent === "number"
    && !!data.rankingByCompetence
    && typeof data.rankingByCompetence === "object"
    && Array.isArray(data.personalInvoices)
    && Array.isArray(data.dsKids)
    && !!data.dsReceipts
    && typeof data.dsReceipts === "object"
    && Array.isArray(data.expenses)
    && Array.isArray(data.extraExpenses)
    && Array.isArray(data.categories);
}

function uniqueIds<T extends { id: string }>(items: T[], prefix: string): T[] {
  const used = new Set<string>();
  return items.map((item, index) => {
    const base = typeof item.id === "string" && item.id.trim()
      ? item.id.trim()
      : `${prefix}-${index + 1}`;
    let id = base;
    let suffix = 2;
    while (used.has(id)) {
      id = `${base}-${suffix}`;
      suffix += 1;
    }
    used.add(id);
    return id === item.id ? item : { ...item, id };
  });
}

function normalizeHistory(items: unknown): FinanceHistoryEntry[] {
  if (!Array.isArray(items)) return [];
  return uniqueIds(
    items.filter(item => item && typeof item === "object" && typeof (item as FinanceHistoryEntry).description === "string") as FinanceHistoryEntry[],
    "history"
  );
}

export function normalizeFinanceData(value: unknown, fallback: FinanceData): FinanceData {
  if (!hasCurrentShape(value)) return fallback;

  const currentCompetence = value.competences[value.currentCompetence]
    ? value.currentCompetence
    : Object.keys(value.competences).sort().at(-1) || fallback.currentCompetence;

  const normalized: FinanceData = {
    ...value,
    currentCompetence,
    eventsByCompetence: value.eventsByCompetence && typeof value.eventsByCompetence === "object" ? value.eventsByCompetence : {},
    personalInvoices: uniqueIds(value.personalInvoices, "personal").map(item => ({ ...item, payments: uniqueIds(Array.isArray(item.payments) ? item.payments : [], `personal-payment-${item.id}`) })),
    dsKids: uniqueIds(value.dsKids, "kid"),
    expenses: uniqueIds(value.expenses, "expense").map(item => ({ ...item, payments: uniqueIds(Array.isArray(item.payments) ? item.payments : [], `expense-payment-${item.id}`) })),
    extraExpenses: uniqueIds(value.extraExpenses, "extra"),
    carriedPendencies: uniqueIds(Array.isArray(value.carriedPendencies) ? value.carriedPendencies : [], "carryover"),
    dsReceipts: Object.fromEntries(
      Object.entries(value.dsReceipts).map(([competence, receipts]) => [
        competence,
        uniqueIds(Array.isArray(receipts) ? receipts : [], `ds-${competence}`),
      ])
    ),
    dsReturns: Object.fromEntries(
      Object.entries(value.dsReturns || {}).map(([competence, payments]) => [
        competence,
        uniqueIds(Array.isArray(payments) ? payments : [], `ds-return-${competence}`),
      ])
    ),
    dsOpeningBalances: value.dsOpeningBalances && typeof value.dsOpeningBalances === "object" ? value.dsOpeningBalances : {},
    categories: [...new Set(value.categories.filter(item => typeof item === "string" && item.trim()).map(item => item.trim()))].sort((a, b) => a.localeCompare(b, "pt-BR")),
    history: normalizeHistory(value.history).length ? normalizeHistory(value.history) : normalizeHistory(fallback.history),
  };
  const initialized = initializeDsOpeningBalances(normalized);
  if (initialized !== normalized) pendingDsOpeningInitialization.add(initialized);
  return initialized;
}

export function loadFinanceData(fallback: FinanceData): FinanceData {
  if (typeof window === "undefined") return fallback;
  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (!saved) return fallback;
  try {
    return normalizeFinanceData(JSON.parse(saved), fallback);
  } catch {
    return fallback;
  }
}

export function saveFinanceData(data: FinanceData) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function rememberFinanceCloudVersion(value: unknown) {
  if (typeof window === "undefined") return;
  const text = typeof value === "string" ? value : "";
  if (text) window.sessionStorage.setItem(CLOUD_VERSION_KEY, text);
  else window.sessionStorage.removeItem(CLOUD_VERSION_KEY);
}

function readFinanceCloudVersion() {
  if (typeof window === "undefined") return "";
  return window.sessionStorage.getItem(CLOUD_VERSION_KEY) || "";
}

export async function fetchFinanceCloud(fallback: FinanceData): Promise<FinanceData | null> {
  const response = await fetch("/api/finance", { cache: "no-store" });

  if (!response.ok) {
    throw new Error("Falha ao carregar o Financeiro da nuvem.");
  }

  const result = await response.json();

  rememberFinanceCloudVersion(result?.updatedAt);

  if (!hasCurrentShape(result?.data)) return null;

  const authorizedFallback = Array.isArray(result.legacyHistory) ? {...fallback,history:result.legacyHistory} : fallback;
  const data = normalizeFinanceData(result.data, authorizedFallback);
  reconciliationRules.set(data,{personal:Array.isArray(result.reconciliation?.personal)?result.reconciliation.personal:[],kids:Array.isArray(result.reconciliation?.kids)?result.reconciliation.kids:[]});
  return data;
}

export async function saveFinanceCloud(data: FinanceData, reviewedVersion?:string) {
  const expected = reviewedVersion ?? readFinanceCloudVersion();

  const headers: Record<string,string> = {
    "Content-Type": "application/json",
  };

  if (expected) {
    headers["X-DMP-Expected-Updated-At"] = expected;
  }

  const response = await fetch("/api/finance", {
    method: "PUT",
    headers,
    body: JSON.stringify(data),
  });

  const result = await response.json().catch(() => ({}));

  if (response.status === 409) {
    throw new Error("FINANCE_CONFLICT");
  }

  if (!response.ok) {
    throw new Error(
      result?.error || "Falha ao salvar o Financeiro na nuvem."
    );
  }

  if(reviewedVersion !== undefined && (!result?.ok || typeof result.updatedAt !== "string" || !result.updatedAt))
    throw new Error("Não foi possível confirmar a alteração na nuvem.");
  rememberFinanceCloudVersion(result?.updatedAt);

  return result;
}
