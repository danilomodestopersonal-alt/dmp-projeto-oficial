import type { FinanceData, FinanceExpense, PersonalInvoice } from "@/types/financeiro";
import { dueDateFor, remaining, roundMoney, sum } from "@/lib/financeiro/calculos";
import { validMoney90, labelMonth90 } from "@/lib/financeiro/rates90";
import { validWidgetDate } from "@/lib/widget/links";
import type { FinanceKind96 } from "./policy";

const date96 = (value: unknown): value is string =>
  typeof value === "string" && validWidgetDate(value);
const month96 = (value: unknown): value is string =>
  typeof value === "string" && /^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(value);
const offset96 = (day: string, delta: number) =>
  new Date(Date.parse(day + "T12:00:00Z") + delta * 86400000).toISOString().slice(0,10);

// Obligation follows the billing month. The Financeiro considers any recorded
// payment when calculating its balance, even if it belongs to another cash month.
function pending96(data: FinanceData, row: PersonalInvoice | FinanceExpense) {
  const {competence, dueDay, expectedAmount, payments} = row;
  if (!month96(competence) || !Number.isInteger(dueDay) || dueDay < 1 || dueDay > 31 ||
      !validMoney90(expectedAmount) || expectedAmount === 0 || !Array.isArray(payments) ||
      !payments.every(p => validMoney90(p?.amount))) return null;
  // P91 can persist a future bill without opening its month in competences.
  const state = data.competences[competence];
  if (state && state.status !== "OPEN" && state.status !== "REOPENED") return null;
  const amount = remaining(expectedAmount, payments);
  if (amount <= 0) return null;
  return {amount, date: dueDateFor(competence, dueDay)};
}

export type FinanceItem96 = {
  kind: Exclude<FinanceKind96, "weekly">;
  id: string;
  title: string;
  date: string;
  amount: number;
  detail: string;
};
export type FinanceReport96 = {
  items: FinanceItem96[];
  week: {start: string; end: string; income: number; expenses: number; balance: number};
};
const record96 = (v: unknown) => !!v && typeof v === "object" && !Array.isArray(v);
const text96 = (v: unknown): v is string => typeof v === "string" && !!v.trim();

// For the authenticated Financeiro view only. The push worker consumes kinds,
// never the item list, receipt identifiers, amounts or private descriptions.
export function finance96(data: FinanceData, day: string, lead: number): FinanceReport96 {
  if (!date96(day) || ![0,1,3,5,7].includes(lead) || data?.version !== 1 ||
      !record96(data.competences) || !Array.isArray(data.personalInvoices) ||
      !Array.isArray(data.expenses) || !Array.isArray(data.extraExpenses) ||
      !record96(data.dsReceipts) || !Array.isArray(data.otherReceipts ?? []))
    throw Error("Não foi possível conferir o Financeiro.");

  const start = offset96(day,-6);
  const lastDue = offset96(day,lead);
  const items: FinanceItem96[] = [];
  const incoming: number[] = [], outgoing: number[] = [];
  const inWeek = (p: {date: string | null; amount: number}) =>
    date96(p?.date) && p.date >= start && p.date <= day && validMoney90(p.amount) && p.amount > 0;
  const receipt = (p: {id: string; date: string | null; amount: number},
                   source: string, title: string, detail: string) => {
    if (!inWeek(p)) return;
    incoming.push(p.amount);
    if (p.date === day && text96(p.id)) {
      items.push({kind:"received", id:source + ":" + p.id, title, date:day, amount:p.amount, detail});
    }
  };
  const due = (row: PersonalInvoice | FinanceExpense, source: "fee" | "bill", title: string) => {
    const entry = pending96(data,row);
    if (!entry || entry.date > lastDue || !text96(row.id) || !text96(title)) return;
    const kind = source === "fee" ? entry.date < day ? "feeLate" : "feeDue"
      : entry.date < day ? "billLate" : "billDue";
    items.push({kind, id:source + ":" + row.id, title:title.trim(), ...entry,
      detail:entry.amount < row.expectedAmount ? "Saldo após pagamento parcial" : "Saldo em aberto"});
  };

  // Avoid expenseContinuations, renewal projections, priorPlanning and history.
  // Only the actual row and its current payments include reversals and write-offs.
  for (const row of data.personalInvoices) {
    if (!row || row.excludedFromTotals || row.cancellation?.active || !Array.isArray(row.payments)) continue;
    due(row,"fee",row.studentName);
    for (const p of row.payments) {
      receipt(p,"fee:" + row.id,text96(row.studentName) ? row.studentName.trim() : "Personal",
        month96(row.competence) ? "Mensalidade de " + labelMonth90(row.competence) : "Mensalidade");
    }
  }
  for (const row of data.expenses) {
    if (!row || !Array.isArray(row.payments)) continue;
    due(row,"bill",row.name);
    for (const p of row.payments) if (inWeek(p)) outgoing.push(p.amount);
  }
  // Match financeSummary's realized cash. Only linked interest/charges count
  // among extras. DS settlements, scheduled income and DS returns are separate.
  for (const extra of data.extraExpenses) {
    if (extra?.expenseCharge && inWeek(extra)) outgoing.push(extra.amount);
  }
  for (const [origin,rows] of Object.entries(data.dsReceipts)) {
    if (!Array.isArray(rows)) throw Error("Não foi possível conferir os recebimentos.");
    for (const p of rows) {
      receipt(p,"ds:" + origin,text96(p?.sourceName) ? p.sourceName.trim() : "Repasse recebido","DS Tênis");
    }
  }
  for (const p of data.otherReceipts ?? []) {
    receipt(p,"other",text96(p?.description) ? p.description.trim() : "Crédito recebido","Outros recebimentos");
  }

  items.sort((a,b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title,"pt-BR") ||
    a.id.localeCompare(b.id));
  const income = sum(incoming), expenses = sum(outgoing);
  return {items, week:{start,end:day,income,expenses,balance:roundMoney(income - expenses)}};
}

// Fixed projection shared by the worker and authenticated report endpoint.
// No notes, reconciliation metadata, account links, history or student records.
const paymentsSQL96 = `SELECT COALESCE(jsonb_agg(jsonb_build_object(
  'id',p->'id','date',p->'date','amount',p->'amount'
)), '[]'::jsonb) FROM jsonb_array_elements(r->'payments') p`;
const obligationsSQL96 = (key: "personalInvoices" | "expenses") => `(
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id',r->'id','competence',r->'competence','dueDay',r->'dueDay','expectedAmount',r->'expectedAmount',
    ${key === "personalInvoices"
      ? "'studentName',r->'studentName','excludedFromTotals',r->'excludedFromTotals','cancellation',jsonb_build_object('active',r->'cancellation'->'active')"
      : "'name',r->'name'"},
    'payments',CASE WHEN jsonb_typeof(r->'payments')='array' THEN (${paymentsSQL96}) END
  )), '[]'::jsonb) FROM jsonb_array_elements(d.payload->'${key}') r
)`;
export const sql96 = `SELECT jsonb_build_object(
  'version',d.payload->'version','competences',d.payload->'competences',
  'personalInvoices',${obligationsSQL96("personalInvoices")},
  'expenses',${obligationsSQL96("expenses")},
  'extraExpenses',(
    SELECT COALESCE(jsonb_agg(jsonb_build_object(
      'date',x->'date','amount',x->'amount','expenseCharge',true
    )), '[]'::jsonb) FROM jsonb_array_elements(d.payload->'extraExpenses') x
    WHERE jsonb_typeof(x->'expenseCharge')='object'
  ),
  'dsReceipts',(
    SELECT COALESCE(jsonb_object_agg(origin,(
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'id',p->'id','date',p->'date','amount',p->'amount','sourceName',p->'sourceName'
      )), '[]'::jsonb) FROM jsonb_array_elements(receipts) p
    )), '{}'::jsonb) FROM jsonb_each(d.payload->'dsReceipts') AS ds(origin,receipts)
  ),
  'otherReceipts',(
    SELECT COALESCE(jsonb_agg(jsonb_build_object(
      'id',p->'id','date',p->'date','amount',p->'amount','description',p->'description'
    )), '[]'::jsonb) FROM jsonb_array_elements(d.payload->'otherReceipts') p
  )
) AS payload FROM dmp_data d WHERE d.id='finance_v1'
  AND jsonb_typeof(d.payload->'personalInvoices')='array'
  AND jsonb_typeof(d.payload->'expenses')='array'
  AND jsonb_typeof(d.payload->'extraExpenses')='array'
  AND jsonb_typeof(d.payload->'dsReceipts')='object'`;
