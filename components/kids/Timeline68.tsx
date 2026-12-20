import { kidsLessonClass } from "@/lib/kids/class-history";
import { status68 } from "@/lib/kids/directory68";
import { computeKidsStudentReplacementBalance, type KidsReplacementBalanceEvent } from "@/lib/kids/replacement-balance";
import type { KidsData, KidsLesson } from "@/types/kids";

type Entry = {
  key: string;
  date: string;
  time: string;
  label: string;
  note?: string;
  tone: "due" | "present" | "absent" | "waiting";
};

const quantity = (n:number, one:string, many:string) => n + " " + (n === 1 ? one : many);
const newest = (a:Entry,b:Entry) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time);

function history(data:KidsData, id:string) {
  const inside = (date:string) => date >= data.semesterStart && date <= data.semesterEnd;
  const lessons = new Map(data.lessons.map(lesson => [lesson.id, lesson]));
  const external = new Map((data.externalReplacements || [])
    .filter(r => r.studentId === id && r.status === "ACTIVE")
    .map(r => ["external-replacement:" + r.id, r]));
  const start = (lesson?:KidsLesson) => lesson?.replacementStartTime ||
    (lesson && kidsLessonClass(data,lesson)?.startTime) || "";
  const due:Entry[] = [], used:Entry[] = [], pending:Entry[] = [];
  const seen = new Set<string>();
  const balance = computeKidsStudentReplacementBalance(data,id);

  function describe(event:KidsReplacementBalanceEvent) {
    const lesson = lessons.get(event.lessonId);
    const other = external.get(event.lessonId);
    const row = {key:event.id, date:event.date, time:other?.time || start(lesson)};
    if (event.type === "DUE") {
      const reason = lesson?.cancelReason === "RAIN" ? "Chuva" : lesson?.cancelReasonOther?.trim();
      const label = event.source === "INDIVIDUAL_ABSENCE" ? "Falta com crédito" :
        "Aula cancelada" + (reason ? " · " + reason : "");
      due.push({...row,tone:"due",label});
      return;
    }
    seen.add(event.lessonId);
    const note = event.source === "FIFTH_CLASS" ? "5ª aula do mês" : other ? event.className : undefined;
    if (event.stage === "REALIZED" || event.stage === "CONSUMED_ABSENCE") {
      const present = event.stage === "REALIZED";
      used.push({...row, tone:present?"present":"absent", label:present?"Presença":"Falta", note});
    } else {
      const action = event.stage === "ANTICIPATED" ? "Reposição agendada" : "Chamada a conferir";
      pending.push({...row,tone:"waiting",label:action + (note ? " · " + note : "")});
    }
  }
  // Only official balance events can change either total. A booking is informational.
  for (const event of balance.events) if (inside(event.date)) describe(event);
  for (const lesson of data.lessons) {
    if (lesson.status !== "SCHEDULED" || !lesson.replacementStudentIds?.includes(id) ||
        !inside(lesson.date) || seen.has(lesson.id)) continue;
    seen.add(lesson.id);
    pending.push({key:"booking:"+lesson.id,date:lesson.date,time:start(lesson),tone:"waiting",label:"Reposição agendada"});
  }
  for (const right of data.replacements || []) {
    if (right.studentId !== id || right.status !== "SCHEDULED") continue;
    const key = right.destinationLessonId;
    const lesson = key ? lessons.get(key) : undefined;
    if ((key && seen.has(key)) || (lesson && lesson.status !== "SCHEDULED")) continue;
    const date = lesson?.date || right.scheduledDate;
    if (!date || !inside(date)) continue;
    if (key) seen.add(key);
    pending.push({key:"booking-right:"+right.id,date,time:start(lesson),tone:"waiting",label:"Reposição agendada"});
  }
  return {due:due.sort(newest),used:used.sort(newest),pending:pending.sort(newest).reverse()};
}

function Row({item}:{item:Entry}) {
  const badge = item.tone === "present" || item.tone === "absent";
  const present = item.tone === "present";
  return <li className={"rh69-row rh69-"+item.tone+"-row"}>
    <time dateTime={item.date}>{item.date.split("-").reverse().join("/")}{item.time && <span>{item.time}</span>}</time>
    <div className="rh69-result">
      {badge ? <span className="rh69-badge" title={present?"Reposição realizada":"Falta na reposição"}>
        <span aria-hidden="true">{present?"✓":"×"}</span> {item.label}
      </span> : item.label}
      {item.note && <div className="rh69-note">{item.note}</div>}
    </div>
  </li>;
}

function Heading({children}:{children:string}) {
  return <h4>
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 11h18M8 16h1m5 0h1"/>
    </svg>{children}
  </h4>;
}

export function Timeline68({data,id}:{data:KidsData;id:string}) {
  const {due,used,pending} = history(data,id);
  const net = due.length-used.length;
  const present = used.filter(item=>item.tone==="present").length;
  return <div className="rh69">
    <style>{historyStyles}</style>
    <div className="rh69-summary">
      <div>{quantity(due.length,"aula perdida","aulas perdidas")}</div>
      <div>{quantity(used.length,"reposição feita","reposições feitas")}</div>
      <div>Saldo <span className={net===0?"rh69-even":net>0?"rh69-owed":"rh69-ahead"}>{status68(net)}</span></div>
    </div>
    {due.length+used.length>0 ? <div className="rh69-columns">
      <section className="rh69-due">
        <Heading>Aulas perdidas</Heading>
        {due.length ? <ul>{due.map(item=><Row key={item.key} item={item}/>)}</ul> :
          <div className="rh69-empty">Nenhuma aula perdida com crédito.</div>}
      </section>
      <section className="rh69-used">
        <Heading>Reposições feitas</Heading>
        {used.length ? <>
          <ul>{used.map(item=><Row key={item.key} item={item}/>)}</ul>
          <div className="rh69-totals">{quantity(present,"presença","presenças")} · {quantity(used.length-present,"falta","faltas")}</div>
        </> : <div className="rh69-empty">Nenhuma reposição feita.</div>}
      </section>
    </div> : !pending.length && <div className="rh69-empty">Sem registros no semestre.</div>}
    {pending.length>0 && <section className="rh69-waiting">
      <Heading>Sem efeito no saldo</Heading>
      <ul>{pending.map(item=><Row key={item.key} item={item}/>)}</ul>
    </section>}
  </div>;
}

const historyStyles = `
.rh69{container:rh69 / inline-size;width:100%;min-width:0;grid-column:1/-1;text-align:left;color:#173f34;font-size:.95rem;line-height:1.35;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
.rh69,.rh69 *{box-sizing:border-box}
.rh69 .rh69-summary{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding:14px 18px;border-radius:13px;background:#124c3d;color:#fff;font-weight:700}
.rh69 .rh69-summary>div{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.rh69 .rh69-summary span{display:inline-block;padding:5px 12px;border-radius:20px;font-weight:800}
.rh69 .rh69-even{color:#12432c;background:#d8f785}
.rh69 .rh69-owed{color:#784200;background:#ffebb1}
.rh69 .rh69-ahead{color:#0a4882;background:#dcefff}
.rh69 .rh69-columns{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,310px),1fr));gap:12px;align-items:start;margin-top:12px}
.rh69 .rh69-columns>section,.rh69 .rh69-waiting{min-width:0;padding:0 15px 4px;border:1px solid #d6e4de;border-radius:13px;background:#fff;box-shadow:none;margin:0}
.rh69 .rh69-waiting{margin-top:12px}
.rh69 h4{display:flex;align-items:center;gap:8px;margin:0;padding:14px 0 12px;font-size:1.06rem;color:#124c3d;font-weight:800}
.rh69 h4 svg{flex:none;color:#178251}
.rh69 .rh69-due h4 svg{color:#b66c02}
.rh69 .rh69-waiting h4 svg{color:#2a648e}
.rh69 ul{display:block;padding:0;margin:0;list-style:none}
.rh69 li.rh69-row{display:grid;grid-template-columns:4px auto minmax(0,1fr);align-items:center;gap:10px;margin:0;border:0;border-top:1px solid #e4ece8;padding:10px 0;background:transparent;color:inherit}
.rh69 .rh69-row:before{content:"";align-self:stretch;border-radius:5px;background:var(--rh69-color);min-height:30px}
.rh69 .rh69-due-row{--rh69-color:#e5a02c}
.rh69 .rh69-present-row{--rh69-color:#169558;--rh69-ink:#10613a;--rh69-tint:#e0f6e8}
.rh69 .rh69-absent-row{--rh69-color:#d53a36;--rh69-ink:#a22a28;--rh69-tint:#ffebe9}
.rh69 .rh69-waiting-row{--rh69-color:#5796cc}
.rh69 time{display:block;font-weight:750;color:#173f34}
.rh69 time span,.rh69 .rh69-note{display:block;font-weight:500;color:#50665f;font-size:.83rem;margin-top:2px}
.rh69 .rh69-result{font-weight:600;font-size:.88rem;text-align:right}
.rh69 .rh69-badge{display:inline-block;color:var(--rh69-ink);background:var(--rh69-tint);padding:4px 10px;border-radius:20px;font-weight:750}
.rh69 .rh69-totals{border-top:1px solid #e4ece8;padding:10px 0;text-align:right;font-weight:700;font-size:.9rem}
.rh69 .rh69-empty{color:#50665f;padding:12px 0}
@container rh69 (max-width:620px){
  .rh69 .rh69-summary{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));padding:12px;font-size:.87rem}
  .rh69 .rh69-summary>div:last-child{grid-column:1/-1;padding-top:8px;border-top:1px solid #ffffff44}
  .rh69 .rh69-summary>div:nth-child(2){justify-content:flex-end;text-align:right}
}
@container rh69 (max-width:330px){
  .rh69 .rh69-columns>section,.rh69 .rh69-waiting{padding-inline:10px}
  .rh69 li.rh69-row{gap:6px;font-size:.87rem}
  .rh69 .rh69-result{font-size:.81rem}
  .rh69 .rh69-badge{padding:4px 7px}
}
`;
