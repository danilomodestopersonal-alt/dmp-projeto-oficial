import type { CalendarEvent, Student } from "@/types/models";
import { calendarEventDate, getCalendarEventStudents, kidsCalendarRequest, matchCalendarEvents } from "./home-source";
import { officialPeople } from "./summary";
import { agendaAttendance } from "./agenda-attendance";

// Same day, same official sets as the four counters. No new counter or stored state.
export function reviewDay(students: Student[], google: CalendarEvent[], date: string) {
  const events = matchCalendarEvents(google.filter(e => !e.cancelled && calendarEventDate(e) === date), students);
  const sessions = students.flatMap(student => (student.sessions || []).filter(s => s.date === date).map(session => ({ student, session })));
  const lists = officialPeople(events, students, sessions);
  const pending = new Set(lists.remaining.map(s => s.id));
  const ends = new Map<string, number>();
  const seen = new Set<string>(), conflicts = new Set<string>();
  for (const e of events) {
    if (seen.has(e.id)) conflicts.add(e.id);
    seen.add(e.id);
  }
  for (const e of events) {
    const end = Date.parse(e.end);
    if (!e.id || e.allDay || conflicts.has(e.id) || kidsCalendarRequest(e) || !(end > Date.parse(e.start))) continue;
    for (const s of getCalendarEventStudents(e, students)) {
      if (!pending.has(s.id) || s.status !== "ACTIVE" || agendaAttendance(s, e.id, date, false).state !== "pending") continue;
      ends.set(s.id, Math.min(ends.get(s.id) ?? Infinity, end));
    }
  }
  return { lists, ends };
}
