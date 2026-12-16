// Presentation only. The day, the monthly totals and the calendar cursor have independent anchors.
type Symbol58 = "summary" | "agenda" | "kids" | "today" | "refresh";

export function HomeIcon58({name}:{name:Symbol58}){
  return <svg aria-hidden="true" display={name==="today"?"none":undefined} viewBox="0 0 24 24" width="20" height="20"
    fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    {name==="summary" && <>{[3,14].map(x=>[3,14].map(y=>
      <rect key={x+"-"+y} x={x} y={y} width="7" height="7" rx="2.1"/>))}</>}
    {name==="agenda" && <>
      <path d="M6 4h14M6 10h4M6 16h1M2 4h.1M2 10h.1M2 16h.1"/>
      <circle cx="16" cy="15.5" r="6"/><path d="M16 12.2v3.5l2.2 1.4"/>
    </>}
    {name==="kids" && <>
      <circle cx="12" cy="12" r="9.5"/><path d="M3 15C9 15 15 9 15 3M9 21c0-6 6-12 12-12"/>
    </>}
    {name==="today" && <>
      <rect x="3" y="4.5" width="18" height="17" rx="3"/>
      <path d="M7 2v5M17 2v5M3 10h18M8 14h.1M12 14h.1M16 14h.1M8 18h.1M12 18h.1"/>
    </>}
    {name==="refresh" && <path d="M21 5v6h-6M3 19v-6h6M4 8a9 9 0 0 1 17 3M3 13a9 9 0 0 0 17 3"/>}
  </svg>;
}
export function MiniDate58({date,monthOnly=false}:{date:Date;monthOnly?:boolean}){
  const short=date.toLocaleDateString("pt-BR",{month:"short"}).replace(".","").toUpperCase();
  return <span className={monthOnly?"stamp58 period58":"stamp58"} aria-hidden="true">
    <b>{short}</b><em>{monthOnly?date.getFullYear():date.getDate()}</em>
  </span>;
}
export function CalendarMonth58({cursor}:{cursor:Date}){
  const label=cursor.toLocaleDateString("pt-BR",{month:"long"});
  return <strong className="caption58">{label.charAt(0).toUpperCase()+label.slice(1)}<span> / </span><em>{cursor.getFullYear()}</em></strong>;
}
