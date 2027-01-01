"use client";

import { useEffect, useRef, useState } from "react";
import { permission94, request94, subscribe94, currentSubscription94, type Prefs94, type State94 } from "./notificationClient94";
import sections from "./SettingsSections.module.css";
import styles from "./Notifications94.module.css";

const zone = "America/Sao_Paulo";
const days = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
const order = [1, 2, 3, 4, 5, 6, 0];
const today = () => new Date().toLocaleDateString("sv-SE", { timeZone: zone });
const editable = (p: Prefs94) => p.pauseUntil && p.pauseUntil < today() ? { ...p, pauseUntil: "" } : p;
const expiry = (value: string) => new Date(value).toLocaleString("pt-BR", { timeZone: zone,
  day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const describe = (e: unknown) => e instanceof Error ? e.message : "Não foi possível confirmar. Reabra Notificações.";
type Action = "save" | "test" | "disable";
type Message = { error: boolean; text: string };

export function Notifications94() {
  const [open, setOpen] = useState(false);
  return <details className={sections.group} data-notifications94="" onToggle={e => setOpen(e.currentTarget.open)}>
    <summary>Notificações</summary>
    {open && <Manager />}
  </details>;
}

function Manager() {
  const [saved, setSaved] = useState<State94 | null>(null);
  const [draft, setDraft] = useState<Prefs94 | null>(null);
  const [notice, setNotice] = useState<Message | null>(null);
  const [hasLocal, setHasLocal] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState<Action | null>(null);
  const lock = useRef(false);
  const permission = permission94();

  useEffect(() => {
    let alive = true;
    currentSubscription94().then(sub => { if (alive && sub) setHasLocal(true); }).catch(() => {});
    request94().then(state => {
      if (alive) { setSaved(state); setDraft(editable(state.prefs)); }
    }).catch(e => { if (alive) setNotice({ error: true, text: describe(e) }); });
    return () => { alive = false; };
  }, [attempt]);

  if (!saved || !draft) return <div className={styles.wrapper}>
    {notice ? <><p className={styles.issue} role="alert">{notice.text}</p>
      <button type="button" onClick={() => { setNotice(null); setAttempt(value => value + 1); }}>Tentar novamente</button>
    </> : <p role="status">Consultando avisos…</p>}
  </div>;

  const blocked = permission === "denied" || permission === "unsupported";
  const enabled = draft.first || draft.pending;
  const staleDate = !!draft.pauseUntil && draft.pauseUntil < today();
  const canSave = !busy && enabled && !!draft.days.length && !staleDate && !blocked && saved.connected;
  const pause = saved.prefs.pauseUntil >= today();
  const status = !saved.active ? "Desligadas" : blocked ? "Bloqueadas" :
    !saved.connected ? "Conecte a agenda" :
    pause ? "Pausadas até " + saved.prefs.pauseUntil.split("-").reverse().slice(0, 2).join("/") : "Ligadas";

  function update(changes: Partial<Prefs94>) {
    if (lock.current) return;
    setNotice(null);
    setDraft(current => current && { ...current, ...changes });
  }

  async function perform(action: Action) {
    if (lock.current || !draft || !saved || (action === "save" && !canSave)) return;
    lock.current = true;
    setNotice(null);
    setBusy(action);
    try {
      let result: State94;
      if (action === "disable") {
        result = await request94({ action });
        // The server has stopped sending even if the browser is unavailable.
        try {
          const local = await currentSubscription94();
          if (local) await local.unsubscribe();
          setHasLocal(false);
        } catch {
          setSaved(result);
          setDraft(editable(result.prefs));
          setHasLocal(true);
          setNotice({ error: true, text: "O DMP parou os avisos. Para remover a inscrição deste navegador, tente novamente." });
          return;
        }
      } else {
        const subscription = await subscribe94(saved.publicKey);
        setHasLocal(true);
        result = await request94({ action, subscription, ...(action === "save" ? { prefs: draft } : {}) });
      }
      setSaved(result);
      if (action !== "test") setDraft(editable(result.prefs));
      setNotice({ error: false, text: action === "test"
        ? "Teste enviado ao serviço de notificações. Confira se o aviso chegou. Suas preferências continuam iguais."
        : action === "disable" ? "Avisos desligados neste aparelho." : "Preferências salvas neste aparelho." });
    } catch (e) { setNotice({ error: true, text: describe(e) }); }
    finally { lock.current = false; setBusy(null); }
  }

  function reminder(first: boolean) {
    if (!draft) return null;
    const title = first ? "Início do dia" : "Pendências de presença";
    const selected = first ? draft.first : draft.pending;
    const when = first ? "antes da primeira aula" : "após a última aula";
    return <article className={styles.reminder}>
      <button type="button" aria-label={title} role="switch" aria-checked={selected}
        disabled={!!busy} className={styles.switch} data-toggle94={first ? "first" : "pending"}
        onClick={() => update(first ? { first: !selected } : { pending: !selected })}>
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          {first ? <path d="M2 17h20M5 21h14M6 17a6 6 0 0 1 12 0M12 3v4M3 7l3 3m15-3-3 3" /> :
            <path d="M8 5H5v16h14V5h-3M9 3h6v4H9zM9 14l2 2 4-5" />}
        </svg>
        <strong>{title}</strong><span aria-hidden="true" />
      </button>
      <label className={styles.timing}>
        <select aria-label={title + " · minutos " + when} disabled={!!busy} value={first ? draft.before : draft.after}
          onChange={e => update(first ? { before: Number(e.target.value) } : { after: Number(e.target.value) })}>
          {[15, 30, 45, 60].map(n => <option value={n} key={n}>{n} min</option>)}
        </select>
        {when}
      </label>
      <p>{first ? "Somente nos dias com aula de Personal." : "Só se ainda faltar registrar alguma presença."}</p>
    </article>;
  }

  return <div className={styles.wrapper}>
    <header className={styles.head}>
      <div><h2>Neste aparelho</h2>
        <span className={saved.active && saved.connected && !pause && !blocked ? styles.on : styles.off}>{status}</span>
      </div>
      <p>Os avisos são só para você. Nenhum nome, valor ou dado de saúde aparece na notificação.</p>
    </header>
    {blocked && <p role="alert" className={styles.warning}>{permission === "denied"
      ? "O navegador bloqueou os avisos. Permita as notificações nas configurações deste site e reabra esta seção."
      : "Este navegador não oferece notificações. Abra o DMP no Chrome atualizado, fora da janela anônima."}</p>}
    {!saved.connected && <p className={styles.warning}>Conecte o Google Agenda na tela Agenda para ativar os avisos.{!blocked && " Você já pode fazer um teste."}</p>}
    {saved.warning && <p className={styles.warning}>{saved.warning}</p>}
    <div className={styles.columns}>
      <div className={styles.options}>{reminder(true)}{reminder(false)}</div>
      <div className={styles.schedule}>
        <strong>Dias de envio</strong>
        <div className={styles.days} role="group" aria-label="Dias de envio">
          {order.map(day => {
            const chosen = draft.days.includes(day);
            return <button type="button" key={day} aria-pressed={chosen} aria-label={days[day]} disabled={!!busy}
              onClick={() => update({ days: chosen ? draft.days.filter(value => value !== day) : [...draft.days, day].sort() })}>
              {days[day].slice(0, 1)}<span>{days[day].slice(1, 3)}</span>
            </button>;
          })}
        </div>
        {!draft.days.length && <p className={styles.issue} role="alert">Escolha pelo menos um dia para os avisos.</p>}
        <p>Silêncio das 21h às 5h, no horário de Brasília.</p>
        <div className={styles.pause}>
          <label>Pausar até <input type="date" aria-label="Pausar até" value={draft.pauseUntil} min={today()} disabled={!!busy}
            onChange={e => update({ pauseUntil: e.target.value })} /></label>
          {draft.pauseUntil && <button type="button" disabled={!!busy} onClick={() => update({ pauseUntil: "" })}>Limpar</button>}
        </div>
        {staleDate ? <p className={styles.issue} role="alert">Escolha hoje ou uma data futura.</p> :
          draft.pauseUntil && <p>Os avisos voltam no dia seguinte à data escolhida.</p>}
      </div>
    </div>
    <p className={styles.access}>Ao ativar, o DMP guarda uma autorização criptografada para consultar o Google Agenda.
      {" "}Os avisos param ao sair ou quando a sessão termina{saved.active ? " em " + expiry(saved.expiresAt) : ""}.</p>
    {notice && <p role={notice.error ? "alert" : "status"} className={notice.error ? styles.issue : styles.success}>{notice.text}</p>}
    <div className={styles.actions}>
      {(saved.active || hasLocal) && <button type="button" className={styles.stop} disabled={!!busy} data-action94="disable"
        onClick={() => void perform("disable")}>{busy === "disable" ? "Desligando…" : saved.active ? "Desligar avisos neste aparelho" : "Remover inscrição deste navegador"}</button>}
      <button type="button" disabled={!!busy || blocked} data-action94="test"
        onClick={() => void perform("test")}>{busy === "test" ? "Enviando…" : "Enviar aviso de teste"}</button>
      {(enabled || !saved.active) && <button type="button" disabled={!canSave} className={styles.main} data-action94="save"
        onClick={() => void perform("save")}>{busy === "save" ? "Salvando…" : saved.active ? "Salvar alterações" : "Ativar avisos"}</button>}
    </div>
  </div>;
}
