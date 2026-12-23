import type { Student, StudentStatus } from "@/types/models";

export const ageBands = {
  under31: "Até 30 anos", thirties: "31–40", forties: "41–50",
  fifties: "51–60", over60: "61+", unknown: "Sem idade",
} as const;

export const quickFilters = {
  noWorkout: "Sem treino", renew: "Treino a renovar",
  noAssessment: "Sem avaliação", expired: "Avaliação vencida",
} as const;

export type AgeBand = keyof typeof ageBands;
export type DirectoryFilter = AgeBand | keyof typeof quickFilters | "MALE" | "FEMALE" | null;
export function isDirectoryFilter(value: unknown): value is DirectoryFilter {
  return value === null || value === "MALE" || value === "FEMALE" ||
    (typeof value === "string" && (Object.hasOwn(ageBands, value) || Object.hasOwn(quickFilters, value)));
}

export function ageBand(birth: string, day: string): AgeBand {
  if (!birth || birth > day || !/^\d{4}-\d{2}-\d{2}$/.test(birth)) return "unknown";
  const date = new Date(birth + "T00:00:00Z");
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== birth) return "unknown";
  const years = Number(day.slice(0, 4)) - Number(birth.slice(0, 4)) - Number(day.slice(5) < birth.slice(5));
  return years <= 30 ? "under31" : years <= 40 ? "thirties" : years <= 50 ? "forties" : years <= 60 ? "fifties" : "over60";
}

type Entry = {
  student: Student;
  band: AgeBand;
  entries: readonly unknown[];
  needsRenewal: boolean;
  latestAssessment: Student["assessments"][number] | undefined;
  assessmentExpired: boolean;
};

export function directoryCounts(rows: readonly Pick<Entry, "student" | "band">[]) {
  const ages: Record<AgeBand, number> = {under31: 0, thirties: 0, forties: 0, fifties: 0, over60: 0, unknown: 0};
  const counts = {ACTIVE: 0, ARCHIVED: 0, MALE: 0, FEMALE: 0, ages};
  for (const {student, band} of rows) {
    counts[student.status]++;
    if (student.status !== "ACTIVE") continue;
    ages[band]++;
    if (student.gender === "MALE" || student.gender === "FEMALE") counts[student.gender]++;
  }
  return counts;
}

function matches(row: Entry, filter: DirectoryFilter) {
  switch (filter) {
    case null: return true;
    case "MALE":
    case "FEMALE": return row.student.gender === filter;
    case "noWorkout": return !row.entries.length;
    case "renew": return row.needsRenewal;
    case "noAssessment": return !row.latestAssessment;
    case "expired": return row.assessmentExpired;
    default: return row.band === filter;
  }
}

function normalize(value: string) {
  return value.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export function filterDirectory<T extends Entry>(rows: readonly T[], status: StudentStatus, search: string, filter: DirectoryFilter) {
  const query = normalize(search);
  const digits = /^[0-9\s()+.-]+$/.test(query) ? query.replace(/\D/g, "") : "";
  return rows.filter(row => {
    const s = row.student;
    if (s.status !== status || (status === "ACTIVE" && !matches(row, filter))) return false;
    return !query || normalize([s.name, s.phone, s.goal, s.notes, s.restrictions].join(" ")).includes(query) ||
      (!!digits && (s.phone || "").replace(/\D/g, "").includes(digits));
  }).sort((a, b) => a.student.name.localeCompare(b.student.name, "pt-BR"));
}

export function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return (parts[0].slice(0, 1) + (parts.length > 1 ? parts[parts.length - 1].slice(0, 1) : "")).toUpperCase();
}
