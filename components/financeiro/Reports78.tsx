"use client";
import { useMemo, useState, type ReactNode } from "react";
import type { FinanceData, FinanceExpenseKind } from "@/types/financeiro";
import { financeSummary, roundMoney, sum } from "@/lib/financeiro/calculos";
import {
  categoryTotals, competenceComparison, expenseKindTotals, expenseStatusTotals, personalStatusTotals,
} from "@/lib/financeiro/relatorios";
import { Icon78 } from "./Icon78";
import { Dialog78, Heading78, Row78, useToday78 } from "./Insights78";
import { calendarWindow, cash, chartGroups, displayDate, monthName, percent, plural, share,
  signedCash, statusName, title, type FinanceLink78, type Slice78 } from "./insightData78";
import ui from "./Insights78.module.css";
import css from "./Reports78.module.css";

type Props = {data:FinanceData; competence:string; onDownload:()=>void; onOpen:FinanceLink78};
type Month = ReturnType<typeof competenceComparison>[number];
type Kind = ReturnType<typeof expenseKindTotals>[number];
type Metric = "resultado" | "margem";
type Popup =
  | {kind:"result"|"margin"|"invoices"|"bills"|"categories"|"expenses"|"table"|"leaders"}
  | {kind:"category"; index:number}
  | {kind:"expense"; code:FinanceExpenseKind}
  | {kind:"month"; value:string};

const accents = ["#089772","#357ed9","#ed9631","#8261c7","#e25e80","#8ca0ba"];
const symbols = { RECURRING:"CalendarDays", INSTALLMENT:"Layers", CARD:"CreditCard", VARIABLE:"ReceiptText" };
const note = "O previsto reúne as contas da competência. O pago no mês considera a data de cada pagamento e pode incluir contas de outros meses. A diferença, sozinha, não indica dívida nem pagamento indevido.";
const calcMargin = (m:Pick<Month,"realizedResult"|"realizedRevenue">) => share(m.realizedResult,m.realizedRevenue);
const shortMonth = (m:string) => title(monthName(m,false).slice(0,3)) + "/" + m.slice(2,4);

function monthState(month:Month, today:string) {
  if (month.status === "CLOSED") return "Fechada";
  if (month.competence === today.slice(0,7)) return "Parcial";
  if (month.competence > today.slice(0,7)) return "Futura";
  return statusName(month.status);
}

function Kpi({icon,label,amount,sub,ratio,theme,show}:{
  icon:string; label:string; amount:string; sub?:string; ratio?:number|null; theme:string; show:()=>void;
}) {
  return <button type="button" className={css.kpi} data-theme={theme} onClick={show}>
    <span><i><Icon78 name={icon} size={19}/></i>{label}</span>
    <span><strong>{amount}</strong>{sub && <small>{sub}</small>}{ratio !== undefined && <b>{percent(ratio)}</b>}</span>
    {ratio !== undefined && <span className={css.track}><i style={{width:(ratio ?? 0)+"%"}}/></span>}
  </button>;
}

function Donut({groups,total,open}: {groups:Slice78[]; total:number; open:(n:number)=>void}) {
  let offset = 0;
  const drawable = total > 0 && groups.every(row => row.value >= 0);
  return <div className={css.ring}>
    <svg viewBox="0 0 120 120" aria-label="Participação nos gastos extras" role="group">
      <circle cx="60" cy="60" r="49" fill="none" stroke="#e6ede9" strokeWidth="16"/>
      {drawable && groups.map((g,i) => {
        const size = 100 * g.value / total;
        const origin = offset;
        offset += size;
        if (size <= 0) return null;
        const label = g.label+" · "+cash(g.value)+" · "+percent(size);
        return <circle key={i} cx="60" cy="60" r="49" pathLength="100" fill="none"
          transform="rotate(-90 60 60)" strokeWidth="16" stroke={accents[i]}
          strokeDasharray={String(Math.max(size*.9,size - (size < 100 ? .55 : 0)))+" 100"}
          strokeDashoffset={-origin} tabIndex={0} role="button" aria-label={label}
          onClick={() => open(i)} onKeyDown={event => {
            if (event.key === "Enter" || event.key === " ") {event.preventDefault(); open(i);}
          }}><title>{label}</title></circle>;
      })}
    </svg>
    <div><small>Total de extras</small><b>{cash(total)}</b></div>
  </div>;
}

function Extras({total,groups,popup}:{total:number; groups:Slice78[]; popup:(action:Popup)=>void}) {
  const select = (index:number) => popup({kind:"category",index});
  const together = sum(groups.slice(0,2).map(g => g.value));
  return <section className={ui.panel + " " + css.detail}>
    <Heading78 title="Gastos extras por categoria" icon="ChartPie">
      <button type="button" className={ui.link} onClick={() => popup({kind:"categories"})}>Ver todas <Icon78 name="ChevronRight" size={16}/></button>
    </Heading78>
    {groups.length ? <div className={css.split}>
      <Donut total={total} groups={groups} open={select}/>
      <div className={css.legend}>{groups.map((item,i) => <button type="button" key={i} onClick={() => select(i)}>
        <i style={{backgroundColor:accents[i]}}/><span>{item.label}</span>
        <span>{percent(share(item.value,total))}</span><strong>{cash(item.value)}</strong>
      </button>)}</div>
    </div> : <div className={ui.note}>Sem gastos extras nesta competência.</div>}
    {groups.length >= 2 && <button type="button" className={css.pair} onClick={() => popup({kind:"leaders"})}>
      <Icon78 name="ShoppingBasket" size={18}/><b>{groups[0].label} e {groups[1].label}</b>
      <strong>{cash(together)}</strong><span>{percent(share(together,total))}</span>
    </button>}
  </section>;
}

function ExpenseKinds({kinds,popup}: {kinds:Kind[]; popup:(action:Popup)=>void}) {
  const top = [...kinds].sort((a,b) => (b.paid - b.expected) - (a.paid - a.expected))[0];
  const gap = top ? roundMoney(top.paid - top.expected) : 0;
  return <section className={ui.panel + " " + css.detail}>
    <Heading78 title="Despesas por tipo" icon="Wallet">
      <button type="button" className={ui.link} onClick={() => popup({kind:"expenses"})}><Icon78 name="Info" size={16}/>Entender valores</button>
    </Heading78>
    <div className={css.scroll}>
      <div className={css.types}>
        <div><span>Tipo</span><span>Previsto</span><span>Pago no mês</span><span>Diferença</span></div>
        {kinds.map(row => {
          const diff = roundMoney(row.paid-row.expected);
          return <button type="button" key={row.kind} data-kind={row.kind} onClick={() => popup({kind:"expense",code:row.kind})}>
            <b><i><Icon78 name={symbols[row.kind]} size={17}/></i>{row.label}</b>
            <span>{cash(row.expected)}</span><strong>{cash(row.paid)}</strong>
            <span className={diff>0?css.above:diff<0?css.below:undefined}>{signedCash(diff)}</span>
          </button>;
        })}
      </div>
    </div>
    {gap>0 ? <button type="button" className={css.alert} onClick={() => popup({kind:"expense",code:top.kind})}>
      <Icon78 name={symbols[top.kind]} size={21}/><span><strong>{top.label} · {cash(gap)} acima do previsto</strong>
      <small>Confira a competência {top.kind === "CARD" ? "das faturas pagas." : "das contas pagas."}</small></span>
      <b>Conferir</b><Icon78 name="ChevronRight" size={15}/>
    </button> : <p className={ui.note}>Diferença = pago no mês − previsto na competência.</p>}
  </section>;
}

function ExpenseOrigin({data,competence,kind,detail}:{data:FinanceData;competence:string;kind:Kind;detail:()=>void}) {
  const origins = data.expenses.filter(expense => expense.kind === kind.kind).flatMap(expense =>
    expense.payments.filter(payment => payment.date?.slice(0,7) === competence)
      .map(payment => ({name:expense.name, origin:expense.competence, payment})))
    .sort((a,b) => b.payment.date.localeCompare(a.payment.date));
  return <>
    <Row78 label={"Previsto para " + monthName(competence)} detail={plural(kind.count,"item","itens")}>{cash(kind.expected)}</Row78>
    <Row78 label={"Pagamentos em " + monthName(competence)}>{cash(kind.paid)}</Row78>
    <div className={ui.note}>Pago no mês menos previsto <b>{signedCash(roundMoney(kind.paid-kind.expected))}</b></div>
    <p>{note}</p>
    <b>Origem dos pagamentos</b>
    {origins.length === 0 && <p>Sem pagamentos deste tipo no mês.</p>}
    {origins.map(({name, origin, payment}, i) => <Row78 key={i} label={name}
      detail={"Competência de " + monthName(origin) + " · Pago em " + displayDate(payment.date)}>{cash(payment.amount)}</Row78>)}
    <button type="button" className={ui.button} onClick={detail}>Todos os tipos</button>
  </>;
}

function MonthTable({rows,today,open,full=false}:{rows:Month[];today:string;open:(item:Month)=>void;full?:boolean}) {
  return <div className={css.scroll}>
    <table className={css.table} aria-label="Comparativo por mês">
      <thead><tr><th>Mês</th><th>Situação</th><th>Receitas</th><th>Pagamentos</th><th>Resultado</th>{full && <th>Margem</th>}<th>A receber</th><th>A pagar</th></tr></thead>
      <tbody>{rows.map(row => <tr key={row.competence} onClick={() => open(row)}>
        <td><button type="button" aria-label={"Consultar " + monthName(row.competence)}>{title(monthName(row.competence))}</button></td>
        <td><span data-status={monthState(row,today)}>{monthState(row,today)}</span></td>
        <td>{cash(row.realizedRevenue)}</td><td>{cash(row.totalExpensesPaid)}</td>
        <td className={row.realizedResult < 0 ? ui.negative : ui.positive}><b>{cash(row.realizedResult)}</b></td>
        {full && <td>{percent(calcMargin(row))}</td>}
        <td>{cash(row.receivable)}</td><td>{cash(row.payable)}</td>
      </tr>)}</tbody>
    </table>
    {rows.length === 0 && <p>Nenhuma competência registrada no período.</p>}
  </div>;
}

// One slot per calendar month, with missing values left blank. The zero line
// follows the actual range so losses never point upwards.
function Evolution({history,competence,today,metric,setMetric,popup}:{
  history:Month[];competence:string;today:string;metric:Metric;setMetric:(value:Metric)=>void;popup:(value:Popup)=>void;
}) {
  const [period,setPeriod] = useState(6);
  const months = calendarWindow(competence,period);
  const rows = history.filter(r => months.includes(r.competence));
  const point = (r:Month) => metric === "resultado" ? r.realizedResult : calcMargin(r);
  const values = rows.map(row => point(row) ?? 0);
  const min = Math.min(0,...values);
  const max = Math.max(0,...values);
  const span = (max-min) || 1;
  const zero = 100 * (max-min ? max/span : 1);
  const open = (r:Month) => popup({kind:"month",value:r.competence});
  return <>
    <section className={ui.panel + " " + css.trend}>
      <Heading78 title="Evolução mensal" icon="ChartNoAxesCombined">
        <div className={css.controls}>
          <div role="group" aria-label="Indicador">
            <button type="button" aria-pressed={metric==="resultado"} onClick={() => setMetric("resultado")}>Resultado</button>
            <button type="button" aria-pressed={metric==="margem"} onClick={() => setMetric("margem")}>Margem</button>
          </div>
          <div role="group" aria-label="Período">{[3,6,12].map(size =>
            <button type="button" key={size} aria-pressed={period===size} aria-label={size+" meses"} onClick={() => setPeriod(size)}>{size}M</button>
          )}</div>
        </div>
      </Heading78>
      <div className={css.scroll}>
        <div className={css.chart} style={{gridTemplateColumns:"repeat("+period+",minmax(0,1fr))",minWidth:period*98}}>
          <div className={css.axes} aria-hidden="true"><i style={{top:zero+"%"}}/></div>
          {months.map(m => {
            const row = rows.find(r => r.competence === m);
            const value = row ? point(row) : null;
            const height = 100 * Math.abs(value ?? 0) / span;
            const loss = value !== null && value < 0;
            const label = value === null ? "—" : metric === "margem" ? percent(value) : cash(value);
            const partial = row && monthState(row,today) === "Parcial";
            return <button type="button" key={m} disabled={!row} data-current={m===competence} data-loss={loss}
              onClick={() => { if (row) open(row); }} aria-label={monthName(m)+" · "+(row ? label + " · " + monthState(row,today) : "Sem registro")}>
              <span className={css.plot}>
                <span className={css.bar} style={{top:(loss ? zero : zero - height)+"%",height:height+"%"}}/>
                <b style={{top:(loss ? zero+height : zero-height)+"%"}}>{label}</b>
              </span>
              <span className={css.tick}>{shortMonth(m)}{partial && " · parcial"}</span>
            </button>;
          })}
        </div>
      </div>
      {months.length > rows.length && <small>Meses sem registro ficam sem barra.</small>}
      {metric === "margem" && rows.some(r => !r.realizedRevenue) && <small>Sem receita realizada, não há base para calcular a margem.</small>}
    </section>
    <section className={ui.panel + " " + css.months}>
      <Heading78 icon="CalendarDays" title="Comparativo por mês">
        <button type="button" className={ui.link} onClick={() => popup({kind:"table"})}>Ver todos os meses <Icon78 name="ChevronRight" size={16}/></button>
      </Heading78>
      <MonthTable rows={rows} today={today} open={open}/>
    </section>
  </>;
}

export function Reports78(props:Props) {
  return <ReportMonth {...props} key={props.competence}/>;
}

function ReportMonth({data,competence,onDownload,onOpen}:Props) {
  const today = useToday78();
  const [compare,setCompare] = useState(false);
  const [metric,setMetric] = useState<Metric>("resultado");
  const [popup,show] = useState<Popup|null>(null);
  const {s, categories, groups, kinds, invoices, bills, history} = useMemo(() => {
    const categories = categoryTotals(data, competence);
    return {
      s:financeSummary(data,competence), categories, groups:chartGroups(categories),
      kinds:expenseKindTotals(data,competence), invoices:personalStatusTotals(data,competence),
      bills:expenseStatusTotals(data,competence), history:competenceComparison(data).slice().reverse(),
    };
  },[data,competence]);
  const periodState = data.competences[competence]?.status;
  const partial = periodState !== "CLOSED" && competence === today.slice(0,7);
  const period = partial ? "Parcial até " + displayDate(today).slice(0,5) : competence > today.slice(0,7) ? "Consulta futura" : statusName(periodState);
  const billing = (list:typeof invoices) => plural(list.paid,"paga","pagas")+" de "+list.total;
  const graph = (m:Metric) => { setMetric(m); setCompare(true); show(null); };
  const allExtra = () => show({kind:"categories"});
  const byType = () => show({kind:"expenses"});
  const listButton = <button type="button" className={ui.primary} onClick={allExtra}>Todas as categorias</button>;
  const listRows = (items:Slice78[]) => items.map((item,i) => <Row78 label={item.label} key={i} detail={percent(share(item.value,s.extrasTotal))+" dos extras"}>{cash(item.value)}</Row78>);
  function dialog(heading:string, children:ReactNode, wide = false) {
    return <Dialog78 key={heading} heading={heading} dismiss={() => show(null)} wide={wide}>{children}</Dialog78>;
  }
  function detail(action:Popup) {
    switch (action.kind) {
      case "result":
      case "margin": {
        const isResult = action.kind === "result";
        return dialog(isResult ? "Resultado realizado" : "Margem realizada", <>
          <p>{title(monthName(competence))} · {period}</p>
          <Row78 label="Receitas realizadas">{cash(s.realizedRevenue)}</Row78>
          <Row78 label="Despesas pagas">{cash(s.totalExpensesPaid)}</Row78>
          <Row78 label="Resultado realizado" detail="Receitas realizadas menos despesas pagas">{cash(s.realizedResult)}</Row78>
          <Row78 label="Margem realizada" detail={s.realizedRevenue ? "Resultado dividido pela receita realizada" : "Sem receita realizada para calcular a margem"}>{percent(calcMargin(s))}</Row78>
          <button type="button" className={ui.primary} onClick={() => graph(isResult ? "resultado" : "margem")}>Comparar meses</button>
        </>);
      }
      case "invoices":
      case "bills": {
        const personal = action.kind === "invoices";
        const list = personal ? invoices : bills;
        return dialog(personal ? "Mensalidades pagas" : "Contas pagas", <>
          <Row78 label={billing(list)} detail="Percentual da quantidade de registros">{percent(share(list.paid,list.total))}</Row78>
          <Row78 label="Em aberto" detail="Inclui as vencidas">{list.open}</Row78>
          <Row78 label="Vencidas">{list.overdue}</Row78>
          <p>{personal ? "O indicador conta mensalidades. Um aluno pode ter mais de um registro." : "O indicador conta registros pagos, independentemente do valor."}</p>
          <button type="button" className={ui.primary} onClick={() => onOpen(personal?"personal":"expenses","PAID")}>{personal?"Ver Personal":"Ver despesas"}</button>
        </>);
      }
      case "categories":
        return dialog("Gastos extras por categoria", <>
          {listRows(categories)}<Row78 label="Total de extras">{cash(s.extrasTotal)}</Row78>
          <button type="button" className={ui.primary} onClick={() => onOpen("extras")}>Ver gastos extras</button>
        </>);
      case "category":
      case "leaders": {
        const first = action.kind === "category" ? groups.slice(action.index,action.index+1) : groups.slice(0,2);
        const total = sum(first.map(row=>row.value));
        const more = action.kind==="category" && action.index===5 && categories.length>6;
        const origins = action.kind === "category" && !more ? s.extras.filter(row => (row.category || "Outros") === first[0]?.label) : [];
        return dialog(first.map(item=>item.label).join(" e ") || "Gastos extras", <>
          <Row78 label={"Participação de " + percent(share(total,s.extrasTotal))} detail={"Total de extras "+cash(s.extrasTotal)}>{cash(total)}</Row78>
          {more ? listRows(categories.slice(5)) : action.kind === "leaders" ? listRows(first) : origins.map(row =>
            <Row78 key={row.id} label={row.description} detail={displayDate(row.date)}>{cash(row.amount)}</Row78>
          )}
          {listButton}
        </>);
      }
      case "expenses":
        return dialog("Como ler as despesas", <>
          <p>{note}</p>
          <Row78 label="Previsto no mês">{cash(sum(kinds.map(k=>k.expected)))}</Row78>
          <Row78 label="Pagamentos dos quatro tipos">{cash(sum(kinds.map(k=>k.paid)))}</Row78>
          <p>A diferença de cada tipo é o valor pago no mês menos o previsto para a competência.</p>
          {kinds.map(k=><button type="button" className={ui.button} key={k.kind} onClick={()=>show({kind:"expense",code:k.kind})}>{k.label} · {plural(k.count,"item","itens")}</button>)}
        </>);
      case "expense": {
        const selected = kinds.find(row => row.kind === action.code);
        return selected && dialog(selected.label,<ExpenseOrigin data={data} competence={competence} kind={selected} detail={byType}/>);
      }
      case "table":
        return dialog("Todas as competências",<MonthTable rows={history} today={today} full open={m=>show({kind:"month",value:m.competence})}/>,true);
      case "month": {
        const m = history.find(row => row.competence === action.value);
        if (!m) return dialog("Competência indisponível",<p>Confira os meses disponíveis.</p>);
        return dialog(title(monthName(m.competence)),<>
          <p>{monthState(m,today) === "Parcial" ? "Parcial até " + displayDate(today) : monthState(m,today)}{monthState(m,today) !== statusName(m.status) && " · " + statusName(m.status)}</p>
          <Row78 label="Receitas">{cash(m.realizedRevenue)}</Row78><Row78 label="Pagamentos">{cash(m.totalExpensesPaid)}</Row78>
          <Row78 label="Resultado">{cash(m.realizedResult)}</Row78><Row78 label="Margem">{percent(calcMargin(m))}</Row78>
          <Row78 label="A receber">{cash(m.receivable)}</Row78><Row78 label="A pagar">{cash(m.payable)}</Row78>
          <button type="button" className={ui.button} onClick={()=>show({kind:"table"})}>Ver todos os meses</button>
        </>);
      }
    }
  }
  return <div className={ui.page} data-insight="reports">
    <div className={ui.toolbar}>
      <div className={ui.tabs} role="group" aria-label="Relatórios">
        <button type="button" aria-pressed={!compare} onClick={()=>setCompare(false)}><Icon78 name="PanelsTopLeft" size={18}/>Visão do mês</button>
        <button type="button" aria-pressed={compare} onClick={()=>setCompare(true)}><Icon78 name="ChartNoAxesCombined" size={19}/>Comparar meses</button>
      </div>
      <div className={ui.actions}>
        <p>{period}</p>
        <button type="button" className={ui.button} onClick={()=>window.print()}><Icon78 name="Printer" size={18}/> Imprimir</button>
        <button type="button" className={ui.primary} onClick={onDownload} title={"Exportar dados de "+monthName(competence)}>
          <Icon78 name="Download" size={18}/>{compare?"CSV do mês":"Exportar CSV"}
        </button>
      </div>
    </div>
    <h2 className={css.printTitle}>Relatórios · {monthName(competence)} · {period}</h2>
    <div className={compare ? css.printOnly : css.contents}>
      <div className={css.cards}>
        <Kpi theme="dark" icon="ChartColumnIncreasing" label="Resultado realizado" amount={cash(s.realizedResult)} show={()=>show({kind:"result"})}/>
        <Kpi theme="blue" icon="BadgePercent" label="Margem realizada" amount={percent(calcMargin(s))} sub={s.realizedRevenue?"da receita":"sem base"} show={()=>show({kind:"margin"})}/>
        <Kpi theme="green" icon="Dumbbell" label="Mensalidades pagas" amount={invoices.paid+" de "+invoices.total} ratio={share(invoices.paid,invoices.total)} show={()=>show({kind:"invoices"})}/>
        <Kpi theme="purple" icon="CircleCheck" label="Contas pagas" amount={bills.paid+" de "+bills.total} ratio={share(bills.paid,bills.total)} show={()=>show({kind:"bills"})}/>
      </div>
      <div className={css.panes}>
        <Extras groups={groups} total={s.extrasTotal} popup={show}/>
        <ExpenseKinds kinds={kinds} popup={show}/>
      </div>
    </div>
    {compare && <Evolution history={history} competence={competence} today={today} metric={metric} setMetric={setMetric} popup={show}/>}
    <div className={css.printOnly}>
      <h3>Comparativo por competência</h3><MonthTable rows={history} today={today} open={()=>{}} full/>
      <h3>Gastos extras por categoria</h3>{listRows(categories)}
    </div>
    {popup && detail(popup)}
  </div>;
}
