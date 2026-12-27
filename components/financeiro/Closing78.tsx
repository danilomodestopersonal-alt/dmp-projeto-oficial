"use client";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { FinanceData, FinanceHistoryEntry } from "@/types/financeiro";
import { expenseStatus, remaining, sum, type financeSummary, type financialPendencies } from "@/lib/financeiro/calculos";
import { nextCompetence } from "@/lib/financeiro/operacoes";
import { pixDisplayLabel } from "@/lib/mercado-pago/pix-payer";
import { PixPayerEditButton } from "./PixPayerEditor";
import { Icon78 } from "./Icon78";
import { Dialog78, Heading78, useToday78 } from "./Insights78";
import {
  cash, countPix78, displayDate, eventTime, isUnidentifiedPix, monthName, plural, projectionLines,
  signedCash, statusName, title, type FinanceLink78, type Projection78,
} from "./insightData78";
import ui from "./Insights78.module.css";
import css from "./Closing78.module.css";

type Props = {
  data: FinanceData; competence: string; summary: ReturnType<typeof financeSummary>;
  pendencies: ReturnType<typeof financialPendencies>; editable: boolean;
  onClose: (createNext: boolean) => void; onReopen: () => void; onCreateNext: () => void;
  onSwitch: (value: string) => void; onOpen: FinanceLink78;
};

type ReadMark = { at: string; seen: string[] };
type ReadState = { current: ReadMark; previous: ReadMark | null } | null;

// Only dates and opaque markers stay in this browser. Late-arriving entries
// remain unread even if their event time precedes the last acknowledgement.
function readState(raw: string | null): ReadState {
  if (!raw) return null;
  const valid = (m: ReadMark) => m && typeof m.at === "string" && Number.isFinite(Date.parse(m.at))
    && Array.isArray(m.seen) && m.seen.every(v => typeof v === "string" && /^[a-f0-9]{64}$/.test(v));
  try {
    const data = JSON.parse(raw);
    return valid(data.current) && (data.previous === null || valid(data.previous)) ? data : null;
  } catch { return null; }
}

function useReadMarks(competence: string, history: FinanceHistoryEntry[]) {
  const key = "dmp.conferencia.v1." + competence;
  const [state, setState] = useState<ReadState>(null);
  const [keys, setKeys] = useState<{ source:string; markers:string[] } | null>(null);
  const [temporary, setTemporary] = useState(false);
  const source = JSON.stringify(history.map(r => [r.id, r.occurredAt, r.mercadoPago?.payerEdits?.length ?? 0]));
  useEffect(() => {
    let active = true;
    const ids: unknown[] = JSON.parse(source);
    async function load() {
      try {
        const encoder = new TextEncoder();
        const markers = await Promise.all(ids.map(async item => {
          const bytes = await window.crypto.subtle.digest("SHA-256", encoder.encode(JSON.stringify(item)));
          return Array.from(new Uint8Array(bytes), n => n.toString(16).padStart(2, "0")).join("");
        }));
        if (active) setKeys({source, markers});
      } catch {
        // On origins without Web Crypto, never persist raw identifiers.
        if (active) {
          setTemporary(true);
          setKeys({source, markers:ids.map(item => JSON.stringify(item))});
        }
      }
    }
    void load();
    return () => { active = false; };
  }, [source]);
  useEffect(() => {
    try { setState(readState(window.localStorage.getItem(key))); }
    catch { setTemporary(true); }
    function changed(event: StorageEvent) {
      if (event.key === key || event.key === null) setState(readState(event.newValue));
    }
    window.addEventListener("storage", changed);
    return () => window.removeEventListener("storage", changed);
  }, [key]);
  function write(value: ReadState) {
    if (!temporary) {
      try {
        if (value) window.localStorage.setItem(key, JSON.stringify(value));
        else window.localStorage.removeItem(key);
      } catch { setTemporary(true); }
    }
    setState(value);
  }
  const markers = keys?.source === source ? keys.markers : null;
  const seen = new Set(state?.current.seen);
  return {
    temporary, last:state?.current.at, ready:!!markers,
    unread:markers ? history.filter((_, idx) => !seen.has(markers[idx])) : [],
    acknowledge:() => { if (markers) write({current:{at:new Date().toISOString(), seen:markers}, previous:state?.current ?? null}); },
    undo:() => write(state?.previous ? {current:state.previous, previous:null} : null),
  };
}

function Simulator({items, close}: {items:Projection78[]; close:()=>void}) {
  const [omitted, setOmitted] = useState<string[]>([]);
  const selected = items.filter(row => !omitted.includes(row.id));
  const difference = sum(selected.map(row => row.value));
  return <Dialog78 heading="Simular valores" dismiss={close}>
    <p>Escolha o que espera receber e pagar. Esta simulação não altera os lançamentos.</p>
    <div className={ui.actions}>
      <button type="button" className={ui.link} onClick={() => setOmitted([])}>Marcar todos</button>
      <button type="button" className={ui.link} onClick={() => setOmitted(items.map(row => row.id))}>Desmarcar todos</button>
    </div>
    {items.map(({id,label,detail,value}) => <label key={id} className={css.option}>
      <input type="checkbox" checked={!omitted.includes(id)} onChange={e => {
        const checked = e.currentTarget.checked;
        setOmitted(old => checked ? old.filter(item => item !== id) : [...old,id]);
      }}/>
      <span><b>{label}</b><small>{detail} · {value > 0 ? "Entrada" : "Saída"}</small></span>
      <strong className={value > 0 ? ui.positive : ui.negative}>{signedCash(value)}</strong>
    </label>)}
    <output className={css.simTotal} aria-live="polite">Diferença simulada <b>{signedCash(difference)}</b></output>
  </Dialog78>;
}

function History78({items, competence, close, onOpen}: {
  items:FinanceHistoryEntry[]; competence:string; close:()=>void; onOpen:FinanceLink78;
}) {
  return <Dialog78 heading={"Histórico de " + monthName(competence)} dismiss={close} wide>
    {!items.length && <p>Nenhuma alteração registrada nesta competência.</p>}
    {items.map(row => <div className={css.history} key={row.id}>
      <div>
        <b>{pixDisplayLabel(row.mercadoPago,row.description)}</b>
        <small>{eventTime(row.occurredAt)}</small>
      </div>
      {typeof row.amount === "number" && <strong>{cash(row.amount)}</strong>}
      {row.mercadoPago?.isPix && <button type="button" className={ui.link} onClick={() => onOpen("mercado-pago")}>Mercado Pago <Icon78 name="ArrowRight" size={15}/></button>}
      <div className={css.payer} onClick={event => { if ((event.target as HTMLElement).closest("button")) close(); }}>
        <PixPayerEditButton recordId={row.id}/>
      </div>
    </div>)}
  </Dialog78>;
}

function changesLink(row: FinanceHistoryEntry): Parameters<FinanceLink78>[0] | null {
  if (row.mercadoPago?.isPix) return "mercado-pago";
  if (typeof row.kind !== "string") return null;
  if (row.kind.startsWith("PERSONAL_")) return "personal";
  if (row.kind.startsWith("EXPENSE_")) return "expenses";
  if (row.kind.startsWith("DS_") || ["RANKING_UPDATED","EVENTS_UPDATED"].includes(row.kind)) return "ds";
  if (row.kind.startsWith("EXTRA_") || row.kind.startsWith("CATEGORY_")) return "extras";
  return null;
}

function Changes({rows, competence, today, onOpen, showHistory}:{
  rows:FinanceHistoryEntry[]; competence:string; today:string; onOpen:FinanceLink78; showHistory:()=>void;
}) {
  const mark = useReadMarks(competence, rows);
  const unknown = mark.unread.filter(isUnidentifiedPix);
  const pixCount = countPix78(unknown);
  const rest = mark.unread.filter(r => !isUnidentifiedPix(r));
  return <section className={ui.panel + " " + css.changes}>
    <Heading78 icon="History" title="O que mudou">
      {mark.ready && <span className={css.pill}>{plural(mark.unread.length,"registro","registros")}</span>}
    </Heading78>
    <p>{mark.last ? "Última leitura neste navegador em " + eventTime(mark.last) : "Alterações de " + monthName(competence)}</p>
    <div className={css.feed}>
      {!mark.ready && <p>Conferindo alterações…</p>}
      {mark.ready && !mark.unread.length && <div className={css.empty}><Icon78 name="CheckCheck" size={30}/>
        <b>{rows.length ? "Você está em dia" : "Nenhuma alteração no mês"}</b>
        <button type="button" className={ui.link} onClick={showHistory}>Ver histórico completo</button>
      </div>}
      {unknown.length > 0 && <div className={css.pix}>
        <div><Icon78 name="UserRoundSearch" size={23}/><span>
          <b>{plural(pixCount,"Pix recebido","Pix recebidos")}</b>
          <small>{pixCount === 1 ? "Pagador não identificado" : "Pagadores não identificados"}</small>
        </span><small>{eventTime(unknown[0].occurredAt, today)}</small></div>
        <p>A identificação do pagador é independente da situação das mensalidades.</p>
        <button type="button" onClick={() => onOpen("mercado-pago")}>Conferir no Mercado Pago <Icon78 name="ArrowRight" size={18}/></button>
      </div>}
      {rest.map(row => {
        const link = changesLink(row);
        const extra = row.kind === "EXTRA_CREATED";
        return <button key={row.id} type="button" className={css.event}
          onClick={() => link ? onOpen(link) : showHistory()}>
          <span className={ui.icon}><Icon78 name={extra ? "Wallet" : link === "personal" ? "Dumbbell" : link === "expenses" ? "ReceiptText" : "History"} size={18}/></span>
          <span><b>{pixDisplayLabel(row.mercadoPago,row.description)}</b>{typeof row.amount === "number" && <small>{cash(row.amount)}</small>}</span>
          <small>{eventTime(row.occurredAt,today)}</small><Icon78 name="ChevronRight" size={14}/>
        </button>;
      })}
    </div>
    <div className={css.readActions}>
      {!!mark.unread.length && <button type="button" className={ui.button} onClick={mark.acknowledge}><Icon78 name="CheckCheck" size={18}/>Marcar alterações como lidas</button>}
      {mark.last && <button type="button" className={ui.link} onClick={mark.undo}><Icon78 name="Undo2" size={16}/>Desfazer leitura</button>}
    </div>
    <small>{mark.temporary ? "Leitura temporária. Armazenamento local indisponível." : "A leitura não altera pendências nem saldos."}</small>
  </section>;
}

function ReviewLine({icon,label,detail,good,action,children}:{
  icon:string; label:string; detail:string; good:boolean; action:()=>void; children:ReactNode;
}) {
  return <button type="button" className={css.reviewLine} data-ok={good} onClick={action}>
    <span className={ui.icon}><Icon78 name={icon} size={21}/></span>
    <span><b>{label}</b><small>{detail}</small></span>
    <strong>{good && <Icon78 name="CircleCheck" size={15}/>}{children}</strong>
    <Icon78 name="ChevronRight" size={18}/>
  </button>;
}

export function Closing78(props: Props) {
  return <ClosingMonth key={props.competence} {...props}/>;
}
function ClosingMonth({data, competence, summary:s, pendencies:p, editable, onClose, onReopen, onCreateNext, onSwitch, onOpen}:Props) {
  const [turn, setTurn] = useState(false);
  const [dialog, setDialog] = useState<"history"|"sim"|null>(null);
  const today = useToday78();
  const history = useMemo(() => (data.history || []).filter(row => row.competence === competence)
    .sort((a,b) => Date.parse(b.occurredAt) - Date.parse(a.occurredAt)), [competence,data.history]);
  const accounts = s.expenses.filter(e => e.expectedAmount > 0 && expenseStatus(e) !== "PAID").length;
  const next = nextCompetence(competence);
  const currentName = monthName(competence,false);
  const nextName = monthName(next,false);
  const settled = Math.abs(s.dsBalance) < .01;
  const checked = !(p.personalOpen || accounts || !settled || p.cardsMissing || p.rankingMissing);
  const personalCount = plural(p.personalOpen, "mensalidade", "mensalidades");
  const billsCount = plural(accounts, "conta", "contas");
  const dsState = settled ? "DS Tênis acertada" : s.dsBalance > 0 ? "A receber da DS" : "A devolver para DS";
  const billsSum = sum(s.expenses.map(e => remaining(e.expectedAmount, e.payments)));
  const lines = projectionLines(data,s);
  const openPersonal = () => onOpen("personal", "OPEN");
  const openExpenses = () => onOpen("expenses", "OPEN");
  const openDs = () => onOpen("ds");
  const showHistory = () => setDialog("history");
  const closeDialog = () => setDialog(null);
  const n = p.personalOpen + accounts;
  return <div className={ui.page} data-insight="closing">
    <div className={ui.toolbar}>
      <div className={ui.tabs} role="group" aria-label="Conferência">
        <button type="button" aria-pressed={!turn} onClick={() => setTurn(false)}><Icon78 name="Sun" size={19}/>Dia a dia</button>
        <button type="button" aria-pressed={turn} onClick={() => setTurn(true)}><Icon78 name="CalendarDays" size={19}/>Virada do mês</button>
      </div>
      <div className={ui.actions}><p>{displayDate(today,true)}</p>
        <button type="button" className={ui.button} onClick={showHistory}><Icon78 name="History" size={18}/> Ver histórico</button>
      </div>
    </div>
    {!turn ? <div className={css.daily}>
      <div className={css.left}>
        <section className={ui.panel}>
          <Heading78 icon="ListChecks" title="O que falta resolver"><span className={ui.chip}>{n} em aberto</span></Heading78>
          <div className={css.openCards}>
            <button type="button" className={css.personal} onClick={openPersonal}>
              <span><Icon78 name="Dumbbell" size={20}/>Personal a receber</span>
              <strong>{cash(s.personalOpen)}</strong>
              <span>{personalCount} <b>Ver alunos <Icon78 name="ArrowRight" size={16}/></b></span>
            </button>
            <button type="button" className={css.bills} onClick={openExpenses}>
              <span><Icon78 name="ReceiptText" size={20}/>Despesas a pagar</span>
              <strong>{cash(billsSum)}</strong>
              <span>{billsCount} <b>{accounts === 1 ? "Ver conta" : "Ver contas"} <Icon78 name="ArrowRight" size={16}/></b></span>
            </button>
          </div>
          <div className={css.statusLine}>
            <button type="button" className={settled ? ui.positive : ui.negative} onClick={openDs}>
              <Icon78 name={settled ? "CircleCheck" : "CircleAlert"} size={18}/>{dsState}{!settled && " · " + cash(Math.abs(s.dsBalance))}
            </button>
            <button type="button" className={p.cardsMissing ? ui.negative : ui.positive} onClick={() => onOpen("expenses","ALL")}>
              <Icon78 name={p.cardsMissing ? "CircleAlert" : "CircleCheck"} size={18}/>
              {p.cardsMissing ? plural(p.cardsMissing,"fatura sem valor","faturas sem valor") : "Faturas conferidas"}
            </button>
            <button type="button" className={ui.link} onClick={() => setTurn(true)}>Revisar mês <Icon78 name="ChevronRight" size={16}/></button>
          </div>
        </section>
        <section className={css.difference}>
          <div>
            <h2><Icon78 name="ArrowRightLeft" size={19}/>Diferença em aberto</h2>
            <strong>{signedCash(s.projectedResult)}</strong>
            <p>{cash(s.receivable)} a receber menos {cash(s.payable)} a pagar.</p>
            <small>Somente a projeção dos lançamentos em aberto.</small>
          </div>
          <button type="button" disabled={!lines.length} onClick={() => setDialog("sim")}><Icon78 name="Calculator" size={19}/>Simular valores</button>
        </section>
      </div>
      <Changes rows={history} competence={competence} today={today} onOpen={onOpen} showHistory={showHistory}/>
    </div> : <div className={css.turn}>
      <section className={ui.panel + " " + css.review}>
        <Heading78 icon="ClipboardCheck" title={"Revisão de " + currentName}><span className={ui.chip}>{statusName(data.competences[competence]?.status)}</span></Heading78>
        <p>{checked ? "Conferência do mês concluída." : "Conferência do mês requer atenção. Revise as pendências antes de fechar."}</p>
        <ReviewLine icon="Dumbbell" label="Personal" detail={p.personalOpen ? personalCount + " em aberto" : "Mensalidades conferidas"} good={!p.personalOpen} action={openPersonal}>{cash(s.personalOpen)}</ReviewLine>
        <ReviewLine icon="ReceiptText" label="Despesas" detail={accounts ? billsCount + " em aberto" : "Contas conferidas"} good={!accounts} action={openExpenses}>{cash(billsSum)}</ReviewLine>
        <ReviewLine icon="Trophy" label="DS Tênis" detail={settled ? "Acerto sem saldo pendente" : dsState} good={settled} action={openDs}>{settled ? "Em dia" : cash(Math.abs(s.dsBalance))}</ReviewLine>
        <ReviewLine icon="CreditCard" label="Cartões" detail={p.cardsMissing ? plural(p.cardsMissing,"fatura sem valor","faturas sem valor") : "Valores das faturas informados"} good={!p.cardsMissing} action={() => onOpen("expenses","ALL")}>{p.cardsMissing ? "Verificar" : "Conferidos"}</ReviewLine>
        <ReviewLine icon="ListOrdered" label="Ranking DS" detail={p.rankingMissing ? "Ranking DS ainda não informado" : "Valor do mês informado"} good={!p.rankingMissing} action={openDs}>{p.rankingMissing ? "Verificar" : "Conferido"}</ReviewLine>
      </section>
      <div className={css.left}>
        <section className={ui.panel}>
          <Heading78 icon="ChartNoAxesCombined" title="Resultado do mês"/>
          <div className={css.outcome}><div><b>Resultado realizado</b><small>Já registrado no mês</small></div><strong className={s.realizedResult < 0 ? ui.negative : ui.positive}>{cash(s.realizedResult)}</strong></div>
          <div className={css.outcome}><div><b>Diferença em aberto</b><small>A receber menos a pagar</small></div><strong>{signedCash(s.projectedResult)}</strong></div>
          <small>A receber {cash(s.receivable)} · A pagar {cash(s.payable)}</small>
        </section>
        <section className={ui.panel + " " + css.closing}>
          <Heading78 icon="CalendarPlus" title={"Virada para " + monthName(next)}/>
          <p>{editable ? "O mês atual continua aberto ao acessar o próximo." : "Reabra a competência se precisar alterar os lançamentos."}</p>
          <button type="button" className={ui.primary} onClick={data.competences[next] ? () => onSwitch(next) : onCreateNext}>
            {data.competences[next] ? "Ir para " + monthName(next) : "Preparar " + nextName + (editable ? " sem fechar " + currentName : "")}
          </button>
          {editable ? <div className={css.closeButtons}>
            <button type="button" className={ui.button} onClick={() => onClose(false)}>Fechar só {currentName}</button>
            <button type="button" className={ui.button} onClick={() => onClose(true)}>Fechar e abrir {nextName}</button>
          </div> : <button type="button" className={ui.button} onClick={onReopen}>Reabrir competência</button>}
          <small><Icon78 name="Info" size={16}/> {editable ? "O fechamento exige sua confirmação." : "A reabertura exige sua confirmação."}</small>
        </section>
      </div>
    </div>}
    {dialog === "history" && <History78 items={history} competence={competence} close={closeDialog} onOpen={onOpen}/>}
    {dialog === "sim" && <Simulator items={lines} close={closeDialog}/>}
  </div>;
}
