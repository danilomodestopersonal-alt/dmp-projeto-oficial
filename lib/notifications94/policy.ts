// Time decisions use the DMP agenda's zone, independent of the server and phone.
export type Preferences94 = {
  first: boolean; pending: boolean; before: number; after: number;
  days: number[]; pauseUntil: string; students?: StudentPrefs95; finance?: FinancePrefs96; extras?: Extras97;
  security?: SecurityPrefs98;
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
  if (Object.hasOwn(p,"extras")) {
    const extras=extras97((p as Preferences94).extras);
    if (!extras) return null;
    base.extras=extras;
  }
  if (Object.hasOwn(p,"security")) {
    const security=securityPrefs98((p as Preferences94).security);
    if (!security) return null;
    base.security=security;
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
export const enabled95 = (p:Preferences94) => needsGoogle97(p) || standalone97(p);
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

// P97 is optional so previously saved subscriptions retain their exact behavior.
const switches97=["personal","kids","appointment","tomorrow","taskTimed","taskToday","taskLate"] as const;
export type Extras97=Record<typeof switches97[number],boolean> & {
  lessonLead:number; appointmentLead:number; taskLead:number; tomorrowTime:string; taskTime:string;
};
export type Start97={kind:"personal"|"kids"|"appointment";at:number};
export type Kind97=Start97["kind"]|"tomorrow"|"taskTimed"|"tasks";
export const defaults97:Extras97={
  personal:false,kids:false,appointment:false,tomorrow:false,taskTimed:false,taskToday:false,taskLate:false,
  lessonLead:15,appointmentLead:30,taskLead:10,tomorrowTime:"19:00",taskTime:"07:00"
};
export function extras97(input:unknown):Extras97|null {
  if (!input || typeof input!=="object" || Array.isArray(input)) return null;
  const p=input as Extras97;
  const {lessonLead,appointmentLead,taskLead,tomorrowTime,taskTime}=p;
  const leads=[5,10,15,30,45,60];
  if (switches97.some(k=>typeof p[k]!=="boolean") ||
      !leads.includes(lessonLead) || !leads.includes(appointmentLead) ||
      !(taskLead===0 || leads.includes(taskLead)) ||
      ![tomorrowTime,taskTime].every(t=>typeof t==="string" && /^(0[5-9]|1\d|20):[0-5]\d$/.test(t))) return null;
  const normalized={...defaults97,lessonLead,appointmentLead,taskLead,tomorrowTime,taskTime};
  for (const k of switches97) normalized[k]=p[k];
  return normalized;
}
export const needsGoogle97=(p:Preferences94)=>p.first || p.pending ||
  !!(p.extras?.personal || p.extras?.kids || p.extras?.appointment || p.extras?.tomorrow);
export const needsTasks97=(p:Preferences94)=>!!(p.extras?.taskToday || p.extras?.taskLate || p.extras?.taskTimed);
export const standalone97=(p:Preferences94)=>!!selected95(p.students).length || !!selected96(p.finance).length ||
  needsTasks97(p) || securityKinds98.some(k=>p.security?.[k]);
export function withoutGoogle97(p:Preferences94):Preferences94 {
  return {...p, first:false, pending:false, ...(p.extras ? {
    extras:{...p.extras,personal:false,kids:false,appointment:false,tomorrow:false}
  } : {})};
}

// One daily reservation for each digest. Wake at the chosen local minute even
// between agenda refreshes. Do not contact a provider just to wait for a digest.
export function windows97(p:Preferences94,day:string,now:number,done:string[]) {
  const x=p.extras;
  if (!x || !allowed95(p,now) || day!==clock94(now).day) return {};
  return {
    tomorrow:x.tomorrow && !done.includes("tomorrow") ? localWindow96(x.tomorrowTime,now) : null,
    tasks:(x.taskToday || x.taskLate) && !done.includes("tasks") ? localWindow96(x.taskTime,now) : null
  };
}

// Group by category and actual start minute, never by the interval occupied by
// an event or by a person's name. A move to another minute is a new start.
export function starts97(p:Preferences94, day:string, now:number, done:string[],
    items:(Start97 | {kind:"taskTimed";at:number})[],first:number|null=null) {
  const sends:{key:string;kind:Kind97;until:number}[]=[];
  let next=Infinity;
  const x=p.extras;
  if (!x || !allowed95(p,now) || day!==clock94(now).day) return {next,sends};
  const seen=new Set(done);
  for (const {kind,at} of items) {
    if (!x[kind] || !Number.isFinite(at) || clock94(at).day!==day) continue;
    const minute=Math.floor(at/minute94);
    const key=kind+":"+minute;
    if (seen.has(key)) continue;
    seen.add(key);
    if (kind==="personal" && p.first && first!==null && minute===Math.floor(first/minute94)) {
      const early=first-p.before*minute94;
      // A first reminder suppressed by quiet hours must not suppress a valid later one.
      if (clock94(early).day===day && allowed94(p,early)) continue;
    }
    const lead=kind==="taskTimed"?x.taskLead:kind==="appointment"?x.appointmentLead:x.lessonLead;
    const due=(minute-lead)*minute94;
    if (clock94(due).day!==day || !allowed95(p,due)) continue;
    if (now<due) {next=Math.min(next,due);continue;}
    const quiet=clock94(due).hour===20 ? (Math.floor(due/3600000)+1)*3600000 : Infinity;
    const until=Math.min(due+5*minute94,lead ? at : Infinity,quiet);
    if (now<until) sends.push({key,kind,until});
  }
  return {next,sends};
}

// P98. Only account events may opt into night delivery. Dates and pauses
// remain per subscription, and an older subscription never opts in implicitly.
export const securityKinds98=["access","attempts","key","password","protection","recovery"] as const;
export type SecurityPrefs98=Record<typeof securityKinds98[number] | "overnight",boolean>;
export const defaults98:SecurityPrefs98={
  access:false,attempts:false,key:false,password:false,protection:false,recovery:false,overnight:false
};
function securityPrefs98(value:unknown):SecurityPrefs98|null {
  if (!value || typeof value!=="object" || Array.isArray(value)) return null;
  const src=value as SecurityPrefs98;
  const result={...defaults98};
  for (const k of [...securityKinds98,"overnight"] as const) {
    if (!Object.hasOwn(src,k) || typeof src[k]!=="boolean") return null;
    result[k]=src[k];
  }
  if (!securityKinds98.some(k=>result[k])) result.overnight=false;
  return result;
}
const switch98={
  securityAccess:"access",securityAttempts:"attempts",securityPassword:"password",
  securityKeyAdded:"key",securityKeyRemoved:"key",securityEnabled:"protection",
  securityDisabled:"protection",securityCodes:"protection",securityRecovery:"recovery"
} as const;
export type SecurityEvent98=keyof typeof switch98;
export function allowed98(p:Preferences94,event:SecurityEvent98,at:number) {
  if (!Object.hasOwn(switch98,event) || !p.security?.[switch98[event]]) return false;
  const {day,weekday,hour}=clock94(at);
  return day>p.pauseUntil && p.days.includes(weekday) && (p.security.overnight || hour>=5 && hour<21);
}
