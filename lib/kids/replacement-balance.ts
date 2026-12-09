import { kidsLessonClass, kidsClassMemberships } from "./class-history";
import { individualAbsenceDueEvents } from "./individual-absence";
import type { KidsClass, KidsData, KidsLesson } from "@/types/kids";

// DMP_KIDS_CREDITOS_TURMAS_ATIVAS_V615_20260919

export const KIDS_REPLACEMENT_BALANCE_START = "2026-08-01";

export type KidsReplacementBalanceEvent = {
  id: string;
  classId: string;
  className: string;
  date: string;
  type: "DUE" | "REPLACED";
  source: "CANCELLED_CONTRACTED" | "LEGACY_CANCELLED_CREDIT" | "INDIVIDUAL_ABSENCE" | "FIFTH_CLASS" | "INDIVIDUAL_REPLACEMENT" | "RECORDED_INDIVIDUAL_REPLACEMENT" | "LEGACY_INDIVIDUAL_REPLACEMENT";
  label: string;
  lessonId: string;
  stage?: "ANTICIPATED" | "REALIZED" | "CONSUMED_ABSENCE" | "UNCONFIRMED";
  creditIds?: string[];
};

export type KidsReplacementBalance = {
  classId: string;
  className: string;
  due: number;
  replaced: number;
  balance: number;
  events: KidsReplacementBalanceEvent[];
  // replaced retains the established balance effect; realized is confirmed attendance only.
  realized?: number; consumedAbsences?: number; anticipated?: number; unconfirmed?: number;
};

function localDateKey(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {timeZone:"America/Sao_Paulo",year:"numeric",month:"2-digit",day:"2-digit"}).format(date);
}

function effectiveStart(data: KidsData) {
  return data.semesterStart && data.semesterStart > KIDS_REPLACEMENT_BALANCE_START
    ? data.semesterStart
    : KIDS_REPLACEMENT_BALANCE_START;
}

function lessonHeld(lesson: KidsLesson, throughDate:string) {
  return lesson.status === "COMPLETED" && lesson.date <= throughDate;
}

function latestLessonPerDate(lessons: KidsLesson[]) {
  const byDate = new Map<string, KidsLesson>();
  for (const lesson of lessons) {
    const current = byDate.get(lesson.date);
    const currentUpdated = String(current?.updatedAt || "");
    const nextUpdated = String(lesson.updatedAt || "");
    if (!current || nextUpdated >= currentUpdated) byDate.set(lesson.date, lesson);
  }
  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
}

function endOfMonth(date: string) {
  const [year, month] = date.slice(0, 7).split("-").map(Number);
  return `${year}-${String(month).padStart(2, "0")}-${String(new Date(year, month, 0).getDate()).padStart(2, "0")}`;
}

function regularLessonsInMonth(data: KidsData, lesson: KidsLesson) {
  const month = lesson.date.slice(0, 7);
  return latestLessonPerDate(
    data.lessons.filter(
      (candidate) =>
        candidate.classId === lesson.classId &&
        candidate.kind !== "REPLACEMENT" &&
        candidate.date.startsWith(month),
    ),
  );
}

export function isKidsFifthMonthlyLesson(data: KidsData, lesson: KidsLesson) {
  if (lesson.kind === "REPLACEMENT" || lesson.status === "CANCELLED" || lesson.status === "HOLIDAY") return false;
  return regularLessonsInMonth(data, lesson).findIndex((candidate) => candidate.id === lesson.id) >= 4;
}

export function computeKidsClassReplacementBalance(
  data: KidsData,
  classId: string,
  throughDate = localDateKey(),
): KidsReplacementBalance {
  const group = data.classes.find((item) => item.id === classId);
  const className = group?.name || "Turma";
  if (!group) return { classId, className, due: 0, replaced: 0, balance: 0, events: [] };

  const start = effectiveStart(data);
  const regularLessons = latestLessonPerDate(
    data.lessons.filter(
      (lesson) =>
        lesson.classId === classId &&
        lesson.kind !== "REPLACEMENT" &&
        lesson.date >= start &&
        // No mês corrente a agenda inteira já é conhecida. Isso permite que a
        // 5ª ocorrência seja contabilizada desde o primeiro dia, sem gravar
        // crédito artificial nem duplicar a aula.
        lesson.date <= endOfMonth(throughDate),
    ),
  );

  const byMonth = new Map<string, KidsLesson[]>();
  for (const lesson of regularLessons) {
    const month = lesson.date.slice(0, 7);
    const bucket = byMonth.get(month) || [];
    bucket.push(lesson);
    byMonth.set(month, bucket);
  }

  const events: KidsReplacementBalanceEvent[] = [];
  for (const monthLessons of byMonth.values()) {
    monthLessons.sort((a, b) => a.date.localeCompare(b.date));
    monthLessons.forEach((lesson, index) => {
      const occurrenceClassName=kidsLessonClass(data,lesson)?.name||className;
      if (lesson.status === "CANCELLED" && lesson.replacementEligible && lesson.date <= throughDate) {
          events.push({
            id: `${classId}-${lesson.date}-due`,
            classId,
            className:occurrenceClassName,
            date: lesson.date,
            type: "DUE",
            source: "CANCELLED_CONTRACTED",
            label: "Aula regular cancelada",
            lessonId: lesson.id,
          });
        return;
      }
      if(index < 4) return;

      // O pacote mensal cobre quatro aulas. A 5ª ocorrência agendada já conta
      // desde o início do mês e vira realizada ao acontecer. Cancelamento,
      // feriado ou remoção revertem a antecipação automaticamente.
      if (lesson.status === "SCHEDULED" || lesson.status === "COMPLETED") {
        const realized = lessonHeld(lesson, throughDate);
        events.push({
          id: `${classId}-${lesson.date}-replaced`,
          classId,
          className:occurrenceClassName,
          date: lesson.date,
          type: "REPLACED",
          source: "FIFTH_CLASS",
          label: realized
            ? "5ª aula do mês · reposição realizada"
            : "5ª aula do mês · reposição antecipada",
          lessonId: lesson.id,
          stage: realized ? "REALIZED" : "ANTICIPATED",
        });
      }
    });
  }

  events.sort((a, b) => b.date.localeCompare(a.date) || a.type.localeCompare(b.type));
  const due = events.filter((item) => item.type === "DUE").length;
  const replaced = events.filter((item) => item.type === "REPLACED").length;
  return { classId, className, due, replaced, balance: replaced - due, events };
}

export function computeKidsReplacementBalances(data: KidsData, throughDate = localDateKey()) {
  return data.classes
    .map((group) => computeKidsClassReplacementBalance(data, group.id, throughDate))
    .sort((a, b) => a.className.localeCompare(b.className, "pt-BR"));
}

function replacementStage(attendance:unknown):KidsReplacementBalanceEvent["stage"] {
  return attendance === "PRESENT" ? "REALIZED" : attendance === "ABSENT" ? "CONSUMED_ABSENCE" : "UNCONFIRMED";
}

function individualReplacementEvents(data:KidsData,studentId:string,throughDate:string):KidsReplacementBalanceEvent[] {
  const start=effectiveStart(data), events=new Map<string,KidsReplacementBalanceEvent>();
  const add=(lessonId:string,date:string,attendance:unknown,source:KidsReplacementBalanceEvent["source"],fallbackClassId?:string)=>{
    if(date<start||date>throughDate||events.has(lessonId))return;
    const lesson=data.lessons.find(l=>l.id===lessonId);
    if(lesson && (!lessonHeld(lesson,throughDate)||lesson.date!==date))return;
    const external=(data.externalReplacements||[]).find(r=>`external-replacement:${r.id}`===lessonId&&r.studentId===studentId);
    if(lessonId.startsWith("external-replacement:")&&external?.status!=="ACTIVE")return;
    const group=lesson?kidsLessonClass(data,lesson):data.classes.find(c=>c.id===fallbackClassId);
    const recorded=(data.replacementUsages||[]).filter(u=>u.studentId===studentId&&u.lessonId===lessonId);
    const statuses=new Set([attendance,...recorded.map(u=>u.attendance),lesson?.attendance?.[studentId]].filter(Boolean));
    const stage=statuses.size>1?"UNCONFIRMED":replacementStage([...statuses][0]);
    const label=stage==="REALIZED" ? external ? [`Reposição realizada com outro professor: ${external.teacher}`,`Categoria ${({RED:"Vermelha",ORANGE:"Laranja",GREEN:"Verde",YELLOW:"Amarela"})[external.category]}`,external.time,external.notes].filter(Boolean).join(" · ") : "Reposição individual realizada" : stage==="CONSUMED_ABSENCE" ? "Reposição consumida · falta registrada" : "Consumo registrado · conferir presença";
    events.set(lessonId,{id:`student:${studentId}:${lessonId}:replacement`,classId:lesson?.classId||fallbackClassId||"replacement",className:external?`Outro professor · ${external.teacher}`:group?.name||lesson?.replacementName||"Aula avulsa de reposição",date,type:"REPLACED",source,label,lessonId,stage});
  };
  for(const lesson of data.lessons)if((lesson.replacementStudentIds||[]).includes(studentId)&&lessonHeld(lesson,throughDate))add(lesson.id,lesson.date,lesson.attendance?.[studentId],"INDIVIDUAL_REPLACEMENT");
  for(const usage of data.replacementUsages||[])if(usage.studentId===studentId)add(usage.lessonId,usage.date,usage.attendance,"RECORDED_INDIVIDUAL_REPLACEMENT");
  for(const credit of data.replacements||[])if(credit.studentId===studentId&&credit.status==="COMPLETED"){
    const date=credit.completedDate||credit.scheduledDate||credit.sourceDate;
    add(credit.destinationLessonId||`legacy-credit:${credit.id}`,date,credit.attendance,"LEGACY_INDIVIDUAL_REPLACEMENT",credit.classId);
  }
  return [...events.values()];
}

function preservedCancelledCreditEvents(data:KidsData,studentId:string,throughDate:string):KidsReplacementBalanceEvent[] {
  const start=effectiveStart(data),events=new Map<string,KidsReplacementBalanceEvent>();
  for(const credit of data.replacements||[]){
    if(credit.studentId!==studentId||credit.origin==="INDIVIDUAL_ABSENCE"||credit.sourceDate<start||credit.sourceDate>throughDate)continue;
    const lesson=data.lessons.find(l=>l.id===credit.sourceLessonId);
    // A persisted right survives a renamed profile or changed membership. Never infer identity from its key.
    if(lesson&&(lesson.status!=="CANCELLED"||!lesson.replacementEligible||lesson.date!==credit.sourceDate||lesson.classId!==credit.classId))continue;
    const key=credit.sourceLessonId,prior=events.get(key);
    if(prior){prior.creditIds!.push(credit.id);continue;}
    events.set(key,{id:`student:${studentId}:${key}:due`,classId:credit.classId,className:(lesson?kidsLessonClass(data,lesson):data.classes.find(c=>c.id===credit.classId))?.name||"Turma anterior",date:credit.sourceDate,type:"DUE",source:"LEGACY_CANCELLED_CREDIT",label:credit.reason||"Aula regular cancelada",lessonId:key,creditIds:[credit.id]});
  }
  return [...events.values()];
}

export function computeKidsStudentReplacementBalance(data:KidsData,studentId:string,throughDate=localDateKey()):KidsReplacementBalance {
  const memberships=data.classes.flatMap(group=>kidsClassMemberships(group,studentId).map(membership=>({group,...membership})));
  const membershipEvents=memberships.flatMap(({group,student,from,to})=>{
    const start=student.startDate||data.semesterStart||KIDS_REPLACEMENT_BALANCE_START;
    return computeKidsClassReplacementBalance(data,group.id,throughDate).events.filter(e=>e.date>=start&&e.date>=from&&e.date<to);
  });
  // Explicit completed attendance remains evidence after a membership is inactivated or moved.
  const historicalFifths=data.classes.flatMap(group=>computeKidsClassReplacementBalance(data,group.id,throughDate).events).filter(event=>{
    const lesson=data.lessons.find(item=>item.id===event.lessonId);
    return event.source==="FIFTH_CLASS"&&event.stage!=="ANTICIPATED"&&lesson&&Object.prototype.hasOwnProperty.call(lesson.attendance||{},studentId);
  });
  const collective=[...membershipEvents,...historicalFifths].map((event):KidsReplacementBalanceEvent=>{
    if(event.type==="DUE")return event;
    const lesson=data.lessons.find(l=>l.id===event.lessonId)!;
    const stage=event.stage==="ANTICIPATED"?"ANTICIPATED":replacementStage(lesson.attendance?.[studentId]);
    const label=stage==="REALIZED"?"5ª aula do mês · reposição realizada com presença":stage==="CONSUMED_ABSENCE"?"5ª aula do mês · crédito consumido por falta":stage==="ANTICIPATED"?"5ª aula do mês · crédito antecipado, presença não confirmada":"5ª aula do mês · conferir presença";
    return {...event,stage,label};
  });
  const events=[...collective,...preservedCancelledCreditEvents(data,studentId,throughDate),...individualAbsenceDueEvents(data,studentId,throughDate).filter(e=>e.date>=effectiveStart(data)),...individualReplacementEvents(data,studentId,throughDate)];
  // One occurrence per student, independently of credit key, source adapter, or class membership count.
  const unique=new Map<string,KidsReplacementBalanceEvent>();
  for(const event of events){const key=JSON.stringify([event.type,event.lessonId]);const prior=unique.get(key);if(prior?.source==="FIFTH_CLASS"&&event.type==="REPLACED")continue;unique.set(key,event);}
  const ordered=[...unique.values()].sort((a,b)=>b.date.localeCompare(a.date)||a.className.localeCompare(b.className,"pt-BR")||a.id.localeCompare(b.id));
  const due=ordered.filter(e=>e.type==="DUE").length,replaced=ordered.filter(e=>e.type==="REPLACED").length;
  const count=(stage:KidsReplacementBalanceEvent["stage"])=>ordered.filter(e=>e.type==="REPLACED"&&e.stage===stage).length;
  return {classId:`student:${studentId}`,className:"Saldo da criança",due,replaced,balance:replaced-due,events:ordered,realized:count("REALIZED"),consumedAbsences:count("CONSUMED_ABSENCE"),anticipated:count("ANTICIPATED"),unconfirmed:count("UNCONFIRMED")};
}

/** Shared chronological balance allocation; it does not persist a new link between records. */
export function kidsReplacementLedger(balance:KidsReplacementBalance){
  const order=(a:KidsReplacementBalanceEvent,b:KidsReplacementBalanceEvent)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id);
  const due=balance.events.filter(e=>e.type==="DUE").sort(order),used=balance.events.filter(e=>e.type==="REPLACED").sort(order);
  return {due,used,pending:due.slice(used.length),advance:used.slice(due.length),entries:due.map((credit,index)=>({credit,replacement:used[index],status:used[index]?(used[index].stage==="ANTICIPATED"?"ANTICIPATED" as const:"RESOLVED" as const):"PENDING" as const}))};
}

export function kidsReplacementExplanation(balance:KidsReplacementBalance){
  if(balance.realized===undefined)return "";
  return `Saldo: ${balance.due} créditos − ${balance.realized} realizadas − ${balance.consumedAbsences||0} consumidos por falta − ${balance.anticipated||0} antecipados${balance.unconfirmed?` − ${balance.unconfirmed} consumos a conferir`:""} = ${balance.balance > 0 ? `${balance.balance} créditos em adiantamento` : `${-balance.balance} a repor`}. A falta consome o crédito, mas não é presença. Antecipação não é aula realizada.`;
}

export function kidsBalanceSigned(value: number) {
  return value > 0 ? `+${value}` : String(value);
}
