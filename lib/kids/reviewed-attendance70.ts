import { createHash } from "node:crypto"
import type { KidsLesson } from "@/types/kids"

// One-time exception to pre-end observation for six individually reviewed occurrences.
// No student names or identifiers are shipped. A changed schedule, roster, mark or
// lesson revision invalidates approval. The normal duplicate and audit guards still run.
const reviewed = new Set([
  "1a269d660b9d57701ff13906c698c5ae350229c2070661cb0b9d62a52c5a9f91",
  "9f56ab3149d24bfd29cd76b1b9f19990f22ef01f331a1545d4358d5bb8e489a1",
  "f45afea9086fc73d7857b1009946da20b0b433998e700bf74f4da2f811ba4145",
  "db617a8ba3894ed0c5f305424a8d90366cde9bfd8c82243b2f6f3310c7f4c2ba",
  "459fecc8e907ee45c7f9fdd40ece760523deadce452161fe14ba4912aba467f3",
  "9d7a524e131f02c60a623d877d655440e4eb1592e912f6923967f848ac47c207",
])
const digest = (value:string) => createHash("sha256").update(value).digest("hex")
export function reviewedAttendance70(l:KidsLesson, start:string, end:string, category:string, regular:string[]) {
  if (l.date < "2026-10-28" || l.date > "2026-12-19" || !l.replacementStudentIds?.length) return false
  const stamp = [
    digest(l.id), digest(l.classId), l.date, l.kind || "REGULAR", start, end, category, l.updatedAt,
    regular.map(digest).sort(), l.replacementStudentIds.map(digest).sort(),
    Object.entries(l.attendance || {}).map(([id, mark]) => [digest(id), mark]).sort(),
  ]
  return reviewed.has(digest(JSON.stringify(stamp)))
}
