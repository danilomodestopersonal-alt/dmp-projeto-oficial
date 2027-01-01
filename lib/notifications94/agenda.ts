import { pool } from "@/lib/db";
import { decryptGoogle } from "@/lib/widget/devices";
import { dailyGoogle } from "@/lib/widget/google-source";
import { calendarEventDate, getCalendarEventStudents, matchCalendarEvents } from "@/lib/widget/home-source";
import { validWidgetDate } from "@/lib/widget/links";
import { reviewDay } from "@/lib/widget/review59";
import type { CalendarEvent, Student } from "@/types/models";

export type Agenda94 = {
  first: number | null;
  last: number | null;
  pending: number;
};

const instant = (v: string) => /^\d{4}-\d{2}-\d{2}T.+(?:Z|[+-]\d{2}:\d{2})$/.test(v) && Number.isFinite(Date.parse(v));
function unconfirmed(): never { throw Error("Agenda sem confirmação."); }

// Personal only. The clock follows live occurrences (including moved instances),
// never a nominal weekly slot, a cancelled class or a historical attendance copy.
export function projectAgenda94(day: string, students: Student[], google: CalendarEvent[]): Agenda94 {
  if (!validWidgetDate(day) || !Array.isArray(students) || !Array.isArray(google)) unconfirmed();
  const ids = new Set<string>();
  for (const s of students) {
    if (!s.id?.trim() || ids.has(s.id) || !s.name?.trim() ||
        !["ACTIVE", "ARCHIVED"].includes(s.status) || !Array.isArray(s.sessions)) unconfirmed();
    ids.add(s.id);
  }
  const seen = new Set<string>();
  const live = google.filter(e => {
    if (e.cancelled || e.allDay) return false;
    if (!e.id?.trim() || seen.has(e.id) || !instant(e.start) || !instant(e.end) ||
        Date.parse(e.end) <= Date.parse(e.start)) unconfirmed();
    seen.add(e.id);
    return calendarEventDate(e) === day;
  });

  // Use the same official daily list as /app/widget?widget=remaining. One
  // person registers once per day. Do not invent a missing record on ambiguity.
  const pending = reviewDay(students, live, day).ends.size;
  let first = Infinity, last = -Infinity;
  for (const event of matchCalendarEvents(live, students)) {
    const start = Date.parse(event.start), end = Date.parse(event.end);
    for (const s of getCalendarEventStudents(event, students)) {
      if (s.status !== "ACTIVE" || s.sessions.some(r => r.date === day && r.source === "ABSENCE" &&
          (!r.calendarEvent?.id || r.calendarEvent.id === event.id))) continue;
      first = Math.min(first, start);
      last = Math.max(last, end);
    }
  }
  return { first: Number.isFinite(first) ? first : null, last: Number.isFinite(last) ? last : null, pending };
}

// Old event IDs disambiguate legacy series. Only request the fields used by the
// attendance and roster projections. Do not bring payment, health or photo data
// into the background job. Query after Google so a newly saved record wins.
export const rosterSQL = (tomorrow=false) => `SELECT (
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id', s->'id', 'name', s->'name', 'status', s->'status',
    'sessions', CASE WHEN jsonb_typeof(s->'sessions') = 'array' THEN (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'date', r->'date', 'source', r->'source', 'absenceMode', r->'absenceMode',
        'calendarEvent', CASE WHEN r->'calendarEvent'->>'id' IS NOT NULL
          THEN jsonb_build_object('id', r->'calendarEvent'->'id') END
      )), '[]'::jsonb)
      FROM jsonb_array_elements(s->'sessions') r
      WHERE r->>'date' = $1 ${tomorrow ? "OR r->>'date' = $2 " : ""}OR r->'calendarEvent'->>'id' IS NOT NULL
    ) END
  )), '[]'::jsonb) FROM jsonb_array_elements(d.payload) s
) AS payload FROM dmp_data d WHERE d.id = 'students'`;

export async function agenda94(day: string, googleCipher: string): Promise<Agenda94> {
  if (!validWidgetDate(day) || !googleCipher) unconfirmed();
  // A fresh, paginated Google read with roster inheritance and retired-series
  // handling. Errors must be propagated, never translated to "no lessons".
  const events = await dailyGoogle(decryptGoogle(googleCipher), day);
  const { rows } = await pool.query<{ payload: Student[] }>(rosterSQL(), [day]);
  return projectAgenda94(day, rows[0]?.payload, events);
}
