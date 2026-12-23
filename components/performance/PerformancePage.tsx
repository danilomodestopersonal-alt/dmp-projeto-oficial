import {activityStreak} from "@/lib/performance-insights";
import ui from "./Workspace74.module.css";
import {DayRing74, Sign74} from "./Rings74";
import {SportIcon71} from "./Monthly71";
import {Velocity57} from "../Velocity57";
import {monthlyCards,summarySport,uniqueSessions,type SummarySport} from "../desktop/modalities";
import {activityGearId,automaticCycling,gearDisplay} from '@/lib/performance-cycling';
import type {PerformanceGear} from '@/types/performance';
import RoutineManager from "@/components/routine/RoutineManager";
import { PERFORMANCE_COMPOSITION_FIELDS, emptyCompositionFields, importPerformanceAssessment, type PerformanceCompositionField } from "@/lib/assessments/performance-fields";
import { FormEvent, useEffect, useMemo, useState } from "react";
import type {
  PerformanceActivity,
  PerformanceActivityType,
  PerformanceCyclingKind,
  PerformanceAssessment,
  PerformanceData,
  PerformanceGoal,
  PerformanceGoalMetric,
  PerformanceGoalPeriod,
  PerformanceStrengthExercise,
  PerformanceStrengthSystem,
  PerformanceTennisKind,
} from "@/types/performance";
import styles from "./PerformancePage.module.css";
import PerformanceSummaryInsights,{PerformanceStreak} from "./PerformanceSummaryInsights";
import PerformanceEvolution from "./PerformanceEvolution";
import AssessmentInsights from "@/components/assessments/AssessmentInsights";
import StravaBikes from "./StravaBikes";
import StravaSyncCard from "./StravaSyncCard";

type Tab = "routine" | "summary" | "activities" | "goals" | "assessments" | "records";
type Modal = "activity" | "goal" | "assessment" | null;

type ActivityForm = {
  id?: string;
  date: string;
  type: PerformanceActivityType;
  cyclingKind: PerformanceCyclingKind;
  cyclingMode?: "MANUAL" | "AUTO";
  title: string;
  distanceKm: string;
  durationMinutes: string;
  elevationMeters: string;
  calories: string;
  strengthExercises: PerformanceStrengthExercise[];
  strengthSystem: PerformanceStrengthSystem;
  tennisKind: PerformanceTennisKind;
  tennisOpponent: string;
  tennisScore: string;
  notes: string;
};

type GoalForm = {
  id?: string;
  period: PerformanceGoalPeriod;
  year: string;
  month: string;
  activityType: "ALL" | PerformanceActivityType;
  metric: PerformanceGoalMetric;
  target: string;
};

type AssessmentForm = Record<PerformanceCompositionField,string> & {
  id?: string;
  date: string;
  weightKg: string;
  bodyFatPercent: string;
  muscleMassKg: string;
  waistCm: string;
  abdomenCm: string;
  chestCm: string;
  armCm: string;
  thighCm: string;
  notes: string;
};

const EMPTY_DATA: PerformanceData = {
  version: 1,
  activities: [],
  goals: [],
  assessments: [],
  records: [],
};

const ACTIVITY_LABELS: Record<PerformanceActivityType, string> = {
  CYCLING: "Ciclismo",
  STRENGTH: "Musculação",
  PILATES: "Pilates",
  RUNNING: "Corrida",
  TENNIS: "Tênis",
  OTHER: "Outro",
};

const ACTIVITY_ICONS: Record<PerformanceActivityType, string> = {
  CYCLING: "🚴",
  STRENGTH: "",
  PILATES: "🤸",
  RUNNING: "🏃",
  TENNIS: "🎾",
  OTHER: "⚡",
};

function DmpActivityIcon({type}:{type:SummarySport}) {
  if(type==="UNRESOLVED")return <b aria-hidden="true">?</b>;
  if(type==="SPINNING")return <Velocity57/>;
  if(type === "STRENGTH") {
    return <svg className={styles.dmpDumbbellIcon} viewBox="0 0 36 24" aria-hidden="true" focusable="false">
      <rect x="2" y="7" width="4" height="10" rx="1.4"/>
      <rect x="7" y="5" width="4" height="14" rx="1.5"/>
      <rect x="11" y="10.5" width="14" height="3" rx="1.5"/>
      <rect x="25" y="5" width="4" height="14" rx="1.5"/>
      <rect x="30" y="7" width="4" height="10" rx="1.4"/>
    </svg>;
  }
  return <span className={styles.dmpActivityEmoji}>{ACTIVITY_ICONS[type]}</span>;
}

// DMP_PERFORMANCE_SEM_METAS_ICONES_20260917

const CYCLING_KIND_OPTIONS: { value: PerformanceCyclingKind; label: string }[] = [
  { value: "SPEED", label: "Speed / estrada" },
  { value: "MTB", label: "MTB" },
  { value: "INDOOR", label: "Spinning / Bike indoor" },
  { value: "OTHER", label: "Outro / não definido" },
];

function cyclingKindLabel(value?: PerformanceCyclingKind | null) {
  return CYCLING_KIND_OPTIONS.find(option => option.value === value)?.label || "Não definido";
}

const STRENGTH_SYSTEM_OPTIONS: { value: PerformanceStrengthSystem; label: string }[] = [
  { value: "TRADITIONAL", label: "Tradicional" },
  { value: "B7", label: "B7" },
  { value: "BISET", label: "Bi-set" },
  { value: "TRISET", label: "Tri-set" },
  { value: "CIRCUIT", label: "Circuito" },
  { value: "DROP_SET", label: "Drop-set" },
  { value: "REST_PAUSE", label: "Rest-pause" },
  { value: "PYRAMID", label: "Pirâmide" },
  { value: "OTHER", label: "Outro" },
];

function strengthSystemLabel(value?: PerformanceStrengthSystem | null) {
  return STRENGTH_SYSTEM_OPTIONS.find(option => option.value === value)?.label || "";
}

const METRIC_LABELS: Record<PerformanceGoalMetric, string> = {
  DISTANCE_KM: "Distância",
  DURATION_MINUTES: "Tempo",
  ELEVATION_METERS: "Altimetria",
  ACTIVITIES: "Treinos",
};

const MONTHS = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

function localToday() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function uid() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `perf-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function toNumber(value: string) {
  if (!value.trim()) return null;
  const parsed = Number(value.replace(",", "."));
  return Number.isFinite(parsed) ? parsed : null;
}

function fmtDate(value: string) {
  const [year, month, day] = value.split("-");
  return `${day}/${month}/${year}`;
}

function fmtHours(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = Math.round(minutes % 60);
  if (!hours) return `${rest} min`;
  return rest ? `${hours}h ${rest}min` : `${hours}h`;
}

function fmtNumber(value: number, decimals = 0) {
  return value.toLocaleString("pt-BR", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function emptyActivity(): ActivityForm {
  return {
    date: localToday(),
    type: "CYCLING",
    cyclingKind: "SPEED",
    title: "",
    distanceKm: "",
    durationMinutes: "",
    elevationMeters: "",
    calories: "",
    strengthExercises: [emptyStrengthExercise()],
    strengthSystem: "TRADITIONAL",
    tennisKind: "TRAINING",
    tennisOpponent: "",
    tennisScore: "",
    notes: "",
  };
}

function emptyStrengthExercise(): PerformanceStrengthExercise {
  return { id: uid(), block: "", name: "", sets: "", reps: "", load: "", notes: "" };
}
function normalizeStrengthVoice(value:string){
  return value
    .toLocaleLowerCase("pt-BR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g,"")
    .replace(/[^a-z0-9\s]/g," ")
    .replace(/\s+/g," ")
    .trim();
}
function detectStrengthSystem(text:string):PerformanceStrengthSystem|null{
  const value=normalizeStrengthVoice(text);
  if(/\bb7\b/.test(value))return"B7";
  if(/\btri set\b|\btriset\b/.test(value))return"TRISET";
  if(/\bbi set\b|\bbiset\b/.test(value))return"BISET";
  if(/\bcircuito\b/.test(value))return"CIRCUIT";
  if(/\bdrop set\b|\bdropset\b/.test(value))return"DROP_SET";
  if(/\brest pause\b/.test(value))return"REST_PAUSE";
  if(/\bpiramide\b/.test(value))return"PYRAMID";
  if(/\bconvencional\b|\btradicional\b/.test(value))return"TRADITIONAL";
  return null;
}
function extractStrengthFocus(rawText:string){
  const match=rawText.match(/\bobjetivo\s*:\s*(.+?)(?=(?:\r?\n|[.;])|(?:\s*[,;\-–—]?\s*(?:sistema|protocolo|bloco)\b)|$)/i);
  if(!match)return{focus:"",text:rawText};
  const focus=match[1].trim().replace(/^[\s,;:.\-–—]+|[\s,;:.\-–—]+$/g,"");
  const text=(rawText.slice(0,match.index)+rawText.slice((match.index||0)+match[0].length))
    .replace(/^[\s,;:.\-–—]+/,"")
    .trim();
  return{focus,text};
}
function organizeStrengthTranscript(rawText:string,system:PerformanceStrengthSystem):PerformanceStrengthExercise[]{
  const numberWords:Record<string,string>={
    "um":"1","uma":"1","dois":"2","duas":"2","tres":"3","três":"3",
    "quatro":"4","cinco":"5","seis":"6","sete":"7","oito":"8","nove":"9",
    "dez":"10","onze":"11","doze":"12","treze":"13","quatorze":"14",
    "catorze":"14","quinze":"15","dezesseis":"16","dezessete":"17",
    "dezoito":"18","dezenove":"19","vinte":"20"
  };

  let text=rawText
    .replace(/\r\n?/g,"\n")
    .replace(/\b(?:sistema|protocolo)\s*:?\s*(?:convencional|tradicional|b7|bi[- ]?set|tri[- ]?set|circuito|drop[- ]?set|rest[- ]?pause|pir[aâ]mide|outro)[.,;:]?/gi,"")
    .trim();

  text=text.replace(
    /\b(um|uma|dois|duas|tres|três|quatro|cinco|seis|sete|oito|nove|dez|onze|doze|treze|quatorze|catorze|quinze|dezesseis|dezessete|dezoito|dezenove|vinte)\b/gi,
    value=>numberWords[value.toLocaleLowerCase("pt-BR")]||value
  );

  text=text
    .replace(/\s*[;|]+\s*/g,"\n")
    .replace(/\s*[.!?]+\s+(?=[A-Za-zÀ-ÿ])/g,"\n")
    .replace(/\s+(?=bloco\s+\d+\b)/gi,"\n")
    .replace(/\b(?:próximo exercício|proximo exercicio|novo exercício|novo exercicio)\b/gi,"\n")
    .replace(/\n{2,}/g,"\n");

  const output:PerformanceStrengthExercise[]=[];
  let currentBlock="";

  for(const rawLine of text.split(/\n+/)){
    let line=rawLine.trim();
    if(!line)continue;

    const blockMatch=line.match(/^bloco\s+(\d+)\s*[:\-–—]?\s*(.*)$/i);
    if(blockMatch){
      currentBlock=`Bloco ${blockMatch[1]}`;
      line=(blockMatch[2]||"").trim();
      if(!line)continue;
    }

    line=line.replace(/^\s*(?:\d+\s*[.)\-:]|[-•])\s*/,"").trim();
    if(!line)continue;

    let prescription=line.match(/\b(\d+)\s*[x×]\s*(\d+|f|falha)\b/i);
    if(!prescription){
      prescription=line.match(/\b(\d+)\s*s[eé]ries?\s*(?:de\s*)?(\d+|f|falha)\b/i);
    }
    if(!prescription){
      const failure=line.match(/\b(\d+)\s*s[eé]ries?\s*(?:at[eé]\s*a\s*)?falha\b/i);
      if(failure)prescription=[failure[0],failure[1],"F"] as RegExpMatchArray;
    }

    if(!prescription){
      output.push({
        id:uid(),
        block:currentBlock,
        name:line.replace(/^[\s,;:.\-–—•]+|[\s,;:.\-–—•]+$/g,"").trim(),
        sets:"",
        reps:"",
        load:"",
        notes:""
      });
      continue;
    }

    const prescriptionIndex=prescription.index||0;
    const name=line
      .slice(0,prescriptionIndex)
      .replace(/^[\s,;:.\-–—•]+|[\s,;:.\-–—•]+$/g,"")
      .trim();

    const tail=line
      .slice(prescriptionIndex+prescription[0].length)
      .replace(/^[\s,;:.\-–—•]+/,"")
      .trim();

    let load="";
    let notes="";
    const loadMatch=tail.match(/^(\d+(?:[.,]\d+)?)\s*(?:kg|quilos?|kilos?)\b(?:\s*(?:de\s*cada\s*lado|cada\s*lado))?/i);

    if(loadMatch){
      load=`${loadMatch[1].replace(",",".")} kg${/cada\s*lado/i.test(loadMatch[0])?" de cada lado":""}`;
      notes=tail.slice(loadMatch[0].length).replace(/^[\s,;:.\-–—•]+/,"").trim();
    }else{
      notes=tail;
    }

    output.push({
      id:uid(),
      block:currentBlock,
      name:name||`Exercício ${output.length+1}`,
      sets:prescription[1]||"",
      reps:/^(?:f|falha)$/i.test(prescription[2]||"")?"F":prescription[2]||"",
      load,
      notes
    });
  }

  const automaticSize=system==="B7"||system==="BISET"?2:system==="TRISET"?3:0;
  if(automaticSize){
    return output.map((exercise,index)=>({
      ...exercise,
      block:exercise.block?.trim()||`Bloco ${Math.floor(index/automaticSize)+1}`
    }));
  }
  if(system==="CIRCUIT"){
    return output.map(exercise=>({...exercise,block:exercise.block?.trim()||"Bloco 1"}));
  }
  return output;
}

function emptyGoal(): GoalForm {
  const now = new Date();
  return {
    period: "MONTHLY",
    year: String(now.getFullYear()),
    month: String(now.getMonth() + 1),
    activityType: "ALL",
    metric: "DISTANCE_KM",
    target: "",
  };
}

function emptyAssessment(): AssessmentForm {
  return {
    ...emptyCompositionFields(),
    date: localToday(),
    weightKg: "",
    bodyFatPercent: "",
    muscleMassKg: "",
    waistCm: "",
    abdomenCm: "",
    chestCm: "",
    armCm: "",
    thighCm: "",
    notes: "",
  };
}

export default function PerformancePage({wideWorkspace=false,openActivityId}:{wideWorkspace?:boolean;openActivityId?:string|null}) {
  const [data, setData] = useState<PerformanceData>(EMPTY_DATA);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [consultSport,setConsultSport]=useState<SummarySport|null>(null);
  const [selectedId,setSelectedId]=useState<string|null>(null);
  const [recordSport,setRecordSport]=useState<SummarySport|"ALL">("ALL");
  const [consultMonth,setConsultMonth]=useState<string|null>(null);
  const [tab, setTab] = useState<Tab>("summary");
  useEffect(()=>{if(sessionStorage.getItem("dmp.performance.openRoutine")==="1"){sessionStorage.removeItem("dmp.performance.openRoutine");setTab("routine");}},[]);
  const [modal, setModal] = useState<Modal>(null);
  const [activityForm, setActivityForm] = useState<ActivityForm>(emptyActivity());
  const [strengthTranscript,setStrengthTranscript]=useState("");
  const [strengthListening,setStrengthListening]=useState(false);
  const [goalForm, setGoalForm] = useState<GoalForm>(emptyGoal());
  const [assessmentText,setAssessmentText]=useState("");
  const [assessmentTextMessage,setAssessmentTextMessage]=useState("");
  const [assessmentForm, setAssessmentForm] = useState<AssessmentForm>(emptyAssessment());
  const [filterType, setFilterType] = useState<"ALL" | PerformanceActivityType>("ALL");
  const [filterCyclingKind, setFilterCyclingKind] = useState<"ALL" | PerformanceCyclingKind>("ALL");
  const [filterYear, setFilterYear] = useState(String(new Date().getFullYear()));
  const [detailActivity, setDetailActivity] = useState<PerformanceActivity | null>(null);
  const [performanceCalendar, setPerformanceCalendar] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() + 1 };
  });
  const [selectedCalendarWeek,setSelectedCalendarWeek]=useState<string|null>(null); // DMP_PERFORMANCE_SEMANA_CLICAVEL_20260916

  useEffect(() => {
    void loadData();
  }, []);

  useEffect(() => {
    if(!openActivityId || !data.activities.length)return;
    const target=data.activities.find(activity=>activity.id===openActivityId);
    if(target){
      setTab("activities");
      setDetailActivity(target);
    }
  },[openActivityId,data.activities]);

  async function loadData() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/performance", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || "Falha ao carregar Performance.");
      const incoming = result.data ?? EMPTY_DATA;

      if(result.updatedAt){
        window.sessionStorage.setItem(
          "dmp_performance_cloud_updated_at",
          String(result.updatedAt)
        );
      }else{
        window.sessionStorage.removeItem(
          "dmp_performance_cloud_updated_at"
        );
      }

      setData({ ...EMPTY_DATA, ...incoming });
    } catch (err) {
      console.error(err);
      setError("Não foi possível carregar o Performance. Os outros módulos do DMP não foram afetados.");
    } finally {
      setLoading(false);
    }
  }

  async function persist(next: PerformanceData) {
    setSaving(true);
    setError("");
    try {
      const expected =
        window.sessionStorage.getItem(
          "dmp_performance_cloud_updated_at"
        ) || "";

      const headers: Record<string,string> = {
        "Content-Type": "application/json",
      };

      if(expected){
        headers["X-DMP-Expected-Updated-At"] = expected;
      }

      const response = await fetch("/api/performance", {
        method: "PUT",
        headers,
        body: JSON.stringify(next),
      });

      const result = await response.json();

      if(response.status === 409){
        setError(
          "O Performance foi alterado em outra aba ou dispositivo. Esta gravação foi bloqueada para proteger os dados. Atualize a página antes de continuar."
        );
        return false;
      }

      if (!response.ok || !result.ok) {
        throw new Error(
          result.error || "Falha ao salvar Performance."
        );
      }

      if(result.updatedAt){
        window.sessionStorage.setItem(
          "dmp_performance_cloud_updated_at",
          String(result.updatedAt)
        );
      }

      setData(next);
      return true;
    } catch (err) {
      console.error(err);
      setError("Não foi possível salvar. Tente novamente.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;

  const calendarYear = performanceCalendar.year;
  const calendarMonth = performanceCalendar.month;
  const calendarMonthKey = `${calendarYear}-${String(calendarMonth).padStart(2, "0")}`;
  const wideSummary=tab==="summary";
  const sportLabels={...ACTIVITY_LABELS,SPINNING:"Spinning",UNRESOLVED:"Bike a confirmar"};
  const sportKeys=Object.keys(wideSummary?sportLabels:ACTIVITY_LABELS) as SummarySport[];
  const sportOf=(activity:PerformanceActivity)=>wideSummary?summarySport(activity,data.gears):activity.type;
  const summaryRows=useMemo(()=>wideSummary?uniqueSessions(data.activities):data.activities,[wideSummary,data.activities]);
  const calendarActivities = useMemo(
    () => summaryRows.filter(activity => activity.date.startsWith(calendarMonthKey)),
    [summaryRows, calendarMonthKey]
  );
  const calendarDays = useMemo(() => {
    const firstDay = new Date(calendarYear, calendarMonth - 1, 1);
    const daysInMonth = new Date(calendarYear, calendarMonth, 0).getDate();
    const leading = (firstDay.getDay() + 6) % 7;
    const cells: Array<{ day:number; date:string; activities:PerformanceActivity[] } | null> = [];

    for (let index = 0; index < leading; index += 1) cells.push(null);

    for (let day = 1; day <= daysInMonth; day += 1) {
      const date = `${calendarYear}-${String(calendarMonth).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      cells.push({
        day,
        date,
        activities: calendarActivities.filter(activity => activity.date === date),
      });
    }

    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [calendarActivities, calendarMonth, calendarYear]);
  const calendarLegendTypes=Array.from(new Set(calendarActivities.map(sportOf)));


  function movePerformanceCalendar(delta:number) {
    setSelectedCalendarWeek(null);
    setPerformanceCalendar(current => {
      const date = new Date(current.year, current.month - 1 + delta, 1);
      return { year: date.getFullYear(), month: date.getMonth() + 1 };
    });
  }

  const monthActivities = calendarActivities;

  const yearActivities = useMemo(
    () => summaryRows.filter(a => a.date.startsWith(`${wideWorkspace&&wideSummary?calendarYear:currentYear}-`)),
    [summaryRows, calendarYear, currentYear, wideSummary, wideWorkspace]
  );

  const monthTotals = useMemo(() => summarize(monthActivities), [monthActivities]);
  const yearTotals = useMemo(() => summarize(yearActivities), [yearActivities]);
  const monthByType = sportKeys
      .map(type => {
        const activities = monthActivities.filter(activity => sportOf(activity) === type);
        return {
          type,
          count: activities.length,
          distance: activities.reduce((total, activity) => total + (activity.distanceKm || 0), 0),
        };
      })
      .filter(item => item.count > 0);

  const monthlySeries = useMemo(() => {
    const output = Array.from({ length: 12 }, (_, index) => ({
      month: index + 1,
      km: 0,
      minutes: 0,
      elevation: 0,
      count: 0,
    }));
    yearActivities.forEach(activity => {
      const month = Number(activity.date.slice(5, 7));
      const item = output[month - 1];
      if (!item) return;
      item.km += activity.distanceKm || 0;
      item.minutes += activity.durationMinutes || 0;
      item.elevation += activity.elevationMeters || 0;
      item.count += 1;
    });
    return output;
  }, [yearActivities]);

  const recordRows=useMemo(()=>recordSport==="ALL"?data.activities:
    data.activities.filter(a=>summarySport(a,data.gears)===recordSport),[recordSport,data.activities,data.gears]);
  const derivedRecords = useMemo(() => {
    const withDistance = recordRows.filter(a => (a.distanceKm || 0) > 0).sort((a, b) => (b.distanceKm || 0) - (a.distanceKm || 0));
    const withDuration = recordRows.filter(a => (a.durationMinutes || 0) > 0).sort((a, b) => (b.durationMinutes || 0) - (a.durationMinutes || 0));
    const withElevation = recordRows.filter(a => (a.elevationMeters || 0) > 0).sort((a, b) => (b.elevationMeters || 0) - (a.elevationMeters || 0));
    return {
      distance: withDistance[0],
      duration: withDuration[0],
      elevation: withElevation[0],
    };
  }, [recordRows]);

  const filteredActivities = useMemo(() => {
    return [...data.activities]
      .filter(activity => filterType === "ALL" || activity.type === filterType)
      .filter(activity => filterType !== "CYCLING" || filterCyclingKind === "ALL" || activity.cyclingKind === filterCyclingKind)
      .filter(activity => !filterYear || activity.date.startsWith(`${filterYear}-`))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [data.activities, filterType, filterCyclingKind, filterYear]);

  const latestAssessment = [...data.assessments].sort((a, b) => b.date.localeCompare(a.date))[0];

  const activeGoals = useMemo(() => {
    return [...data.goals].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [data.goals]);

  function goalProgress(goal: PerformanceGoal) {
    const scoped = data.activities.filter(activity => {
      if (goal.activityType && activity.type !== goal.activityType) return false;
      if (!activity.date.startsWith(`${goal.year}-`)) return false;
      if (goal.period === "MONTHLY") {
        return activity.date.startsWith(`${goal.year}-${String(goal.month || 1).padStart(2, "0")}`);
      }
      return true;
    });
    const summary = summarize(scoped);
    const value = goal.metric === "DISTANCE_KM" ? summary.distance
      : goal.metric === "DURATION_MINUTES" ? summary.minutes
      : goal.metric === "ELEVATION_METERS" ? summary.elevation
      : summary.count;
    return { value, percent: goal.target > 0 ? Math.min(100, Math.round((value / goal.target) * 100)) : 0 };
  }

  function stopStrengthVoice(){
    const voiceWindow=window as any;
    voiceWindow.__dmpPerformanceShouldListen=false;
    const recognition=voiceWindow.__dmpPerformanceRecognition;
    if(recognition){
      recognition.onend=null;
      try{recognition.stop();}catch{}
    }
    voiceWindow.__dmpPerformanceRecognition=null;
    voiceWindow.__dmpPerformanceLastFinal="";
    voiceWindow.__dmpPerformanceLastAt=0;
    setStrengthListening(false);
  }
  function listenStrengthWorkout(){
    const SpeechRecognition=(window as any).SpeechRecognition||(window as any).webkitSpeechRecognition;
    if(!SpeechRecognition){
      alert("O reconhecimento de voz não está disponível neste navegador. Use o campo de texto.");
      return;
    }

    const voiceWindow=window as any;
    if(voiceWindow.__dmpPerformanceShouldListen){
      stopStrengthVoice();
      return;
    }

    voiceWindow.__dmpPerformanceShouldListen=true;

    const normalizeVoice=(value:string)=>normalizeStrengthVoice(value);
    const appendUnique=(current:string,incoming:string)=>{
      const clean=incoming.replace(/\s+/g," ").trim();
      if(!clean)return current;
      const now=Date.now();
      const normalized=normalizeVoice(clean);
      const last=String(voiceWindow.__dmpPerformanceLastFinal||"");
      const lastNormalized=normalizeVoice(last);
      const lastAt=Number(voiceWindow.__dmpPerformanceLastAt||0);

      if(lastNormalized&&now-lastAt<3500&&normalized===lastNormalized){
        voiceWindow.__dmpPerformanceLastAt=now;
        return current;
      }
      voiceWindow.__dmpPerformanceLastFinal=clean;
      voiceWindow.__dmpPerformanceLastAt=now;
      return `${current.trim()} ${clean}`.trim();
    };

    const start=()=>{
      if(!voiceWindow.__dmpPerformanceShouldListen)return;
      const recognition=new SpeechRecognition();
      voiceWindow.__dmpPerformanceRecognition=recognition;
      recognition.lang="pt-BR";
      recognition.continuous=true;
      recognition.interimResults=false;
      recognition.maxAlternatives=1;

      recognition.onstart=()=>setStrengthListening(true);
      recognition.onresult=(event:any)=>{
        for(let i=event.resultIndex||0;i<event.results.length;i++){
          if(event.results[i]?.isFinal===false)continue;
          const spoken=String(event.results[i]?.[0]?.transcript||"").trim();
          if(spoken)setStrengthTranscript(current=>appendUnique(current,spoken));
        }
      };
      recognition.onerror=(event:any)=>{
        if(["not-allowed","service-not-allowed","audio-capture"].includes(event.error)){
          stopStrengthVoice();
        }
      };
      recognition.onend=()=>{
        voiceWindow.__dmpPerformanceRecognition=null;
        if(voiceWindow.__dmpPerformanceShouldListen)window.setTimeout(start,350);
        else setStrengthListening(false);
      };

      try{recognition.start();}
      catch{
        if(voiceWindow.__dmpPerformanceShouldListen)window.setTimeout(start,350);
      }
    };

    start();
  }
  function organizeStrengthFromVoice(){
    const raw=strengthTranscript.trim();
    if(!raw)return;

    const extracted=extractStrengthFocus(raw);
    const detected=detectStrengthSystem(extracted.text)||activityForm.strengthSystem;
    const parsed=organizeStrengthTranscript(extracted.text,detected);

    setActivityForm(current=>({
      ...current,
      type:"STRENGTH",
      title:current.title.trim()?current.title:(extracted.focus||"Musculação"),
      strengthSystem:detected,
      strengthExercises:parsed.length?parsed:current.strengthExercises,
    }));
  }
  function openNewActivity() {
    stopStrengthVoice();
    setStrengthTranscript("");
    setActivityForm(emptyActivity());
    setModal("activity");
  }

  function openEditActivity(activity: PerformanceActivity) {
    setActivityForm({
      id: activity.id,
      date: activity.date,
      type: activity.type,
      cyclingKind: activity.cyclingKind || "OTHER",
      title: activity.title,
      distanceKm: activity.distanceKm?.toString() || "",
      durationMinutes: activity.durationMinutes?.toString() || "",
      elevationMeters: activity.elevationMeters?.toString() || "",
      calories: activity.calories?.toString() || "",
      strengthExercises: activity.strengthExercises?.length
        ? activity.strengthExercises.map(item => ({ ...item }))
        : [emptyStrengthExercise()],
      strengthSystem: activity.strengthSystem || "TRADITIONAL",
      tennisKind: activity.tennisKind || "TRAINING",
      tennisOpponent: activity.tennisOpponent || "",
      tennisScore: activity.tennisScore || "",
      notes: activity.notes || "",
    });
    stopStrengthVoice();
    setStrengthTranscript("");
    setModal("activity");
  }

  async function submitActivity(event: FormEvent) {
    event.preventDefault();
    if (!activityForm.date || !activityForm.title.trim()) return;
    const timestamp = new Date().toISOString();
    const existing = activityForm.id ? data.activities.find(a => a.id === activityForm.id) : null;
    const activity: PerformanceActivity = {
      ...existing,
      id: existing?.id || uid(),
      date: activityForm.date,
      type: activityForm.type,
      ...(activityForm.type==='CYCLING'?(activityForm.cyclingMode==='AUTO'?automaticCycling(existing?.stravaSportType,data.gears?.find(g=>g.id===activityGearId(existing||{}))):{cyclingKind:activityForm.cyclingKind,cyclingKindSource:activityForm.cyclingMode==='MANUAL'||!existing?'MANUAL':existing.cyclingKindSource||'LEGACY'}):{cyclingKind:null}),
      title: activityForm.title.trim(),
      distanceKm: toNumber(activityForm.distanceKm),
      durationMinutes: toNumber(activityForm.durationMinutes),
      elevationMeters: toNumber(activityForm.elevationMeters),
      calories: toNumber(activityForm.calories),
      strengthExercises: activityForm.type === "STRENGTH"
        ? activityForm.strengthExercises.filter(item => item.name.trim()).map(item => ({
            ...item,
            name: item.name.trim(),
            sets: item.sets.trim(),
            reps: item.reps.trim(),
            load: item.load.trim(),
            block: item.block?.trim() || "",
            notes: item.notes?.trim() || "",
          }))
        : undefined,
      strengthSystem: activityForm.type === "STRENGTH" ? activityForm.strengthSystem : null,
      tennisKind: activityForm.type === "TENNIS" ? activityForm.tennisKind : null,
      tennisOpponent: activityForm.type === "TENNIS" && activityForm.tennisKind === "MATCH" ? activityForm.tennisOpponent.trim() || null : null,
      tennisScore: activityForm.type === "TENNIS" && activityForm.tennisKind === "MATCH" ? activityForm.tennisScore.trim() || null : null,
      notes: activityForm.notes.trim() || undefined,
      source: existing?.source || "MANUAL",
      externalId: existing?.externalId || null,
      createdAt: existing?.createdAt || timestamp,
      updatedAt: timestamp,
    };
    const activities = existing
      ? data.activities.map(item => item.id === activity.id ? activity : item)
      : [activity, ...data.activities];
    if (await persist({ ...data, activities })) {
      stopStrengthVoice();
      setStrengthTranscript("");
      setModal(null);
    }
  }

  async function deleteActivity(id: string) {
    if (!window.confirm("Excluir esta atividade?")) return;
    await persist({ ...data, activities: data.activities.filter(item => item.id !== id) });
  }

  function openNewGoal() {
    setGoalForm(emptyGoal());
    setModal("goal");
  }

  function openEditGoal(goal: PerformanceGoal) {
    setGoalForm({
      id: goal.id,
      period: goal.period,
      year: String(goal.year),
      month: String(goal.month || currentMonth),
      activityType: goal.activityType || "ALL",
      metric: goal.metric,
      target: String(goal.target),
    });
    setModal("goal");
  }

  async function submitGoal(event: FormEvent) {
    event.preventDefault();
    const target = toNumber(goalForm.target);
    if (!target || target <= 0) return;
    const timestamp = new Date().toISOString();
    const existing = goalForm.id ? data.goals.find(g => g.id === goalForm.id) : null;
    const goal: PerformanceGoal = {
      id: existing?.id || uid(),
      year: Number(goalForm.year),
      month: goalForm.period === "MONTHLY" ? Number(goalForm.month) : null,
      period: goalForm.period,
      activityType: goalForm.activityType === "ALL" ? null : goalForm.activityType,
      metric: goalForm.metric,
      target,
      createdAt: existing?.createdAt || timestamp,
      updatedAt: timestamp,
    };
    const goals = existing ? data.goals.map(g => g.id === goal.id ? goal : g) : [goal, ...data.goals];
    if (await persist({ ...data, goals })) setModal(null);
  }

  async function deleteGoal(id: string) {
    if (!window.confirm("Excluir esta meta?")) return;
    await persist({ ...data, goals: data.goals.filter(item => item.id !== id) });
  }

  function openNewAssessment() {
    setAssessmentText(""); setAssessmentTextMessage("");
    setAssessmentForm(emptyAssessment());
    setModal("assessment");
  }

  function openEditAssessment(item: PerformanceAssessment) {
    setAssessmentText(""); setAssessmentTextMessage("");
    setAssessmentForm({
      ...Object.fromEntries(PERFORMANCE_COMPOSITION_FIELDS.map(([key])=>[key,item[key]?.toString() || ""])) as Record<PerformanceCompositionField,string>,
      id: item.id,
      date: item.date,
      weightKg: item.weightKg?.toString() || "",
      bodyFatPercent: item.bodyFatPercent?.toString() || "",
      muscleMassKg: item.muscleMassKg?.toString() || "",
      waistCm: item.waistCm?.toString() || "",
      abdomenCm: item.abdomenCm?.toString() || "",
      chestCm: item.chestCm?.toString() || "",
      armCm: item.armCm?.toString() || "",
      thighCm: item.thighCm?.toString() || "",
      notes: item.notes || "",
    });
    setModal("assessment");
  }

  function organizeAssessmentText() {
    if(!assessmentText.trim()){setAssessmentTextMessage("Cole os dados da avaliação antes de organizar.");return;}
    const imported=importPerformanceAssessment(assessmentText);
    const count=Object.keys(imported).length;
    if(!count){setAssessmentTextMessage("Não encontrei dados reconhecíveis nesse texto.");return;}
    setAssessmentForm(current=>({...current,...imported}));
    setAssessmentTextMessage(`${count} dados organizados. Revise os campos abaixo antes de salvar.`);
  }
  async function submitAssessment(event: FormEvent) {
    event.preventDefault();
    if (!assessmentForm.date) return;
    const timestamp = new Date().toISOString();
    const existing = assessmentForm.id ? data.assessments.find(a => a.id === assessmentForm.id) : null;
    const item: PerformanceAssessment = {
      id: existing?.id || uid(),
      ...Object.fromEntries(PERFORMANCE_COMPOSITION_FIELDS.map(([key])=>[key,toNumber(assessmentForm[key])])),
      date: assessmentForm.date,
      weightKg: toNumber(assessmentForm.weightKg),
      bodyFatPercent: toNumber(assessmentForm.bodyFatPercent),
      muscleMassKg: toNumber(assessmentForm.muscleMassKg),
      waistCm: toNumber(assessmentForm.waistCm),
      abdomenCm: toNumber(assessmentForm.abdomenCm),
      chestCm: toNumber(assessmentForm.chestCm),
      armCm: toNumber(assessmentForm.armCm),
      thighCm: toNumber(assessmentForm.thighCm),
      notes: assessmentForm.notes.trim() || undefined,
      createdAt: existing?.createdAt || timestamp,
      updatedAt: timestamp,
    };
    const assessments = existing ? data.assessments.map(a => a.id === item.id ? item : a) : [item, ...data.assessments];
    if (await persist({ ...data, assessments })) setModal(null);
  }

  async function deleteAssessment(id: string) {
    if (!window.confirm("Excluir esta avaliação?")) return;
    await persist({ ...data, assessments: data.assessments.filter(item => item.id !== id) });
  }

  const performanceDateKey=(date:Date)=>`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
  function performanceWeekStartKey(dateKey:string){
    const date=new Date(`${dateKey}T12:00:00`);
    const weekday=(date.getDay()+6)%7;
    date.setDate(date.getDate()-weekday);
    return performanceDateKey(date);
  }
  function performanceWeekEndKey(startKey:string){
    const date=new Date(`${startKey}T12:00:00`);
    date.setDate(date.getDate()+6);
    return performanceDateKey(date);
  }
  const selectedWeekEndKey=selectedCalendarWeek?performanceWeekEndKey(selectedCalendarWeek):"";
  const selectedWeekActivities=selectedCalendarWeek
    ? summaryRows.filter(activity=>activity.date>=selectedCalendarWeek&&activity.date<=selectedWeekEndKey)
    : [];
  const selectedWeekTotals=summarize(selectedWeekActivities);
  const selectedWeekByType=sportKeys
    .map(type=>({type,count:selectedWeekActivities.filter(activity=>sportOf(activity)===type).length}))
    .filter(item=>item.count>0);
  const selectedWeekCyclingActivities=selectedWeekActivities.filter(activity=>sportOf(activity)==="CYCLING");
  const selectedWeekCyclingTotals=summarize(selectedWeekCyclingActivities);
  const shortPerformanceDate=(dateKey:string)=>new Date(`${dateKey}T12:00:00`).toLocaleDateString("pt-BR",{day:"2-digit",month:"2-digit"});


  const unavailable=wideSummary&&Boolean(error)&&!data.activities.length;
  const monthView=wideSummary&&!unavailable?monthlyCards(monthActivities,data.gears):null;
  const focused=filteredActivities.find(a=>a.id===selectedId)??filteredActivities[0];
  const theDay=localToday();
  const streak=useMemo(()=>wideSummary?activityStreak(summaryRows,theDay).current:0,[summaryRows,theDay,wideSummary]);
  const activeDays=new Set(calendarActivities.map(a=>a.date)).size;
  const statsTypes:SummarySport[]=["CYCLING","STRENGTH","SPINNING","TENNIS"];
  const sportsList=Array.from(new Set([...statsTypes,...calendarLegendTypes]));
  const monthSessions=consultMonth?uniqueSessions(data.activities)
    .filter(a=>a.date.startsWith(consultMonth)&&(!consultSport||summarySport(a,data.gears)===consultSport))
    .sort((a,b)=>b.date.localeCompare(a.date)):[];
  function sessionLabel(a:PerformanceActivity){
    const type=summarySport(a,data.gears);
    return type==="CYCLING"&&a.cyclingKind?cyclingKindLabel(a.cyclingKind):sportLabels[type];
  }
  function metric(value:number|null|undefined,unit:string,digits=1){
    return value==null?"—":fmtNumber(value,digits)+" "+unit;
  }
  function showWeek(){
    const date=theDay.startsWith(calendarMonthKey)?theDay:calendarMonthKey+"-01";
    setSelectedCalendarWeek(selectedCalendarWeek?null:performanceWeekStartKey(date));
  }
  if (loading) {
    return <section className={styles.loading}>Carregando Performance...</section>;
  }

  return (
    <>
      <header className={ui.bar} data-perf74={tab}>
        <h1>Performance</h1>
        <nav className={ui.tabs} aria-label="Áreas do Performance">
          {([
            ["summary", "Resumo"],
            ["activities", "Atividades"],

            ["assessments", "Avaliações"],
            ["records", "Recordes"],
            ["routine", "Minha Rotina"],
          ] as [Tab, string][]).map(([key, label]) => (
            <button key={key} aria-current={tab===key?"page":undefined} onClick={() => setTab(key)}>{label}</button>
          ))}
        </nav>
        <button type="button" onClick={openNewActivity}>+ Registrar atividade</button>
      </header>

      <section className={ui.page} data-performance74={tab}>
        {error ? <div className={styles.error}>{error}{unavailable?<button className="secondary" onClick={()=>void loadData()}>Tentar novamente</button>:null}</div> : null}

        {monthView?<div className={ui.split}>
          <section className={ui.board} aria-label={`Calendário de atividades de ${MONTHS[calendarMonth-1]} de ${calendarYear}`}>
            <div className={ui.period}>
              <button type="button" onClick={()=>movePerformanceCalendar(-1)} aria-label="Mês anterior">‹</button>
              <strong>{MONTHS[calendarMonth-1]} <span>{calendarYear}</span></strong>
              <b className="month52" aria-live="polite">{monthView.count} {monthView.count===1?"treino":"treinos"} no mês</b>
              <button type="button" onClick={()=>movePerformanceCalendar(1)} aria-label="Próximo mês">›</button>
            </div>
            <div className={ui.days} aria-hidden="true">
              {["Seg","Ter","Qua","Qui","Sex","Sáb","Dom"].map(label=><span key={label}>{label}</span>)}
            </div>
            {Array.from({length:calendarDays.length/7},(_,index)=>{
              const cells=calendarDays.slice(index*7,index*7+7);
              const start=performanceWeekStartKey(cells.find(Boolean)!.date);
              const end=performanceWeekEndKey(start);
              return <div className={ui.week} key={start}>
                <button type="button" className={ui.pick} aria-pressed={selectedCalendarWeek===start}
                  aria-label={`Semana de ${shortPerformanceDate(start)} a ${shortPerformanceDate(end)}`}
                  onClick={()=>setSelectedCalendarWeek(current=>current===start?null:start)}/>
                {cells.map((cell,i)=>cell?
                  <DayRing74 key={cell.date} activities={cell.activities} getSport={sportOf}
                    labels={sportLabels} dateLabel={fmtDate(cell.date)} day={cell.day}
                    today={cell.date===theDay} future={cell.date>theDay} onOpen={setDetailActivity}/>:
                  <span key={i}/>)}
              </div>;
            })}
            <div className={ui.legend}>
              {calendarLegendTypes.map(type=><span key={type}><Sign74 type={type} legend/>{sportLabels[type]}</span>)}
              {!calendarLegendTypes.length&&<span>Sem atividades neste mês</span>}
              <span><i/>Hoje</span>
              <button type="button" onClick={showWeek}>{selectedCalendarWeek?"Ocultar semana":"Ver semana"} ›</button>
            </div>
            {selectedCalendarWeek?<div className={styles.calendarWeekSummary}>
              <div className={styles.calendarWeekSummaryHead}>
                <div><small>SEMANA SELECIONADA</small><strong>{shortPerformanceDate(selectedCalendarWeek)} a {shortPerformanceDate(selectedWeekEndKey)}</strong></div>
                <button type="button" onClick={()=>setSelectedCalendarWeek(null)} aria-label="Fechar resumo da semana">×</button>
              </div>
              <div className={styles.calendarWeekSummaryStats}>
                <span><b>{selectedWeekTotals.count}</b> atividade{selectedWeekTotals.count===1?"":"s"}</span>
                {selectedWeekCyclingActivities.length?<><span><b>{fmtNumber(selectedWeekCyclingTotals.distance,1)} km</b> ciclismo</span><span><b>{fmtHours(selectedWeekCyclingTotals.minutes)}</b> tempo</span><span><b>{fmtNumber(selectedWeekCyclingTotals.elevation)} m</b> altimetria</span></>:null}
              </div>
              {selectedWeekByType.length?<div className={styles.calendarWeekSummaryTypes}>{selectedWeekByType.map(item=><span key={item.type}><SportIcon71 type={item.type} /> {sportLabels[item.type]} <b>{item.count}</b></span>)}</div>:<p className={styles.calendarWeekEmpty}>Sem atividades registradas nesta semana.</p>}
            </div>:null}
          </section>
          <aside className={ui.panel}>
            <h2>{MONTHS[calendarMonth-1]}</h2>
            <div className={ui.count}><b>{monthView.count} {monthView.count===1?"treino":"treinos"}</b>
              <span>{activeDays} {activeDays===1?"dia ativo":"dias ativos"}</span></div>
            <div className={`desk-sports ${ui.sportRows}`}>
              {sportsList.map((type,i)=>{
                const items=calendarActivities.filter(a=>sportOf(a)===type);
                const days=new Set(items.map(a=>a.date)).size;
                const card=monthView.cards[i];
                return <article key={type}>
                  <button type="button" disabled={!days} onClick={()=>{setConsultSport(type);setConsultMonth(calendarMonthKey);}}>
                    <Sign74 type={type}/>
                    <span><b>{sportLabels[type]}</b><small><strong>{items.length} treino{items.length===1?"":"s"}</strong>
                      {card?.detail&&days?" · "+card.detail.replace(/ no total$/,""):""}</small></span>
                    <span>{days} dia{days===1?"":"s"} {days?" ›":""}</span>
                  </button>
                </article>;
              })}
            </div>
            <button type="button" className={ui.see} onClick={()=>setConsultMonth(calendarMonthKey)}>Ver atividades</button>
          </aside>
        </div>:null}
        {monthView?.unresolved.length?<aside className="desk-unresolved">
          <span>Bike a confirmar · incluída no total geral</span>
          {monthView.unresolved.map(activity=><button type="button" className="text-button" key={activity.id} onClick={()=>setDetailActivity(activity)}>
            {fmtDate(activity.date)} · {activity.title||"Ver atividade"}
          </button>)}
        </aside>:null}
        {tab === "routine" ? <RoutineManager/> : null}
        {tab === "summary" && !unavailable ? (
          <div className={styles.stack}>


            <div className={ui.sums}>
              <Metric label="Distância no mês" value={metric(monthTotals.distance,"km")} detail={metric(yearTotals.distance,"km no ano")} onClick={()=>setConsultMonth(calendarMonthKey)} icon="↗"/>
              <Metric label="Tempo no mês" value={fmtHours(monthTotals.minutes)} detail={fmtHours(yearTotals.minutes)+" no ano"} onClick={()=>setConsultMonth(calendarMonthKey)} icon="◷"/>
              <Metric label="Altimetria no mês" value={metric(monthTotals.elevation,"m",0)} detail={metric(yearTotals.elevation,"m no ano",0)} onClick={()=>setConsultMonth(calendarMonthKey)} icon="△"/>
              <Metric label="Sequência atual" value={streak+(streak===1?" dia":" dias")} detail={`Treinos no ano · ${yearTotals.count} (${wideWorkspace?calendarYear:currentYear})`} icon="✓"/>
            </div>

            <PerformanceSummaryInsights activities={data.activities} selectedMonth={calendarMonthKey} today={`${currentYear}-${String(currentMonth).padStart(2,"0")}-${String(new Date().getDate()).padStart(2,"0")}`} goals={activeGoals} onConfigureGoal={openNewGoal} onEditGoal={openEditGoal} onOpen={setDetailActivity}/>

            <PerformanceEvolution activities={data.activities} year={calendarYear} month={calendarMonth} onOpenMonth={setConsultMonth}/>

            <div className={styles.twoColumns}>
              <section className={styles.panel}>
                <div className={styles.panelHeader}>
                  <div><span className={styles.kicker}>ÚLTIMAS ATIVIDADES</span><h2>Histórico recente</h2></div>
                  <button className="secondary" onClick={() => setTab("activities")}>Ver histórico</button>
                </div>
                {data.activities.length ? data.activities.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5).map(activity => <ActivityRow sport={summarySport(activity,data.gears)} key={activity.id} activity={activity} compact onClick={() => setDetailActivity(activity)} />) : <Empty text="Nenhuma atividade registrada ainda." action="Registrar" onClick={openNewActivity} />}
              </section>

              <section className={styles.panel}>
                <div className={styles.panelHeader}>
                  <div><span className={styles.kicker}>AVALIAÇÃO FÍSICA</span><h2>Última leitura</h2></div>
                  <button className="secondary" onClick={() => setTab("assessments")}>Ver avaliações</button>
                </div>
                {latestAssessment ? <AssessmentSummary item={latestAssessment} /> : <Empty text="Registre peso, composição corporal e medidas." action="Nova avaliação" onClick={openNewAssessment} />}
              </section>
            </div>

            <StravaSyncCard onSynced={() => void loadData()} />
            <section className={styles.panel}><StravaBikes saved={data.gears||[]} busy={saving} onSave={async gears=>persist({...data,gears})}/></section>
          </div>
        ) : null}

        {tab==="activities"?<>
          <div className={ui.tools}>
            <h2>Atividades <small>· {filteredActivities.length}</small></h2>
            <div className={ui.filters}>
              <select aria-label="Modalidade" value={filterType} onChange={e => { const next=e.target.value as typeof filterType; setFilterType(next); if(next!=="CYCLING") setFilterCyclingKind("ALL"); }}>
                <option value="ALL">Todas as modalidades</option>
                {Object.entries(ACTIVITY_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
              {filterType === "CYCLING" ? <select aria-label="Tipo de ciclismo" value={filterCyclingKind} onChange={e => setFilterCyclingKind(e.target.value as typeof filterCyclingKind)}><option value="ALL">Todos os tipos de ciclismo</option>{CYCLING_KIND_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select> : null}
              <input aria-label="Ano" type="number" value={filterYear} onChange={e => setFilterYear(e.target.value)} placeholder="Ano" />
            </div>
          </div>
          <div className={ui.split}>
            <section className={ui.panel}>
              <div className={ui.columns}><span>Data</span><span>Atividade</span><span>Duração</span><span>Distância</span></div>
              {filteredActivities.map(activity=>
                <button type="button" key={activity.id} className={ui.line} aria-pressed={activity.id===focused?.id}
                  onClick={()=>{
                    setSelectedId(activity.id);
                    if(window.matchMedia("(max-width: 960px)").matches)
                      document.getElementById("detail74")?.scrollIntoView({block:"start"});
                  }}>
                  <b>{filterYear?shortPerformanceDate(activity.date):fmtDate(activity.date)}</b>
                  <span className={ui.named}><Sign74 type={summarySport(activity,data.gears)}/>
                    <span><b>{activity.title}</b><small>{sessionLabel(activity)}{activity.source==="STRAVA"?" · Strava":""}</small></span></span>
                  <span>{activity.durationMinutes?fmtHours(activity.durationMinutes):"—"}</span>
                  <span>{metric(activity.distanceKm,"km",2)}</span>
                  <span aria-hidden="true">›</span>
                </button>)}
              {!filteredActivities.length&&<Empty text="Nenhuma atividade encontrada com estes filtros." action="Registrar atividade" onClick={openNewActivity}/>}
            </section>
            {focused&&<aside className={`${ui.panel} ${ui.preview}`} id="detail74">
              <div className={ui.named}><Sign74 type={summarySport(focused,data.gears)}/>
                <div><h2>{focused.title}</h2><small>{sessionLabel(focused)} · {fmtDate(focused.date)}</small></div>
              </div>
              <dl>
                {focused.distanceKm!=null&&<div><dt>Distância</dt><dd>{metric(focused.distanceKm,"km",2)}</dd></div>}
                <div><dt>Em movimento</dt><dd>{focused.durationMinutes?fmtHours(focused.durationMinutes):"—"}</dd></div>
                {focused.averageSpeedKmh!=null&&<div><dt>Velocidade média</dt><dd>{metric(focused.averageSpeedKmh,"km/h")}</dd></div>}
                {focused.elevationMeters!=null&&<div><dt>Elevação</dt><dd>{metric(focused.elevationMeters,"m",0)}</dd></div>}
                {!!focused.strengthExercises?.length&&<div><dt>Exercícios</dt><dd>{focused.strengthExercises.length}</dd></div>}
                {focused.calories!=null&&<div><dt>Energia</dt><dd>{metric(focused.calories,"kcal",0)}</dd></div>}
              </dl>
              <div className={ui.actions}>
                <button type="button" className="secondary" onClick={()=>openEditActivity(focused)}>Editar</button>
                <button type="button" className={styles.dangerButton} onClick={()=>void deleteActivity(focused.id)}>Excluir</button>
                <button type="button" className="text-button" onClick={()=>setDetailActivity(focused)}>Ver detalhes →</button>
              </div>
            </aside>}
          </div>
        </>:null}

        {tab==="assessments"?<>
          <div className={ui.tools}>
            <h2>Avaliações físicas</h2>
            <button className="primary" onClick={openNewAssessment}>+ Nova avaliação</button>
          </div>
          {latestAssessment&&<div className={ui.vitals} aria-label={`Última avaliação em ${fmtDate(latestAssessment.date)}`}>
            <Measure label="Peso" value={latestAssessment.weightKg} unit="kg"/>
            <Measure label="Gordura" value={latestAssessment.bodyFatPercent} unit="%"/>
            <Measure label="Massa muscular" value={latestAssessment.muscleMassKg} unit="kg"/>
            <Measure label="Cintura" value={latestAssessment.waistCm} unit="cm"/>
          </div>}
          <div className={ui.split}>
            <div className={ui.evolution}>
            <AssessmentInsights assessments={data.assessments.map(item=>({...item,weight:item.weightKg,muscleMass:item.muscleMassKg,measurements:{},notes:item.notes||"",photos:[]}))} preferenceKey="performance-owner" onOpenRecord={id=>{
              const record=document.getElementById(`performance-assessment-${id}`);
              if(record instanceof HTMLDetailsElement)record.open=true;
              record?.scrollIntoView({behavior:"smooth",block:"center"});
            }}/>
            </div>
            <section className={ui.panel}>
              <h3>Histórico de avaliações</h3>
              <div className={ui.history}><span>Data</span><span>Peso</span><span>Gordura</span></div>
              {[...data.assessments].sort((a,b)=>b.date.localeCompare(a.date)).map(item=>
                <details id={`performance-assessment-${item.id}`} key={item.id} className={ui.exam}>
                  <summary><b>{fmtDate(item.date)}</b><span>{metric(item.weightKg,"kg")}</span><span>{metric(item.bodyFatPercent,"%")}</span></summary>
                  <p>Massa muscular · {metric(item.muscleMassKg,"kg")}</p>
                  <p>Cintura · {metric(item.waistCm,"cm")}</p>
                  {item.notes&&<p>{item.notes}</p>}
                  <div className={ui.actions}>
                    <button className="secondary" onClick={()=>openEditAssessment(item)}>Editar</button>
                    <button className={styles.dangerButton} onClick={()=>void deleteAssessment(item.id)}>Excluir</button>
                  </div>
                </details>)}
              {!latestAssessment&&<Empty text="Nenhuma avaliação registrada ainda." action="Registrar avaliação" onClick={openNewAssessment}/>}
            </section>
          </div>
        </>:null}

        {tab==="records"?<>
          <div className={ui.tools}>
            <h2>Recordes pessoais</h2>
            <select aria-label="Modalidade dos recordes" value={recordSport} onChange={e=>setRecordSport(e.target.value as typeof recordSport)}>
              <option value="ALL">Todas as modalidades</option>
              {(Object.keys(sportLabels) as SummarySport[]).map(type=><option key={type} value={type}>{sportLabels[type]}</option>)}
            </select>
          </div>
          <div className={ui.split}>
            <section className={ui.panel}>
              <h3>Melhores marcas</h3>
              {(["distance","duration","elevation"] as const).map(key=>{
                const activity=derivedRecords[key];
                const label={distance:"Maior distância",duration:"Maior duração",elevation:"Maior altimetria"}[key];
                return <button type="button" key={key} className={ui.best} disabled={!activity} onClick={()=>setDetailActivity(activity)}>
                  {activity&&<Sign74 type={summarySport(activity,data.gears)}/>}
                  <span><b>{label}</b><small>{activity?fmtDate(activity.date):"Sem registro"}</small></span>
                  {activity&&<strong>{key==="duration"?fmtHours(activity.durationMinutes||0):key==="distance"?metric(activity.distanceKm,"km"):metric(activity.elevationMeters,"m",0)}</strong>}
                  {activity&&"›"}
                </button>;
              })}
            </section>
            <PerformanceStreak activities={recordRows} today={theDay} onOpen={setDetailActivity}/>
          </div>
          <section className={ui.panel}>
            <h3>Por modalidade</h3>
            <div className={ui.bestSports}>
              {Array.from(new Set(recordRows.map(a=>summarySport(a,data.gears)))).map(type=>{
                const items=recordRows.filter(a=>summarySport(a,data.gears)===type);
                const distance=type==="CYCLING"||type==="RUNNING";
                const field=distance?"distanceKm":"durationMinutes";
                const best=items.sort((a,b)=>(b[field]||0)-(a[field]||0))[0];
                return <button key={type} className={ui.best} type="button" onClick={()=>setDetailActivity(best)}>
                  <Sign74 type={type}/>
                  <span><b>{sportLabels[type]}</b><small>{best[field]?distance?"Maior distância · "+metric(best.distanceKm,"km"):
                    "Maior duração · "+fmtHours(best.durationMinutes||0):"Sem medida registrada"}</small></span>›
                </button>;
              })}
              {!recordRows.length&&<p>Sem atividades registradas para esta seleção.</p>}
            </div>
          </section>
        </>:null}
      </section>

      {detailActivity ? (
        <ModalShell title={detailActivity.title} eyebrow="DETALHES DA ATIVIDADE" onClose={() => setDetailActivity(null)}>
          <div className={styles.stack}>
            <div className={styles.measureGrid}>
              <div className={styles.measure}><span>Data</span><strong>{fmtDate(detailActivity.date)}</strong></div>
              <DurationMeasure label="Tempo em movimento" value={detailActivity.durationMinutes} />
              {detailActivity.type === "CYCLING" || detailActivity.type === "RUNNING" || detailActivity.source === "STRAVA" ? <>
                <Measure label="Distância" value={detailActivity.distanceKm} unit="km" />
                <DurationMeasure label="Tempo decorrido" value={detailActivity.elapsedMinutes} />
                <Measure label="Velocidade média" value={detailActivity.averageSpeedKmh} unit="km/h" />
                <Measure label="Velocidade máxima" value={detailActivity.maxSpeedKmh} unit="km/h" />
                <Measure label="Elevação" value={detailActivity.elevationMeters} unit="m" />
                <Measure label="FC média" value={detailActivity.heartRateAverage} unit="bpm" />
                <Measure label="FC máxima" value={detailActivity.heartRateMax} unit="bpm" />
                <Measure label="Potência média" value={detailActivity.powerAverage} unit="W" />
                <Measure label="Potência ponderada" value={detailActivity.powerWeighted} unit="W" />
                <Measure label="Potência máxima" value={detailActivity.powerMax} unit="W" />
                <Measure label="Calorias" value={detailActivity.calories} unit="kcal" />
                <Measure label="Esforço relativo" value={detailActivity.relativeEffort} unit="" />
              </> : null}
            </div>
            {detailActivity.type === "CYCLING" ? <div className={styles.assessmentHeadline}><strong>Tipo de ciclismo</strong><span>{cyclingKindLabel(detailActivity.cyclingKind)}</span></div> : null}
            {detailActivity.type === "STRENGTH" && detailActivity.strengthSystem ? <div className={styles.assessmentHeadline}><strong>Sistema de treino</strong><span>{strengthSystemLabel(detailActivity.strengthSystem)}</span></div> : null}
            {detailActivity.type === "STRENGTH" && detailActivity.strengthExercises?.length ? <div className={styles.exerciseDetails}><strong>Exercícios</strong>{detailActivity.strengthExercises.map(item => <div key={item.id}><span>{item.block ? `${item.block} · ` : ""}{item.name}</span><small>{[item.sets && `${item.sets} séries`, item.reps && `${item.reps} reps`, item.load && item.load, item.notes].filter(Boolean).join(" · ")}</small></div>)}</div> : null}
            {detailActivity.type === "TENNIS" ? <div className={styles.exerciseDetails}><strong>{detailActivity.tennisKind === "MATCH" ? "Partida" : "Treino de tênis"}</strong>{detailActivity.tennisOpponent ? <div><span>Adversário</span><small>{detailActivity.tennisOpponent}</small></div> : null}{detailActivity.tennisScore ? <div><span>Placar</span><small>{detailActivity.tennisScore}</small></div> : null}</div> : null}
            {detailActivity.type==='CYCLING'?<><div className={styles.assessmentHeadline}><strong>Equipamento</strong><span>{gearDisplay(detailActivity,data.gears)}</span></div><p className={styles.muted}>{detailActivity.cyclingKindSource==='MANUAL'?'Classificação manual · preservada na sincronização':detailActivity.cyclingKindSource==='LEGACY'||!detailActivity.cyclingKindSource?'Classificação anterior preservada':detailActivity.cyclingKindSource==='GEAR'?'Classificação pela bicicleta':'Classificação pelo Strava'}</p>{activityGearId(detailActivity)?<GearKindEditor gear={(data.gears||[]).find(g=>g.id===activityGearId(detailActivity))||{id:activityGearId(detailActivity)!,name:gearDisplay(detailActivity)==='Equipamento não identificado'?null:detailActivity.gearName||null}} busy={saving} onSave={async gear=>persist({...data,gears:[...(data.gears||[]).filter(g=>g.id!==gear.id),gear]})}/>:null}</>:null}
            {detailActivity.description ? <div className={styles.assessmentHeadline}><strong>Descrição</strong><span>{detailActivity.description}</span></div> : null}
            {detailActivity.notes ? <div className={styles.assessmentHeadline}><strong>Observações</strong><span>{detailActivity.notes}</span></div> : null}
            <div className={styles.rowActions}>
              <button className="secondary" onClick={() => { setDetailActivity(null); openEditActivity(detailActivity); }}>Editar atividade</button>
              <button className="secondary" onClick={() => setDetailActivity(null)}>Fechar</button>
            </div>
          </div>
        </ModalShell>
      ) : null}

      {consultMonth?<ModalShell title={`${consultSport?sportLabels[consultSport]:"Atividades"} de ${consultMonth.split("-").reverse().join("/")}`}
        eyebrow="ORIGEM DOS INDICADORES" onClose={()=>{setConsultSport(null);setConsultMonth(null);}}>
        {monthSessions.map(activity=><ActivityRow sport={summarySport(activity,data.gears)} key={activity.id} activity={activity}
          onClick={()=>{setConsultSport(null);setConsultMonth(null);setDetailActivity(activity);}}/>)}
        {!monthSessions.length?<p>Nenhuma atividade registrada neste mês.</p>:null}
      </ModalShell>:null}
      {modal === "activity" ? (
        <ModalShell title={activityForm.id ? "Editar atividade" : "Registrar atividade"} eyebrow="PERFORMANCE" onClose={() => {stopStrengthVoice();setStrengthTranscript("");setModal(null);}}>
          <form onSubmit={submitActivity} className={styles.form}>
            <div className={styles.formGrid}>
              <Field label="Data"><input type="date" value={activityForm.date} onChange={e => setActivityForm({...activityForm,date:e.target.value})} required /></Field>
              <Field label="Modalidade"><select value={activityForm.type} onChange={e => setActivityForm({...activityForm,type:e.target.value as PerformanceActivityType})}>{Object.entries(ACTIVITY_LABELS).map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select></Field>
              {activityForm.type === "CYCLING" ? <Field label="Tipo de ciclismo"><select value={activityForm.cyclingKind} onChange={e => setActivityForm({...activityForm,cyclingKind:e.target.value as PerformanceCyclingKind,cyclingMode:"MANUAL"})}>{CYCLING_KIND_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select></Field> : null}
              {activityForm.type==='CYCLING'&&activityForm.id&&data.activities.find(a=>a.id===activityForm.id)?.source==='STRAVA'?<div className={styles.fieldFull}><p>{activityForm.cyclingMode==='AUTO'?'Ao salvar, usar o tipo específico do Strava ou a modalidade associada à bicicleta.':'A classificação escolhida será preservada nas sincronizações.'}</p><button type="button" className="secondary" onClick={()=>setActivityForm({...activityForm,cyclingMode:'AUTO'})}>Usar classificação automática</button></div>:null}
              <Field label="Título" full><input value={activityForm.title} onChange={e => setActivityForm({...activityForm,title:e.target.value})} placeholder="Ex.: Pedal Speed, Spinning, Musculação A, Pilates..." required /></Field>
              <Field label="Duração (min)"><input inputMode="numeric" value={activityForm.durationMinutes} onChange={e => setActivityForm({...activityForm,durationMinutes:e.target.value})} placeholder="0" /></Field>
              {activityForm.type === "CYCLING" || activityForm.type === "RUNNING" || activityForm.type === "OTHER" ? <>
                <Field label="Distância (km)"><input inputMode="decimal" value={activityForm.distanceKm} onChange={e => setActivityForm({...activityForm,distanceKm:e.target.value})} placeholder="0,0" /></Field>
                <Field label="Altimetria (m)"><input inputMode="numeric" value={activityForm.elevationMeters} onChange={e => setActivityForm({...activityForm,elevationMeters:e.target.value})} placeholder="0" /></Field>
                <Field label="Calorias"><input inputMode="numeric" value={activityForm.calories} onChange={e => setActivityForm({...activityForm,calories:e.target.value})} placeholder="Opcional" /></Field>
              </> : null}
              {activityForm.type === "STRENGTH" ? <><div className={`${styles.fieldFull} ${styles.strengthVoicePanel}`}><div><strong>🎤 Montar treino por voz / texto</strong><p>Fale ou cole o treino como você faz com os alunos. Depois toque em “Revisar e montar” e confira tudo antes de salvar.</p></div><textarea rows={7} value={strengthTranscript} onChange={e=>setStrengthTranscript(e.target.value)} placeholder={'Objetivo: Peito + tríceps\nSistema: B7\nBloco 1\nSupino reto — 3x15 — 30 kg\nTríceps polia — 3xF — 25 kg'}/><div className="hero-actions"><button type="button" className="secondary" onClick={listenStrengthWorkout}>{strengthListening?"⏹ Parar":"🎤 Falar"}</button><button type="button" className="primary" onClick={organizeStrengthFromVoice} disabled={!strengthTranscript.trim()}>Revisar e montar</button></div></div><Field label="Sistema de treino" full><select value={activityForm.strengthSystem} onChange={e => setActivityForm({...activityForm,strengthSystem:e.target.value as PerformanceStrengthSystem})}>{STRENGTH_SYSTEM_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select></Field></> : null}
              {activityForm.type === "TENNIS" ? <>
                <Field label="Tipo"><select value={activityForm.tennisKind} onChange={e => setActivityForm({...activityForm,tennisKind:e.target.value as PerformanceTennisKind})}><option value="TRAINING">Treino</option><option value="MATCH">Partida</option></select></Field>
                {activityForm.tennisKind === "MATCH" ? <><Field label="Contra quem"><input value={activityForm.tennisOpponent} onChange={e => setActivityForm({...activityForm,tennisOpponent:e.target.value})} placeholder="Nome do adversário" /></Field><Field label="Placar"><input value={activityForm.tennisScore} onChange={e => setActivityForm({...activityForm,tennisScore:e.target.value})} placeholder="Ex.: 6/4 6/3" /></Field></> : null}
              </> : null}
              {activityForm.type === "STRENGTH" ? <div className={`${styles.fieldFull} ${styles.exerciseEditor}`}><div className={styles.exerciseEditorHead}><div><strong>Revisão do treino</strong><small>Corrija bloco, exercício, séries, reps, carga e observação antes de salvar.</small></div><button type="button" className="secondary" onClick={() => setActivityForm({...activityForm,strengthExercises:[...activityForm.strengthExercises,emptyStrengthExercise()]})}>+ Exercício</button></div>{activityForm.strengthExercises.map((item,index) => <div className={`${styles.exerciseEditorRow} ${styles.strengthExerciseEditorRow}`} key={item.id}><input aria-label="Bloco" value={item.block||""} onChange={e => setActivityForm({...activityForm,strengthExercises:activityForm.strengthExercises.map(current => current.id === item.id ? {...current,block:e.target.value} : current)})} placeholder="Bloco" /><input aria-label={`Exercício ${index+1}`} value={item.name} onChange={e => setActivityForm({...activityForm,strengthExercises:activityForm.strengthExercises.map(current => current.id === item.id ? {...current,name:e.target.value} : current)})} placeholder="Exercício" /><input aria-label="Séries" value={item.sets} onChange={e => setActivityForm({...activityForm,strengthExercises:activityForm.strengthExercises.map(current => current.id === item.id ? {...current,sets:e.target.value} : current)})} placeholder="Séries" /><input aria-label="Repetições" value={item.reps} onChange={e => setActivityForm({...activityForm,strengthExercises:activityForm.strengthExercises.map(current => current.id === item.id ? {...current,reps:e.target.value} : current)})} placeholder="Reps" /><input aria-label="Carga" value={item.load} onChange={e => setActivityForm({...activityForm,strengthExercises:activityForm.strengthExercises.map(current => current.id === item.id ? {...current,load:e.target.value} : current)})} placeholder="Carga" /><input aria-label="Observação" value={item.notes||""} onChange={e => setActivityForm({...activityForm,strengthExercises:activityForm.strengthExercises.map(current => current.id === item.id ? {...current,notes:e.target.value} : current)})} placeholder="Observação" /><button type="button" className={styles.exerciseRemove} onClick={() => setActivityForm({...activityForm,strengthExercises:activityForm.strengthExercises.length === 1 ? [emptyStrengthExercise()] : activityForm.strengthExercises.filter(current => current.id !== item.id)})}>×</button></div>)}</div> : null}
              <Field label="Observações" full><textarea rows={4} value={activityForm.notes} onChange={e => setActivityForm({...activityForm,notes:e.target.value})} placeholder="Sensações, intensidade, terreno, observações do treino..." /></Field>
            </div>
            <ModalActions saving={saving} onCancel={() => {stopStrengthVoice();setStrengthTranscript("");setModal(null);}} label="Salvar atividade" />
          </form>
        </ModalShell>
      ) : null}

      {modal === "goal" ? (
        <ModalShell title={goalForm.id ? "Editar meta" : "Nova meta"} eyebrow="META DE PERFORMANCE" onClose={() => setModal(null)}>
          <form onSubmit={submitGoal} className={styles.form}>
            <div className={styles.formGrid}>
              <Field label="Período"><select value={goalForm.period} onChange={e => setGoalForm({...goalForm,period:e.target.value as PerformanceGoalPeriod})}><option value="MONTHLY">Mensal</option><option value="YEARLY">Anual</option></select></Field>
              <Field label="Ano"><input type="number" value={goalForm.year} onChange={e => setGoalForm({...goalForm,year:e.target.value})} required /></Field>
              {goalForm.period === "MONTHLY" ? <Field label="Mês"><select value={goalForm.month} onChange={e => setGoalForm({...goalForm,month:e.target.value})}>{MONTHS.map((month,index) => <option key={month} value={index+1}>{month}</option>)}</select></Field> : null}
              <Field label="Modalidade"><select value={goalForm.activityType} onChange={e => setGoalForm({...goalForm,activityType:e.target.value as GoalForm["activityType"]})}><option value="ALL">Todas</option>{Object.entries(ACTIVITY_LABELS).map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select></Field>
              <Field label="Métrica"><select value={goalForm.metric} onChange={e => setGoalForm({...goalForm,metric:e.target.value as PerformanceGoalMetric})}>{Object.entries(METRIC_LABELS).map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select></Field>
              <Field label="Meta"><input inputMode="decimal" value={goalForm.target} onChange={e => setGoalForm({...goalForm,target:e.target.value})} placeholder="Ex.: 800" required /></Field>
            </div>
            <ModalActions saving={saving} onCancel={() => setModal(null)} label="Salvar meta" />
          </form>
        </ModalShell>
      ) : null}

      {modal === "assessment" ? (
        <ModalShell title={assessmentForm.id ? "Editar avaliação" : "Nova avaliação física"} eyebrow="EVOLUÇÃO CORPORAL" onClose={() => setModal(null)}>
          <form onSubmit={submitAssessment} className={styles.form}>
            <div className="assessment-pdf-box assessment-text-import">
              <strong>Importar avaliação por texto</strong>
              <small>Cole os dados, organize e revise antes de salvar.</small>
              <textarea rows={8} value={assessmentText} onChange={e=>setAssessmentText(e.target.value)} placeholder={"Data: 30/09/2026\nPeso: 87 kg\nMassa muscular kg: 40"}/>
              <button type="button" className="primary" onClick={organizeAssessmentText}>Organizar dados</button>
              {assessmentTextMessage?<p role="status">{assessmentTextMessage}</p>:null}
            </div>
            <div className={styles.formGrid}>
              <Field label="Data"><input type="date" value={assessmentForm.date} onChange={e => setAssessmentForm({...assessmentForm,date:e.target.value})} required /></Field>
              <Field label="Peso (kg)"><input inputMode="decimal" value={assessmentForm.weightKg} onChange={e => setAssessmentForm({...assessmentForm,weightKg:e.target.value})} /></Field>
              <Field label="Gordura corporal (%)"><input inputMode="decimal" value={assessmentForm.bodyFatPercent} onChange={e => setAssessmentForm({...assessmentForm,bodyFatPercent:e.target.value})} /></Field>
              <Field label="Massa muscular (kg)"><input inputMode="decimal" value={assessmentForm.muscleMassKg} onChange={e => setAssessmentForm({...assessmentForm,muscleMassKg:e.target.value})} /></Field>
              <Field label="Cintura (cm)"><input inputMode="decimal" value={assessmentForm.waistCm} onChange={e => setAssessmentForm({...assessmentForm,waistCm:e.target.value})} /></Field>
              <Field label="Abdômen (cm)"><input inputMode="decimal" value={assessmentForm.abdomenCm} onChange={e => setAssessmentForm({...assessmentForm,abdomenCm:e.target.value})} /></Field>
              <Field label="Peitoral (cm)"><input inputMode="decimal" value={assessmentForm.chestCm} onChange={e => setAssessmentForm({...assessmentForm,chestCm:e.target.value})} /></Field>
              <Field label="Braço (cm)"><input inputMode="decimal" value={assessmentForm.armCm} onChange={e => setAssessmentForm({...assessmentForm,armCm:e.target.value})} /></Field>
              <Field label="Coxa (cm)"><input inputMode="decimal" value={assessmentForm.thighCm} onChange={e => setAssessmentForm({...assessmentForm,thighCm:e.target.value})} /></Field>
              {PERFORMANCE_COMPOSITION_FIELDS.map(([key,label])=><Field key={key} label={label}><input inputMode="decimal" value={assessmentForm[key]} onChange={e=>setAssessmentForm({...assessmentForm,[key]:e.target.value})}/></Field>)}
              <Field label="Observações" full><textarea rows={4} value={assessmentForm.notes} onChange={e => setAssessmentForm({...assessmentForm,notes:e.target.value})} /></Field>
            </div>
            <ModalActions saving={saving} onCancel={() => setModal(null)} label="Salvar avaliação" />
          </form>
        </ModalShell>
      ) : null}
    </>
  );
}

function summarize(activities: PerformanceActivity[]) {
  return activities.reduce((acc, activity) => ({
    distance: acc.distance + (activity.distanceKm || 0),
    minutes: acc.minutes + (activity.durationMinutes || 0),
    elevation: acc.elevation + (activity.elevationMeters || 0),
    count: acc.count + 1,
  }), { distance: 0, minutes: 0, elevation: 0, count: 0 });
}

function Metric({label,value,detail,icon,onClick}:{label:string;value:string;detail:string;icon:string;onClick?:()=>void}) {
  const body=<><div className={styles.metricIcon}>{icon}</div><div><span>{label}</span><strong>{value}</strong><small>{detail}</small></div></>;
  return onClick?<button type="button" className={styles.metric} onClick={onClick} aria-label={`${label}: ${value}. Ver atividades do mês.`}>{body}</button>:<article className={styles.metric}>{body}</article>;
}

function MonthlyBars({series,currentMonth}:{series:number[];currentMonth:number}) {
  const max = Math.max(1, ...series);
  return <div className={styles.chart} role="img" aria-label="Gráfico de distância mensal">
    {series.map((value,index) => <div className={styles.barColumn} key={index}><div className={styles.barValue}>{value > 0 ? fmtNumber(value,0) : ""}</div><div className={styles.barTrack}><div className={`${styles.barFill} ${index+1 === currentMonth ? styles.barCurrent : ""}`} style={{height:`${Math.max(value ? 8 : 2,(value/max)*100)}%`}} /></div><span>{MONTHS[index].slice(0,3)}</span></div>)}
  </div>;
}

function GoalProgress({goal,progress}:{goal:PerformanceGoal;progress:{value:number;percent:number}}) {
  return <div className={styles.goalProgress}><div><strong>{goal.activityType ? ACTIVITY_LABELS[goal.activityType] : "Geral"} · {METRIC_LABELS[goal.metric]}</strong><span>{progress.percent}%</span></div><Progress value={progress.percent}/><small>{formatMetric(progress.value,goal.metric)} de {formatMetric(goal.target,goal.metric)}</small></div>;
}

function Progress({value}:{value:number}) {
  return <div className={styles.progress}><div style={{width:`${Math.max(0,Math.min(100,value))}%`}} /></div>;
}

function formatMetric(value:number,metric:PerformanceGoalMetric) {
  if (metric === "DISTANCE_KM") return `${fmtNumber(value,1)} km`;
  if (metric === "DURATION_MINUTES") return fmtHours(value);
  if (metric === "ELEVATION_METERS") return `${fmtNumber(value)} m`;
  return `${fmtNumber(value)} treino${value === 1 ? "" : "s"}`;
}

function ActivityRow({activity,compact=false,onClick,sport}:{activity:PerformanceActivity;sport?:SummarySport;compact?:boolean;onClick?:()=>void}) {
  return <div className={`${styles.activityRow} ${compact ? styles.activityCompact : ""}`} role={onClick ? "button" : undefined} tabIndex={onClick ? 0 : undefined} onClick={onClick} onKeyDown={event => { if (onClick && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); onClick(); } }}><div className={styles.activityIcon}><DmpActivityIcon type={sport??activity.type} /></div><div className={styles.activityMain}><strong>{activity.title}</strong><span>{fmtDate(activity.date)} · {sport==="SPINNING"?"Spinning":ACTIVITY_LABELS[activity.type]}{sport!=="SPINNING"&&activity.type === "CYCLING" ? " · " + cyclingKindLabel(activity.cyclingKind) : ""}{activity.type === "STRENGTH" && activity.strengthSystem ? " · " + strengthSystemLabel(activity.strengthSystem) : ""}{activity.source === "STRAVA" ? " · Strava" : ""}</span></div><div className={styles.activityMetrics}>{activity.type === "STRENGTH" && activity.strengthExercises?.length ? <span><strong>{activity.strengthExercises.length}</strong> exercício{activity.strengthExercises.length === 1 ? "" : "s"}</span> : null}{activity.type === "TENNIS" ? <span><strong>{activity.tennisKind === "MATCH" ? "Partida" : "Treino"}</strong>{activity.tennisOpponent ? `vs. ${activity.tennisOpponent}` : ""}</span> : null}{activity.distanceKm ? <span><strong>{fmtNumber(activity.distanceKm,1)}</strong> km</span> : null}{activity.durationMinutes ? <span><strong>{fmtHours(activity.durationMinutes)}</strong></span> : null}{activity.averageSpeedKmh ? <span><strong>{fmtNumber(activity.averageSpeedKmh,1)}</strong> km/h</span> : null}{activity.elevationMeters ? <span><strong>{fmtNumber(activity.elevationMeters)}</strong> m ↑</span> : null}</div></div>;
}

function AssessmentSummary({item}:{item:PerformanceAssessment}) {
  return <div><div className={styles.assessmentHeadline}><strong>{fmtDate(item.date)}</strong><span>{item.notes || "Última avaliação registrada"}</span></div><div className={styles.measureGrid}><Measure label="Peso" value={item.weightKg} unit="kg"/><Measure label="Gordura" value={item.bodyFatPercent} unit="%"/><Measure label="Massa muscular" value={item.muscleMassKg} unit="kg"/><Measure label="Cintura" value={item.waistCm} unit="cm"/></div></div>;
}

function Measure({label,value,unit}:{label:string;value?:number|null;unit:string}) {
  return <div className={styles.measure}><span>{label}</span><strong>{value == null ? "—" : `${fmtNumber(value,1)} ${unit}`}</strong></div>;
}

function DurationMeasure({label,value}:{label:string;value?:number|null}) {
  return <div className={styles.measure}><span>{label}</span><strong>{value == null ? "—" : fmtHours(value)}</strong></div>;
}

function RecordCard({title,activity,metric}:{title:string;activity?:PerformanceActivity;metric:"distance"|"duration"|"elevation"}) {
  let value = "—";
  if (activity) value = metric === "distance" ? `${fmtNumber(activity.distanceKm || 0,1)} km` : metric === "duration" ? fmtHours(activity.durationMinutes || 0) : `${fmtNumber(activity.elevationMeters || 0)} m`;
  return <article className={styles.recordCard}><span className={styles.trophy}>★</span><span>{title}</span><strong>{value}</strong><small>{activity ? `${activity.title} · ${fmtDate(activity.date)}` : "Registre atividades para gerar recordes"}</small></article>;
}

function Empty({text,action,onClick}:{text:string;action:string;onClick:()=>void}) {
  return <div className={styles.empty}><span>◎</span><p>{text}</p><button className="secondary" onClick={onClick}>{action}</button></div>;
}

function ModalShell({title,eyebrow,onClose,children}:{title:string;eyebrow:string;onClose:()=>void;children:React.ReactNode}) {
  return <div className={styles.backdrop} role="presentation"><div className={styles.modal} role="dialog" aria-modal="true" aria-label={title}><div className={styles.modalHeader}><div><span className={styles.kicker}>{eyebrow}</span><h2>{title}</h2></div><button className="secondary" onClick={onClose}>Fechar</button></div>{children}</div></div>;
}

function Field({label,full=false,children}:{label:string;full?:boolean;children:React.ReactNode}) {
  return <label className={`${styles.field} ${full ? styles.fieldFull : ""}`}><span>{label}</span>{children}</label>;
}

function ModalActions({saving,onCancel,label}:{saving:boolean;onCancel:()=>void;label:string}) {
  return <div className={styles.modalActions}><button type="button" className="secondary" onClick={onCancel}>Cancelar</button><button className="primary" disabled={saving}>{saving ? "Salvando..." : label}</button></div>;
}

function GearKindEditor({gear,busy,onSave}:{gear:PerformanceGear;busy:boolean;onSave:(g:PerformanceGear)=>Promise<boolean>}){
 const [kind,setKind]=useState<PerformanceCyclingKind>(gear.cyclingKind||'OTHER'),[message,setMessage]=useState('');
 return <details><summary>Modalidade desta bicicleta</summary><p>Associação pelo equipamento, mesmo que o nome mude no Strava. Escolhas manuais nas atividades continuam preservadas.</p><label>Modalidade da bicicleta<select value={kind} disabled={busy} onChange={e=>setKind(e.target.value as PerformanceCyclingKind)}>{CYCLING_KIND_OPTIONS.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select></label><button type="button" className="secondary" disabled={busy} onClick={()=>void onSave({...gear,cyclingKind:kind,kindSource:'MANUAL'}).then(ok=>setMessage(ok?'Associação salva.':'Não foi possível salvar. Confira a mensagem do Performance.'))}>Salvar modalidade da bicicleta</button>{message?<p role="status">{message}</p>:null}</details>;
}
