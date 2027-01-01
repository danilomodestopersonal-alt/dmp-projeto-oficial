"use client";

import { type FormEvent, useEffect, useId, useRef, useState } from "react";
import { available93, disable93, protect93, register93, remove93, status93, type State93 } from "./passkeyClient93";
import panel from "./Sessions92.module.css";
import styles from "./Passkeys93.module.css";

type Props = { onSessionsChanged?: () => void };
type Key = State93["keys"][number];
type Step = "list" | "register" | "test" | "protect" | "codes" | "remove" | "disable";
type Notice = { error: boolean; text: string };

function date(value: string) {
  return new Date(value).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

function keyName(keys: Key[]) {
  const ua = navigator.userAgent;
  const base = /Android/i.test(ua) ? "DMP no Android" : /iPhone/i.test(ua) ? "DMP no iPhone"
    : /Windows/i.test(ua) ? "DMP no Windows" : /Macintosh/i.test(ua) ? "DMP no Mac" : "Minha chave do DMP";
  let label = base;
  for (let i = 2; keys.some(key => key.label === label); i++) label = base + " " + i;
  return label;
}

const normalize = (code: string) => code.replace(/[\s-]/g, "").toUpperCase();
const failure = (reason: unknown): Notice => ({
  error: true, text: reason instanceof Error && reason.message ? reason.message : "Não foi possível concluir. Tente novamente."
});

export function Passkeys93({ onSessionsChanged }: Props) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const header = useRef<HTMLButtonElement>(null);
  useEffect(()=>{
    if(window.location.search!=="?seguranca=chaves")return;
    const frame=window.requestAnimationFrame(()=>{
      if(!header.current || window.location.search!=="?seguranca=chaves")return;
      window.history.replaceState(window.history.state,"","/app");
      setOpen(true);
      header.current.focus({preventScroll:true});
      header.current.scrollIntoView({block:"center",behavior:"instant"});
    });
    return ()=>window.cancelAnimationFrame(frame);
  },[]);
  useEffect(() => {
    const group = header.current?.closest("details");
    const close = () => { if (!group?.open) setOpen(false); };
    const clear = () => setOpen(false);
    group?.addEventListener("toggle", close);
    window.addEventListener("pagehide", clear);
    return () => {
      group?.removeEventListener("toggle", close);
      window.removeEventListener("pagehide", clear);
    };
  }, []);
  return <article className={panel.panel} data-passkeys93="">
    <h2>
      <button ref={header} type="button" aria-expanded={open} aria-controls={id}
        className={panel.toggle} onClick={() => setOpen(!open)}>
        Biometria e novos acessos
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none">
          <path d="m4 7 6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    </h2>
    <div id={id} hidden={!open}>{open && <Manager onSessionsChanged={onSessionsChanged} />}</div>
  </article>;
}

function Manager({ onSessionsChanged }: Props) {
  const [state, setState] = useState<State93 | null>(null);
  const [step, setStep] = useState<Step>("list");
  const [selected, setSelected] = useState<Key | null>(null);
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  const [readError, setReadError] = useState("");
  const [notice, setNotice] = useState<Notice | null>(null);
  const lock = useRef(false);
  const alive = useRef(true);
  const heading = useRef<HTMLHeadingElement>(null);
  const registration = useRef<Awaited<ReturnType<typeof register93>> | null>(null);
  const recovery = useRef<Awaited<ReturnType<typeof protect93>> | null>(null);
  const titleId = useId();
  const supported = available93();

  function discard() {
    registration.current = null;
    recovery.current = null;
  }

  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; discard(); };
  }, []);

  useEffect(() => {
    let active = true;
    status93().then(value => {
      if (active) setState(value);
    }).catch(reason => {
      if (active) setReadError(failure(reason).text);
    });
    return () => { active = false; };
  }, [revision]);

  useEffect(() => {
    if (step !== "list" || revision) heading.current?.focus();
  }, [step, revision]);

  function choose(next: Step, key: Key | null = null) {
    if (lock.current) return;
    discard();
    setSelected(key);
    setNotice(null);
    setStep(next);
  }

  function refresh(message: Notice | null = null) {
    discard();
    setNotice(message);
    setSelected(null);
    setStep("list");
    setReadError("");
    setState(null);
    setRevision(value => value + 1);
  }

  function saved(text: string, sessionsChanged = false) {
    if (sessionsChanged) onSessionsChanged?.();
    if (alive.current) refresh({ error: false, text });
  }

  async function perform(task: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setNotice(null);
    try {
      await task();
    } catch (reason) {
      if (!alive.current) return;
      // Both second-step callbacks are single-use, even after a lost response.
      if (step === "test" || step === "codes") refresh(failure(reason));
      else setNotice(failure(reason));
    } finally {
      lock.current = false;
      if (alive.current) setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current || !state) return;
    const form = event.currentTarget;
    if (step === "codes") {
      const entry = form.querySelector<HTMLInputElement>('[name="recoveryCode"]')!;
      const pending = recovery.current;
      if (!pending || !form.querySelector<HTMLInputElement>('input[type="checkbox"]')?.checked) return;
      if (normalize(entry.value) !== normalize(pending.codes[0])) {
        entry.value = "";
        entry.focus();
        setNotice({ error: true, text: "O código não corresponde ao primeiro da lista. Confira e digite novamente." });
        return;
      }
      const code = pending.codes[0];
      entry.value = "";
      void perform(async () => {
        await pending.confirm(code);
        saved(state.protected ? "Novos códigos ativados. Os anteriores perderam a validade."
          : "Proteção ativada. Os códigos de recuperação já estão válidos.", true);
      });
      return;
    }
    const password = form.querySelector<HTMLInputElement>('[name="currentPassword"]');
    if (!password?.value) return;
    const label = form.querySelector<HTMLInputElement>('[name="label"]')?.value.trim();
    if (step === "register" && !label) {
      setNotice({ error: true, text: "Escolha um nome para identificar a chave." });
      return;
    }
    void perform(async () => {
      if (step === "register" && label) {
        const test = await register93(label, password.value);
        if (alive.current) { registration.current = test; setStep("test"); }
      } else if (step === "protect") {
        const pending = await protect93(password.value);
        if (alive.current) { recovery.current = pending; setStep("codes"); }
      } else if (step === "remove" && selected && (!state.protected || state.keys.length > 1)) {
        await remove93(selected.id, password.value);
        saved("Chave removida do DMP. Ela ainda pode aparecer no gerenciador de senhas do aparelho.", true);
      } else if (step === "disable" && state.protected) {
        await disable93(password.value);
        saved("Proteção desativada. Você pode entrar com e-mail e senha ou com uma chave cadastrada.", true);
      }
    });
    password.value = "";
  }

  function testKey() {
    const test = registration.current;
    if (test && state && !lock.current) void perform(async () => {
      await test();
      saved(state.protected ? "Chave testada e salva." : "Chave testada e salva. A senha continua funcionando como antes.");
    });
  }

  const enabled = !!state?.protected;
  const title = {
    list: "Chaves de acesso",
    register: "Cadastrar chave de acesso",
    test: "Teste sua chave",
    protect: enabled ? "Substituir códigos de recuperação" : "Ativar proteção",
    codes: "Guarde os códigos de recuperação",
    disable: "Desativar proteção",
    remove: "Remover chave"
  }[step];
  const cancel = <button type="button" disabled={busy} data-action93="cancel" onClick={() => refresh()}>Cancelar</button>;
  const unsupported = "Este navegador não oferece chaves de acesso. Use um navegador compatível para cadastrar ou testar uma chave.";
  const disconnect = "Ao confirmar, as outras sessões do DMP serão encerradas. Este acesso, o widget e o relógio continuam funcionando.";

  return <div className={panel.body + " " + styles.body}>
    <div className={styles.heading}>
      <h3 tabIndex={-1} ref={heading} id={titleId}>{title}</h3>
      {step === "list" && state && <span className={enabled ? styles.enabled : styles.off}>
        {enabled ? "Proteção ativada" : "Proteção desativada"}
      </span>}
    </div>
    {step === "list" && notice && <p className={notice.error ? panel.error : panel.success} role={notice.error ? "alert" : "status"}>{notice.text}</p>}
    {!state && (readError ? <>
      <p role="alert" className={panel.error}>{readError}</p>
      <button type="button" data-action93="refresh" onClick={() => refresh()}>Tentar novamente</button>
    </> : <p role="status">Consultando chaves…</p>)}

    {state && step === "list" && <>
      <p>{enabled
        ? "Para entrar, use uma chave de acesso ou informe e-mail, senha e um código de recuperação."
        : "Use a digital, o rosto ou o PIN do aparelho para entrar. Cadastrar uma chave mantém o acesso por e-mail e senha."}</p>
      {!supported && <p className={styles.warning}>{unsupported}</p>}
      <div className={styles.group}>
        {!!state.keys.length && <ul>{state.keys.map(key => <li className={styles.row} key={key.id} data-key93="">
          <div><strong>{key.label}</strong>
            <p>Criada em {date(key.createdAt)} · {key.lastUsedAt ? "Último uso em " + date(key.lastUsedAt) : "Ainda sem registro de uso"}</p>
          </div>
          <button type="button" className={panel.end} data-action93="remove" aria-label={"Remover " + key.label}
            disabled={enabled && state.keys.length === 1} onClick={() => choose("remove", key)}>Remover</button>
        </li>)}</ul>}
        {enabled && state.keys.length === 1 && <p>Para remover a última chave, cadastre outra ou desative a proteção.</p>}
        {state.keys.length >= 10 ? <p>Você já tem dez chaves. Remova uma para cadastrar outra.</p> :
          <div><button type="button" className={styles.main} data-action93="register" disabled={!supported}
            onClick={() => choose("register")}>{state.keys.length ? "Cadastrar outra chave" : "Cadastrar chave"}</button></div>}
        <p>Uma chave pode aparecer em vários aparelhos se o seu gerenciador de senhas fizer a sincronização.</p>
      </div>
      <div className={styles.box}>
        <strong>{enabled ? "Recuperação de acesso" : "Exigir uma chave nos próximos acessos"}</strong>
        {enabled ? <>
          <p>{state.remaining === 1 ? "Resta 1 código de uso único." : "Códigos de uso único disponíveis · " + state.remaining}</p>
          {state.remaining === 0 && <p className={styles.warning}>Você está sem códigos de recuperação. Gere novos enquanto tem acesso à sua chave.</p>}
          <p>Se perder a chave, entre com um código. Nos primeiros 10 minutos, cadastre outra chave ou desative a proteção.</p>
        </> : <p>Depois de testar uma chave e guardar os seis códigos de recuperação, você pode impedir novas entradas só com a senha.</p>}
        {!!state.keys.length && <div className={styles.actions}>
          <button type="button" data-action93="protect" disabled={!supported} onClick={() => choose("protect")}>
            {enabled ? "Gerar novos códigos" : "Ativar proteção"}
          </button>
          {enabled && <button type="button" className={panel.end} data-action93="disable" onClick={() => choose("disable")}>Desativar proteção</button>}
        </div>}
      </div>
    </>}

    {state && step === "test" && <>
      <p>Confirme a mesma chave mais uma vez no aparelho. O DMP só vai salvá-la após o teste.</p>
      <div className={styles.actions}>
        {cancel}
        <button type="button" className={styles.main} data-action93="test" disabled={busy} onClick={testKey}>
          {busy ? "Testando…" : "Testar e salvar chave"}
        </button>
      </div>
    </>}

    {state && step !== "list" && step !== "test" &&
      <form key={step} onSubmit={submit} method="post" aria-labelledby={titleId} className={styles.form}>
        {step === "codes" && recovery.current ? <>
          <p>Esta lista aparece só agora. Guarde os seis códigos em local seguro fora deste aparelho. Cada código vale uma única vez.</p>
          <ol data-codes93="" className={styles.codes}>{recovery.current.codes.map((code, index) =>
            <li key={index}><code>{code}</code></li>)}</ol>
          <label>Digite o primeiro código para confirmar
            <input type="password" name="recoveryCode" autoComplete="one-time-code" spellCheck={false} required disabled={busy} />
          </label>
          <label className={styles.check}>
            <input type="checkbox" required disabled={busy} />
            Guardei os seis códigos em local seguro.
          </label>
          <p>{enabled ? "A confirmação invalida todos os códigos anteriores. " : ""}{disconnect}</p>
        </> : <>
          {step === "register" && <>
            <p>Escolha um nome para reconhecer a chave. O aparelho vai pedir uma confirmação para criar a chave e outra para testá-la.</p>
            <label>Nome da chave
              <input type="text" name="label" autoComplete="off" maxLength={40} required disabled={busy} defaultValue={keyName(state.keys)} />
            </label>
          </>}
          {step === "protect" && <>
            <p>{enabled ? "Gere seis códigos novos. Os atuais continuam válidos até a confirmação da nova lista."
              : "Confirme uma chave para gerar seis códigos. A proteção só será ativada depois que você guardar e confirmar os códigos."}</p>
            <p>{disconnect}</p>
          </>}
          {step === "remove" && selected && <>
            <p>Remover <strong>{selected.label}</strong> do DMP em todos os aparelhos? A chave pode continuar no gerenciador de senhas.</p>
            <p>{disconnect}</p>
          </>}
          {step === "disable" && <>
            <p>O e-mail e a senha voltarão a ser suficientes para entrar. Suas chaves continuarão cadastradas.</p>
            <p>{disconnect}</p>
          </>}
          {enabled && step !== "protect" && <p>O DMP também pode pedir uma chave já cadastrada.</p>}
          <label>Senha atual do DMP
            <input type="password" name="currentPassword" autoComplete="current-password" required disabled={busy} />
          </label>
        </>}
        {notice && <p role="alert" className={panel.error}>{notice.text}</p>}
        <div className={styles.actions}>
          {cancel}
          <button type="submit" disabled={busy} className={step === "disable" || step === "remove" ? panel.confirm : styles.main}>
            {busy ? "Aguarde…" : step === "register" ? "Criar chave" : step === "protect" ? "Gerar códigos"
              : step === "remove" ? "Confirmar remoção" : step === "disable" ? "Confirmar desativação"
              : enabled ? "Ativar novos códigos" : "Confirmar e ativar proteção"}
          </button>
        </div>
      </form>}
  </div>;
}
