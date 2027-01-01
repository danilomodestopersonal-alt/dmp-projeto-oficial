import type { Session, Student, Workout, WorkoutSlot } from "@/types/models";
import { operationalSession } from "@/lib/calendar/absence-policy";
import { validWidgetDate } from "@/lib/widget/links";
import type { StudentKind95 } from "./policy";

export type StudentAlert95 = { id: string; name: string; kind: StudentKind95; detail: string };
export type StudentOptions95 = {
  leadPlan: number;
  leadAssessment: number;
  absenceCount: number;
  assessmentDays: number;
};

// Only project fields used by these rules. Photos, measurements, contact details,
// workout content, personal notes and billing records stay in the original row.
export const studentDataSQL95 = `SELECT (
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id',s->'id','name',s->'name','status',s->'status','birthDate',s->'birthDate',
    'startDate',s->'startDate',
    'lifecycle', CASE WHEN jsonb_typeof(s->'lifecycle'->'periods')='array' THEN (
      SELECT jsonb_build_object('periods',COALESCE(jsonb_agg(jsonb_build_object(
        'resumedOn',p->'resumedOn'
      )), '[]'::jsonb)) FROM jsonb_array_elements(s->'lifecycle'->'periods') p
    ) END,
    'workouts', CASE WHEN jsonb_typeof(s->'workouts')='array' THEN (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'id',w->'id','name',w->'name','slot',w->'slot','active',w->'active',
        'validityMode',w->'validityMode','validityStartDate',w->'validityStartDate',
        'validityWeeks',w->'validityWeeks','validitySessionTarget',w->'validitySessionTarget'
      ) ORDER BY n), '[]'::jsonb) FROM jsonb_array_elements(s->'workouts') WITH ORDINALITY t(w,n)
    ) END,
    'sessions', CASE WHEN jsonb_typeof(s->'sessions')='array' THEN (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'date',r->'date','source',r->'source','absenceMode',r->'absenceMode',
        'workoutId',r->'workoutId',
        'workoutName',CASE WHEN r->>'source'='PLANNED' AND COALESCE(r->>'workoutId','')=''
          THEN r->'workoutName' END
      )), '[]'::jsonb) FROM jsonb_array_elements(s->'sessions') r
    ) END,
    'assessments', CASE WHEN jsonb_typeof(s->'assessments')='array' THEN (
      SELECT COALESCE(jsonb_agg(jsonb_build_object('date',a->'date')), '[]'::jsonb)
      FROM jsonb_array_elements(s->'assessments') a
    ) END
  )), '[]'::jsonb) FROM jsonb_array_elements(d.payload) s WHERE s->>'status'='ACTIVE'
) AS payload FROM dmp_data d WHERE d.id='students'`;

const slots: WorkoutSlot[] = ["A", "B", "C", "D"];
const oneDay = 86400000;
const stamp = (date: string) => Date.parse(date + "T12:00:00Z");
const br = (date: string) => date.split("-").reverse().join("/");

function renewal(workout: Workout, sessions: Session[], day: string, lead: number): string {
  const start = workout.validityStartDate;
  if (start && (!validWidgetDate(start) || start > day)) return "";
  if (workout.validityMode === "PERIOD") {
    const weeks = workout.validityWeeks ?? 0;
    if (!start || !Number.isSafeInteger(weeks) || weeks <= 0) return "";
    const end = stamp(start) + (7 * weeks - 1) * oneDay;
    if (!Number.isFinite(new Date(end).getTime()) || end - stamp(day) > lead * oneDay) return "";
    const due = new Date(end).toISOString().slice(0,10);
    return due < day ? "venceu em " + br(due) : due === day ? "vence hoje" : "vence em " + br(due);
  }
  if (workout.validityMode !== "SESSIONS") return "";
  const target = workout.validitySessionTarget ?? 0;
  if (!Number.isSafeInteger(target) || target <= 0) return "";
  // Match workoutValidityInfo. Legacy sessions may have just the workout name.
  const completed = sessions.filter(s => s.source === "PLANNED" && (s.workoutId ?
    s.workoutId === workout.id : !!workout.name && s.workoutName === workout.name && (!start || s.date >= start))).length;
  const left = target - completed;
  return left <= 0 ? "meta atingida" : left === 1 ? "falta 1 sessão" : left === 2 ? "faltam 2 sessões" : "";
}

function renewals(student: Student, sessions: Session[], day: string, lead: number) {
  // Same current A–D slots and ordering as getStudentWorkoutEntries.
  const used = new Set<WorkoutSlot>();
  const entries = student.workouts.filter(w => w.active !== false).map((workout, index) => {
    const inferred = (workout.name || "").match(/(?:treino\s*)?([ABCD])\b/i)?.[1].toUpperCase() as WorkoutSlot;
    let slot = workout.slot && slots.includes(workout.slot) ? workout.slot :
      inferred || slots[Math.min(index, slots.length - 1)];
    if (used.has(slot)) slot = slots.find(candidate => !used.has(candidate)) || slot;
    used.add(slot);
    return {workout, slot};
  }).sort((a,b) => slots.indexOf(a.slot) - slots.indexOf(b.slot)).slice(0,4);
  const details: string[] = [];
  for (const {workout, slot} of entries) {
    const detail = renewal(workout,sessions,day,lead);
    if (detail) details.push("Ficha " + slot + " · " + detail);
  }
  return {missing:!entries.length, detail:details.join(" · ")};
}

function absenceStreak(sessions: Session[], from: string) {
  // One decision per calendar date. A presence on that date takes precedence.
  // Scheduled cancellations, gaps with no record and future dates are not absences.
  const byDay = new Map<string, boolean>();
  for (const s of sessions) {
    if (s.date < from || !operationalSession(s)) continue;
    byDay.set(s.date, s.source === "ABSENCE" && byDay.get(s.date) !== false);
  }
  const dates = [...byDay.keys()].sort().reverse();
  let count = 0;
  for (const date of dates) {
    if (!byDay.get(date)) break;
    count++;
  }
  return {count,last:dates[0]};
}

// Private detail list for authenticated views only. Never send this to push.
export function students95(data: readonly Student[], day: string, options: StudentOptions95): StudentAlert95[] {
  if (!Array.isArray(data) || !validWidgetDate(day)) throw Error("Não foi possível conferir os alunos.");
  const alerts: StudentAlert95[] = [];
  const seen = new Set<string>();
  const roster: readonly Student[] = data;
  for (const student of roster) {
    if (student?.status !== "ACTIVE" || (validWidgetDate(student.startDate) && student.startDate > day)) continue;
    const {id, name, birthDate, assessments, workouts} = student;
    if (typeof id !== "string" || !id.trim() || typeof name !== "string" || !name.trim() || seen.has(id))
      throw Error("Cadastro de aluno não confirmado.");
    seen.add(id);
    let from = validWidgetDate(student.startDate) ? student.startDate : "";
    const periods = student.lifecycle?.periods || [];
    if (periods.some(p => !p.resumedOn || !validWidgetDate(p.resumedOn))) continue;
    for (const period of periods) {
      if (period.resumedOn && period.resumedOn > from) from = period.resumedOn;
    }
    if (from > day) continue;
    const add = (kind: StudentKind95, detail: string) => alerts.push({id,name,kind,detail});
    if (validWidgetDate(birthDate) && birthDate < day && birthDate.slice(5) === day.slice(5))
      add("birthday","Aniversário hoje");
    if (Array.isArray(student.sessions)) {
      const sessions = student.sessions.filter(s => validWidgetDate(s?.date) && s.date <= day);
      if (Array.isArray(workouts) && workouts.every(w => w?.id)) {
        const {missing,detail} = renewals(student,sessions,day,options.leadPlan);
        if (missing) add("missingPlan","Sem ficha ativa");
        else if (detail) add("renew",detail);
      }
      const {count,last} = absenceStreak(sessions,from);
      if (count > 0 && count >= options.absenceCount)
        add("absences",count + (count === 1 ? " falta registrada" : " faltas seguidas") + " · Última em " + br(last));
    }
    if (!Array.isArray(assessments)) continue;
    if (!assessments.length) { add("missingAssessment","Sem avaliação registrada"); continue; }
    // Do not invent a deadline from incomplete data or a future assessment.
    if (assessments.some(a => !validWidgetDate(a?.date) || a.date > day)) continue;
    const last = assessments.map(a => a.date).sort().at(-1)!;
    const left = options.assessmentDays - (stamp(day) - stamp(last)) / oneDay;
    if (left < 0) add("lateAssessment","Atrasada há " + (-left) + (left === -1 ? " dia" : " dias"));
    else if (left <= options.leadAssessment)
      add("dueAssessment",left === 0 ? "Vence hoje" : "Vence em " + br(new Date(stamp(day) + left * oneDay).toISOString().slice(0,10)));
  }
  return alerts.sort((a,b) => a.name.localeCompare(b.name,"pt-BR") || a.id.localeCompare(b.id));
}
