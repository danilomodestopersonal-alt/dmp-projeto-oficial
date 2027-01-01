// Time decisions use the DMP agenda's zone, independent of the server and phone.
export type Preferences94 = {
  first: boolean; pending: boolean; before: number; after: number;
  days: number[]; pauseUntil: string;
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
  return {first, pending, before, after, days: [...days], pauseUntil};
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
