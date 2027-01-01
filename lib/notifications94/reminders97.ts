import { validWidgetDate } from "@/lib/widget/links";
import { clock94 } from "./policy";

type Item97 = Record<string, unknown>;
type Reminders97 = { starts: number[]; today: boolean; late: boolean };
const record = (value: unknown): value is Item97 =>
  !!value && typeof value === "object" && !Array.isArray(value);
const id97 = (value: unknown) => typeof value === "string" ? value.trim() : "";
function unavailable(): never { throw Error("Não foi possível conferir os lembretes."); }

// Home's GET /api/notes can synchronize events with Google. Background checks
// must only read the Todoist Inbox and never request that synchronization.
async function scan97(token: string, signal: AbortSignal, inbox: string, visit: (row: Item97) => void) {
  const url = new URL("https://api.todoist.com/api/v1/" + (inbox ? "tasks" : "projects"));
  if (inbox) url.searchParams.set("project_id", inbox);
  url.searchParams.set("limit", "200");
  const seen = new Set<string>();
  for (let page = 0; page < 50; page++) {
    const response = await fetch(url.toString(), {
      method: "GET", cache: "no-store", redirect: "error", signal,
      headers: { Authorization: "Bearer " + token }
    });
    if (!response.ok) unavailable();
    const payload: unknown = await response.json();
    const rows = Array.isArray(payload) ? payload : record(payload) ? payload.results : null;
    const cursor = record(payload) ? payload.next_cursor : null;
    if (!Array.isArray(rows) || (cursor != null && typeof cursor !== "string")) unavailable();
    for (const row of rows) {
      if (!record(row)) unavailable();
      visit(row);
    }
    if (!cursor) return;
    if (seen.has(cursor)) unavailable();
    seen.add(cursor);
    url.searchParams.set("cursor", cursor);
  }
  unavailable();
}

// The Home uses local minutes. A floating date-time is already in Brasília.
// An explicit UTC instant or offset can fall on a different local day.
function due97(raw: string) {
  const parts = /^(\d{4}-\d{2}-\d{2})(?:T((?:[01]\d|2[0-3]):[0-5]\d)(?::[0-5]\d(?:\.\d+)?)?(Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)?)?$/.exec(raw);
  if (!parts || !validWidgetDate(parts[1])) return null;
  const [, date, time, offset] = parts;
  if (!time) return { date, start: null };
  const start = Date.parse(date + "T" + time + ":00" + (offset || "-03:00"));
  if (!Number.isFinite(start)) return null;
  return { date: offset ? clock94(start).day : date, start };
}

export async function reminders97(day: string): Promise<Reminders97> {
  try {
    const token = process.env.TODOIST_API_TOKEN?.trim();
    if (!token || !validWidgetDate(day)) unavailable();
    const signal = AbortSignal.timeout(30000);
    let inbox = "";
    await scan97(token, signal, "", project => {
      if (project.inbox_project !== true || project.is_archived || project.is_deleted) return;
      const id = id97(project.id);
      if (!id || (inbox && inbox !== id)) unavailable();
      inbox = id;
    });
    if (!inbox) unavailable();

    // Keep only the minimum needed to reject conflicting pages during edits.
    // A task repeated by pagination must not produce two different alerts.
    const schedule = new Map<string, string>();
    await scan97(token, signal, inbox, task => {
      const id = id97(task.id);
      if (!id || (task.project_id != null && task.project_id !== inbox)) return;
      const closed = task.checked || task.completed_at || task.is_completed || task.is_deleted || task.is_archived;
      const raw = !closed && record(task.due) && typeof task.due.date === "string" ? task.due.date : "";
      if (schedule.has(id) && schedule.get(id) !== raw) unavailable();
      schedule.set(id, raw);
    });
    const starts = new Set<number>();
    let today = false, late = false;
    for (const raw of schedule.values()) {
      const item = due97(raw);
      if (!item || item.date > day) continue;
      if (item.date < day) { late = true; continue; }
      today = true;
      if (item.start !== null) starts.add(item.start);
    }
    return { starts: [...starts].sort((a,b) => a - b), today, late };
  } catch {
    // Neither provider responses, task contents, nor credentials enter errors.
    return unavailable();
  }
}
