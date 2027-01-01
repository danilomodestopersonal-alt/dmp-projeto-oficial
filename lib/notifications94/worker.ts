import { GoogleRefreshError } from "@/lib/google-calendar";
import { pool } from "@/lib/db";
import { decryptGoogle } from "@/lib/widget/devices";
import { agenda94 } from "./agenda";
import { agenda97 } from "./agenda97";
import { reminders97 } from "./reminders97";
import {
  allowed95, clock94, minute94, plan94, preferences94, selected95, studentWindow95,
  financeWindow96, scheduled96, type FinanceKind96, type Kind94, type StudentKind95,
  starts97, windows97, standalone97, withoutGoogle97, needsGoogle97, type Kind97
} from "./policy";
import { studentDataSQL95, students95 } from "./students95";
import { finance96, sql96 } from "./finance96";
import type { FinanceData } from "@/types/financeiro";
import type { Student } from "@/types/models";
import { destination94, subscription94, transmit94 } from "./push";
import { ready94, signing94 } from "./store";

type Work94 = {revision:string; google_cipher:string; subscription_cipher:string; destination:string;
  prefs:unknown; done:string[]; warning:string};
const failure = "Agenda sem confirmação. O DMP vai conferir de novo. Se o aviso persistir, reconecte o Google Agenda e reative os avisos.";
const uncertain = "O serviço não confirmou o último envio. Use o aviso de teste para conferir este aparelho.";

// A short lease coordinates overlapping servers during deploys. Re-check the
// session and the exact saved preference revision after reading the agenda.
// Reserving BEFORE delivery favors skipping over duplicating an uncertain send.
async function reserve94(revision:string, day:string, kind:string) {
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
  const now = Date.now();
  const quarter = 15 * minute94;
  let next = (Math.floor(now/quarter)+1)*quarter;
  if (!p || !allowed95(p,now) || clock94(now).day !== day) {
    // Anchor to the clock. A check at 20:59 must not postpone tomorrow's 05:00.
    await update(next,row.warning);
    return;
  }
  let warning = row.warning === uncertain ? uncertain : "";
  const studentFailure = "Não foi possível conferir os avisos dos alunos. Consulte a lista de hoje no DMP.";
  const send = async (kind:Kind94 | StudentKind95 | "summary" | FinanceKind96 | "financeSummary" | Kind97,until:number,key:string=kind) => {
    const sub=subscription94(JSON.parse(decryptGoogle(row.subscription_cipher)));
    if (!sub || destination94(sub)!==row.destination) throw Error("Inscrição inválida.");
    const keys=await signing94();
    const current=Date.now();
    if (current>=until || !allowed95(p,current) || day!==clock94(current).day ||
        !await reserve94(row.revision,day,key)) return true;
    const result=await transmit94(sub,keys,kind,until);
    if (result==="expired") {
      await pool.query("DELETE FROM dmp_push94 WHERE revision=$1",[row.revision]);
      return false;
    }
    if (result!=="accepted") warning=uncertain;
    return true;
  };

  // One daily batch per browser, including when its delivery mode changes.
  // Reserve each message separately as well, so logout or edits interrupt a batch.
  const window95 = !row.done.includes("studentDay") && studentWindow95(p,day,now);
  if (window95 && p.students) {
    if (window95.due>now) next=Math.min(next,window95.due);
    else try {
      const {rows}=await pool.query<{payload:Student[]}>(studentDataSQL95);
      const found=new Set(students95(rows[0]?.payload,day,p.students).map(item=>item.kind));
      const kinds=selected95(p.students).filter(k=>found.has(k));
      if (kinds.length && Date.now()<window95.until && await reserve94(row.revision,day,"studentDay")) {
        const batch:Array<StudentKind95|"summary">=p.students.mode==="summary" ? ["summary"] : kinds;
        for (const kind of batch) if (!await send(kind,window95.until)) return;
      }
    } catch {
      warning=studentFailure;
      next=Math.min(next,Date.now()+minute94);
    }
  }
  // Check only saved entries, and only during the selected local window.
  // The daily lock is independent of the agenda and student notices.
  const window96=!row.done.includes("financeDay") && financeWindow96(p,day,now);
  if (window96 && p.finance) {
    if (window96.due>now) next=Math.min(next,window96.due);
    else try {
      const {rows}=await pool.query<{payload:FinanceData}>(sql96);
      if (!rows[0]?.payload) throw Error("Financeiro indisponível.");
      const report=finance96(rows[0].payload,day,p.finance.lead);
      const found=new Set(report.items.map(i=>i.kind));
      const kinds=scheduled96(p.finance,clock94(now).weekday).filter(k=>k==="weekly" || found.has(k));
      if (kinds.length && Date.now()<window96.until && await reserve94(row.revision,day,"financeDay")) {
        const batch:Array<FinanceKind96|"financeSummary">=p.finance.mode==="summary" ? ["financeSummary"] : kinds;
        for (const kind of batch) if (!await send(kind,window96.until)) return;
      }
    } catch {
      warning="Não foi possível conferir os avisos financeiros. Consulte o Financeiro no DMP.";
      next=Math.min(next,Date.now()+minute94);
    }
  }
  const x=p.extras;
  const windows=windows97(p,day,now,row.done);
  const daily=windows.tasks, preview=windows.tomorrow;
  const wantTasks=!!daily && daily.due<=now;
  const wantTomorrow=!!preview && preview.due<=now;
  if (daily && !wantTasks) next=Math.min(next,daily.due);
  if (preview && !wantTomorrow) next=Math.min(next,preview.due);

  // Re-read the live sources when a start is due. Only minute/category keys
  // survive the tick. Never queue a cached title, assignment or task.
  const agendaTimers=!!(x?.personal || x?.kids || x?.appointment);
  if (agendaTimers || x?.taskTimed) {
    const interval=5*minute94;
    next=Math.min(next,(Math.floor(now/interval)+1)*interval);
  }
  const needBase=(p.first && !row.done.includes("first")) || (p.pending && !row.done.includes("pending"));
  const wantGrid=agendaTimers || wantTomorrow;
  // Start both reads concurrently. A failure in one source leaves the other active.
  const tasks=x && (x.taskTimed || wantTasks) ? reminders97(day).catch(()=>null) : null;
  const agenda=wantGrid ? agenda97(day,row.google_cipher,wantTomorrow,
    !!x?.kids || wantTomorrow,!!x?.appointment || wantTomorrow).then(value=>({value}),error=>({error})) : null;
  if (tasks && x) {
    try {
      const list=await tasks;
      if (!list) throw Error("Lembretes indisponíveis.");
      const timed=starts97(p,day,Date.now(),row.done,list.starts.map(at=>({kind:"taskTimed",at})));
      next=Math.min(next,timed.next);
      const digest=wantTasks && daily && ((list.today && x.taskToday) || (list.late && x.taskLate));
      // A single notification opens the same task board if both timers coincide.
      if (digest && daily && !await send("tasks",daily.until)) return;
      for (const {key,kind,until} of timed.sends) {
        if (digest && daily && Date.now()<daily.until) {
          await reserve94(row.revision,day,key);
        } else if (!await send(kind,until,key)) return;
      }
    } catch {
      if (!warning) warning="Não foi possível conferir os lembretes. Confira a conexão do Todoist.";
      next=Math.min(next,Date.now()+minute94);
    }
  }

  if (needBase || agenda) {
    try {
      const result=agenda ? await agenda : null;
      if (result && "error" in result) throw result.error;
      const grid=result?.value;
      const data=grid ? grid.today : await agenda94(day,row.google_cipher);
      const plan=plan94(p,day,data,Date.now());
      next=Math.min(next,plan.next);
      for (const {kind,until} of plan.sends) {
        if (!row.done.includes(kind) && !await send(kind,until)) return;
      }
      if (grid) {
        if (grid.kidsError || grid.appointmentsError) {
          if (!warning) warning="Há horários do DMP que ainda não puderam ser conferidos. Consulte a agenda.";
          next=Math.min(next,Date.now()+minute94);
        }
        const timed=starts97(p,day,Date.now(),row.done,grid.starts,data.first);
        next=Math.min(next,timed.next);
        for (const {kind,key,until} of timed.sends) if (!await send(kind,until,key)) return;
        if (wantTomorrow && preview && grid.tomorrow && !await send("tomorrow",preview.until)) return;
      }
    } catch (e) {
      if (e instanceof GoogleRefreshError && e.reauth) {
        // Drop the revoked grant. Standalone student reminders have no Google dependency.
        if (standalone97(p)) {
          await pool.query(`UPDATE dmp_push94 SET google_cipher='', prefs=$2::jsonb,
            next_check=$3,warning=$4 WHERE revision=$1`,
            [row.revision,JSON.stringify(withoutGoogle97(p)),new Date(next),
              "Avisos da agenda desligados. Reconecte o Google Agenda e escolha os avisos de aula novamente."]);
        } else {
          await pool.query(`UPDATE dmp_push94 SET next_check='infinity',google_cipher='',
            subscription_cipher='',warning=$2 WHERE revision=$1`,
            [row.revision,"Reconecte o Google Agenda e ative os avisos de novo neste aparelho."]);
        }
        return;
      }
      next=Math.min(next,Date.now()+(row.warning===failure ? 5 : 1)*minute94);
      if (!warning) warning=failure;
    }
  }
  if (!warning && !needsGoogle97(p) && row.warning.startsWith("Avisos da agenda desligados.")) warning=row.warning;
  await update(next,warning);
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
