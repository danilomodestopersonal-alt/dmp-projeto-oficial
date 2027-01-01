import { selected95, selected96, securityKinds98, type Preferences94, type StudentKind95,
  type FinanceKind96, type SecurityPrefs98 } from "./policy";

// The saved review and the editable switches share their names.
export const labels: Record<StudentKind95, string> = {
  renew: "Treinos a renovar", missingPlan: "Alunos sem ficha", absences: "Faltas consecutivas",
  birthday: "Aniversariantes do dia", dueAssessment: "Próximas do vencimento",
  lateAssessment: "Avaliações atrasadas", missingAssessment: "Alunos sem avaliação"
};
export const financeLabels: Record<FinanceKind96, string> = {
  feeDue: "Mensalidades a vencer", feeLate: "Mensalidades atrasadas", received: "Pagamentos recebidos",
  billDue: "Contas a vencer", billLate: "Contas vencidas", weekly: "Resumo semanal"
};
export const eventLabels = {
  personal: "Aulas de Personal", kids: "Aulas de Tênis Kids", appointment: "Compromissos",
  tomorrow: "Agenda de amanhã", taskTimed: "Tarefas com horário", taskToday: "Tarefas de hoje",
  taskLate: "Tarefas atrasadas"
};
export type EventKind97 = keyof typeof eventLabels;
export const securityLabels: Record<keyof SecurityPrefs98, [string, string]> = {
  access: ["Novo navegador ou aparelho", "O DMP reconhece o navegador por um cookie. A primeira entrada gera um aviso. Limpar os cookies ou usar uma janela anônima pode gerar outro."],
  attempts: ["Tentativas de entrada", "Avisa após 5 tentativas sem sucesso em até 10 minutos. No máximo um aviso a cada 30 minutos."],
  key: ["Chaves de acesso", "Avisa quando alguém cadastra ou remove uma chave de acesso do DMP."],
  password: ["Troca de senha", "Avisa quando a senha do DMP muda. Depois de entrar com a nova senha, reative os avisos."],
  protection: ["Proteção de novos acessos", "Avisa quando alguém ativa ou desativa a exigência de chave para entrar ou gera novos códigos de recuperação para substituir os anteriores."],
  recovery: ["Código de recuperação", "Avisa quando alguém entra com um código de recuperação. Se o aparelho for novo, o DMP envia só este aviso."],
  overnight: ["Receber também das 21h às 5h", "Só para Segurança, no horário de Brasília. A pausa e os dias de envio continuam valendo."]
};

export const week99 = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const weekdays = [1, 2, 3, 4, 5, 6, 0];
export function days99(days: number[]) {
  const order = weekdays.filter(day => days.includes(day));
  if (order.length === 7) return "Todos os dias";
  if (order.join() === "1,2,3,4,5") return "Segunda a sexta";
  return order.map(day => week99[day]).join(", ");
}

type Choice = { title: string; when: string };
type Group = { name: string; id: string; section: string; choices: Choice[] };
const lead = (n: number) => n ? n + " min antes" : "Na hora";
const format = (s: { time: string; mode: "summary" | "separate" }) =>
  s.time + (s.mode === "summary" ? " · Resumo" : " · Por tipo");

// Count selected types, never estimate how many pushes will be delivered.
// Do not include timing controls, the night exception, or disabled categories.
export function savedReview99(p: Preferences94, active: boolean) {
  const groups: Group[] = [];
  function group(name: string, id: string, section: string) {
    const choices: Choice[] = [];
    groups.push({ name, id, section, choices });
    return (title: string, when: string) => choices.push({ title, when });
  }
  if (active) {
    const a = group("Agenda", "agenda", "94=first");
    if (p.first) a("Início do dia", p.before + " min antes da primeira aula");
    if (p.pending) a("Pendências de presença", p.after + " min após a última aula");
    const e = p.extras;
    if (e?.personal) a(eventLabels.personal, lead(e.lessonLead));
    if (e?.kids) a(eventLabels.kids, lead(e.lessonLead));
    if (e?.appointment) a(eventLabels.appointment, lead(e.appointmentLead));
    if (e?.tomorrow) a(eventLabels.tomorrow, e.tomorrowTime);
    const t = group("Lembretes", "tasks", "97=taskTimed");
    if (e?.taskTimed) t(eventLabels.taskTimed, lead(e.taskLead));
    if (e?.taskToday) t(eventLabels.taskToday, e.taskTime + " · Resumo");
    if (e?.taskLate) t(eventLabels.taskLate, e.taskTime + " · Resumo");
    const s = p.students;
    if (s) {
      const student = group("Alunos e treinos", "students", "95=renew");
      const assessment = group("Avaliações físicas", "assessments", "95=dueAssessment");
      for (const k of selected95(s)) {
        const add = k === "dueAssessment" || k === "lateAssessment" || k === "missingAssessment"
          ? assessment : student;
        add(labels[k], format(s));
      }
    }
    const f = p.finance;
    if (f) {
      const finance = group("Financeiro", "finance", "96=feeDue");
      for (const k of selected96(f)) {
        finance(financeLabels[k], (k === "weekly" ? week99[f.weekday] + " · " : "") + format(f));
      }
    }
    const sec = p.security;
    if (sec) {
      const security = group("Segurança", "security", "98=access");
      for (const k of securityKinds98) {
        if (sec[k]) security(securityLabels[k][0], sec.overnight ? "Inclusive à noite" : "Das 5h às 21h");
      }
    }
  }
  const selected = groups.filter(g => g.choices.length);
  return { groups: selected, count: selected.reduce((sum, g) => sum + g.choices.length, 0),
    days: active ? days99(p.days) : "", night: !!(active && p.security?.overnight && securityKinds98.some(k => p.security?.[k])) };
}
