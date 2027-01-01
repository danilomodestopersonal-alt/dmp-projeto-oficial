import { GoogleRefreshError } from "@/lib/google-calendar";
import { pool } from "@/lib/db";
import { decryptGoogle } from "@/lib/widget/devices";
import { agenda94 } from "./agenda";
import { allowed94, clock94, minute94, plan94, preferences94, type Kind94 } from "./policy";
import { destination94, subscription94, transmit94 } from "./push";
import { ready94, signing94 } from "./store";

type Work94 = {revision:string; google_cipher:string; subscription_cipher:string; destination:string;
  prefs:unknown; done:Kind94[]; warning:string};
const failure = "Agenda sem confirmação. O DMP vai conferir de novo. Se o aviso persistir, reconecte o Google Agenda e reative os avisos.";
const uncertain = "O serviço não confirmou o último envio. Use o aviso de teste para conferir este aparelho.";

// A short lease coordinates overlapping servers during deploys. Re-check the
// session and the exact saved preference revision after reading the agenda.
// Reserving BEFORE delivery favors skipping over duplicating an uncertain send.
async function reserve94(revision:string, day:string, kind:Kind94) {
  return (await pool.query(`INSERT INTO dmp_push_log94(destination,day,kind)
    SELECT n.destination,$2::date,$3 FROM dmp_push94 n
    JOIN dmp_sessions s USING(token_hash)
    WHERE n.revision=$1 AND s.expires_at>NOW()
    ON CONFLICT DO NOTHING RETURNING kind`, [revision,day,kind])).rows.length === 1;
}

async function process94(row:Work94, day:string) {
  const update = (next:number, warning:string) => pool.query(
    "UPDATE dmp_push94 SET next_check=$2,warning=$3 WHERE revision=$1",
    [row.revision,new Date(next),warning]);
  const p = preferences94(row.prefs);
  if (!p || !allowed94(p, Date.now()) || ((!p.first || row.done.includes("first")) &&
      (!p.pending || row.done.includes("pending")))) {
    // No agenda request while paused or when every enabled alert is done.
    await pool.query("UPDATE dmp_push94 SET next_check=NOW()+INTERVAL '15 minutes' WHERE revision=$1",[row.revision]);
    return;
  }
  try {
    const data = await agenda94(day, row.google_cipher);
    const plan = plan94(p,day,data,Date.now());
    for (const {kind,until} of plan.sends) {
      if (row.done.includes(kind)) continue;
      const sub = subscription94(JSON.parse(decryptGoogle(row.subscription_cipher)));
      if (!sub || destination94(sub)!==row.destination) throw Error("Inscrição inválida.");
      const keys = await signing94();
      if (Date.now() >= until || !allowed94(p,Date.now()) || !await reserve94(row.revision,day,kind)) continue;
      const result = await transmit94(sub,keys,kind,until);
      if (result === "expired") {
        await pool.query("DELETE FROM dmp_push94 WHERE revision=$1",[row.revision]);
        return;
      }
      if (result !== "accepted") { await update(plan.next,uncertain); return; }
    }
    await update(plan.next,row.warning === uncertain ? uncertain : "");
  } catch (e) {
    // No event, student, key, token or push endpoint ever enters logs.
    if (e instanceof GoogleRefreshError && e.reauth) {
      // No repeat use of a revoked Google grant. Keep only the status until
      // reconnection, explicit disable, or session expiry.
      await pool.query(`UPDATE dmp_push94 SET next_check='infinity',google_cipher='',
        subscription_cipher='',warning=$2 WHERE revision=$1`,
        [row.revision,"Reconecte o Google Agenda e ative os avisos de novo neste aparelho."]);
      return;
    }
    await update(Date.now() + (row.warning === failure ? 5 : 1) * minute94, failure);
  }
}

let lastCleaned = -Infinity;
export async function run94() {
  const now = Date.now(), {day,hour} = clock94(now);
  await ready94();
  if (now - lastCleaned >= 5 * minute94) {
    await pool.query(`DELETE FROM dmp_push94 n USING dmp_sessions s
      WHERE n.token_hash=s.token_hash AND s.expires_at<=NOW()`);
    await pool.query("DELETE FROM dmp_push_log94 WHERE day < $1::date - 1",[day]);
    lastCleaned = now;
  }
  if (hour < 5 || hour >= 21) return;
  const active = await pool.query<Work94>(`UPDATE dmp_push94 n
    SET next_check=NOW()+INTERVAL '3 minutes' FROM dmp_sessions s
    WHERE n.token_hash=s.token_hash AND s.expires_at>NOW() AND n.next_check<=NOW()
    RETURNING n.revision,n.google_cipher,n.subscription_cipher,n.destination,n.prefs,n.warning,
      ARRAY(SELECT l.kind FROM dmp_push_log94 l WHERE l.destination=n.destination AND l.day=$1::date) AS done`, [day]);
  await Promise.all(active.rows.map(row=>process94(row,day)));
}

export function start94() {
  const host = globalThis as typeof globalThis & {dmpNotifications94?:boolean};
  if (host.dmpNotifications94 || !process.env.DATABASE_URL || !process.env.GOOGLE_CLIENT_SECRET) return;
  host.dmpNotifications94 = true;
  pool.on("error", () => console.error("DMP P94 • Conexão de notificações indisponível."));
  let running = false;
  async function tick() {
    if (running) return;
    running = true;
    try { await run94(); }
    catch { console.error("DMP P94 • Ciclo de notificações indisponível."); }
    finally { running = false; }
  }
  void tick();
  setInterval(() => void tick(),minute94).unref();
}
