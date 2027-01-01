"use client";

import { useState, useRef } from "react";
import type { State94 } from "./notificationClient94";
import { savedReview99 } from "@/lib/notifications94/review99";
import s from "./Review99.module.css";

type Props = {
  saved: State94; dirty: boolean; busy: boolean; blocked: boolean;
  fromWatch: boolean; send: () => Promise<void>;
};
type Result = "watch" | "phone" | "none";
type Phase = "start" | "sending" | "check" | "failed" | Result;

function Icon({ watch }: { watch?: boolean }) {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {watch ? <><circle cx="12" cy="12" r="7"/><path d="m7.5 6.5 1-4h7l1 4m-9 11 1 4h7l1-4M12 8v4l2 1"/></> :
      <path d="m3 6 1.5 1.5L7.5 4M11 6h10M3 12l1.5 1.5L7.5 10M11 12h10M3 18l1.5 1.5L7.5 16M11 18h10"/>}
  </svg>;
}

function WatchArt() {
  return <svg className={s.art} viewBox="0 0 134 112" fill="none" aria-hidden="true">
    <circle cx="65" cy="56" r="53" fill="#dcf2e0"/>
    <path d="M44 33 48 7Q49 2 54 2H76Q81 2 82 7L86 33M44 79 48 105Q49 110 54 110H76Q81 110 82 105L86 79" fill="#356459"/>
    <path d="M53 8h24M53 13h24M53 99h24M53 104h24" stroke="#608d7b" strokeWidth="2.4"/>
    <rect x="92" y="49" width="12" height="14" rx="4" fill="#e6a04b"/>
    <rect x="28" y="19" width="73" height="74" rx="24" fill="#173b33" stroke="#71948b" strokeWidth="2"/>
    <circle cx="65" cy="56" r="31" fill="#0b2924" stroke="#457266" strokeWidth="1.4"/>
    <path d="M56 51q2-1 2-7a7 7 0 0 1 14 0q0 6 2 7v1H56ZM63 55q2 3 4 0" fill="#cbf977" stroke="#cbf977" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M49 65h32M56 71h18" stroke="#fff" strokeLinecap="round" strokeWidth="3.2"/>
    <path d="M108 26q5 5 5 12M114 20q8 8 8 18" stroke="#248367" strokeWidth="3" strokeLinecap="round"/>
  </svg>;
}

function Guidance({ result }: { result: Result }) {
  return <div className={s.guidance} data-help99={result}>
    {result === "watch" ? <>
      <strong>Você confirmou o aviso no relógio.</strong>
      <p>O espelhamento funcionou neste teste. Mantenha os avisos que quiser receber no celular.</p>
    </> : result === "phone" ? <>
      <strong>O aviso chegou ao celular. Confira o Galaxy Wearable.</strong>
      <ol>
        <li>Com o relógio conectado e no pulso, abra o Galaxy Wearable no celular.</li>
        <li>Em <b>Configurações do relógio → Notificações → Notificações de aplicativos</b>, procure o app que aparece no aviso do celular, como DMP ou Chrome.</li>
        <li>Confira se ele está permitido e se o modo Não perturbe está ativo. Repita o teste com a tela do celular bloqueada.</li>
      </ol>
      <p>Os nomes dos menus podem variar. Se o aviso vier pelo Chrome, a permissão do relógio pode incluir outros avisos do navegador.</p>
    </> : <>
      <strong>Vamos conferir o celular primeiro.</strong>
      <p>Veja se o celular está conectado à internet e se o Android permite avisos do app usado para abrir o DMP. No Chrome, confira também a permissão de notificações do site. Procure o aviso no painel do celular e verifique o modo Não perturbe.</p>
    </>}
  </div>;
}

export function Review99({ saved, dirty, busy, blocked, fromWatch, send }: Props) {
  const [panel, setPanel] = useState<"review" | "watch" | null>(fromWatch ? "watch" : null);
  const [phase, setPhase] = useState<Phase>(fromWatch ? "check" : "start");
  const [error, setError] = useState("");
  const lock = useRef(false);
  const review = savedReview99(saved.prefs, saved.active);
  const android = typeof navigator !== "undefined" && /\bAndroid\b/i.test(navigator.userAgent);
  const watch = panel === "watch";
  const expanded = panel === "review";
  const sending = phase === "sending";
  function go(section: string) {
    const toggle = document.querySelector<HTMLButtonElement>("[data-notifications94] [data-toggle" + section + "]");
    if (toggle) {
      toggle.focus({ preventScroll: true });
      toggle.scrollIntoView({ block: "center" });
    }
  }

  async function test() {
    if (!android || busy || blocked || lock.current) return;
    lock.current = true;
    setPhase("sending");
    setError("");
    try {
      await send();
      setPhase("check");
    } catch (e) {
      setPhase("failed");
      setError(e instanceof Error ? e.message : "Não conseguimos confirmar o envio. Confira sua conexão.");
    } finally {
      lock.current = false;
    }
  }

  return <section className={s.review} data-review99="" aria-label="Avisos salvos e teste do relógio">
    <div className={s.bar}>
      <div className={s.number} data-count99={review.count}>
        <strong>{review.count ? review.count + (review.count === 1 ? " tipo de aviso salvo" : " tipos de aviso salvos") : "Nenhum aviso salvo"}</strong>
        <span>{review.count ? review.days + " · " + (review.night ? "Segurança também à noite" : "Silêncio das 21h às 5h") : "Escolha os avisos abaixo para começar."}</span>
      </div>
      <div className={s.buttons}>
        <button type="button" data-expand99="" aria-expanded={expanded} disabled={sending}
          onClick={() => setPanel(expanded ? null : "review")}><Icon/>{expanded ? "Fechar resumo" : "Ver resumo"}</button>
        <button type="button" data-watch99="" aria-expanded={watch} disabled={sending}
          onClick={() => setPanel(watch ? null : "watch")}><Icon watch/>Galaxy Watch</button>
      </div>
    </div>
    {dirty && <p className={s.dirty}>Há alterações sem salvar. O resumo mostra a última configuração salva.</p>}
    {expanded && <div className={s.detail}>
      <p>{review.count ? "Horários de Brasília. Alguns tipos podem chegar juntos em um resumo." :
        "Ative as opções que preferir e toque em “Ativar avisos” no fim da página."}</p>
      <div className={s.grid}>{review.groups.map(group =>
        <div key={group.id} data-group99={group.id}>
          <div className={s.label}>
            <h4>{group.name}</h4>
            <button type="button" onClick={() => go(group.section)} disabled={busy} aria-label={"Editar " + group.name}>Editar ↓</button>
          </div>
          <ul>{group.choices.map(({title, when}) =>
            <li key={title}><span>{title}</span><small>{when}</small></li>)}</ul>
        </div>
      )}</div>
    </div>}
    {watch && <div className={s.watch} data-panel99="" aria-label="Teste no Galaxy Watch Ultra">
      <WatchArt/>
      <div>
        <h3>Teste no Galaxy Watch Ultra</h3>
        {!android ? <p>Abra o DMP no celular Android pareado com o relógio. Em <b>Configurações → Notificações → Galaxy Watch</b>, toque em <b>Enviar teste</b>. O relógio espelha o aviso do celular.</p> :
          phase === "start" || phase === "failed" ? <>
            <p>Coloque o relógio no pulso e confira se está conectado ao celular. Toque em enviar e bloqueie a tela do celular. O DMP espera 10 segundos para enviar um único aviso.</p>
            <p className={s.hint}>O relógio espelha o aviso do celular. O teste funciona mesmo em pausa ou no horário de silêncio e mantém suas preferências.</p>
            {phase === "failed" && <p role="alert" className={s.error}>{error}</p>}
            {blocked ? <p className={s.error}>Confira a permissão de notificações no celular e reabra esta seção.</p> :
              <button type="button" className={s.send} disabled={busy} onClick={test} data-send99="">
                {phase === "failed" ? "Tentar novamente" : "Enviar teste"}</button>}
          </> : sending ? <div role="status"><strong>Bloqueie a tela do celular agora.</strong>
            <p>Se o celular pedir permissão, confirme antes de bloquear. Aguarde o aviso do DMP.</p></div> :
          phase === "check" ? <>
            <p role="status">Onde apareceu o aviso? Procure “Teste do relógio” ou “Aviso de teste” no relógio e no painel do celular. Só você pode confirmar o recebimento.</p>
            <div className={s.options}>
              <button type="button" data-result99="watch" onClick={() => setPhase("watch")}>Vi no relógio</button>
              <button type="button" data-result99="phone" onClick={() => setPhase("phone")}>Só no celular</button>
              <button type="button" data-result99="none" onClick={() => setPhase("none")}>Não chegou</button>
            </div>
          </> : <>
            <div role="status"><Guidance result={phase}/></div>
            <button type="button" data-retry99="" className={s.again} onClick={() => setPhase("start")}>Preparar outro teste</button>
          </>}
      </div>
    </div>}
  </section>;
}
