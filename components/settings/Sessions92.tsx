"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import styles from "./Sessions92.module.css";

const endpoint = "/api/settings/sessions";
type Session = {
  id: string;
  label: string;
  current: boolean;
  createdAt: string;
  expiresAt: string;
  lastSeenAt: string | null;
};
type Snapshot = { sessions: Session[]; challenge: string };
type Notice = { error: boolean; text: string };

function date(value: string) {
  return new Date(value).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

function validSnapshot(value: Snapshot) {
  if (!value || !Array.isArray(value.sessions) || typeof value.challenge !== "string" || !value.challenge) return false;
  const ids = new Set<string>();
  for (const s of value.sessions) {
    if (!s || typeof s.id !== "string" || !s.id || s.id === "others" || ids.has(s.id)
        || typeof s.current !== "boolean" || typeof s.label !== "string" || !s.label.trim()
        || !Number.isFinite(Date.parse(s.createdAt)) || !Number.isFinite(Date.parse(s.expiresAt))
        || (s.lastSeenAt !== null && !Number.isFinite(Date.parse(s.lastSeenAt)))) return false;
    ids.add(s.id);
  }
  return value.sessions.filter(s => s.current).length === 1;
}

export function Sessions92() {
  const [open, setOpen] = useState(false);
  const id = useId();
  const header = useRef<HTMLButtonElement>(null);
  useEffect(()=>{
    if(window.location.search!=="?seguranca=1")return;
    const frame=window.requestAnimationFrame(()=>{
      if(!header.current || window.location.search!=="?seguranca=1")return;
      window.history.replaceState(window.history.state,"","/app");
      setOpen(true);
      header.current.focus({preventScroll:true});
      header.current.scrollIntoView({block:"center",behavior:"instant"});
    });
    return ()=>window.cancelAnimationFrame(frame);
  },[]);
  useEffect(() => {
    // Closing the parent disclosure must also discard its hidden confirmation form.
    const group = header.current?.closest("details");
    const close = () => { if (!group?.open) setOpen(false); };
    group?.addEventListener("toggle", close);
    return () => group?.removeEventListener("toggle", close);
  }, []);
  return <article className={styles.panel} data-sessions92="">
    <h2>
      <button ref={header} type="button" aria-expanded={open} aria-controls={id}
        className={styles.toggle} onClick={() => setOpen(!open)}>
        Sessões do DMP
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none">
          <path d="m4 7 6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    </h2>
    <div id={id} hidden={!open}>{open && <SessionList />}</div>
  </article>;
}

function SessionList() {
  const [revision, setRevision] = useState(0);
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [readError, setReadError] = useState("");
  const [notice, setNotice] = useState<Notice | null>(null);
  const [target, setTarget] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const sending = useRef(false);
  const refresh = useRef<HTMLButtonElement>(null);
  const question = useId();

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 16000);
    async function read() {
      try {
        const response = await fetch(endpoint, { cache: "no-store", signal: controller.signal });
        if (response.status === 401) {
          if (active) setReadError("Entre novamente no DMP para consultar as sessões.");
          return;
        }
        if (!response.ok) throw new Error();
        const data: Snapshot = await response.json();
        if (!validSnapshot(data)) throw new Error();
        if (active) setSnapshot(data);
      } catch {
        if (active) setReadError("Não foi possível consultar as sessões. Tente novamente.");
      } finally {
        window.clearTimeout(timeout);
      }
    }
    void read();
    return () => { active = false; controller.abort(); window.clearTimeout(timeout); };
  }, [revision]);

  function reload(message: Notice | null = null) {
    setSnapshot(null);
    setReadError("");
    setNotice(message);
    setTarget(null);
    setRevision(n => n + 1);
  }

  async function revoke(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = event.currentTarget.querySelector("input");
    if (!input?.value || !snapshot || !target || sending.current) return;
    const others = snapshot.sessions.filter(s => !s.current);
    if (!others.length || (target !== "others" && !others.some(s => s.id === target))) return;
    sending.current = true;
    setSaving(true);
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 20000);
    let result: Notice = { error: true, text: "Não foi possível confirmar o encerramento. Confira a lista atualizada." };
    try {
      const pending = fetch(endpoint, {
        method: "POST", cache: "no-store", signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target, currentPassword: input.value, challenge: snapshot.challenge })
      });
      input.value = "";
      const response = await pending;
      const data = await response.json();
      if (response.ok && data.ok === true && Number.isInteger(data.removed) && data.removed >= 0) {
        result = { error: false, text: data.removed === 0 ? "Nenhuma sessão foi encerrada."
          : data.removed === 1 ? "Uma sessão encerrada." : data.removed + " sessões encerradas." };
      } else if (!response.ok && typeof data.message === "string" && data.message) {
        result = { error: true, text: data.message };
      }
    } catch {
      // A lost response is ambiguous. Never retry a write automatically.
    } finally {
      input.value = "";
      window.clearTimeout(timeout);
      sending.current = false;
      setSaving(false);
      reload(result);
      refresh.current?.focus();
    }
  }

  function action(session?: Session) {
    const key = session?.id ?? "others";
    const title = session ? session.label + " · início em " + date(session.createdAt) : "";
    if (target !== key) return <button type="button" className={styles.end} disabled={target !== null}
      aria-label={session ? "Encerrar sessão em " + title : undefined}
      onClick={() => { setNotice(null); setTarget(key); }}>
      {session ? "Encerrar" : "Encerrar todas as outras sessões"}
    </button>;
    return <form className={styles.form} onSubmit={revoke} aria-labelledby={question}>
      <strong id={question}>{session ? "Encerrar a sessão em " + title + "?" : "Encerrar todas as outras sessões?"}</strong>
      <p>Este acesso continua ativo. Para voltar a usar uma sessão encerrada, será preciso entrar de novo.</p>
      <label>Senha atual do DMP
        <input autoFocus required autoComplete="current-password" type="password" disabled={saving} aria-describedby={question} />
      </label>
      <div>
        <button type="button" disabled={saving} onClick={event => {
          const row = event.currentTarget.form?.parentElement;
          setTarget(null);
          window.requestAnimationFrame(() => row?.querySelector<HTMLButtonElement>(":scope > button")?.focus());
        }}>Cancelar</button>
        <button type="submit" disabled={saving} className={styles.confirm}>
          {saving ? "Encerrando…" : "Confirmar encerramento"}
        </button>
      </div>
    </form>;
  }

  const rows = snapshot?.sessions.slice().sort((a, b) => Number(b.current) - Number(a.current));
  const loading = !snapshot && !readError;
  return <div className={styles.body}>
    <div className={styles.tools}>
      <p>O DMP aberto pelo ícone pode usar a mesma sessão do navegador. Encerrar uma sessão não bloqueia o aparelho nem desconecta o widget ou o relógio.</p>
      <button ref={refresh} type="button" aria-disabled={loading || saving} onClick={() => {
        if (!loading && !saving) reload();
      }}>{readError ? "Tentar novamente" : "Atualizar"}</button>
    </div>
    {notice && <p className={notice.error ? styles.error : styles.success} role={notice.error ? "alert" : "status"}>{notice.text}</p>}
    {loading && <p role="status">Consultando sessões…</p>}
    {readError && <p className={styles.error} role="alert">{readError}</p>}
    {rows && <>
      <ul>{rows.map(s => <li key={s.id} data-session92={s.current ? "current" : "other"}>
        <div className={styles.identity}>
          <strong>{s.label}</strong>
          {s.current && <span>Sessão atual</span>}
        </div>
        <dl>
          <div><dt>Início</dt><dd>{date(s.createdAt)}</dd></div>
          <div><dt>Último uso aproximado</dt><dd>{s.lastSeenAt ? date(s.lastSeenAt) : "Sem registro"}</dd></div>
          <div><dt>Expira em</dt><dd>{date(s.expiresAt)}</dd></div>
        </dl>
        {!s.current && action(s)}
      </li>)}</ul>
      {rows.length === 1 ? <p>Esta é a única sessão ativa.</p> : action()}
    </>}
  </div>;
}

export default Sessions92;
