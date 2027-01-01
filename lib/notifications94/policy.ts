// Time decisions use the DMP agenda's zone, independent of the server and phone.
export type Preferences94 = {
  first: boolean; pending: boolean; before: number; after: number;
  days: number[]; pauseUntil: string; students?: StudentPrefs95; finance?: FinancePrefs96;
};
export const defaults94: Preferences94 = {
  first: false, pending: false, before: 30, after: 30, days: [0,1,2,3,4,5,6], pauseUntil: ""
};
export function preferences94(p: unknown): Preferences94 | null {
  if (!p || typeof p !== "object") return null;
  const {first, pending, before, after, days, pauseUntil} = p as Preferences94;
  if (typeof first !== "boolean" || typeof pending !== "boolean" ||
      ![before, after].every(n => [15,30,45,60].includes(n)) ||
      !Array.isArray(days) || !days.length || days.length > 7 ||
      days.some(n => !Number.isInteger(n) || n < 0 || n > 6) || new Set(days).size !== days.length ||
      typeof pauseUntil !== "string") return null;
  if (pauseUntil) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(pauseUntil)) return null;
    const time = Date.parse(pauseUntil + "T12:00:00Z");
    if (!Number.isFinite(time) || new Date(time).toISOString().slice(0,10) !== pauseUntil) return null;
  }
  const base:Preferences94={first, pending, before, after, days:[...days], pauseUntil};
  if (Object.hasOwn(p,"students")) {
    const students=studentPrefs95((p as Preferences94).students);
    if (!students) return null;
    base.students=students;
  }
  if (Object.hasOwn(p,"finance")) {
    const finance=financePrefs96((p as Preferences94).finance);
    if (!finance || (finance.weekly && !days.includes(finance.weekday))) return null;
    base.finance=finance;
  }
  return base;
}
const zone = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", hourCycle: "h23"
});
export const minute94 = 60_000;
export function clock94(ms: number) {
  const text = zone.format(new Date(ms));
  const day = text.slice(0,10), hour = Number(text.slice(11,13));
  return {day, weekday: new Date(day + "T12:00:00Z").getUTCDay(), hour};
}
export function allowed94(p: Preferences94, now: number) {
  const c = clock94(now);
  return (p.first || p.pending) && c.day > p.pauseUntil && p.days.includes(c.weekday) &&
    c.hour >= 5 && c.hour < 21;
}
export type Kind94 = "first" | "pending";
export type Summary94 = {first:number|null; last:number|null; pending:number};
export function plan94(p: Preferences94, day: string, data: Summary94, now: number) {
  const sends: {kind:Kind94; until:number}[] = [];
  // Always re-read on the next quarter-hour, including changed :00 and :30
  // starts. A known nonstandard start may require an earlier recheck.
  const quarter = 15 * minute94;
  let next = (Math.floor(now / quarter) + 1) * quarter;
  if (!allowed94(p,now) || clock94(now).day !== day) return {sends, next};
  // Never make up a notification that fell during quiet hours. Allow a short
  // delivery window for an agenda retry, but never after the lesson starts.
  function consider(kind: Kind94, due: number, limit: number) {
    if (!Number.isFinite(due) || clock94(due).day !== day || !allowed94(p,due)) return;
    if (due > now) { next = Math.min(next, due); return; }
    const quiet = clock94(due).hour === 20 ? (Math.floor(due / 3_600_000) + 1) * 3_600_000 : Infinity;
    const until = Math.min(due + 5 * minute94, limit, quiet);
    if (now < until) sends.push({kind, until});
  }
  if (p.first && data.first !== null) consider("first", data.first - p.before * minute94, data.first);
  if (p.pending && data.last !== null && data.pending > 0)
    consider("pending", data.last + p.after * minute94, Infinity);
  return {sends, next};
}

// New subscriptions start silent. Leaving the field absent keeps P94 records
// and their two independent lesson timers valid without any data migration.
export const studentKinds95 = [
  "renew", "missingPlan", "absences", "birthday",
  "dueAssessment", "lateAssessment", "missingAssessment"
] as const;
export type StudentKind95 = typeof studentKinds95[number];
export type StudentPrefs95 = Record<StudentKind95,boolean> & {
  time:string; mode:"summary"|"separate"; leadPlan:number; leadAssessment:number;
  absenceCount:number; assessmentDays:number;
};
export const defaults95:StudentPrefs95 = {
  renew:false, missingPlan:false, absences:false, birthday:false,
  dueAssessment:false, lateAssessment:false, missingAssessment:false,
  time:"08:00", mode:"summary", leadPlan:7, leadAssessment:7, absenceCount:2, assessmentDays:60
};
export function studentPrefs95(input:unknown):StudentPrefs95|null {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const p = input as StudentPrefs95;
  if (studentKinds95.some(k=>typeof p[k] !== "boolean") ||
      typeof p.time !== "string" || !/^(0[5-9]|1\d|20):[0-5]\d$/.test(p.time) ||
      !["summary","separate"].includes(p.mode) ||
      ![1,3,7,14].includes(p.leadPlan) || ![1,3,7,14].includes(p.leadAssessment) ||
      ![2,3,4,5].includes(p.absenceCount) || ![30,45,60,90,120,180].includes(p.assessmentDays)) return null;
  const {time,mode,leadPlan,leadAssessment,absenceCount,assessmentDays} = p;
  const normalized:StudentPrefs95 = {...defaults95,time,mode,leadPlan,leadAssessment,absenceCount,assessmentDays};
  for (const kind of studentKinds95) normalized[kind] = p[kind];
  return normalized;
}
export const selected95 = (p?: StudentPrefs95) => p ? studentKinds95.filter(k=>p[k]) : [];
export const enabled95 = (p:Preferences94) => p.first || p.pending || !!selected95(p.students).length || !!selected96(p.finance).length;
export function allowed95(p:Preferences94, now:number) {
  const c = clock94(now);
  return enabled95(p) && c.day > p.pauseUntil && p.days.includes(c.weekday) && c.hour >= 5 && c.hour < 21;
}

// Wake up at the selected local minute even when it falls between agenda checks.
// Delayed runs have five minutes at most and may never cross 21:00 or midnight.
export function studentWindow95(p: Preferences94, day:string, now:number) {
  const s=p.students;
  if (!s || !selected95(s).length || !allowed95(p,now) || day !== clock94(now).day) return null;
  return localWindow96(s.time,now);
}
function localWindow96(time:string,now:number) {
  const local=zone.format(new Date(now));
  const [h,m] = time.split(":").map(Number);
  const start=Math.floor(now/minute94)*minute94 - (Number(local.slice(11,13))*60+Number(local.slice(14,16)))*minute94;
  const due=start+(h*60+m)*minute94;
  const until=Math.min(start+21*60*minute94,due+5*minute94);
  return now<until ? {due,until} : null;
}

// Financial reminders are opt-in per browser. No balances or identities in preferences.
export const financeKinds96=["feeDue","feeLate","received","billDue","billLate","weekly"] as const;
export type FinanceKind96=typeof financeKinds96[number];
export type FinancePrefs96=Record<FinanceKind96,boolean> & {
  time:string; mode:"summary"|"separate"; lead:number; weekday:number;
};
export const defaults96:FinancePrefs96={
  feeDue:false,feeLate:false,received:false,billDue:false,billLate:false,weekly:false,
  time:"18:00",mode:"summary",lead:3,weekday:5
};
export function financePrefs96(input:unknown):FinancePrefs96|null {
  if (!input || typeof input!=="object" || Array.isArray(input)) return null;
  const p=input as FinancePrefs96;
  const {time,mode,lead,weekday}=p;
  if (financeKinds96.some(k=>typeof p[k]!=="boolean") ||
      typeof time!=="string" || !/^(0[5-9]|1\d|20):[0-5]\d$/.test(time) ||
      !["summary","separate"].includes(mode) || ![0,1,3,5,7].includes(lead) ||
      !Number.isInteger(weekday) || weekday<0 || weekday>6) return null;
  const result:FinancePrefs96={...defaults96,time,mode,lead,weekday};
  for (const k of financeKinds96) result[k]=p[k];
  return result;
}
export const selected96=(p?:FinancePrefs96)=>p ? financeKinds96.filter(k=>p[k]) : [];
export const scheduled96=(p:FinancePrefs96,weekday:number)=>
  selected96(p).filter(k=>k!=="weekly" || p.weekday===weekday);
export function financeWindow96(p:Preferences94, day:string, now:number) {
  const c=clock94(now);
  if (!p.finance || !allowed95(p,now) || day!==c.day || !scheduled96(p.finance,c.weekday).length) return null;
  return localWindow96(p.finance.time,now);
}
