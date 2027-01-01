import {pool} from "@/lib/db";
import {decryptGoogle} from "@/lib/widget/devices";
import {dailyGoogle} from "@/lib/widget/google-source";
import {calendarEventDate, getCalendarEventStudents, kidsCalendarRequest, matchCalendarEvents, normalizeName} from "@/lib/widget/home-source";
import {validWidgetDate} from "@/lib/widget/links";
import {projectAgenda94, rosterSQL, type Agenda94} from "./agenda";
import type {Start97} from "./policy";
import type {CalendarEvent, Student} from "@/types/models";
import type {KidsData} from "@/types/kids";
import {activeKidsSemester} from "@/lib/kids/semesters";
import {KIDS_HOLIDAYS, kidsInRecess} from "@/lib/kids/calendar";
import {kidsLessonClass} from "@/lib/kids/class-history";
import {isKidsFifthMonthlyLesson} from "@/lib/kids/replacement-balance";
import {projectHomeKidsEvents} from "@/lib/kids/home-calendar";
import {personalTeachingEvents, taughtBySubstitute} from "@/lib/kids/personal-teaching";
import {visibleDuringKidsBreak} from "@/lib/kids/regular-break";
import {fixedOccurrences, type FixedStore} from "@/lib/appointments/fixed";

type Agenda97 = {
  today:Agenda94; starts:Start97[]; tomorrow:boolean;
  kidsError?:boolean; appointmentsError?:boolean;
};

// Only time, category, exception and linkage fields. Never load the class
// roster, payment records, plans, photographs or calendar notes for this job.
const groupSQL = (g:string) => `'id',${g}->'id','category',${g}->'category',
  'active',${g}->'active','weekday',${g}->'weekday','startTime',${g}->'startTime',
  'endTime',${g}->'endTime','students','[]'::jsonb`;
const classesSQL = (field:string) => `(SELECT COALESCE(jsonb_agg(jsonb_build_object(
  ${groupSQL("g")},'history',(SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'from',h->'from','value',jsonb_build_object(${groupSQL("(h->'value')")})
  )), '[]'::jsonb) FROM jsonb_array_elements(g->'history') h)
)), '[]'::jsonb) FROM jsonb_array_elements(${field}) g)`;
const kidsSQL = `SELECT jsonb_build_object(
  'semesterStart',payload->'semesterStart','semesterEnd',payload->'semesterEnd',
  'classes',${classesSQL("payload->'classes'")},
  'plan68',CASE WHEN payload->'plan68'->'ready'='true'::jsonb THEN jsonb_build_object(
    'ready',true,'start',payload->'plan68'->'start','end',payload->'plan68'->'end',
    'deadline',payload->'plan68'->'deadline','classes',${classesSQL("payload->'plan68'->'classes'")}) END,
  'lessons',(SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id',l->'id','classId',l->'classId','date',l->'date','kind',l->'kind','status',l->'status',
    'updatedAt',l->'updatedAt','replacementCategory',l->'replacementCategory',
    'replacementStartTime',l->'replacementStartTime','replacementEndTime',l->'replacementEndTime',
    'classSnapshot',CASE WHEN jsonb_typeof(l->'classSnapshot')='object'
      THEN jsonb_build_object(${groupSQL("(l->'classSnapshot')")}) END,
    'teacherSubstitution',CASE WHEN jsonb_typeof(l->'teacherSubstitution')='object'
      THEN jsonb_build_object('date',l->'teacherSubstitution'->'date',
        'googleEventIds',l->'teacherSubstitution'->'googleEventIds') END
  )), '[]'::jsonb) FROM jsonb_array_elements(payload->'lessons') l
  WHERE l->>'date' BETWEEN $1 AND $2)
) AS payload FROM dmp_data WHERE id='kids_v1'`;

const fixedSQL = `SELECT jsonb_build_object('schema',payload->'schema',
  'series',(SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id',s->'id','cancelledDates',s->'cancelledDates','closedFrom',s->'closedFrom',
    'versions',(SELECT jsonb_agg(jsonb_build_object(
      'weekdays',v->'weekdays','effectiveFrom',v->'effectiveFrom','startDate',v->'startDate',
      'endDate',v->'endDate','startTime',v->'startTime','endTime',v->'endTime'
    ) ORDER BY n) FROM jsonb_array_elements(s->'versions') WITH ORDINALITY AS versions(v,n))
  )), '[]'::jsonb) FROM jsonb_array_elements(payload->'series') s)
) AS payload FROM dmp_data WHERE id='dmp_fixed_appointments_v1'`;

const zoneTime=new Intl.DateTimeFormat("sv-SE",{timeZone:"America/Sao_Paulo",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
const kidsTitle=(e:CalendarEvent)=>!!(e.kidsLesson || kidsCalendarRequest(e) ||
  /\bkids\b|^(?:bola )?(?:branc[ao]|rox[ao])$/.test(normalizeName(e.summary)));
const mirror=(e:CalendarEvent)=>!!(e as CalendarEvent & {widgetTodoistTaskId?:string}).widgetTodoistTaskId;

function kidsStarts(day:string,events:CalendarEvent[],raw:KidsData|null) {
  const data=raw ? activeKidsSemester(raw,day) : null;
  const visible=personalTeachingEvents(projectHomeKidsEvents(events,data,day),data);
  const lessons=(data?.lessons||[]).filter(l=>l.date===day).map(l=>{
    const group=kidsLessonClass(data!,l);
    const category=l.replacementCategory||group?.category;
    const time=l.replacementStartTime||group?.startTime;
    const regular=l.kind!=="REPLACEMENT";
    const open=l.status==="SCHEDULED" && !taughtBySubstitute(l) &&
      (!regular || group?.active!==false && !kidsInRecess(day) && !KIDS_HOLIDAYS.has(day));
    return {l,category,time,regular,open};
  });
  const times:number[]=[];
  for (const e of visible) {
    if (!kidsTitle(e) || !visibleDuringKidsBreak(e)) continue;
    const req=e.kidsLesson || kidsCalendarRequest(e);
    const at=Date.parse(e.start);
    const time=zoneTime.format(at);
    const category=req?.category || (/\brox[ao]\b/.test(normalizeName(e.summary)) ? "PURPLE" :
      /\bbranc[ao]\b/.test(normalizeName(e.summary)) ? "WHITE" : undefined);
    const matches=lessons.filter(i=>req?.lessonId ? i.l.id===req.lessonId : i.time===time && i.category===category);
    if (matches.length && !matches.some(i=>i.open)) continue;
    if ((kidsInRecess(day)||KIDS_HOLIDAYS.has(day)) &&
        !/\b(reposicao|reposicoes|avulsa|extra|torneio|evento)\b/.test(normalizeName(e.summary)) &&
        !matches.some(i=>!i.regular && i.open)) continue;
    times.push(at);
  }
  // As on Home, only make-ups and a saved fifth session may originate in Kids.
  // Regular classes on Google and their local mirrors count once per start.
  for(const i of lessons) {
    if (!i.open || !i.time || !i.category || (i.regular && !isKidsFifthMonthlyLesson(data!,i.l))) continue;
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(i.time)) throw Error("Horário Kids indisponível.");
    times.push(Date.parse(day+"T"+i.time+":00-03:00"));
  }
  return times;
}

export async function agenda97(day:string,googleCipher:string,includeTomorrow:boolean,includeKids:boolean,
  includeAppointments=true):Promise<Agenda97> {
  if (!validWidgetDate(day) || !googleCipher) throw Error("Agenda sem confirmação.");
  const end=includeTomorrow ? new Date(Date.parse(day+"T12:00:00Z")+86400000).toISOString().slice(0,10) : day;
  const events=(await dailyGoogle(decryptGoogle(googleCipher),day,includeTomorrow ? 2 : 1))
    .filter(e=>!e.cancelled && !mirror(e));
  const students=(await pool.query<{payload:Student[]}>(rosterSQL(includeTomorrow),includeTomorrow?[day,end]:[day])).rows[0]?.payload;
  const today=projectAgenda94(day,students,events);
  const result:Agenda97={today,starts:[],tomorrow:false};
  const times=new Map<string,Start97>();
  function add(kind:Start97["kind"],at:number,date:string) {
    if (!Number.isFinite(at)) throw Error("Horário inválido.");
    if (date!==day) {result.tomorrow=true;return;}
    const key=kind+":"+Math.floor(at/60000);
    if ((times.get(key)?.at??Infinity)>at) times.set(key,{kind,at});
  }
  const timed=events.filter(e=>!e.allDay);
  const live=matchCalendarEvents(timed,students);
  const archived=students.some(s=>s.status==="ARCHIVED")
    ? matchCalendarEvents(timed,students.map(s=>({...s,status:"ACTIVE" as const}))) : null;
  for(const [index,e] of live.entries()) {
    const date=calendarEventDate(e);
    if ((date!==day && date!==end) || kidsTitle(e)) continue;
    const people=getCalendarEventStudents(e,students);
    if (people.some(s=>s.status==="ACTIVE" && !s.sessions.some(r=>r.date===date && r.source==="ABSENCE" &&
        (!r.calendarEvent?.id || r.calendarEvent.id===e.id)))) add("personal",Date.parse(e.start),date);
    else if ((includeAppointments || date!==day) && !people.length && !archived?.[index].matchedStudentIds?.length &&
        !e.calendarRoster?.single && !e.calendarRoster?.rules.length &&
        !/^aula( sem alunos| sem participantes)?$/.test(normalizeName(e.summary)))
      add("appointment",Date.parse(e.start),date);
  }
  if (includeTomorrow && events.some(e=>e.allDay && e.start===end && e.id?.trim())) result.tomorrow=true;

  if (includeKids || includeTomorrow) try {
    const row=(await pool.query<{payload:KidsData}>(kidsSQL,[day.slice(0,7)+"-01",end])).rows[0];
    for(const date of includeTomorrow ? [day,end] : [day]) {
      if (!includeKids && date===day) continue;
      const agenda=live.filter(e=>calendarEventDate(e)===date);
      for(const at of kidsStarts(date,agenda,row?.payload||null)) add("kids",at,date);
    }
  } catch { result.kidsError=true; }
  if (includeAppointments || includeTomorrow) try {
    const data=(await pool.query<{payload:FixedStore}>(fixedSQL)).rows[0]?.payload;
    if (data) {
      if (data.schema!==1 || !Array.isArray(data.series)) throw Error("Compromissos indisponíveis.");
      for(const item of fixedOccurrences(data,day,end)) {
        if (includeAppointments || item.date!==day) add("appointment",Date.parse(item.start),item.date);
      }
    }
  } catch { result.appointmentsError=true; }
  result.starts=[...times.values()].sort((a,b)=>a.at-b.at||a.kind.localeCompare(b.kind));
  return result;
}
