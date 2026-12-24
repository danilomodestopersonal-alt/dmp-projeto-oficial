// O cadastro antigo podia guardar os dias e a hora no campo de frequência.
export const weekdays76 = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"] as const;
const dayPattern = /\b(?:seg(?:undas?)?|ter(?:cas?)?|qua(?:rtas?)?|qui(?:ntas?)?|sex(?:tas?)?|sab(?:ados?)?|dom(?:ingos?)?)(?:[- ]feiras?)?\b/g;
const timePattern = /\b([01]?\d|2[0-3])\s*(?::\s*([0-5]\d)|h(?:\s*([0-5]\d))?)\b/g;
function normalized(value: string) {
  return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

export function schedule76(trainingSchedule?: string, weeklyFrequency?: string) {
  const schedule = trainingSchedule?.trim() || "";
  const frequency = weeklyFrequency?.trim() || "";
  const legacy = !schedule && !!(normalized(frequency).match(dayPattern) || normalized(frequency).match(timePattern));
  const raw = legacy ? frequency : schedule;
  const source = normalized(raw);
  const days = new Set<number>();
  const times: string[] = [];
  let previous: number | undefined;
  let lastEnd = 0;
  const remainder = source.replace(dayPattern, (day, offset: number) => {
    const index = weekdays76.findIndex(name => normalized(name) === day.slice(0, 3));
    const separator = source.slice(lastEnd, offset).trim();
    if (previous !== undefined && (separator === "a" || separator === "ate")) {
      for (let i = previous; i !== index; i = (i + 1) % 7) days.add(i);
    }
    days.add(index);
    previous = index;
    lastEnd = offset + day.length;
    return " ";
  }).replace(timePattern, (_, h, colonMinutes, hMinutes) => {
    times.push(h.padStart(2, "0") + ":" + (colonMinutes || hMinutes || "00"));
    return " ";
  }).replace(/\b(e|a|as|ate)\b|[\s.,;/]+/g, "");

  // Só condensar uma combinação inequívoca. Horários diferentes, restrições e
  // observações mantêm o texto original visível, inclusive no celular.
  const simple = !remainder && times.length <= 1;
  const explicit = legacy ? "" : frequency;
  const count = /^(\d+)\s*(?:x|vez|vezes)\s*(?:(?:por|na|\/)\s*)?(?:semana)?$/i.exec(explicit);
  return {
    raw,
    days: weekdays76.filter((_, i) => days.has(i)),
    time: simple ? times[0] || "" : "",
    details: simple && days.size ? "" : simple && times.length ? "" : raw,
    frequency: count ? count[1] + "x por semana" : explicit || (simple && days.size ? days.size + "x por semana" : "")
  };
}
