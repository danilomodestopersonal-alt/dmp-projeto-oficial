import type {FinanceExpense, PersonalInvoice} from "@/types/financeiro";
import {
  dueDateFor, expenseStatus, invoiceStatus, localDateISO, paid, remaining,
  roundMoney, sum, type PaymentStatus,
} from "@/lib/financeiro/calculos";

export type Filter78 = "ALL" | "OPEN" | "OVERDUE" | "PAID";
export type Deadline78 = "OVERDUE" | "TODAY" | "NEXT";
type Entry = FinanceExpense | PersonalInvoice;
export type Row78<T extends Entry> = {
  item: T;
  due: string;
  status: PaymentStatus;
  deadline: Deadline78 | null;
  received: number;
  left: number;
  name: string;
};

export function normalize78(value:string) {
  return value.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ");
}

export function rows78<T extends Entry>(items: T[], now = new Date()): Row78<T>[] {
  const today = localDateISO(now);
  return items.map(item => {
    const left = remaining(item.expectedAmount, item.payments);
    const due = dueDateFor(item.competence, item.dueDay);
    const status = "studentName" in item ? invoiceStatus(item, now) : expenseStatus(item, now);
    return {
      item, due, status, left, received: paid(item.payments),
      name: "studentName" in item ? item.studentName : item.name,
      deadline: left <= 0 ? null : due < today ? "OVERDUE" : due === today ? "TODAY" : "NEXT",
    };
  });
}

export function filter78<T extends Entry>(rows: Row78<T>[], filter: Filter78, query = "", descending = false, deadline: Deadline78 | null = null) {
  const match = normalize78(query);
  return rows.filter(row => {
    if (match && !normalize78(row.name).includes(match)) return false;
    if (deadline && row.deadline !== deadline) return false;
    if (filter === "PAID") return row.status === "PAID";
    if (filter === "OVERDUE") return row.status.includes("OVERDUE");
    // As faturas que aguardam valor também são pendentes, mesmo sem saldo atribuído.
    return filter !== "OPEN" || row.status !== "PAID";
  }).sort((a,b) => {
    const order = a.due.localeCompare(b.due);
    return (descending ? -order : order) || a.name.localeCompare(b.name, "pt-BR");
  });
}

export function dueLabel78(iso: string) {
  const [year,month,day] = iso.split("-").map(Number);
  const weekday = ["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"][new Date(year,month-1,day).getDay()];
  return weekday + ", " + iso.slice(8,10) + "/" + iso.slice(5,7);
}

export const periods78 = [
  {id:"OVERDUE", label:"Em atraso", color:"#d64253", text:"#b3273c"},
  {id:"TODAY", label:"Vence hoje", color:"#ee9a2b", text:"#9d4a0d"},
  {id:"NEXT", label:"Próximos dias", color:"#4b7ed4", text:"#215caa"},
] as const;

export function outstanding78(rows: Row78<FinanceExpense>[], payable: number) {
  // Agrupar as contas inteiras do mês, mesmo durante uma busca. Não atribuir
  // datas fictícias a saldos anteriores que também compõem o total do Resumo.
  const groups = periods78.map(period => ({
    ...period, value: sum(rows.filter(row => row.deadline === period.id).map(row => row.left)),
  }));
  const undated = roundMoney(payable - sum(groups.map(g => g.value)));
  return {groups, undated};
}
