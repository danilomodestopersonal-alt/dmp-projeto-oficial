"use client";

import { useEffect, useRef, useState } from "react";
import { permission94, request94, subscribe94, currentSubscription94, type Prefs94, type State94 } from "./notificationClient94";
import { defaults95, type StudentKind95, type StudentPrefs95,
  defaults96, type FinanceKind96, type FinancePrefs96,
  defaults97, enabled95, needsGoogle97, needsTasks97, type Extras97,
  defaults98, securityKinds98, type SecurityPrefs98 } from "@/lib/notifications94/policy";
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

const labels: Record<StudentKind95, string> = {
  renew: "Treinos a renovar", missingPlan: "Alunos sem ficha", absences: "Faltas consecutivas",
  birthday: "Aniversariantes do dia", dueAssessment: "Próximas do vencimento",
  lateAssessment: "Avaliações atrasadas", missingAssessment: "Alunos sem avaliação"
};
const financeLabels: Record<FinanceKind96, string> = {
  feeDue: "Mensalidades a vencer", feeLate: "Mensalidades atrasadas", received: "Pagamentos recebidos",
  billDue: "Contas a vencer", billLate: "Contas vencidas", weekly: "Resumo semanal"
};
const eventLabels = {
  personal: "Aulas de Personal", kids: "Aulas de Tênis Kids", appointment: "Compromissos",
  tomorrow: "Agenda de amanhã", taskTimed: "Tarefas com horário", taskToday: "Tarefas de hoje",
  taskLate: "Tarefas atrasadas"
};
type EventKind97 = keyof typeof eventLabels;
const securityLabels: Record<keyof SecurityPrefs98, [string, string]> = {
  access: ["Novo navegador ou aparelho", "O DMP reconhece o navegador por um cookie. A primeira entrada gera um aviso. Limpar os cookies ou usar uma janela anônima pode gerar outro."],
  attempts: ["Tentativas de entrada", "Avisa após 5 tentativas sem sucesso em até 10 minutos. No máximo um aviso a cada 30 minutos."],
  key: ["Chaves de acesso", "Avisa quando alguém cadastra ou remove uma chave de acesso do DMP."],
  password: ["Troca de senha", "Avisa quando a senha do DMP muda. Depois de entrar com a nova senha, reative os avisos."],
  protection: ["Proteção de novos acessos", "Avisa quando alguém ativa ou desativa a exigência de chave para entrar ou gera novos códigos de recuperação para substituir os anteriores."],
  recovery: ["Código de recuperação", "Avisa quando alguém entra com um código de recuperação. Se o aparelho for novo, o DMP envia só este aviso."],
  overnight: ["Receber também das 21h às 5h", "Só para Segurança, no horário de Brasília. A pausa e os dias de envio continuam valendo."]
};
const leadMinutes = [5, 10, 15, 30, 45, 60];
const validTime = (time: string) => /^(0[5-9]|1[0-9]|20):[0-5][0-9]$/.test(time);
const leadDays = [1, 3, 7, 14];
function heading(title: string, path: string) {
  return <h3 className={styles.heading}>
    <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={path} /></svg>
    {title}
  </h3>;
}
export function Notifications94() {
  const [open, setOpen] = useState(false);
  const group = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const url = new URL(window.location.href);
    if (!group.current || url.searchParams.get("avisos") !== "1") return;
    group.current.open = true;
  }, []);
  return <details ref={group} className={sections.group} data-notifications94="" onToggle={e => setOpen(e.currentTarget.open)}>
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

  useEffect(() => {
    if (!saved && !notice) return;
    const url = new URL(window.location.href);
    if (url.searchParams.get("avisos") !== "1") return;
    url.searchParams.delete("avisos");
    window.history.replaceState(window.history.state, "", url.href);
    document.querySelector("[data-notifications94]")?.scrollIntoView({ block: "start" });
  }, [saved, notice]);

  if (!saved || !draft) return <div className={styles.wrapper}>
    {notice ? <><p className={styles.issue} role="alert">{notice.text}</p>
      <button type="button" onClick={() => { setNotice(null); setAttempt(value => value + 1); }}>Tentar novamente</button>
    </> : <p role="status">Consultando avisos…</p>}
  </div>;

  const blocked = permission === "denied" || permission === "unsupported";
  const students = draft.students ?? defaults95;
  const finance = draft.finance ?? defaults96;
  const extras = draft.extras ?? defaults97;
  const security = draft.security ?? defaults98;
  const hasSecurity = securityKinds98.some(key => security[key]);
  const needsAgenda = needsGoogle97(draft);
  const blockedTasks = needsTasks97(draft) && saved.todoist === false;
  const enabled = enabled95(draft);
  const badTime = !validTime(students.time);
  const badFinanceTime = !validTime(finance.time);
  const badWeeklyDay = finance.weekly && !draft.days.includes(finance.weekday);
  const needsConnection = needsGoogle97(saved.prefs) && !saved.connected;
  const staleDate = !!draft.pauseUntil && draft.pauseUntil < today();
  const canSave = !busy && enabled && !!draft.days.length && !staleDate && !blocked && !badTime &&
    !badFinanceTime && !badWeeklyDay && (!needsAgenda || saved.connected) &&
    !blockedTasks && validTime(extras.tomorrowTime) && validTime(extras.taskTime);
  const pause = saved.prefs.pauseUntil >= today();
  const status = !saved.active ? "Desligadas" : blocked ? "Bloqueadas" :
    needsConnection ? "Conecte a agenda" :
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
        ? "Teste enviado. Confira as notificações deste aparelho. Suas preferências continuam iguais."
        : action === "disable" ? "Avisos desligados neste aparelho." : "Preferências salvas neste aparelho." });
    } catch (e) { setNotice({ error: true, text: describe(e) }); }
    finally { lock.current = false; setBusy(null); }
  }

  function changeStudent(changes: Partial<StudentPrefs95>) {
    update({ students: { ...students, ...changes } });
  }
  function changeFinance(changes: Partial<FinancePrefs96>) {
    update({ finance: { ...finance, ...changes } });
  }
  function changeExtras(changes: Partial<Extras97>) {
    const next = { ...extras, ...changes };
    // Never let an incomplete time block saving other categories once its switch is off.
    if (!next.tomorrow && !validTime(next.tomorrowTime)) next.tomorrowTime = defaults97.tomorrowTime;
    if (!next.taskToday && !next.taskLate && !validTime(next.taskTime)) next.taskTime = defaults97.taskTime;
    update({ extras: next });
  }
  function toggle(key: StudentKind95 | FinanceKind96 | EventKind97 | keyof SecurityPrefs98 | "first" | "pending", title: string, checked: boolean, onClick: () => void) {
    const agenda = key === "first" || key === "pending";
    const secure = Object.hasOwn(securityLabels, key);
    return <button type="button" aria-label={title} role="switch" aria-checked={checked}
      disabled={!!busy || (key === "overnight" && !hasSecurity)} className={styles.switch} data-toggle94={agenda ? key : undefined}
      data-toggle95={Object.hasOwn(labels, key) ? key : undefined}
      data-toggle96={Object.hasOwn(financeLabels, key) ? key : undefined}
      data-toggle97={Object.hasOwn(eventLabels, key) ? key : undefined}
      data-toggle98={secure ? key : undefined} aria-describedby={secure ? "security98-" + key : undefined} onClick={onClick}>
      <strong>{title}</strong><span aria-hidden="true" />
    </button>;
  }
  function securityItem(key: keyof SecurityPrefs98) {
    const [title, detail] = securityLabels[key];
    return <div key={key} className={key === "overnight" ? styles.overnight : styles.securityItem}>
      {toggle(key, title, security[key], () => {
        const next = { ...security, [key]: !security[key] };
        if (!securityKinds98.some(kind => next[kind])) next.overnight = false;
        update({ security: next });
      })}
      <p id={"security98-" + key}>{detail}</p>
    </div>;
  }
  function reminder(first: boolean) {
    if (!draft) return null;
    const title = first ? "Início do dia" : "Pendências de presença";
    const checked = first ? draft.first : draft.pending;
    const when = first ? "antes da primeira aula" : "após a última aula";
    return <div className={styles.row}>
      {toggle(first ? "first" : "pending", title, checked, () => update(first ? {first: !checked} : {pending: !checked}))}
      <label className={styles.timing}>
        <select aria-label={title + " · minutos " + when} disabled={!!busy} value={first ? draft.before : draft.after}
          onChange={e => update(first ? { before: Number(e.target.value) } : { after: Number(e.target.value) })}>
          {[15, 30, 45, 60].map(n => <option value={n} key={n}>{n} min</option>)}
        </select>
        {when}
      </label>
    </div>;
  }
  function period(field: "absenceCount" | "leadPlan" | "assessmentDays" | "leadAssessment",
                  values: number[], title: string) {
    return <label className={styles.timing}>{title}
      <select aria-label={title} data-rule95={field} value={students[field]} disabled={!!busy}
        onChange={e => changeStudent({ [field]: Number(e.target.value) })}>
        {values.map(n => <option key={n} value={n}>{n} {field === "absenceCount" ? "faltas" : n === 1 ? "dia" : "dias"}</option>)}
      </select>
    </label>;
  }
  function item(kind: StudentKind95) {
    return <div className={styles.row}>
      {toggle(kind, labels[kind], students[kind], () => changeStudent({[kind]: !students[kind]}))}
      {students[kind] && kind === "renew" && <>
        {period("leadPlan", leadDays, "Antecedência do treino")}
        <p>Também avisa quando restam até duas sessões.</p>
      </>}
      {students[kind] && kind === "absences" && <>
        {period("absenceCount", [2,3,4,5], "A partir de")}
        <p>Só contam faltas registradas.</p>
      </>}
      {students[kind] && kind === "dueAssessment" && period("leadAssessment", leadDays, "Antecedência da avaliação")}
    </div>;
  }
  function eventToggle(key: EventKind97) {
    return toggle(key, eventLabels[key], extras[key], () => changeExtras({ [key]: !extras[key] }));
  }
  function advance(key: "taskLead" | "lessonLead" | "appointmentLead", title: string) {
    const times = key === "taskLead" ? [0, ...leadMinutes] : leadMinutes;
    return <label className={styles.timing}>{title}
      <select data-rule97={key} value={extras[key]} disabled={!!busy}
        onChange={e => changeExtras({[key]: Number(e.target.value)})}>
        {times.map(n => <option value={n} key={n}>{n ? n + " min antes" : "Na hora"}</option>)}
      </select>
    </label>;
  }
  function schedule(key: "taskTime" | "tomorrowTime", title: string) {
    const invalid = !validTime(extras[key]);
    return <>
      <label className={styles.timing}>{title}
        <input type="time" data-rule97={key} min="05:00" max="20:59" value={extras[key]}
          disabled={!!busy} aria-invalid={invalid} onChange={e => changeExtras({[key]: e.target.value})} />
      </label>
      {invalid && <p className={styles.issue} role="alert">Escolha um horário entre 05h00 e 20h59.</p>}
    </>;
  }
  function financeItem(kind: FinanceKind96) {
    return <div className={styles.row}>
      {toggle(kind, financeLabels[kind], finance[kind], () => changeFinance({ [kind]: !finance[kind] }))}
      {finance[kind] && kind === "received" && <p>Inclui os pagamentos confirmados hoje até o horário do aviso.</p>}
      {finance[kind] && kind === "weekly" && <>
        <label className={styles.timing}>Dia do resumo
          <select aria-label="Dia do resumo financeiro" data-rule96="weekday" value={finance.weekday}
            disabled={!!busy} aria-invalid={badWeeklyDay} onChange={e => changeFinance({weekday: Number(e.target.value)})}>
            {order.map(day => <option key={day} value={day}>{days[day]}</option>)}
          </select>
        </label>
        {badWeeklyDay ? <p className={styles.issue} role="alert">Escolha um dia de envio ativo ou marque {days[finance.weekday].toLowerCase()} nos dias de envio acima.</p>
          : <p>Reúne os últimos 7 dias, incluindo o dia do envio.</p>}
      </>}
    </div>;
  }

  return <div className={styles.wrapper}>
    <header className={styles.head}>
      <div>
        <div className={styles.title}><h2>Central de notificações</h2>
          <span className={saved.active && !needsConnection && !pause && !blocked ? styles.on : styles.off}>{status}</span>
        </div>
        <p>Escolha o que receber neste aparelho. Nomes, valores e textos das tarefas ficam dentro do DMP.</p>
      </div>
      <a href="/app/avisos" target="_blank" rel="noopener noreferrer" aria-label="Ver avisos de hoje em outra aba">
        Ver avisos de hoje
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor"
          strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12L12 4M4 4h8v8" /></svg>
      </a>
    </header>
    {blocked && <p role="alert" className={styles.warning}>{permission === "denied"
      ? "O navegador bloqueou os avisos. Permita as notificações nas configurações deste site e reabra esta seção."
      : "Este navegador não oferece notificações. Abra o DMP no Chrome atualizado, fora da janela anônima."}</p>}
    {saved.warning && <p className={styles.warning}>{saved.warning}</p>}
    <div className={styles.planner} data-planner97="">
      <article className={styles.category} aria-label="Agenda">
        {heading("Agenda", "M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM7 3v4m10-4v4M3 10h18M7 14h2m4 0h2m-8 3h2")}
        <div className={styles.agendaGrid}>
          <div>
            <h4>Hoje e amanhã</h4>
            <div className={styles.agenda}>
              {reminder(true)}{reminder(false)}
              <p>Os dois avisos consideram só aulas de Personal. O segundo só chega se faltar registrar presença.</p>
            </div>
            <div className={styles.row}>
              {eventToggle("tomorrow")}
              {extras.tomorrow && <>
                {schedule("tomorrowTime", "Receber hoje às")}
                <p>Inclui as aulas e os compromissos de amanhã, até os de dia inteiro.</p>
              </>}
            </div>
          </div>
          <div>
            <h4>Antes de começar</h4>
            <div className={styles.row}>
              {eventToggle("personal")}
              {eventToggle("kids")}
              {(extras.personal || extras.kids) && <>
                {advance("lessonLead", "Aulas")}
                {extras.personal && draft.first && <p>Se “Início do dia” cobrir a primeira aula, o DMP evita repetir o aviso.</p>}
              </>}
            </div>
            <div className={styles.row}>
              {eventToggle("appointment")}
              {extras.appointment && advance("appointmentLead", "Compromissos")}
            </div>
            <p>Um aviso por tipo e horário de início. Para tarefas do Todoist, use Lembretes.</p>
          </div>
        </div>
        {!saved.connected && <p className={styles.warning}>Conecte o Google Agenda para usar os avisos desta seção. Os demais funcionam sem ele.</p>}
      </article>
      <article className={styles.category + " " + styles.tasks} aria-label="Lembretes">
        {heading("Lembretes", "M18 9a6 6 0 0 0-12 0c0 5-2.5 6-2.5 7.5 0 .9 1 1 1.6 1h13.8c.6 0 1.6-.1 1.6-1C20.5 15 18 14 18 9ZM10 20a2.3 2.3 0 0 0 4 0M12 2v1")}
        <h4>Caixa de entrada do Todoist</h4>
        <div className={styles.row}>
          {eventToggle("taskTimed")}
          {extras.taskTimed && advance("taskLead", "Avisar")}
        </div>
        <div className={styles.row}>
          {eventToggle("taskToday")}
          {eventToggle("taskLate")}
          {(extras.taskToday || extras.taskLate) && <>
            {schedule("taskTime", "Resumo diário às")}
            <p>{extras.taskToday && extras.taskLate ? "Um único aviso reúne as duas listas." : "Só se houver tarefas pendentes."}</p>
          </>}
        </div>
        <p>Atrasadas são as tarefas que venceram antes de hoje. As concluídas ou sem data ficam de fora.</p>
        {saved.todoist === false && <p className={styles.warning} role={blockedTasks ? "alert" : undefined}>
          Todoist indisponível.{blockedTasks && " Desligue os lembretes para salvar as outras opções."}
        </p>}
      </article>
    </div>
    <div className={styles.categories}>
      <article className={styles.category}>
        {heading("Alunos e treinos", "M15 20v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2M5 7a4 4 0 1 0 8 0 4 4 0 1 0-8 0M16 4a4 4 0 0 1 0 7m2 3a4 4 0 0 1 3 4v2")}
        {item("renew")}{item("missingPlan")}{item("absences")}{item("birthday")}
      </article>
      <article className={styles.category}>
        {heading("Avaliações físicas", "M9 5H5v16h14V5h-4M9 3h6v4H9zM8 14h2l1-3 2 6 1-3h2")}
        {item("dueAssessment")}{item("lateAssessment")}{item("missingAssessment")}
        <div className={styles.validity}>
          {period("assessmentDays", [30,45,60,90,120,180], "Intervalo entre avaliações")}
          <p>Contado a partir da última avaliação.</p>
        </div>
      </article>
    </div>
    <div className={styles.columns}>
      <div className={styles.schedule}>
        <strong>Envio de treinos, alunos e avaliações</strong>
        <div className={styles.delivery}>
          <label>Horário
            <input type="time" value={students.time} min="05:00" max="20:59" disabled={!!busy} aria-invalid={badTime}
              onChange={e => changeStudent({time:e.target.value})} />
          </label>
          <label>Formato
            <select value={students.mode} disabled={!!busy} onChange={e => changeStudent({mode: e.target.value === "summary" ? "summary" : "separate"})}>
              <option value="summary">Um resumo diário</option>
              <option value="separate">Um aviso por tipo</option>
            </select>
          </label>
        </div>
        {badTime && <p className={styles.issue} role="alert">Escolha um horário entre 05h00 e 20h59.</p>}
        <p>{students.mode === "summary" ? "Os avisos selecionados chegam juntos, se houver algo a conferir." :
          "Cada tipo reúne todos os alunos que precisam da sua atenção."}</p>
      </div>
      <div className={styles.schedule}>
        <strong>Dias de envio para todos os avisos</strong>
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
        <p>Silêncio das 21h às 5h, no horário de Brasília.{hasSecurity && security.overnight && " Os avisos de segurança são a única exceção."}</p>
        <div className={styles.pause}>
          <label>Pausar até <input type="date" aria-label="Pausar até" value={draft.pauseUntil} min={today()} disabled={!!busy}
            onChange={e => update({ pauseUntil: e.target.value })} /></label>
          {draft.pauseUntil && <button type="button" disabled={!!busy} onClick={() => update({ pauseUntil: "" })}>Limpar</button>}
        </div>
        {staleDate ? <p className={styles.issue} role="alert">Escolha hoje ou uma data futura.</p> :
          draft.pauseUntil && <p>Os avisos voltam no dia seguinte à data escolhida.</p>}
      </div>
    </div>
    <article className={styles.category + " " + styles.finance} aria-label="Financeiro" data-finance96="">
      <div className={styles.head}>
        {heading("Financeiro", "M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3v-4M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4")}
        <a href="/app?avisosFinanceiros=1" target="_blank" rel="noopener noreferrer" aria-label="Ver resumo financeiro em outra aba">
          Ver resumo financeiro
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor"
            strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12L12 4M4 4h8v8" /></svg>
        </a>
      </div>
      <div className={styles.financeGrid}>
        <div>{financeItem("feeDue")}{financeItem("feeLate")}{financeItem("received")}</div>
        <div>{financeItem("billDue")}{financeItem("billLate")}{financeItem("weekly")}</div>
        <div className={styles.schedule}>
          <strong>Envio do Financeiro</strong>
          <div className={styles.delivery}>
            <label>Horário
              <input type="time" aria-label="Horário do Financeiro" data-rule96="time" value={finance.time} min="05:00" max="20:59"
                disabled={!!busy} aria-invalid={badFinanceTime} onChange={e => changeFinance({time: e.target.value})} />
            </label>
            <label>Formato
              <select aria-label="Formato do Financeiro" data-rule96="mode" value={finance.mode} disabled={!!busy}
                onChange={e => changeFinance({mode: e.target.value === "summary" ? "summary" : "separate"})}>
                <option value="summary">Um resumo diário</option>
                <option value="separate">Um aviso por tipo</option>
              </select>
            </label>
          </div>
          {badFinanceTime && <p className={styles.issue} role="alert">Escolha um horário entre 05h00 e 20h59.</p>}
          {(finance.feeDue || finance.billDue) && <label className={styles.lead}>
            Antecedência para contas e mensalidades
            <select aria-label="Antecedência para contas e mensalidades" data-rule96="lead" value={finance.lead}
              disabled={!!busy} onChange={e => changeFinance({lead: Number(e.target.value)})}>
              {[0, 1, 3, 5, 7].map(n => <option key={n} value={n}>
                {n === 0 ? "Só hoje" : n === 1 ? "Hoje e amanhã" : "Hoje e mais " + n + " dias"}
              </option>)}
            </select>
          </label>}
          <p>Os dias de envio e a pausa são os mesmos dos outros avisos. Funciona sem o Google Agenda.</p>
        </div>
      </div>
      <p className={styles.privacy}>Só você recebe estes avisos. Os alunos não recebem mensagens. Nomes e valores aparecem apenas dentro do Financeiro.</p>
    </article>
    <article className={styles.category + " " + styles.security} aria-label="Segurança" data-security98="">
      {heading("Segurança", "M12 2 4 5v6c0 5 3.5 8.7 8 11 4.5-2.3 8-6 8-11V5L12 2ZM8.5 12l2.5 2.5 5-5")}
      <div className={styles.securityGrid}>{securityKinds98.map(securityItem)}</div>
      <div className={styles.securityFoot}>
        {securityItem("overnight")}
        <div>
          <strong>Se a sessão terminar</strong>
          <p>Trocar a senha, remover uma chave ou desativar a proteção pode encerrar sessões. Os aparelhos com o aviso ativo podem receber um último alerta. Se o DMP desconectar você, entre novamente e reative os avisos.</p>
        </div>
      </div>
    </article>
    <p className={styles.access}>{needsAgenda && "Para os avisos da agenda, o DMP guarda uma autorização criptografada do Google. "}
      Os avisos param ao sair ou quando a sessão termina{saved.active ? " em " + expiry(saved.expiresAt) : ""}.
      {saved.active && !enabled && " Para parar todos, toque em Desligar avisos neste aparelho."}
      {needsAgenda && !saved.connected && " Para salvar sem o Google Agenda, desligue os avisos da agenda."}</p>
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
