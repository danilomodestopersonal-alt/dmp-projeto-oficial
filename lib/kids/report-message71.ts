export const defaultReportMessage = [
  "Olá, tudo bem?",
  "Encerramos as aulas do {semestre} e estou enviando o relatório individual de {aluno}, com o resumo das aulas realizadas, presenças, faltas e reposições durante o semestre.",
  "Aproveito para agradecer pela confiança e pela parceria ao longo deste ano. Foi um prazer acompanhar a evolução e o desenvolvimento de cada criança dentro das quadras.",
  "Desejo a toda a família boas férias e um ótimo final de ano!",
  "Qualquer dúvida, estou à disposição.",
  "Professor Danilo Modesto\nDS Tennis",
].join("\n\n");

const previousDefault = [
  "Olá, tudo bem?",
  "Segue o relatório individual de {aluno}, referente ao {semestre}, com as informações de frequência, aulas realizadas e reposições.",
  "Qualquer dúvida, estou à disposição!",
  "Danilo Modesto\nDS Tennis",
].join("\n\n");

// A escolha do modelo não grava nem modifica o texto personalizado salvo neste aparelho.
export function reportTemplate(saved: string | null) {
  if (!saved?.trim()) return defaultReportMessage;
  const legacy = saved.trim().replace(/\r\n/g, "\n")
    .replace(/^Olá, tudo bem\? *\u{1F60A}? *\n/u, "Olá, tudo bem?\n")
    .replace(/DS Tennis *\u{1F3BE}$/u, "DS Tennis");
  return legacy === previousDefault ? defaultReportMessage : saved;
}

export function reportText(template: string, title: string, semester: string) {
  const firstName = title.replace(/^Relatório de /, "").split(" ")[0];
  return template.replaceAll("{aluno}", () => firstName).replaceAll("{semestre}", semester);
}
