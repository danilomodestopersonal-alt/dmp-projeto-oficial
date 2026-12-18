// Canonical JSON: order of object keys in PostgreSQL JSONB differs from JS.
// The revision represents the exact logical roster, not a client timestamp.
export function canonicalRoster(value: unknown): string {
  const normalize = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(normalize);
    if (v !== null && typeof v === "object") {
      return Object.fromEntries(Object.keys(v).sort().map(k => [k, normalize((v as Record<string,unknown>)[k])]));
    }
    return v;
  };
  return JSON.stringify(normalize(JSON.parse(JSON.stringify(value))));
}
export async function rosterRevision(value: unknown): Promise<string> {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(canonicalRoster(value)));
  return Array.from(new Uint8Array(bytes), x => x.toString(16).padStart(2,"0")).join("");
}
export async function rosterWriteHeaders(base: unknown, extra: Record<string,string> = {}): Promise<Record<string,string>> {
  return {"Content-Type":"application/json", ...extra, "X-DMP-Roster-Revision": await rosterRevision(base)};
}
