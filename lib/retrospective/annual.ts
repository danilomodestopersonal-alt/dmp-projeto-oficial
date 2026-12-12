import type { Student, Session, Assessment } from "@/types/models";
import { civilToday, displayDate, validDate } from "@/lib/evolution/model";
import { isRealizedSession } from "@/lib/calendar/session-history";

export const MONTHS = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
const firstDay = "2026-01-01";
const lastDay = "2026-12-31";
export const MESSAGE_LIMIT = 320;
type Input = Pick<Student, "name" | "startDate" | "sessions" | "assessments">;
type Mark = { date: string; realized: boolean; excluded: boolean; event: string };

// Only explicit identities link sessions. The date distinguishes weekly occurrences.
// An independent workout on the same day counts separately.
function attendances(sessions: Session[], from: string, until: string) {
  const marks: Mark[] = [];
  const parent: number[] = [];
  const identities = new Map<string, number>();
  function group(i: number): number {
    while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; }
    return i;
  }
  for (const s of sessions) {
    if (!validDate(s.date) || s.date < from || s.date > until) continue;
    const state = String((s as Session & {status?: string}).status || "").toUpperCase();
    const event = s.calendarEvent as (Session["calendarEvent"] & {cancelled?: boolean; status?: string}) | undefined;
    const excluded = s.source === "ABSENCE" || !!event?.cancelled ||
      ["CANCELED","CANCELLED"].includes(event?.status?.toUpperCase() || "") ||
      ["ABSENT","ABSENCE","CANCELLED","CANCELED"].includes(state);
    const evidence = s.source === "ATTENDANCE" || s.source === "IMPORTED" ||
      ((s.source === "FREE" || s.source === "PLANNED" || !s.source) &&
       (!!s.finishedAt || !!s.completedExercises?.length || ["COMPLETED","PRESENT"].includes(state) ||
       (s.source === "FREE" && !s.startedAt)));
    const realized = !excluded && evidence && !["PENDING","SCHEDULED","IN_PROGRESS","DRAFT"].includes(state)
      && isRealizedSession(s, until);
    if (!realized && !excluded) continue;
    const i = marks.length;
    marks.push({date:s.date, event:event?.id || "", realized, excluded});
    parent.push(i);
    for (const key of [s.id && "id:" + s.id, event?.id && JSON.stringify([event.id, s.date])]) {
      if (!key) continue;
      const previous = identities.get(key);
      if (previous !== undefined) parent[group(previous)] = group(i);
      identities.set(key, i);
    }
  }
  const groups = new Map<number,Mark[]>();
  marks.forEach((m,i) => {
    const k = group(i);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(m);
  });
  const dates: string[] = [];
  let conflicts = 0;
  for (const list of groups.values()) {
    if (!list.some(m => m.realized)) continue;
    if (list.some(m => m.excluded || m.date !== list[0].date) ||
        new Set(list.map(m => m.event).filter(Boolean)).size > 1) { conflicts++; continue; }
    dates.push(list[0].date);
  }
  return {dates:dates.sort(), conflicts};
}

function comparison(records: Assessment[], from: string, until: string) {
  const list = records.filter(a => validDate(a.date) && a.date >= from && a.date <= until)
    .sort((a,b) => a.date.localeCompare(b.date));
  const a = list[0], b = list[list.length - 1];
  if (!a || a.date === b.date || (a.id && a.id === b.id)) return null;
  const fields = [
    ["leanMass","Massa magra","kg"], ["bodyFatPercent","Gordura corporal","%"],
    ["weight","Peso","kg"], ["muscleMass","Massa muscular","kg"], ["waterPercent","Água corporal","%"]
  ] as const;
  const number = new Intl.NumberFormat("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:3});
  const items = fields.flatMap(([key,label,unit]) => {
    const start = a[key], end = b[key];
    const valid = (v:unknown):v is number => typeof v === "number" && Number.isFinite(v) &&
      v > 0 && v <= (unit === "%" ? 100 : 999);
    if (!valid(start) || !valid(end)) return [];
    // Do not choose between inconsistent measurements made on the same endpoint date.
    if (list.some(x => (x.date === a.date && x[key] !== start) ||
                       (x.date === b.date && x[key] !== end))) return [];
    const format = (n:number) => number.format(n) + (unit === "%" ? "%" : " kg");
    return [{label, before:format(start), after:format(end)}];
  }).slice(0,3);
  return items.length ? {from:displayDate(a.date), to:displayDate(b.date), items} : null;
}

export const countLabel = (n:number) => n + (n === 1 ? " treino" : " treinos");

export function annualReview(student: Input, today = civilToday()) {
  if (!validDate(today)) throw Error("Confira a data do dispositivo.");
  const until = today < lastDay ? today : lastDay;
  const hasStart = validDate(student.startDate);
  const from = hasStart && student.startDate > firstDay ? student.startDate : firstDay;
  const {dates, conflicts} = attendances(student.sessions || [],from,until);
  const since = hasStart ? from : dates[0];
  const months = MONTHS.map((label,index) => {
    const key = "2026-" + String(index+1).padStart(2,"0");
    const active = since && key >= since.slice(0,7) && key <= until.slice(0,7);
    return {label,index,count:active ? dates.filter(d => d.startsWith(key)).length : null};
  });
  const available = months.filter((m):m is typeof m & {count:number} => m.count !== null);
  const total = dates.length;
  const best = total ? available.reduce((a,b) => a.count >= b.count ? a : b) : null;
  const low = total ? available.reduce((a,b) => a.count <= b.count ? a : b) : null;
  const quiet = best && low && best.count !== low.count ? low : null;
  const active = available.filter(m => m.count > 0);
  const recent = available.length <= 3;
  const steady = available.length >= 4 && active.length === available.length;
  const comeback = active.find((m,i) => i > 0 && m.index >= 6 && m.index > active[i-1].index + 1);
  const peakTitle = best ? best.label + "  ·  " + countLabel(best.count) : "Um tempo para você";
  const peakText = !best ? "Cuidar de você começa com uma escolha. Vamos dar o próximo passo juntos?" :
    recent && hasStart ? "Parabéns por esse começo! Já temos bons momentos para celebrar juntos." :
    steady ? "Parabéns! Você encontrou tempo para treinar em todos os meses desse período." :
    active.length > 1 && total <= active.length * 2 ? "Cada encontro conta. Parabéns por reservar espaço para você em diferentes meses!" :
    "Parabéns pelo empenho! Foi muito bom acompanhar seu ritmo nesse mês.";
  const quietTitle = quiet ? quiet.label + (quiet.count ? "  ·  " + countLabel(quiet.count) : "") :
    (best && available.length > 1 ? "Ritmo constante" : "O próximo passo");
  const quietText = !best ? "Em 2027, vamos construir uma rotina que combine com a sua vida." :
    comeback ? "Em " + comeback.label.toLowerCase() + ", você voltou a treinar. Recomeçar também é uma conquista!" :
    !quiet && available.length > 1 ? "Seu ritmo se manteve mês a mês. Que essa regularidade acompanhe você em 2027!" :
    recent ? "Todo começo tem seu ritmo. Vamos seguir juntos, um treino de cada vez." :
    "Cada mês tem seu ritmo. O que importa é encontrar um jeito de seguir cuidando de você.";
  const name = student.name.trim().replace(/\s+/g," ").normalize("NFC");
  const greeting = name ? name.split(" ")[0] + ", " : "";
  const message = greeting + (name ? "obrigado" : "Obrigado") + " pela confiança no meu trabalho em 2026. " +
    (!best ? "Quero estar ao seu lado nessa caminhada." :
     total === 1 ? "Foi muito bom treinar com você." :
     recent && hasStart ? "Adorei começar essa caminhada com você." :
     comeback ? "Foi uma alegria ver você de volta aos treinos." :
     steady ? "Foi especial acompanhar sua dedicação mês após mês." :
     "Guardo com carinho o tempo que passamos treinando juntos.") +
    " Que 2027 traga saúde, boas surpresas e muitos motivos para celebrar!";
  return {name,until:displayDate(until),total,months,best,quiet,peakTitle,peakText,quietTitle,quietText,
    peakLabel:best ? (available.filter(m => m.count === best.count).length > 1 ? "Um dos seus destaques" : "Seu mês de destaque") : "Seu momento",
    quietLabel:quiet ? "Um mês mais tranquilo" : "No seu ritmo",
    message, conflicts, hasStart, comparison:comparison(student.assessments || [],from,until)};
}
export type AnnualData = ReturnType<typeof annualReview>;
