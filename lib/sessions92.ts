import { createHash, createHmac } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import type { PoolClient } from "pg";
import { browserMutationAllowed } from "@/lib/auth";
import { pool } from "@/lib/db";

export function reply92(body: object, status = 200) {
  return NextResponse.json(body, { status, headers: {
    "Cache-Control": "private, no-store",
    "Cross-Origin-Resource-Policy": "same-origin",
    ...(status === 429 ? { "Retry-After": "60" } : {})
  } });
}
export const expired92 = () => reply92({ message: "Sessão inválida. Entre novamente no DMP." }, 401);
export function localPost92(req: NextRequest) {
  const site = req.headers.get("sec-fetch-site");
  // Fetch Metadata is supplied by the browser even behind the reverse proxy.
  // For older clients require an exact origin, never accept a missing pair.
  if (site ? site !== "same-origin" : !req.headers.get("origin")) return false;
  return browserMutationAllowed(req) &&
    req.headers.get("content-type")?.split(";")[0].trim().toLowerCase() === "application/json";
}

let preparing: Promise<void> | undefined;
// Only used after auth has ensured the session table. Keep this out of login,
// logout and password changes. Pre-upgrade sessions need no data migration.
export async function prepareDetails92() {
  if (!preparing) preparing = pool.query(`CREATE TABLE IF NOT EXISTS dmp_session_info92 (
    token_hash TEXT PRIMARY KEY REFERENCES dmp_sessions(token_hash) ON DELETE CASCADE,
    label TEXT NOT NULL,
    last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`).then(() => {}).catch(e => { preparing = undefined; throw e; });
  await preparing;
}

export function sessionHash92(token: string) {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

// Labels are hints only. Never collect raw user agents, IP addresses or location.
export function sessionLabel92(raw: string | null) {
  const ua = (raw || "").slice(0, 512);
  const os = /Android/i.test(ua) ? "Android" : /iPad|iPhone|iPod/i.test(ua) ? "iOS"
    : /Windows/i.test(ua) ? "Windows" : /CrOS/i.test(ua) ? "ChromeOS"
    : /Macintosh/i.test(ua) ? "macOS" : /Linux/i.test(ua) ? "Linux" : "";
  const app = /SamsungBrowser\//i.test(ua) ? "Samsung Internet" : /Edg(?:A|iOS|e)?\//i.test(ua) ? "Edge"
    : /OPR\//i.test(ua) ? "Opera" : /Firefox\/|FxiOS\//i.test(ua) ? "Firefox"
    : /Chrome\/|CriOS\//i.test(ua) ? "Chrome" : /Safari\//i.test(ua) ? "Safari" : "Navegador";
  return os ? app + " · " + os : app;
}

type Row = { token_hash: string; created_at: Date; expires_at: Date; label: string | null; last_seen_at: Date | null };
export async function snapshot92(token: string, tx?: PoolClient) {
  const rows = (await (tx || pool).query<Row>(`SELECT s.token_hash, s.created_at, s.expires_at,
    i.label, i.last_seen_at FROM dmp_sessions s
    LEFT JOIN dmp_session_info92 i ON i.token_hash = s.token_hash
    WHERE s.expires_at > NOW() ORDER BY s.created_at DESC, s.token_hash` +
    (tx ? " FOR UPDATE OF s" : ""))).rows;
  const self = sessionHash92(token);
  if (!rows.some(row => row.token_hash === self)) return null;
  // Per-viewer handles. Neither cookie nor database key leaves the server.
  const sign = (context: string, value: string) =>
    createHmac("sha256", token).update("DMP/92/" + context + "/" + value).digest("hex");
  const targets = new Map<string, string>();
  const sessions = rows.map(row => {
    const id = "s-" + sign("session", row.token_hash);
    const current = row.token_hash === self;
    if (!current) targets.set(id, row.token_hash);
    return { id, current, label: row.label || "Navegador não identificado",
      createdAt: row.created_at.toISOString(), expiresAt: row.expires_at.toISOString(),
      lastSeenAt: row.last_seen_at?.toISOString() || null };
  }).sort((a, b) => Number(b.current) - Number(a.current));
  // A new login invalidates an earlier selection, including "all others".
  const challenge = sign("selection", [...targets.keys()].sort().join(","));
  return { view: { sessions, challenge }, self, targets };
}
