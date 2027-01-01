"use client";

import { useEffect, useRef, useState } from "react";
import { money90 } from "@/lib/financeiro/rates90";
import type { FinanceItem96, FinanceReport96 } from "@/lib/notifications94/finance96";
import { financeKinds96, type FinanceKind96 } from "@/lib/notifications94/policy";
import { Icon78 } from "./Icon78";
import styles from "./FinanceAlerts96.module.css";

type Filter = FinanceKind96 | "all" | "financeSummary";
type Snapshot = { report: FinanceReport96; day: string; selected: FinanceKind96[]; lead: number };
type Props = { filter: Filter; onClose: () => void; onLocked: () => void };

const titles: Record<FinanceKind96, string> = {
  feeDue: "Mensalidades a vencer", feeLate: "Mensalidades atrasadas",
  received: "Pagamentos recebidos", billDue: "Contas a vencer",
  billLate: "Contas vencidas", weekly: "Resumo semanal"
};
const date = (iso: string) => iso.split("-").reverse().join("/");

function Week({ week }: { week: FinanceReport96["week"] }) {
  return <section className={styles.week}>
    <div className={styles.weekHeading}>
      <h2><Icon78 name="ChartColumn" />Resumo semanal</h2>
      <span>Últimos 7 dias · {date(week.start)} a {date(week.end)}</span>
    </div>
    <dl>
      <div><dt>Entradas</dt><dd>{money90(week.income)}</dd></div>
      <div><dt>Saídas</dt><dd>{money90(week.expenses)}</dd></div>
      <div data-negative={week.balance < 0}><dt>Saldo do período</dt><dd>{money90(week.balance)}</dd></div>
    </dl>
  </section>;
}

function Group({ kind, items, lead }: { kind: FinanceItem96["kind"]; items: FinanceItem96[]; lead: number }) {
  const received = kind === "received";
  const late = kind === "feeLate" || kind === "billLate";
  const caption = received ? "Hoje" : late ? "Em atraso" : !lead ? "Vencem hoje"
    : lead === 1 ? "Hoje e amanhã" : `Hoje e nos próximos ${lead} dias`;
  const cents = items.reduce((total, item) => total + Math.round(item.amount * 100), 0);
  return <section className={styles.group} data-late={late}>
    <div className={styles.groupHeading}>
      <div>
        <h2><Icon78 name={received ? "CircleCheck" : late ? "CircleAlert" : "CalendarClock"} />{titles[kind]}</h2>
        <span>{caption} · {items.length} {items.length === 1 ? "item" : "itens"}</span>
      </div>
      <strong>{money90(cents / 100)}</strong>
    </div>
    <ul>
      {items.map(item => <li key={item.id}>
        <div>
          <strong>{item.title}</strong>
          <span>{received ? "Recebido em" : late ? "Venceu em" : "Vence em"} {date(item.date)} · {item.detail}</span>
        </div>
        <strong>{money90(item.amount)}</strong>
      </li>)}
    </ul>
  </section>;
}

function Details({ data, filter, choose }: { data: Snapshot; filter: Filter; choose: (key: Filter) => void }) {
  const show = (kind: FinanceKind96) => filter === "all" || filter === kind ||
    (filter === "financeSummary" && data.selected.includes(kind));
  const items = data.report.items.filter(item => show(item.kind));
  const weekly = show("weekly");
  return <>
    <div className={styles.filters}>
      <label>Mostrar
        <select value={filter} onChange={e => choose(e.target.value as Filter)}>
          <option value="all">Todos os tipos</option>
          <option value="financeSummary">Meu resumo</option>
          {financeKinds96.map(kind => <option key={kind} value={kind}>{titles[kind]}</option>)}
        </select>
      </label>
      {filter === "financeSummary" && <p>Somente os avisos que você escolheu para hoje neste aparelho.</p>}
      {filter !== "all" && <button type="button" onClick={() => choose("all")}>Ver todos</button>}
    </div>
    {weekly && <Week week={data.report.week} />}
    {!items.length && !weekly && <p role="status" className={styles.message}>Nenhum aviso para este filtro hoje.</p>}
    <div className={styles.columns}>
      {financeKinds96.map(kind => {
        if (kind === "weekly") return null;
        const rows = items.filter(item => item.kind === kind);
        return rows.length ? <Group key={kind} kind={kind} items={rows} lead={data.lead} /> : null;
      })}
    </div>
  </>;
}

export function FinanceAlerts96({ filter, onClose, onLocked }: Props) {
  const [active, choose] = useState(filter);
  const [data, setData] = useState<Snapshot | null>(null);
  const [failed, setFailed] = useState(false);
  const [version, setVersion] = useState(0);
  const locked = useRef(onLocked);
  useEffect(() => { locked.current = onLocked; }, [onLocked]);
  useEffect(() => { choose(filter); }, [filter]);
  useEffect(() => {
    let controller: AbortController | undefined;
    let timer: number | undefined;
    function clear() {
      controller?.abort();
      controller = undefined;
      window.clearTimeout(timer);
    }
    async function refresh() {
      clear();
      setData(null);
      setFailed(false);
      if (document.hidden) return;
      const current = new AbortController();
      controller = current;
      timer = window.setTimeout(() => current.abort(), 20000);
      try {
        const response = await fetch("/api/finance/pin/alerts", {
          cache: "no-store", credentials: "same-origin", redirect: "error", signal: current.signal
        });
        if (controller !== current) return;
        if (response.status === 401 || response.status === 403) {
          locked.current();
          return;
        }
        if (!response.ok) throw Error();
        const result: Snapshot = await response.json();
        if (!result?.report?.week || !Array.isArray(result.report.items) ||
            !Array.isArray(result.selected) || typeof result.day !== "string") throw Error();
        if (controller === current) setData(result);
      } catch {
        if (controller === current) setFailed(true);
      } finally {
        if (controller === current) window.clearTimeout(timer);
      }
    }
    // Revalidate the PIN on every return, including a browser history restoration.
    function hide() { clear(); setData(null); }
    function restore(event: PageTransitionEvent) { if (event.persisted) void refresh(); }
    void refresh();
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("pagehide", hide);
    window.addEventListener("pageshow", restore);
    return () => {
      clear();
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("pagehide", hide);
      window.removeEventListener("pageshow", restore);
    };
  }, [version]);

  const retry = () => setVersion(value => value + 1);
  return <div className={styles.page}>
    <button className={styles.back} type="button" onClick={onClose}>
      <Icon78 name="ChevronLeft" />Voltar ao Financeiro
    </button>
    <header className={styles.heading}>
      <div>
        <p>Financeiro{data && " · " + date(data.day)}</p>
        <h1>Avisos financeiros</h1>
      </div>
      <button type="button" onClick={retry} disabled={!data && !failed} aria-label="Atualizar avisos financeiros">
        <Icon78 name="RotateCcw" size={22} />
      </button>
    </header>
    {failed ? <div role="alert" className={styles.message}>
      Não foi possível consultar o Financeiro. <button type="button" onClick={retry}>Tentar novamente</button>
    </div> : data ? <Details data={data} filter={active} choose={choose} />
      : <p role="status" className={styles.message}>Conferindo os avisos…</p>}
  </div>;
}
