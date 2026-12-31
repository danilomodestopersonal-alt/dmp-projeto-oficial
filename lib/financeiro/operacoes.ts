import {setIcon90,type IconChoice90} from "./expense-icons90";
import {originalDsBalance as dsBalanceFor} from "./ds-settlement";
import {editExpenseSeries,expenseSeriesValues,type ExpenseEditScope} from "./expense-series";
import type {
  DsKidEntry,
  ExtraExpense,
  FinanceCarryoverEntry,
  FinanceCarryoverKind,
  FinanceData,
  FinanceExpense,
  FinanceExpenseKind,
  FinanceHistoryEntry,
  FinanceHistoryKind,
  PersonalInvoice,
} from "@/types/financeiro";

export type FinanceCommand =
  | { type: "SWITCH_COMPETENCE"; competence: string }
  | { type: "CREATE_NEXT_COMPETENCE"; fromCompetence: string }
  | { type: "CLOSE_COMPETENCE"; competence: string; createNext?: boolean }
  | { type: "REOPEN_COMPETENCE"; competence: string }
  | { type: "PERSONAL_CREATE"; competence: string; studentName: string; dueDay: number; expectedAmount: number }
  | { type: "PERSONAL_UPDATE"; id: string; studentName: string; dueDay: number; expectedAmount: number }
  | { type: "PERSONAL_DELETE"; id: string }
  | { type: "PERSONAL_PAYMENT_ADD"; invoiceId: string; date: string; amount: number; note?: string }
  | { type: "PERSONAL_PAYMENT_DELETE"; invoiceId: string; paymentId: string }
  | { type: "DS_KID_CREATE"; competence: string; studentName: string; amount: number; dueDay?:number|null; billingMode?:"SINGLE"|"INSTALLMENT"|"RECURRING"; tennisCategory?:"RED"|"ORANGE"|"GREEN"|null; installmentCurrent?: number | null; installmentTotal?: number | null }
  | { type: "DS_KID_UPDATE"; id: string; studentName: string; amount: number; dueDay?:number|null; billingMode?:"SINGLE"|"INSTALLMENT"|"RECURRING"; tennisCategory?:"RED"|"ORANGE"|"GREEN"|null; installmentCurrent?: number | null; installmentTotal?: number | null }
  | { type: "DS_KID_DELETE"; id: string }
  | { type: "DS_RECEIPT_ADD"; competence: string; date: string; amount: number; sourceName?: string; note?: string }
  | { type: "DS_RECEIPT_DELETE"; competence: string; receiptId: string }
  | { type: "DS_RETURN_ADD"; competence: string; date: string; amount: number; note?: string }
  | { type: "DS_RETURN_DELETE"; competence: string; returnId: string }
  | { type: "DS_OPENING_BALANCE_SET"; competence: string; balance: number; note: string }
  | { type: "RANKING_SET"; competence: string; amount: number }
  | { type: "EVENTS_SET"; competence: string; amount: number }
  | { type: "EXPENSE_ICON"; expenseId:string; choice:IconChoice90 }
  | { type: "EXPENSE_CREATE"; icon?:IconChoice90; startCompetence?:string; competence: string; name: string; dueDay: number; expectedAmount: number; kind: FinanceExpenseKind; installmentCurrent?: number | null; installmentTotal?: number | null; note?: string; paymentLink?: string }
  | { type: "EXPENSE_UPDATE"; scope?:ExpenseEditScope; id: string; name: string; dueDay: number; expectedAmount: number; kind: FinanceExpenseKind; installmentCurrent?: number | null; installmentTotal?: number | null; note?: string; paymentLink?: string }
  | { type: "EXPENSE_DELETE"; id: string; scope?:"CURRENT"|"CURRENT_AND_FUTURE" }
  | { type: "EXPENSE_PAYMENT_ADD"; expenseId: string; date: string; amount: number; note?: string }
  | { type: "EXPENSE_PAYMENT_DELETE"; expenseId: string; paymentId: string }
  | { type: "EXTRA_CREATE"; competence: string; date: string; description: string; category: string; paymentMethod?: string; amount: number }
  | { type: "EXTRA_UPDATE"; id: string; date: string; description: string; category: string; paymentMethod?: string; amount: number }
  | { type: "EXTRA_DELETE"; id: string }
  | { type: "CATEGORY_CREATE"; name: string; competence: string }
  | { type: "CATEGORY_RENAME"; oldName: string; newName: string; competence: string }
  | { type: "CATEGORY_ARCHIVE"; name: string; competence: string }
  | { type: "CATEGORY_DELETE"; name: string; competence: string }
  | { type: "CARRYOVER_CREATE"; competence: string; originCompetence: string; studentId?: string | null; studentName: string; amount: number; kind: FinanceCarryoverKind; note?: string; sourceEntryId?: string | null }
  | { type: "CARRYOVER_UPDATE"; id: string; originCompetence: string; studentId?: string | null; studentName: string; amount: number; kind: FinanceCarryoverKind; note?: string; sourceEntryId?: string | null }
  | { type: "CARRYOVER_DELETE"; id: string };

function id(prefix: string) {
  const suffix = typeof globalThis.crypto?.randomUUID === "function"
    ? globalThis.crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return `${prefix}-${suffix}`;
}

function nowIso() {
  return new Date().toISOString();
}

// Preenche apenas chaves ausentes de competências abertas; zero explícito é definitivo.
export function initializeDsOpeningBalances(data: FinanceData): FinanceData {
  let next = data;
  for (const competence of Object.keys(data.competences).sort()) {
    if (competence >= "2026-11") continue;
    if (competence < data.currentCompetence && competence !== "2026-10") continue;
    if (!isCompetenceEditable(data, competence) || Object.prototype.hasOwnProperty.call(next.dsOpeningBalances || {}, competence)) continue;
    const previous = previousCompetence(competence);
    // Correção específica aprovada para outubro, já existente antes do transporte.
    const confirmedOctober = competence === "2026-10";
    if (!confirmedOctober && !data.competences[previous]) continue;
    const balance = confirmedOctober ? -1611.36 : dsBalanceFor(next, previous);
    next = withHistory({...next, dsOpeningBalances:{...next.dsOpeningBalances,[competence]:balance}},
      historyEntry(competence,"DS_OPENING_BALANCE_UPDATED",`Saldo anterior da DS inicializado: ${describeDsBalance(balance)} · ${confirmedOctober?"saldo de setembro confirmado com a DS":"transportado de " + previous}.`,balance));
  }
  return next;
}
function describeDsBalance(value: number) {
  return `${value < 0 ? "A devolver" : value > 0 ? "A receber" : "Zerado"} R$ ${Math.abs(value).toFixed(2)}`;
}

function historyEntry(competence: string, kind: FinanceHistoryKind, description: string, amount?: number, entityId?: string): FinanceHistoryEntry {
  return { id: id("history"), occurredAt: nowIso(), competence, kind, description, amount, entityId };
}

function withHistory(data: FinanceData, entry: FinanceHistoryEntry): FinanceData {
  return { ...data, history: [...(data.history || []), entry] };
}

export function isCompetenceEditable(data: FinanceData, competence = data.currentCompetence) {
  return data.competences[competence]?.status !== "CLOSED";
}

export function nextCompetence(value: string) {
  const [year, month] = value.split("-").map(Number);
  const date = new Date(year, month, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function previousCompetence(value: string) {
  const [year, month] = value.split("-").map(Number);
  const date = new Date(year, month - 2, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function generateNextCompetence(data: FinanceData, fromCompetence: string) {
  data = initializeDsOpeningBalances(data);
  const target = nextCompetence(fromCompetence);
  if (data.competences[target]) {
    return { ...initializeDsOpeningBalances(data), currentCompetence: target };
  }

  if (target >= "2026-11" && !Object.prototype.hasOwnProperty.call(data.dsOpeningBalances||{},target) &&
      ((data.dsReceipts[target]||[]).length || (data.dsReturns?.[target]||[]).length || data.rankingByCompetence[target] || data.eventsByCompetence?.[target])) {
    throw new Error("A competência futura já contém acerto DS sem saldo inicial definido. Confira e defina o saldo explicitamente antes de abrir o mês.");
  }
  const sourcePersonal = data.personalInvoices
    .filter(item => item.competence === fromCompetence)
    .filter(item => !item.excludedFromTotals)
    .filter(item => item.autoRenew !== false);
  const sourceKids = data.dsKids
    .filter(item => item.competence === fromCompetence)
    .filter(item=>!item.excludedFromTotals)
    .filter(item=>!!item.studentId)
    .filter(item=>item.billingMode!=="SINGLE");
  const sourceExpenses = [...data.expenses,...(data.expenseContinuations||[])].filter(item => item.competence === fromCompetence);

  const personalInvoices: PersonalInvoice[] = sourcePersonal.map(item => ({
    ...item,
    cancellation: undefined,
    id: id("personal"),
    competence: target,
    payments: [],
  }));

  const dsKids: DsKidEntry[] = sourceKids
    .filter(item => !(item.installmentCurrent && item.installmentTotal && item.installmentCurrent >= item.installmentTotal))
    .map(item => ({
      ...item,
      id: id("kid"),
      competence: target,
      installmentCurrent: item.installmentCurrent && item.installmentTotal
        ? Math.min(item.installmentCurrent + 1, item.installmentTotal)
        : item.installmentCurrent ?? null,
    }));

  // A one-month omission also supplies the seed for the following month.
  // It must not be regenerated when the planned month actually opens.
  const skipped = new Set((data.expenseContinuations||[]).filter(e=>e.competence===target).map(e=>e.seriesId||e.id));
  const expenses: FinanceExpense[] = sourceExpenses.flatMap(item => {
    if(skipped.has(item.seriesId||item.id))return [];
    const pattern=expenseSeriesValues(data,item,target),futureKind=pattern?.kind||item.kind;
    if (futureKind === "VARIABLE" || (data.expenseSeriesStops?.[item.seriesId||item.id] && target >= data.expenseSeriesStops[item.seriesId||item.id])) return [];
    if(futureKind==="INSTALLMENT"&&(pattern?Number(pattern.installmentCurrent)>Number(pattern.installmentTotal):item.installmentCurrent&&item.installmentTotal&&item.installmentCurrent>=item.installmentTotal))return [];
    return [{
      ...item,
      ...pattern,
      id: id("expense"),
      seriesId: item.seriesId || item.id,
      startCompetence: item.startCompetence || item.competence,
      competence: target,
      expectedAmount: pattern?.expectedAmount ?? (item.kind === "CARD" ? 0 : item.expectedAmount),
      installmentCurrent: pattern?.installmentCurrent ?? (item.kind === "INSTALLMENT" && item.installmentCurrent && item.installmentTotal
        ? Math.min(item.installmentCurrent + 1, item.installmentTotal)
        : item.installmentCurrent ?? null),
      payments: [],
    }];
  });

  const created: FinanceData = {
    ...data,
    currentCompetence: target,
    competences: {
      ...data.competences,
      [target]: { status: "OPEN", openedAt: nowIso() },
    },
    rankingByCompetence: { ...data.rankingByCompetence, [target]: data.rankingByCompetence[target] ?? 0 },
    eventsByCompetence: { ...(data.eventsByCompetence || {}), [target]: data.eventsByCompetence?.[target] ?? 0 },
    personalInvoices: [...data.personalInvoices, ...personalInvoices.filter(item => !data.personalInvoices.some(old => old.competence===target && (old.studentId && old.studentId===item.studentId || !old.studentId && old.studentName===item.studentName)))],
    dsKids: [...data.dsKids, ...dsKids.filter(item => !data.dsKids.some(old => old.competence===target && old.studentId===item.studentId))],
    dsReceipts: { ...data.dsReceipts, [target]: data.dsReceipts[target] || [] },
    dsReturns: { ...(data.dsReturns || {}), [target]: data.dsReturns?.[target] || [] },
    dsOpeningBalances: { ...(data.dsOpeningBalances || {}), [target]: Object.prototype.hasOwnProperty.call(data.dsOpeningBalances || {}, target) ? data.dsOpeningBalances![target] : (target >= "2026-11" ? 0 : dsBalanceFor(data, fromCompetence)) },
    expenses: [...data.expenses, ...expenses.filter(item => !data.expenses.some(old => old.competence===target && (old.seriesId||old.id)===(item.seriesId||item.id)))],
  };

  return withHistory(created, historyEntry(target, "COMPETENCE_CREATED", `Competência ${target} criada automaticamente a partir de ${fromCompetence}.`));
}

function commandCompetence(data: FinanceData, command: FinanceCommand): string {
  if(command.type==="EXPENSE_CREATE" && command.startCompetence) return command.startCompetence;
  if ("competence" in command && typeof command.competence === "string") return command.competence;
  if ("fromCompetence" in command) return command.fromCompetence;
  if ("invoiceId" in command) return data.personalInvoices.find(item => item.id === command.invoiceId)?.competence || data.currentCompetence;
  if ("expenseId" in command) return data.expenses.find(item => item.id === command.expenseId)?.competence || data.currentCompetence;
  if ("id" in command) {
    return data.personalInvoices.find(item => item.id === command.id)?.competence
      || data.dsKids.find(item => item.id === command.id)?.competence
      || data.expenses.find(item => item.id === command.id)?.competence
      || data.extraExpenses.find(item => item.id === command.id)?.competence
      || (data.carriedPendencies || []).find(item => item.id === command.id)?.competence
      || data.currentCompetence;
  }
  return data.currentCompetence;
}

function isMutatingCommand(command: FinanceCommand) {
  return !["SWITCH_COMPETENCE", "CREATE_NEXT_COMPETENCE", "REOPEN_COMPETENCE"].includes(command.type);
}

export function applyFinanceCommand(data: FinanceData, command: FinanceCommand): FinanceData {
  const competence = commandCompetence(data, command);
  const targetId = "invoiceId" in command ? command.invoiceId : "id" in command ? command.id : null;
  const target = data.personalInvoices.find(item=>item.id===targetId);
  if (target?.cancellation?.active || (command.type==="PERSONAL_DELETE" && target?.cancellation)) return data;
  if (isMutatingCommand(command) && command.type !== "CLOSE_COMPETENCE" && !isCompetenceEditable(data, competence)) return data;

  switch (command.type) {
    case "SWITCH_COMPETENCE":
      return data.competences[command.competence] ? { ...data, currentCompetence: command.competence } : data;

    case "CREATE_NEXT_COMPETENCE":
      return generateNextCompetence(data, command.fromCompetence);

    case "CLOSE_COMPETENCE": { const closed: FinanceData = {
        ...data,
        competences: {
          ...data.competences,
          [command.competence]: { ...(data.competences[command.competence] || { status: "OPEN" }), status: "CLOSED", closedAt: nowIso() },
        },
      };
      const withLog = withHistory(closed, historyEntry(command.competence, "COMPETENCE_CLOSED", `Competência ${command.competence} fechada.`));
      return command.createNext ? generateNextCompetence(withLog, command.competence) : withLog;
    }

    case "REOPEN_COMPETENCE": {
      const reopened: FinanceData = {
        ...data,
        competences: {
          ...data.competences,
          [command.competence]: { ...(data.competences[command.competence] || { status: "OPEN" }), status: "REOPENED", reopenedAt: nowIso() },
        },
      };
      return withHistory(reopened, historyEntry(command.competence, "COMPETENCE_REOPENED", `Competência ${command.competence} reaberta.`));
    }

    case "PERSONAL_CREATE": { const invoice: PersonalInvoice = { id: id("personal"), competence: command.competence, studentName: command.studentName.trim(), dueDay: command.dueDay, expectedAmount: command.expectedAmount, payments: [], autoRenew:true, profileManaged:false, excludedFromTotals:false };
      return withHistory({ ...data, personalInvoices: [...data.personalInvoices, invoice] }, historyEntry(command.competence, "PERSONAL_CREATED", `Mensalidade de ${invoice.studentName} criada.`, invoice.expectedAmount, invoice.id));
    }

    case "PERSONAL_UPDATE": { const current = data.personalInvoices.find(item => item.id === command.id); if (!current) return data;
      const updated = data.personalInvoices.map(item => item.id === command.id ? { ...item, studentName: command.studentName.trim(), dueDay: command.dueDay, expectedAmount: command.expectedAmount } : item);
      return withHistory({ ...data, personalInvoices: updated }, historyEntry(current.competence, "PERSONAL_UPDATED", `Mensalidade de ${command.studentName.trim()} atualizada.`, command.expectedAmount, command.id));
    }

    case "PERSONAL_DELETE": { const current = data.personalInvoices.find(item => item.id === command.id); if (!current) return data;
      return withHistory({ ...data, personalInvoices: data.personalInvoices.filter(item => item.id !== command.id) }, historyEntry(current.competence, "PERSONAL_DELETED", `Mensalidade de ${current.studentName} excluída.`, current.expectedAmount, current.id));
    }

    case "PERSONAL_PAYMENT_ADD": { const invoice = data.personalInvoices.find(item => item.id === command.invoiceId); if (!invoice) return data;
      const payment = { id: id("payment"), date: command.date, amount: command.amount, note: command.note?.trim() || undefined };
      const updated = data.personalInvoices.map(item => item.id === command.invoiceId ? { ...item, payments: [...item.payments, payment] } : item);
      return withHistory({ ...data, personalInvoices: updated }, historyEntry(invoice.competence, "PERSONAL_PAYMENT_ADDED", `Recebimento de ${invoice.studentName} registrado.`, command.amount, invoice.id));
    }

    case "PERSONAL_PAYMENT_DELETE": { const invoice = data.personalInvoices.find(item => item.id === command.invoiceId); if (!invoice) return data; const payment = invoice.payments.find(item => item.id === command.paymentId); if (!payment) return data;
      const updated = data.personalInvoices.map(item => item.id === command.invoiceId ? { ...item, payments: item.payments.filter(p => p.id !== command.paymentId) } : item);
      return withHistory({ ...data, personalInvoices: updated }, historyEntry(invoice.competence, "PERSONAL_PAYMENT_DELETED", `Recebimento de ${invoice.studentName} removido.`, payment.amount, invoice.id));
    }

    case "DS_KID_CREATE": { const kid: DsKidEntry = { id: id("kid"), competence: command.competence, studentName: command.studentName.trim(), amount: command.amount, dueDay:command.dueDay??null, billingMode:command.billingMode||"RECURRING", tennisCategory:command.tennisCategory??null, installmentCurrent: command.installmentCurrent ?? null, installmentTotal: command.installmentTotal ?? null };
      return withHistory({ ...data, dsKids: [...data.dsKids, kid] }, historyEntry(command.competence, "DS_KID_CREATED", `Aluno Kids ${kid.studentName} criado.`, kid.amount, kid.id));
    }

    case "DS_KID_UPDATE": { const current = data.dsKids.find(item => item.id === command.id); if (!current) return data;
      const updated = data.dsKids.map(item => item.id === command.id ? { ...item, studentName: command.studentName.trim(), amount: command.amount, dueDay:command.dueDay??null, billingMode:command.billingMode||item.billingMode||"RECURRING", tennisCategory:command.tennisCategory??null, installmentCurrent: command.installmentCurrent ?? null, installmentTotal: command.installmentTotal ?? null } : item);
      return withHistory({ ...data, dsKids: updated }, historyEntry(current.competence, "DS_KID_UPDATED", `Aluno Kids ${command.studentName.trim()} atualizado.`, command.amount, command.id));
    }

    case "DS_KID_DELETE": { const current = data.dsKids.find(item => item.id === command.id); if (!current) return data;
      return withHistory({ ...data, dsKids: data.dsKids.filter(item => item.id !== command.id) }, historyEntry(current.competence, "DS_KID_DELETED", `Aluno Kids ${current.studentName} excluído.`, current.amount, current.id));
    }

    case "DS_RECEIPT_ADD": { const receipt = { id: id("dsreceipt"), date: command.date, amount: command.amount, sourceName: command.sourceName?.trim() || undefined, note: command.note?.trim() || undefined };
      const updated = { ...data, dsReceipts: { ...data.dsReceipts, [command.competence]: [...(data.dsReceipts[command.competence] || []), receipt] } };
      return withHistory(updated, historyEntry(command.competence, "DS_RECEIPT_ADDED", `Recebimento da DS registrado${receipt.sourceName ? ` · ${receipt.sourceName}` : ""}.`, command.amount, receipt.id));
    }

    case "DS_RECEIPT_DELETE": { const receipt = (data.dsReceipts[command.competence] || []).find(item => item.id === command.receiptId); if (!receipt) return data;
      const updated = { ...data, dsReceipts: { ...data.dsReceipts, [command.competence]: (data.dsReceipts[command.competence] || []).filter(item => item.id !== command.receiptId) } };
      return withHistory(updated, historyEntry(command.competence, "DS_RECEIPT_DELETED", "Recebimento da DS removido.", receipt.amount, receipt.id));
    }

    case "DS_RETURN_ADD": { const payment = { id: id("dsreturn"), date: command.date, amount: command.amount, note: command.note?.trim() || undefined };
      const updated = { ...data, dsReturns: { ...(data.dsReturns || {}), [command.competence]: [...(data.dsReturns?.[command.competence] || []), payment] } };
      return withHistory(updated, historyEntry(command.competence, "DS_RETURN_ADDED", "Devolução para a DS registrada.", command.amount, payment.id));
    }

    case "DS_RETURN_DELETE": {
      if (data.dsBankLinks?.some(link=>link.active && link.competence===command.competence && link.returnId===command.returnId)) return data; const payment = (data.dsReturns?.[command.competence] || []).find(item => item.id === command.returnId); if (!payment) return data;
      const updated = { ...data, dsReturns: { ...(data.dsReturns || {}), [command.competence]: (data.dsReturns?.[command.competence] || []).filter(item => item.id !== command.returnId) } };
      return withHistory(updated, historyEntry(command.competence, "DS_RETURN_DELETED", "Devolução para a DS removida.", payment.amount, payment.id));
    }

    case "DS_OPENING_BALANCE_SET": {
      if(data.priorPlanning?.some(row=>row.active&&row.competence===command.competence&&row.kind.startsWith("DS_")))return data;
      if (!command.note.trim() || !Number.isFinite(command.balance)) return data;
      const previous = data.dsOpeningBalances?.[command.competence] || 0;
      const balance = Math.round(command.balance * 100) / 100;
      const updated = { ...data, dsOpeningBalances: { ...(data.dsOpeningBalances || {}), [command.competence]: balance } };
      const reason = command.note.trim();
      return withHistory(updated, historyEntry(command.competence, "DS_OPENING_BALANCE_UPDATED", `Saldo anterior da DS alterado de “${describeDsBalance(previous)}” para “${describeDsBalance(balance)}” · Motivo: ${reason}.`, balance));
    }

    case "RANKING_SET": {
      return withHistory({ ...data, rankingByCompetence: { ...data.rankingByCompetence, [command.competence]: command.amount } }, historyEntry(command.competence, "RANKING_UPDATED", "Valor do ranking atualizado.", command.amount));
    }

    case "EVENTS_SET": {
      return withHistory({ ...data, eventsByCompetence: { ...(data.eventsByCompetence || {}), [command.competence]: command.amount } }, historyEntry(command.competence, "EVENTS_UPDATED", "Valor de eventos atualizado.", command.amount));
    }

    case "EXPENSE_ICON": {
      const item = data.expenses.find(e=>e.id===command.expenseId);
      return item?setIcon90(data,item,command.choice):data;
    }

    case "EXPENSE_CREATE": {
      const start=command.startCompetence || command.competence;
      if(!isValidExpenseCompetence(start) || !Number.isInteger(command.dueDay) || command.dueDay<1 || command.dueDay>31) return data;
      if(command.kind==="INSTALLMENT" && (!Number.isInteger(command.installmentTotal) || !Number.isInteger(command.installmentCurrent) || Number(command.installmentCurrent)<1 || Number(command.installmentCurrent)>Number(command.installmentTotal))) return data;
      let prepared=data;
      if(!prepared.competences[start]) {
        let from=Object.keys(data.competences).filter(value=>value<start).sort().at(-1);
        if(!from) return data;
        const distance=(Number(start.slice(0,4))-Number(from.slice(0,4)))*12+Number(start.slice(5))-Number(from.slice(5));
        if(distance>120) return data;
        while(from<start){prepared=generateNextCompetence(prepared,from);from=nextCompetence(from);}
      }
      if(!isCompetenceEditable(prepared,start)) return data;
      const expense:FinanceExpense={id:id("expense"),seriesId:id("expense-series"),startCompetence:start,competence:start,name:command.name.trim(),dueDay:command.dueDay,expectedAmount:command.expectedAmount,installmentCurrent:command.installmentCurrent??null,installmentTotal:command.installmentTotal??null,kind:command.kind,note:command.note?.trim()||undefined,paymentLink:command.paymentLink?.trim()||undefined,payments:[]};
      if(command.icon)prepared=setIcon90(prepared,expense,command.icon);
      return withHistory({...prepared,currentCompetence:start,expenses:[...prepared.expenses,expense]},historyEntry(start,"EXPENSE_CREATED",`Despesa ${expense.name} criada com início em ${start}.`,expense.expectedAmount,expense.id));
    }

    case "EXPENSE_UPDATE": { const current = data.expenses.find(item => item.id === command.id); if (!current) return data;
      const result=editExpenseSeries(data,command.id,command,command.scope||"CURRENT");
      return result.ok?withHistory(result.data,historyEntry(current.competence,"EXPENSE_UPDATED",result.audit,command.expectedAmount,command.id)):data;
    }

    case "EXPENSE_DELETE": {
      const current=data.expenses.find(item=>item.id===command.id);if(!current)return data;
      const scope=command.scope||"CURRENT";
      if(scope==="CURRENT" && current.payments.length) return data;
      if(scope==="CURRENT_AND_FUTURE" && (!current.seriesId || current.kind==="VARIABLE")) return data;
      const series=current.seriesId||current.id;
      const candidates=data.expenses.filter(item=>scope==="CURRENT"?item.id===current.id:(item.seriesId||item.id)===series && item.competence>=current.competence);
      const removable=candidates.filter(item=>!item.payments.length && isCompetenceEditable(data,item.competence));
      const ids=new Set(removable.map(item=>item.id));
      let continuations=(data.expenseContinuations||[]).filter(item=>scope==="CURRENT"?item.id!==current.id:(item.seriesId||item.id)!==series || item.competence<current.competence);
      // A recurring bill can have a one-off variable amount/type in this month.
      // Retain its omission too, so the previous month cannot recreate it.
      const editedSeries=data.expenseSeriesChanges?.some(change=>change.seriesId===series);
      if(scope==="CURRENT" && (current.kind!=="VARIABLE"||editedSeries)) continuations=[...continuations,{...current,seriesId:series,payments:[]}];
      const stops=scope==="CURRENT_AND_FUTURE"?{...data.expenseSeriesStops,[series]:data.expenseSeriesStops?.[series] && data.expenseSeriesStops[series]<current.competence?data.expenseSeriesStops[series]:current.competence}:data.expenseSeriesStops;
      return withHistory({...data,expenses:data.expenses.filter(item=>!ids.has(item.id)),expenseContinuations:continuations,expenseSeriesStops:stops},historyEntry(current.competence,"EXPENSE_DELETED",`Despesa ${current.name}: ${removable.length} lançamento(s) excluído(s)${scope==="CURRENT_AND_FUTURE"?"; próximas cobranças interrompidas":" nesta competência"}. Pagamentos e competências fechadas preservados.`,current.expectedAmount,current.id));
    }

    case "EXPENSE_PAYMENT_ADD": { const expense = data.expenses.find(item => item.id === command.expenseId); if (!expense) return data;
      const payment = { id: id("payment"), date: command.date, amount: command.amount, note: command.note?.trim() || undefined };
      const updated = data.expenses.map(item => item.id === command.expenseId ? { ...item, payments: [...item.payments, payment] } : item);
      return withHistory({ ...data, expenses: updated }, historyEntry(expense.competence, "EXPENSE_PAYMENT_ADDED", `Pagamento de ${expense.name} registrado.`, command.amount, expense.id));
    }

    case "EXPENSE_PAYMENT_DELETE": { const expense = data.expenses.find(item => item.id === command.expenseId); if (!expense) return data; const payment = expense.payments.find(item => item.id === command.paymentId); if (!payment) return data;
      const updated = data.expenses.map(item => item.id === command.expenseId ? { ...item, payments: item.payments.filter(p => p.id !== command.paymentId) } : item);
      return withHistory({ ...data, expenses: updated }, historyEntry(expense.competence, "EXPENSE_PAYMENT_DELETED", `Pagamento de ${expense.name} removido.`, payment.amount, expense.id));
    }

    case "EXTRA_CREATE": { const extra: ExtraExpense = { id: id("extra"), competence: command.competence, date: command.date, description: command.description.trim(), category: command.category.trim() || "Outros", paymentMethod: command.paymentMethod?.trim() || "", amount: command.amount };
      const categories = data.categories.includes(extra.category) ? data.categories : [...data.categories, extra.category].sort((a, b) => a.localeCompare(b, "pt-BR"));
      return withHistory({ ...data, categories, extraExpenses: [...data.extraExpenses, extra] }, historyEntry(command.competence, "EXTRA_CREATED", `Gasto extra ${extra.description} criado.`, extra.amount, extra.id));
    }

    case "EXTRA_UPDATE": { const current = data.extraExpenses.find(item => item.id === command.id); if (!current) return data; const category = command.category.trim() || "Outros";
      const categories = data.categories.includes(category) ? data.categories : [...data.categories, category].sort((a, b) => a.localeCompare(b, "pt-BR"));
      const updated = data.extraExpenses.map(item => item.id === command.id ? { ...item, date: command.date, description: command.description.trim(), category, paymentMethod: command.paymentMethod?.trim() || "", amount: command.amount } : item);
      return withHistory({ ...data, categories, extraExpenses: updated }, historyEntry(current.competence, "EXTRA_UPDATED", `Gasto extra ${command.description.trim()} atualizado.`, command.amount, command.id));
    }

    case "EXTRA_DELETE": { const current = data.extraExpenses.find(item => item.id === command.id); if (!current) return data;
      return withHistory({ ...data, extraExpenses: data.extraExpenses.filter(item => item.id !== command.id) }, historyEntry(current.competence, "EXTRA_DELETED", `Gasto extra ${current.description} excluído.`, current.amount, current.id));
    }

    case "CATEGORY_CREATE": { // DMP_CATEGORIAS_GASTOS_V4_20260916
      const name = command.name.trim();
      if (!name || data.categories.some(item => item.toLocaleLowerCase("pt-BR") === name.toLocaleLowerCase("pt-BR"))) return data;
      const categories = [...data.categories, name].sort((a, b) => a.localeCompare(b, "pt-BR"));
      return withHistory({ ...data, categories }, historyEntry(command.competence, "CATEGORY_CREATED", "Categoria " + name + " criada."));
    }
    case "CATEGORY_RENAME": {
      const oldName = command.oldName.trim();
      const newName = command.newName.trim();
      if (!oldName || !newName || oldName === newName || !data.categories.includes(oldName)) return data;
      const duplicate = data.categories.some(item => item !== oldName && item.toLocaleLowerCase("pt-BR") === newName.toLocaleLowerCase("pt-BR"));
      if (duplicate) return data;
      const categories = data.categories.map(item => item === oldName ? newName : item).sort((a, b) => a.localeCompare(b, "pt-BR"));
      const extraExpenses = data.extraExpenses.map(item => item.category === oldName ? { ...item, category: newName } : item);
      return withHistory({ ...data, categories, extraExpenses }, historyEntry(command.competence, "CATEGORY_RENAMED", "Categoria " + oldName + " renomeada para " + newName + "."));
    }
    case "CATEGORY_ARCHIVE": {
      if (!data.categories.includes(command.name)) return data;
      const categories = data.categories.filter(item => item !== command.name);
      return withHistory({ ...data, categories }, historyEntry(command.competence, "CATEGORY_ARCHIVED", "Categoria " + command.name + " arquivada. Lançamentos antigos preservados."));
    }
    case "CATEGORY_DELETE": {
      if (data.extraExpenses.some(item => item.category === command.name)) return data;
      if (!data.categories.includes(command.name)) return data;
      const categories = data.categories.filter(item => item !== command.name);
      return withHistory({ ...data, categories }, historyEntry(command.competence, "CATEGORY_DELETED", "Categoria " + command.name + " excluída."));
    }
    case "CARRYOVER_CREATE": {
      const entry: FinanceCarryoverEntry = {
        id: id("carryover"),
        competence: command.competence,
        originCompetence: command.originCompetence,
        scope: "DS_KIDS",
        studentId: command.studentId ?? null,
        studentName: command.studentName.trim(),
        amount: command.amount,
        kind: command.kind,
        note: command.note?.trim() || undefined,
        sourceEntryId: command.sourceEntryId ?? null,
      };
      return withHistory(
        { ...data, carriedPendencies: [...(data.carriedPendencies || []), entry] },
        historyEntry(command.competence, "CARRYOVER_CREATED", `Pendência de ${entry.studentName} trazida de ${entry.originCompetence}.`, entry.amount, entry.id),
      );
    }

    case "CARRYOVER_UPDATE": {
      const current = (data.carriedPendencies || []).find(item => item.id === command.id);
      if (!current) return data;
      const updated = (data.carriedPendencies || []).map(item => item.id === command.id ? {
        ...item,
        originCompetence: command.originCompetence,
        studentId: command.studentId ?? null,
        studentName: command.studentName.trim(),
        amount: command.amount,
        kind: command.kind,
        note: command.note?.trim() || undefined,
        sourceEntryId: command.sourceEntryId ?? null,
      } : item);
      return withHistory(
        { ...data, carriedPendencies: updated },
        historyEntry(current.competence, "CARRYOVER_UPDATED", `Pendência de ${command.studentName.trim()} atualizada.`, command.amount, command.id),
      );
    }

    case "CARRYOVER_DELETE": {
      const current = (data.carriedPendencies || []).find(item => item.id === command.id);
      if (!current) return data;
      return withHistory(
        { ...data, carriedPendencies: (data.carriedPendencies || []).filter(item => item.id !== command.id) },
        historyEntry(current.competence, "CARRYOVER_DELETED", `Pendência trazida de ${current.studentName} excluída.`, current.amount, current.id),
      );
    }
  }
}

export function findDuplicatePersonalPayment(invoice: PersonalInvoice, date: string, amount: number) {
  return invoice.payments.some(payment => payment.date === date && Math.abs(payment.amount - amount) < 0.005);
}

export function findDuplicateExpensePayment(expense: FinanceExpense, date: string, amount: number) {
  return expense.payments.some(payment => payment.date === date && Math.abs(payment.amount - amount) < 0.005);
}

export function findDuplicateExtra(data: FinanceData, competence: string, date: string, description: string, amount: number, ignoreId?: string) {
  const normalized = description.trim().toLocaleLowerCase("pt-BR");
  return data.extraExpenses.some(item => item.id !== ignoreId
    && item.competence === competence
    && item.date === date
    && item.description.trim().toLocaleLowerCase("pt-BR") === normalized
    && Math.abs(item.amount - amount) < 0.005);
}

export function isValidExpenseCompetence(value:string) {return /^(20\d{2}|21\d{2})-(0[1-9]|1[0-2])$/.test(value);}
