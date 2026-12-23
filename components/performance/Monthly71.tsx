import type { PerformanceActivity } from "@/types/performance";
import type { monthlyCards, SummarySport } from "../desktop/modalities";
import page from "./PerformancePage.module.css";
import styles from "./Monthly71.module.css";

const sports = {
  Ciclismo: "CYCLING",
  Musculação: "STRENGTH",
  Spinning: "SPINNING",
  Tênis: "TENNIS",
} as const;

// The same signs on each surface. Opaque backing keeps their contrast on the
// white totals, dark calendar, and light green highlight for today's date.
const colors: Record<SummarySport, [string, string]> = {
  CYCLING: ["#1159AD", "#FFFFFF"],
  STRENGTH: ["#6932A9", "#FFFFFF"],
  SPINNING: ["#583306", "#FFEB57"],
  TENNIS: ["#175F3E", "#DAFF8A"],
  RUNNING: ["#A63725", "#FFFFFF"],
  PILATES: ["#14606B", "#FFFFFF"],
  OTHER: ["#334659", "#FFFFFF"],
  UNRESOLVED: ["#615842", "#FFFFFF"],
};

export function Drawing({type}: {type: SummarySport}) {
  switch (type) {
    case "CYCLING": return <>
      <circle cx="8.2" cy="20" r="5.1"/><circle cx="23.8" cy="20" r="5.1"/>
      <path d="M8.2 20 13 11.6 16.8 20H8.2m8.6 0 4.6-8.4H13l-1.2-3m-2 0h4.1M23.8 20 20.2 7.5H24a1.7 1.7 0 0 1 0 3.4"/>
    </>;
    case "STRENGTH": return <g transform="rotate(-38 16 16)" strokeWidth="2.8">
      <path d="M11 16H21M8.6 9.8v12.4M4.8 12.6v6.8m18.6-9.6v12.4m3.8-9.6v6.8"/>
    </g>;
    case "SPINNING": return <>
      <path d="M5 26h22M8 25.6l3-7.8 10-6m-6 6L9.3 9.1M6.7 9H12m11 6.6L20.5 6h5.3l-1.2 2.2m-4 12.3L13 21l-2-3.2 1.5-3M10.4 17.5 8 21H6.3"/>
      <circle cx="21.6" cy="20.6" r="5.1"/>
    </>;
    case "TENNIS": return <>
      <g transform="rotate(40 16 16)">
        <ellipse cx="16" cy="10.7" rx="6.6" ry="8.2"/>
        <path d="M9.9 14q.8 5.8 6.1 7.4 5.3-1.6 6.1-7.4M16 21.4v7.7"/>
        <path strokeWidth="1.15" d="M13.6 5v11.4M18.4 5v11.4M11 8.4h10M11 13h10"/>
      </g>
      <circle cx="23.8" cy="23.5" r="2.6" fill="currentColor" stroke="none"/>
    </>;
    case "RUNNING": return <>
      <circle cx="20" cy="6" r="2" fill="currentColor" stroke="none"/>
      <path d="M6 13l5-4 6 1.5-4 7.5 6 3.7-1.3 6M16.5 11l4.3 4 5-3M13 18l-4 5H4"/>
    </>;
    case "PILATES": return <>
      <circle cx="16" cy="7" r="2" fill="currentColor" stroke="none"/>
      <path d="m4.5 10 7.5 5h8l7.5-5M16 13v8M7 20c-6 8 11 4 13 0 7-3 11 7-4 4l-7-4Z"/>
    </>;
    case "UNRESOLVED": return <path d="M10 11a6 6 0 1 1 8.8 5.3Q16 18 16 20m0 4.5v.1" strokeWidth="2.7"/>;
    default: return <path d="M18 4 7 18h8l-1 10 11-15h-8Z"/>;
  }
}

export function SportIcon71({type}: {type: SummarySport}) {
  const [background, ink] = colors[type] || colors.OTHER;
  return <svg data-sport71={type} aria-hidden="true" focusable="false"
    className={`${styles.symbol} ${type === "SPINNING" ? "spin55" : ""} ${type === "CYCLING" ? page.dmpActivityEmoji : ""}`}
    viewBox="0 0 32 32" width="32" height="32">
    <rect width="32" height="32" rx="9" fill={background} stroke="none"/>
    <rect x=".6" y=".6" width="30.8" height="30.8" rx="8.4" stroke={ink} strokeOpacity=".48" strokeWidth="1.2" fill="none"/>
    <g color={ink} stroke={ink} fill="none" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
      <Drawing type={type}/>
    </g>
  </svg>;
}

export function Sports71({cards}: {cards: ReturnType<typeof monthlyCards>["cards"]}) {
  return <section className={`desk-sports ${styles.cards}`} aria-label="Modalidades no mês selecionado">
    {cards.map(card => <article key={card.title}>
      <SportIcon71 type={sports[card.title]}/>
      <div className={styles.copy}>
        <b>{card.title}</b>
        <div className={styles.numbers}>
          <strong>{card.count} treino{card.count === 1 ? "" : "s"}</strong>
          <small>{card.detail.replace(/ no total$/, "")}</small>
        </div>
      </div>
    </article>)}
  </section>;
}

export function DaySports71({activities, getSport, labels, dateLabel, onOpen}: {
  activities: PerformanceActivity[];
  getSport: (activity: PerformanceActivity) => SummarySport;
  labels: Record<SummarySport, string>;
  dateLabel: string;
  onOpen: (activity: PerformanceActivity) => void;
}) {
  // One button per distinct sport. Keep the original first activity as the destination.
  const first = new Map<SummarySport, PerformanceActivity>();
  for (const activity of activities) {
    const sport = getSport(activity);
    if (!first.has(sport)) first.set(sport, activity);
  }

  return <div data-day71={dateLabel} className={`${page.calendarDayActivities} ${styles.markers}`}>
    {Array.from(first).slice(0, 3).map(([type, activity]) =>
      <button type="button" data-activity71={type} key={type}
        onClick={event => { event.stopPropagation(); onOpen(activity); }}
        onKeyDown={event => { if (event.key === "Enter" || event.key === " ") event.stopPropagation(); }}
        title={`${labels[type]} — ${activity.title}`}
        aria-label={`${labels[type]} em ${dateLabel}: ${activity.title}`}>
        <SportIcon71 type={type}/>
      </button>
    )}
    {first.size > 3 && <small>+{first.size - 3}</small>}
  </div>;
}
