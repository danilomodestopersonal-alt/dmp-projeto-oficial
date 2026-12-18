import type { FinanceData } from "@/types/financeiro";

// Only a presentation placeholder. Never a historical seed or a writable cloud document.
export const emptyFinanceView: FinanceData = {
  version: 1,
  currentCompetence: new Intl.DateTimeFormat("sv-SE", {timeZone:"America/Sao_Paulo",year:"numeric",month:"2-digit"}).format(new Date()),
  competences: {},
  dsPercent: 0,
  rankingByCompetence: {},
  personalInvoices: [],
  dsKids: [],
  dsReceipts: {},
  expenses: [],
  extraExpenses: [],
  categories: [],
  history: [],
};
