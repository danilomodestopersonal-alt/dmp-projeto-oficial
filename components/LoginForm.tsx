"use client";

import { type FormEvent, useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { widgetReturn } from "@/lib/widget/links";
import { available93, loginKey93 } from "./settings/passkeyClient93";
import styles from "./LoginForm.module.css";

export default function LoginForm() {
  const router = useRouter();
  const [available, setAvailable] = useState<boolean | null>(null);
  const [loading, setLoading] = useState<"key" | "password" | null>(null);
  const [recovery, setRecovery] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef(false);
  const password = useRef<HTMLInputElement>(null);
  const code = useRef<HTMLInputElement>(null);
  const recoveryId = useId();

  useEffect(() => { setAvailable(available93()); }, []);

  function clearSecrets() {
    if (password.current) password.current.value = "";
    if (code.current) code.current.value = "";
  }

  function enter() {
    clearSecrets();
    router.push(widgetReturn(new URLSearchParams(window.location.search).get("next")));
    router.refresh();
  }

  async function keyLogin() {
    if (pending.current || !available) return;
    pending.current = true;
    setLoading("key");
    setError("");
    clearSecrets();
    try {
      await loginKey93();
      enter();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Não foi possível usar a chave de acesso.");
    } finally {
      pending.current = false;
      setLoading(null);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current || !password.current) return;
    pending.current = true;
    setLoading("password");
    setError("");
    try {
      const email = (event.currentTarget.elements.namedItem("email") as HTMLInputElement).value;
      const request = fetch("/api/auth/login", {
        method: "POST", cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email, password: password.current.value,
          ...(recovery ? { recoveryCode: code.current?.value.trim() } : {})
        })
      });
      if (code.current) code.current.value = "";
      const response = await request;
      const data = await response.json();
      if (!response.ok) {
        if (response.status === 403 && data?.recoveryRequired === true) {
          setRecovery(true);
          setError(recovery ? data.message || "Confira o código de recuperação."
            : "A proteção está ativa. Use sua chave de acesso ou complete o login com um código de recuperação.");
          window.requestAnimationFrame(() => code.current?.focus());
        } else {
          clearSecrets();
          setError(data?.message || "Não foi possível entrar.");
        }
        return;
      }
      enter();
    } catch {
      clearSecrets();
      setError("Falha de conexão. Tente novamente.");
    } finally {
      pending.current = false;
      setLoading(null);
    }
  }

  return (
    <form className={"form-stack " + styles.login} onSubmit={submit} method="post" data-login93="">
      <div className={styles.entry}>
        <button type="button" className={styles.key} data-action93="login"
          disabled={!available || !!loading} onClick={keyLogin}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
            <path d="M14 14a6.5 6.5 0 1 0-4-4l-8 8v4h4v-3h3v-3h3z" />
            <circle cx="17" cy="7" r="1.2" />
          </svg>
          {loading === "key" ? "Aguardando confirmação…" : "Entrar com chave de acesso"}
        </button>
        <p>{available === false ? "Este navegador não oferece chaves de acesso. Você pode usar o formulário abaixo."
          : "Se já cadastrou uma chave, use sua digital, o rosto ou o PIN do aparelho."}</p>
      </div>
      <div className={styles.divider}>ou use e-mail e senha</div>
      <label>
        E-mail
        <input type="email" name="email" autoComplete="username" required disabled={!!loading} />
      </label>
      <label>
        Senha
        <input type="password" name="password" autoComplete="current-password" ref={password} required disabled={!!loading} />
      </label>
      <div id={recoveryId} hidden={!recovery}>
        {recovery && <label>Código de recuperação
          <input type="password" name="recoveryCode" autoComplete="one-time-code" ref={code}
            autoCapitalize="none" spellCheck={false} required disabled={!!loading} />
          <small>Cada código vale para uma entrada. Se perdeu a chave, abra Configurações após entrar. Você terá 10 minutos para cadastrar outra chave ou desativar a proteção.</small>
        </label>}
      </div>
      {error && <p className={styles.error} role="alert">{error}</p>}
      <button className="primary" type="submit" disabled={!!loading}>
        {loading === "password" ? "Entrando…" : recovery ? "Entrar com código" : "Entrar"}
      </button>
      <button type="button" className={styles.recover} data-action93="recovery" aria-controls={recoveryId}
        aria-expanded={recovery} disabled={!!loading} onClick={() => {
          if (recovery) clearSecrets();
          setRecovery(!recovery);
          setError("");
        }}>
        {recovery ? "Voltar ao login com senha" : "Usar código de recuperação"}
      </button>
    </form>
  );
}
