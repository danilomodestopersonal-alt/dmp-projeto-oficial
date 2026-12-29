// DMP_HOME_TREINO_CLICAVEL_V2
"use client";
import {parallelRead} from "@/lib/calendar/parallel-read";
import DesktopConsultation from "./desktop/Consultation";
import {CompactActions,useWideWorkspace} from "./desktop/Workspace";
import {monthlyCards,summarySport,uniqueSessions} from "./desktop/modalities";
import {Velocity57} from "./Velocity57";
import {CalendarMonth58,HomeIcon58,MiniDate58} from "./Home58";
import "./p58.css";
import "./p57.css";
import "./desktop/p52.css";
import "./desktop/workspace.css";
import {AgendaHead52,Week52} from "./desktop/AgendaWeek52";
import {checkSlot} from "./desktop/fit52";
import {hhmm,type Slot} from "./desktop/week52";
import {Overview52} from "./desktop/Overview52";
import {Reports52} from "./desktop/Reports52";
import {emptyQuery,cutoffs,type Query} from "./desktop/desk52";
import LastPresence from "@/components/home/LastPresence";
import {lastConfirmedPresence} from "@/lib/home/last-presence";
import {birthdayPhone} from "@/lib/birthday-whatsapp";
import "./home/actions82.css";
import "./desktop/p51.css";
import "./mobile/mobile.css";
import "./students/history74.css";
import "./home/phone63.css";
import "./home/summary64.css";
import {DayProgress64,daySegments65} from "./home/DayProgress64";
import "./desktop/p54.css";
import "./home/header64.css";
import "./home/header75.css";
import {Horizon75} from "./home/Horizon75";
import "./home/summary72.css";
import "./home/agenda73.css";
import {dayWorkouts,lessonTones,railDate,showLessonColors} from "./desktop/day54";
import {workouts73,WorkoutTile73,WorkoutIcon73} from "./home/Workouts73";
import {MobileWeek} from "./mobile/MobileWeek";
import {Fragment} from "react";
import {operationalSession,absenceLocalDate} from "@/lib/calendar/absence-policy";
import {PersonalBatchCancellation} from '@/components/calendar/AgendaOperations';
import {personalTeachingEvents,taughtBySubstitute} from '@/lib/kids/personal-teaching';
import StudentLifecycle from "./students/StudentLifecycle";
import DirectoryToolbar74 from "./students/DirectoryToolbar74";
import directoryStyles from "./students/Directory74.module.css";
import {ageBand, directoryCounts, filterDirectory, initials, isDirectoryFilter, type DirectoryFilter} from "./students/directory74";
import AgendaAppointmentCard from "./calendar/AgendaAppointmentCard";
import {FixedAppointmentsManager,FixedAppointmentRow,useFixedAppointments} from "./appointments/FixedAppointments";
import notebook from "./students/StudentNotebook.module.css";
import NotebookHeader76 from "./students/NotebookHeader76";
import StudentPhoto82 from "./students/StudentPhoto82";
import Overview82,{SideNotes82} from "./students/Overview82";
import PageHeader,{BackButton} from "./navigation/PageNavigation";
import {studentStartDateDisplay} from "@/lib/students/start-date-display";
import agendaRail from "./home/DesktopAgendaRail.module.css";
import {fixedAgendaProjection} from "@/lib/appointments/agenda";
import {type FixedOccurrence,fixedOccurrences,localDay,overlapsFixed} from "@/lib/appointments/fixed";
import SpotifyPanelLink from "./home/SpotifyPanelLink";
import {pauseLabel} from "@/lib/students/lifecycle";
import {useBirthdayWhatsApp} from "@/components/home/BirthdayWhatsApp";
import PersonalAgendaTools from "./calendar/PersonalAgendaTools";
import {visibleDuringKidsBreak} from "@/lib/kids/regular-break";
import {projectHomeKidsEvents} from "@/lib/kids/home-calendar";
import WidgetOccurrenceHistory from "./WidgetOccurrenceHistory";
import EvolutionReport from "@/components/evolution/EvolutionReport";
import AnnualReview from "@/components/retrospective/AnnualReview";
import CalendarTimeEditor from "@/components/calendar/CalendarTimeEditor";
import CalendarAppointmentDetails from "./calendar/CalendarAppointmentDetails";
import CalendarRosterEditor from "@/components/calendar/CalendarRosterEditor";
import AbsenceSyncPanel from "@/components/calendar/AbsenceSyncPanel";

import {useAbsenceRemoval} from "@/components/calendar/useAbsenceRemoval";
import {projectRoster} from "@/lib/calendar/roster";

import logoPresentation from "./navigation/LogoPresentation.module.css";
import homeCentral from "./HomeCentral.module.css";
import {Commitments79, InboxHead79, TaskRows79, taskColumns79} from "./home/TaskBoard79";
import tasks79 from "./home/TaskBoard79.module.css";
import homeVisual from "./home/HomeAppearance.module.css";
import {useHomeAppearance} from "./home/appearance";
import HomeIcon from "./home/HomeIcon";
import AttendanceCorrection from "./calendar/AttendanceCorrection";
import AbsenceDateCorrections from "./calendar/AbsenceDateCorrections";
import {isRealizedSession} from "@/lib/calendar/session-history";
import TaskDialog from "./home/TaskDialog";
import sharedVisual from "./navigation/SharedAppearance.module.css";
import homeTools from "./home/HomeTools.module.css";
import homeRefinements from "./home/HomeRefinements.module.css";
import {useSharedAppearance} from "./navigation/appearance";
import NavigationStrip from "./navigation/NavigationStrip";
import MenuIcon64 from "./navigation/MenuIcon64";
import MenuIcon65 from "./navigation/MenuIcon65";
import ModuleSurface,{useModuleAppearance} from "./visual-modules/ModuleSurface";
import {moduleFor} from "./visual-modules/defaults";
import ModuleMetricIcon from "./visual-modules/MetricIcon";
import AgendaToolbar from "./calendar/AgendaToolbar";
import {FinanceDeviceTrust} from "./financeiro/FinanceDeviceTrust";
import settingsSections from "./settings/SettingsSections.module.css";
import {widgetCalendarRange,widgetOccurrenceDestination,type WidgetOccurrence} from "@/lib/widget/agenda-navigation";
import WidgetEventEditor from "./WidgetEventEditor";
import {widgetTarget} from "@/lib/widget/links";
import {createPortal} from "react-dom";

import { FormEvent, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { restoredNavigation, moveDraftExercise, draftExercisesForReuse } from "../lib/navigation";
import { useRouter, useSearchParams } from "next/navigation";
import type { Assessment, CalendarEvent, Exercise, Measurements, Session, Student, TennisCategory, Workout, WorkoutProtocol, WorkoutSlot } from "@/types/models";

import { loadStudents, saveStudents } from "@/lib/storage";
import { exportStudentSessionsCsv } from "@/lib/export";
import { exportWorkoutJpeg, exportWorkoutPdf } from "@/lib/workout-export";
import { parseGalileuStructuredText, ocrNumber, type GalileuPdfImport } from "@/lib/assessments/text-import";
import { workoutPageTitle } from "@/lib/workout-page-title";
import RecordsConsultation, {type ConsultationRecord} from "@/components/assessments/RecordsConsultation";
import consultationStyles from "@/components/assessments/RecordsConsultation.module.css";
import AssessmentInsights from "@/components/assessments/AssessmentInsights";
import StudentConsultationSummary from "@/components/assessments/StudentConsultationSummary";
import HomeStudentActions from "@/components/HomeStudentActions";
import { rosterWriteHeaders } from "@/lib/students/revision";
import FinanceiroPage from "@/components/financeiro/FinanceiroPage";
import RoutineToday from "@/components/routine/RoutineToday";
import PerformancePage from "@/components/performance/PerformancePage";
import BackupCenter from "@/components/backup/BackupCenter";
import KidsPage, {type KidsLessonOpenRequest} from "@/components/kids/KidsPage";
import HomeKidsLessonCard from "@/components/home/HomeKidsLessonCard";
import type {KidsCategory,KidsData,KidsStudent} from "@/types/kids";
import {normalizeKidsData} from "@/lib/kids/seed-core";
import {isKidsFifthMonthlyLesson} from "@/lib/kids/replacement-balance";
import type {FinanceData} from "@/types/financeiro";
import { emptyFinanceView } from "@/lib/financeiro/empty-view";
import { fetchFinanceCloud, loadFinanceData, saveFinanceCloud } from "@/lib/financeiro/storage";
import { financeSummary } from "@/lib/financeiro/calculos";
import type { PerformanceActivity, PerformanceGear } from "@/types/performance";

type View = "today" | "students" | "workouts-overview" | "history-overview" | "assessments-overview" | "agenda" | "finance" | "reports" | "kids" | "performance" | "data" | "settings" | "weather" | "student" | "workout-editor" | "planned-session" | "historical-workout" | "free-session" | "attendance-session";
type StudentTab = "summary" | "timeline" | "workouts" | "history" | "assessments" | "finance" | "files";
import {todoistCalendarDates} from "@/lib/todoist-calendar";
type DmpNote = { id:string; title?:string; text:string; done:boolean; createdAt:string; updatedAt:string; dueDate?:string; dueTime?:string; dueString?:string; priority?:number };

type AgendaRange = "day" | "week" | "month" | "year" | "list";

function todoistPriorityValue(note:DmpNote){
  const value=Number(note.priority||4);
  return value>=1&&value<=4?value:4;
}

function todoistPriorityLabel(priority:number){
  if(priority===1)return "P1";
  if(priority===2)return "P2";
  if(priority===3)return "P3";
  return "P4";
}

function todoistDueLabel(note:DmpNote,compact=false){
  if(!note.dueDate)return "";
  const raw=note.dueDate.slice(0,10);
  const base=new Date(`${raw}T12:00:00`);
  if(Number.isNaN(base.getTime()))return note.dueString||note.dueDate;
  const todayKey=today();
  const tomorrowDate=new Date(`${todayKey}T12:00:00`);
  tomorrowDate.setDate(tomorrowDate.getDate()+1);
  const tomorrowKey=localDateKey(tomorrowDate);
  const dateLabel=raw===todayKey?"Hoje":raw===tomorrowKey?"Amanhã":compact
    ?base.toLocaleDateString("pt-BR",{day:"2-digit",month:"2-digit"})
    :base.toLocaleDateString("pt-BR",{day:"2-digit",month:"2-digit",year:"numeric"});
  return note.dueTime?`${dateLabel} · ${note.dueTime}`:dateLabel;
}


type PersonalWorkoutTemplate = {
  id:string;
  name:string;
  description:string;
  protocol:WorkoutProtocol;
  sequenceSize:number;
  notes:string;
  exercises:Exercise[];
  createdAt:string;
  updatedAt:string;
};


const FINANCE_UNLOCK_KEY = "dmp_finance_unlocked_until";
const FINANCE_UNLOCK_MS = 10 * 60 * 1000;
const STUDENTS_CHANNEL = "dmp_students_sync";

function isPhoneDevice() {
  if (typeof navigator === "undefined") return false;
  return /Android|iPhone|iPod|Mobile/i.test(navigator.userAgent);
}


export default function DmpApp() {
  const modernHome=useHomeAppearance();
  const sharedAppearance=useSharedAppearance();
  const moduleAppearance=useModuleAppearance();
  const router = useRouter();
  const widgetQuery=useSearchParams().toString();
  const [students, setStudents] = useState<Student[]>([]);
  const confirmedStudents = useRef<Student[] | null>(null);
  const latestStudents = useRef(students);
  const rosterSaving = useRef(false);
  const [rosterRetry, setRosterRetry] = useState(0);
  const [rosterError, setRosterError] = useState("");
  const rosterPending = () => rosterSaving.current || latestStudents.current !== confirmedStudents.current;
  function editLocalStudents(update: (current:Student[])=>Student[]) {
    const next=update(latestStudents.current);
    latestStudents.current=next;
    setStudents(next);
  }
  function acceptSavedStudents(next: Student[]) {
    confirmedStudents.current = next;
    latestStudents.current = next;
    setStudents(next);
    try { saveStudents(next); } catch {}
  }
  function acceptExternalStudents(next: Student[]) {
    if (rosterPending()) {
      setRosterError("Há alterações locais não confirmadas. Confira a gravação antes de atualizar os alunos.");
      return;
    }
    acceptSavedStudents(next);
  }
  const [studentsUnavailable, setStudentsUnavailable] = useState(false);
  const [studentsLoaded, setStudentsLoaded] = useState(false);
const [cloudWritable, setCloudWritable] = useState(false);
  const [navigationReady,setNavigationReady]=useState(false);
  const financeSubmitting=useRef(false);
  const financeAttempt=useRef(0);
  const [financeBusy,setFinanceBusy]=useState(false);
  const [financeTrust,setFinanceTrust]=useState(false);
  const [view, setView] = useState<View>("today");
  const wideWorkspace=useWideWorkspace();
  const weekScroll=useRef({key:"",y:0});
  const [compactWeek,setCompactWeek]=useState(true);
  const [assessmentList,setAssessmentList]=useState(emptyQuery);
  const [trainingList,setTrainingList]=useState(emptyQuery);
  const [ranking,setRanking]=useState(emptyQuery);
  const [reportMonth,setReportMonth]=useState(()=>today().slice(0,7));
  const origin52=useRef<{page:View;top:number}|null>(null);
  function remember52(){origin52.current={page:view,top:window.scrollY};}
  function student52(id:string,tab:StudentTab="summary"){remember52();openStudent(id,tab);}
  useEffect(()=>{
    const origin=origin52.current;
    if(!origin)return;
    if(view===origin.page){
      const f=requestAnimationFrame(()=>{window.scrollTo(0,origin.top);origin52.current=null;});
      return ()=>cancelAnimationFrame(f);
    }
    if(!["student","free-session","attendance-session","planned-session","historical-workout","workout-editor"].includes(view))origin52.current=null;
  },[view,wideWorkspace]);
  const Consultation = wideWorkspace ? DesktopConsultation : StudentConsultationSummary;
  const [composeTask,setComposeTask]=useState(false);
  const directoryScroll=useRef<number|null>(null);
  useEffect(()=>{
    if(view!=="students"||directoryScroll.current===null)return;
    const y=directoryScroll.current;
    const frame=requestAnimationFrame(()=>{window.scrollTo(0,y);directoryScroll.current=null;});
    return ()=>cancelAnimationFrame(frame);
  },[view]);
  const [tab, setTab] = useState<StudentTab>("summary");
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [selectedWorkoutId, setSelectedWorkoutId] = useState<string | null>(null);
  const [workoutEditorSlot, setWorkoutEditorSlot] = useState<WorkoutSlot>("A");
  const [search, setSearch] = useState("");
  const [directoryFilter, setDirectoryFilter] = useState<DirectoryFilter>(null);
  const [studentFilter, setStudentFilter] = useState<"ACTIVE" | "ARCHIVED">("ACTIVE");
  const [showStudentForm, setShowStudentForm] = useState(false);
  const [showEditStudentForm, setShowEditStudentForm] = useState(false);
  const [showAssessmentForm, setShowAssessmentForm] = useState(false);
  const [workoutToCopy, setWorkoutToCopy] = useState<Workout | null>(null);
  const [sessionToReuse,setSessionToReuse]=useState<Session|null>(null);
  const [historicalSessionPreview,setHistoricalSessionPreview]=useState<Session|null>(null);
  // A Home shortcut targets one record, only on the next visit to its student's tab.
  const homeRecord=useRef<{studentId:string;area:"history"|"assessments";id:string}|null>(null);
  function openHomeRecord(studentId:string,area:"history"|"assessments",id?:string){
    const student=students.find(item=>item.id===studentId);
    if(!student)return;
    openStudent(studentId,area);
    if(!id)return;
    if(area==="history"){
      const session=student.sessions.find(item=>item.id===id);
      if(!session||!isRealizedSession(session,localDay()))return;
      if(session.source!=="ATTENDANCE"&&historicalSessionWorkoutExercises(session).length){
        setHistoricalSessionPreview({...session,completedExercises:session.completedExercises.map(ex=>({...ex}))});
        setView("historical-workout");
        return;
      }
    }
    homeRecord.current={studentId,area,id};
  }
  const [personalWorkoutTemplates,setPersonalWorkoutTemplates]=useState<PersonalWorkoutTemplate[]>([]);
  const [workoutTemplatesLoaded,setWorkoutTemplatesLoaded]=useState(false);

  const [calendarStatus, setCalendarStatus] = useState<{configured:boolean;connected:boolean}>({configured:false,connected:false});
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([]);
  const calendarLoadSequence=useRef(0);
  const [calendarRange,setCalendarRange]=useState<AgendaRange>("week");
  const [calendarAnchor,setCalendarAnchor]=useState(today());
  const [calendarLoading, setCalendarLoading] = useState(false);
  const [calendarLoaded, setCalendarLoaded] = useState(false);
  const [calendarFailure,setCalendarFailure]=useState("");
  const [coverage,setCoverage]=useState<{date:string;days:number}|null>(null);
  const currentStudents=useRef(students);
  const readingCalendar=useRef(false);
  const currentRead=useRef(refreshCalendarDay);
  const agendaInterval=view==="agenda"?agendaRequestRange(calendarAnchor,calendarRange,!wideWorkspace):null;
  const agendaKey=agendaInterval?agendaInterval.date+"/"+agendaInterval.days:"";
  useLayoutEffect(()=>{
    currentStudents.current=students;
    currentRead.current=refreshCalendarDay;
  });
  // Discard both success and failure from the previous screen or interval.
  useLayoutEffect(()=>()=>{
    calendarLoadSequence.current++;
    readingCalendar.current=false;
  },[view,calendarStatus.connected,agendaKey]);
  const [calendarSync, setCalendarSync] = useState<{dailyAt:string;weeklyAt:string;weeklyCount:number}>({dailyAt:"",weeklyAt:"",weeklyCount:0});
  const [historySearch, setHistorySearch] = useState("");
  const [historySource, setHistorySource] = useState<"ALL"|"PLANNED"|"FREE"|"ATTENDANCE"|"IMPORTED">("ALL");
  const [historyPeriod, setHistoryPeriod] = useState<"ALL"|"30"|"90"|"YEAR">("ALL");
  const [workoutsOnly, setWorkoutsOnly] = useState(false);
  const [showGoogleEventForm, setShowGoogleEventForm] = useState(false);
  const [showFinancePin, setShowFinancePin] = useState(false);
  const [financePin, setFinancePin] = useState("");
  const [financePinError, setFinancePinError] = useState("");
  const [notes, setNotes] = useState<DmpNote[]>([]);
  const [newNoteTitle, setNewNoteTitle] = useState("");
  const [newNote, setNewNote] = useState("");
  const [newNoteDate, setNewNoteDate] = useState("");
  const [newNoteTime, setNewNoteTime] = useState("");
  const [newNotePriority, setNewNotePriority] = useState(4);
  const [notesBusy, setNotesBusy] = useState(false);
  const [notesError, setNotesError] = useState("");
  const [removedNote, setRemovedNote] = useState<{note:DmpNote;index:number}|null>(null);
  const [editingNoteId, setEditingNoteId] = useState<string|null>(null);
  const [editingNoteTitle, setEditingNoteTitle] = useState("");
  const [editingNoteText, setEditingNoteText] = useState("");
  const [editingNoteDate, setEditingNoteDate] = useState("");
  const [editingNoteTime, setEditingNoteTime] = useState("");
  const [editingNotePriority, setEditingNotePriority] = useState(4);
  const [kidsLessonRequest,setKidsLessonRequest]=useState<KidsLessonOpenRequest|null>(null);
  const [kidsStudentRequest,setKidsStudentRequest]=useState<string|null>(null);
  const [kidsEntryKey,setKidsEntryKey]=useState(0);
  const [homeMonthKidsCount,setHomeMonthKidsCount]=useState<number|null>(null);
  const [homeMonthKidsRows,setHomeMonthKidsRows]=useState<CalendarEvent[]>([]);
  const [homeKidsCalendarEvents,setHomeKidsCalendarEvents]=useState<CalendarEvent[]>([]);
  const [homeKidsCardData,setHomeKidsCardData]=useState<KidsData|null>(null);
  const homeKidsReadSequence=useRef(0);
  function acceptHomeKidsData(data:KidsData){homeKidsReadSequence.current++;setHomeKidsCardData(data);}
  const [showMobileActions,setShowMobileActions]=useState(false);
  const [trainingStatus,setTrainingStatus]=useState<"loading"|"ready"|"error">("loading");
  const [trainingRetry,setTrainingRetry]=useState(0);
  const [todayPerformanceActivities,setTodayPerformanceActivities]=useState<PerformanceActivity[]>([]);
  const [homeGears,setHomeGears]=useState<PerformanceGear[]>([]);
  const [boundary54,setBoundary54]=useState(0);
  useEffect(()=>{
    if(!wideWorkspace||view!=="today"||!showLessonColors)return;
    const now=Date.now();
    const boundary=[...calendarEvents,...homeKidsCalendarEvents].flatMap(e=>[Date.parse(e.start),Date.parse(e.end)])
      .reduce((min,t)=>t>now?Math.min(t,min):min,Infinity);
    const refresh=()=>setBoundary54(x=>x+1);
    const timer=boundary-now<86400000?setTimeout(refresh,boundary-now+30):undefined;
    document.addEventListener("visibilitychange",refresh);
    return ()=>{clearTimeout(timer);document.removeEventListener("visibilitychange",refresh)};
  },[wideWorkspace,view,calendarEvents,homeKidsCalendarEvents,boundary54]);
  const [homePerformanceActivities,setHomePerformanceActivities]=useState<PerformanceActivity[]>([]);
  const [spotifyState,setSpotifyState]=useState<{
    connected:boolean;
    active?:boolean;
    isPlaying?:boolean;
    track?:{name:string;artist:string;image:string}|null;
    progressMs?:number;
    durationMs?:number;
  }>({connected:false});
  const spotifyRetryAt=useRef(0);
  const spotifyRequest=useRef<Promise<Response>|null>(null);
  const [spotifyBusy,setSpotifyBusy]=useState(false);
  const [spotifyProgressMs,setSpotifyProgressMs]=useState(0);
  const [selectedPerformanceActivityId,setSelectedPerformanceActivityId]=useState<string|null>(null);
  const deepLinkHandled = useRef(false);
  const widgetNavigationHandled=useRef<string|null>(null);
  const [widgetAgendaOccurrence,setWidgetAgendaOccurrence]=useState<WidgetOccurrence|null>(null);
  const sessionReturnView = useRef<View>("student");
  const [homePresence,setHomePresence]=useState<{studentId:string;slot:CalendarEvent}|null>(null);
  const [homeRegistration,setHomeRegistration]=useState<{studentId:string;slot:CalendarEvent}|null>(null);
  useEffect(()=>{if(view!=="free-session")setHomeRegistration(null);},[view]);
  useEffect(()=>{if(view!=="attendance-session")setHomePresence(null);},[view]);
  const browserHistoryReady = useRef(false);
  const browserBackRestoring = useRef(false);
  useEffect(() => {
    const nativeFetch = window.fetch.bind(window);
    let redirecting = false;
    const guardedFetch: typeof window.fetch = async (...args) => {
      const response = await nativeFetch(...args);
      if (!redirecting && response.status === 401) {
        const payload = await response.clone().json().catch(() => null);
        if (payload?.message === "Sessão inválida. Entre novamente no DMP.") {
          redirecting = true;
          const login=new URL("/login",window.location.origin);if(widgetTarget(window.location.search))login.searchParams.set("next",window.location.pathname+window.location.search);window.location.replace(login.pathname+login.search);
        }
      }
      return response;
    };
    window.fetch = guardedFetch;
    return () => {
      if (window.fetch === guardedFetch) window.fetch = nativeFetch;
    };
  }, []);

  useEffect(()=>{
    let active=true;
    const params=new URLSearchParams(window.location.search);
    const saved=restoredNavigation(window.history.state?.dmpFinancePending?{...window.history.state,view:"finance"}:window.history.state,params.get("home")==="1"||Boolean(widgetTarget(params.toString())));
    if(params.get("home")==="1")window.history.replaceState(null,"","/app");
    async function restore(){
      if(saved){
        const q=window.history.state?.dmpQueries||{};
        if(typeof q.search==="string")setSearch(q.search);
        if(typeof q.historySearch==="string")setHistorySearch(q.historySearch);
        if(["ACTIVE","ARCHIVED"].includes(q.studentFilter))setStudentFilter(q.studentFilter);
        if(q.studentFilter==="ACTIVE" && isDirectoryFilter(q.directoryFilter))setDirectoryFilter(q.directoryFilter);
        if(["ALL","PLANNED","FREE","ATTENDANCE","IMPORTED"].includes(q.historySource))setHistorySource(q.historySource);
        if(["ALL","30","90","YEAR"].includes(q.historyPeriod))setHistoryPeriod(q.historyPeriod);
        if(["day","week","month","year","list"].includes(q.calendarRange))setCalendarRange(q.calendarRange);
        if(/^\d{4}-\d{2}-\d{2}$/.test(q.calendarAnchor||""))setCalendarAnchor(q.calendarAnchor);
        setSelectedStudentId(saved.selectedStudentId);setTab(saved.tab as StudentTab);
        if(saved.view==="finance"){
          try{const r=await fetch("/api/finance/pin",{cache:"no-store"});const result=await r.json();
            if(!active)return;
            if(r.ok&&result.unlocked){sessionStorage.setItem(FINANCE_UNLOCK_KEY,String(result.until));setView("finance");}
            else {sessionStorage.removeItem(FINANCE_UNLOCK_KEY);setShowFinancePin(true);}
          }catch{if(active)setShowFinancePin(true);}
        }else setView(saved.view as View);
      }
      if(active)setNavigationReady(true);
    }
    void restore();return()=>{active=false;};
  },[]);
  useEffect(()=>{
    if(navigationReady&&studentsLoaded&&view==="student"&&!students.some(s=>s.id===selectedStudentId)){setSelectedStudentId(null);setView("today");}
  },[navigationReady,studentsLoaded,students,view,selectedStudentId]);


  // Histórico real de navegação: cada tela do DMP vira uma etapa do botão/gesto Voltar.
  useEffect(() => {
    if(!navigationReady)return;
    const snapshot={dmpNav:true,view,tab,selectedStudentId,dmpFinancePending:showFinancePin,dmpQueries:{search,studentFilter,directoryFilter,historySearch,historySource,historyPeriod,calendarRange,calendarAnchor}};
    if(!browserHistoryReady.current){
      window.history.replaceState({...window.history.state,...snapshot},"",window.location.href);
      browserHistoryReady.current=true;
      return;
    }
    if(browserBackRestoring.current){
      browserBackRestoring.current=false;
      return;
    }
    const state=window.history.state;
    const same=state?.dmpNav&&state.view===view&&state.tab===tab&&(state.selectedStudentId||null)===(selectedStudentId||null);
    if(!same)window.history.pushState({...state,...snapshot},"",window.location.href);
    else window.history.replaceState({...state,...snapshot},"",window.location.href);
  },[view,tab,selectedStudentId,navigationReady,search,studentFilter,directoryFilter,historySearch,historySource,historyPeriod,calendarRange,calendarAnchor,showFinancePin]);

  useEffect(() => {
    const restoreCurrent=()=>window.history.pushState({...window.history.state,dmpNav:true,view,tab,selectedStudentId},"",window.location.href);
    const onPopState=(event:PopStateEvent)=>{
      if(showFinancePin){setShowFinancePin(false);restoreCurrent();return;}
      if(showStudentForm){setShowStudentForm(false);restoreCurrent();return;}
      if(showEditStudentForm){setShowEditStudentForm(false);restoreCurrent();return;}
      if(showAssessmentForm){setShowAssessmentForm(false);restoreCurrent();return;}
      if(showGoogleEventForm){setShowGoogleEventForm(false);restoreCurrent();return;}
      if(view==="workout-editor"&&!confirm("Voltar sem salvar? Alterações feitas nesta montagem podem ser perdidas.")){restoreCurrent();return;}
      const state=event.state;
      if(state?.dmpNav){
        browserBackRestoring.current=true;
        setSelectedStudentId(state.selectedStudentId||null);
        setTab((state.tab||"summary") as StudentTab);
        if(state.view==="finance"){setView("today");void navigateMain("finance");}else {financeAttempt.current++;setView((state.view||"today") as View);}
        return;
      }
      // Fallback: sem histórico interno válido, volta para Hoje em vez de saltar de forma imprevisível.
      if(view!=="today"){
        browserBackRestoring.current=true;
        setSelectedStudentId(null);
        setTab("summary");
        setView("today");
        window.history.pushState({dmpNav:true,view:"today",tab:"summary",selectedStudentId:null},"",window.location.href);
      }
    };
    window.addEventListener("popstate",onPopState);
    return()=>window.removeEventListener("popstate",onPopState);
  },[view,tab,selectedStudentId,showFinancePin,showStudentForm,showEditStudentForm,showAssessmentForm,showGoogleEventForm]);


  useEffect(()=>{
  let cancelled=false;

  fetch("/api/workout-templates",{cache:"no-store"})
    .then(async response=>{
      const result=await response.json();

      if(!response.ok||!result.ok){
        throw new Error(
          result.error||
          "Falha ao carregar biblioteca de treinos."
        );
      }

      if(cancelled)return;

      if(result.updatedAt){
        window.sessionStorage.setItem(
          "dmp_workout_templates_cloud_updated_at",
          String(result.updatedAt)
        );
      }else{
        window.sessionStorage.removeItem(
          "dmp_workout_templates_cloud_updated_at"
        );
      }

      setPersonalWorkoutTemplates(
        Array.isArray(result.data)
          ?result.data
          :[]
      );

      setWorkoutTemplatesLoaded(true);
    })
    .catch(error=>{
      console.error(
        "Erro ao carregar biblioteca de treinos:",
        error
      );
    });

  return()=>{cancelled=true;};
},[]);

  useEffect(()=>{
  if(!workoutTemplatesLoaded)return;

  const timer=window.setTimeout(()=>{
    const expected=
      window.sessionStorage.getItem(
        "dmp_workout_templates_cloud_updated_at"
      )||"";

    const headers:Record<string,string>={
      "Content-Type":"application/json"
    };

    if(expected){
      headers["X-DMP-Expected-Updated-At"]=expected;
    }

    void fetch("/api/workout-templates",{
      method:"PUT",
      headers,
      body:JSON.stringify(personalWorkoutTemplates)
    })
      .then(async response=>{
        const result=
          await response.json().catch(()=>({}));

        if(response.status===409){
          alert(
            "A Biblioteca de Treinos foi alterada em outra aba ou dispositivo. Esta gravação foi bloqueada para proteger os dados. Atualize a página antes de continuar."
          );
          return;
        }

        if(!response.ok||!result.ok){
          throw new Error(
            result.error||
            "Falha ao salvar biblioteca de treinos."
          );
        }

        if(result.updatedAt){
          window.sessionStorage.setItem(
            "dmp_workout_templates_cloud_updated_at",
            String(result.updatedAt)
          );
        }
      })
      .catch(error=>{
        console.error(
          "Erro ao salvar biblioteca de treinos:",
          error
        );
      });
  },350);

  return()=>window.clearTimeout(timer);
},[
  personalWorkoutTemplates,
  workoutTemplatesLoaded
]);

useEffect(() => {
  let cancelled = false;

  async function loadStudentsFromCloud() {
    const noCache:Student[] = [];
    const localStudents = loadStudents(noCache);

    try {
      const response = await fetch("/api/data", { cache: "no-store" });

      if (response.status === 401 || response.status === 403) {
        if (!cancelled) { setStudents([]); setCloudWritable(false); setStudentsUnavailable(true); }
        return;
      }
      if (!response.ok) {
        throw new Error("Falha ao carregar dados da nuvem");
      }

      const result = await response.json();

      if (!Array.isArray(result.data)) {
        throw new Error("Dados da nuvem inválidos");
      }

      if (cancelled) return;

      acceptSavedStudents(result.data as Student[]);
      setCloudWritable(true);
    } catch (error) {
      console.error("Nuvem indisponível; usando backup local:", error);

      if (cancelled) return;

      acceptSavedStudents(localStudents);
      setStudentsUnavailable(localStudents === noCache);
      setCloudWritable(false);
    } finally {
      if (!cancelled) {
        setStudentsLoaded(true);
      }
    }
  }

  void loadStudentsFromCloud();

  return () => {
    cancelled = true;
  };
}, []);

useEffect(() => {
  if (!studentsLoaded || studentsUnavailable || students === confirmedStudents.current) return;
  if (!cloudWritable) {
    setRosterError("Sem conexão: alteração não enviada. Não feche esta tela; confira a conexão.");
    return;
  }
  if (rosterSaving.current || rosterError) return;

  const timer = window.setTimeout(async () => {
    if (rosterSaving.current || latestStudents.current !== students || !confirmedStudents.current) return;
    rosterSaving.current = true;
    const base = confirmedStudents.current;
    try {
      const response = await fetch("/api/data", {
        method: "PUT",
        headers: await rosterWriteHeaders(base),
        body: JSON.stringify(students),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.ok) throw Error(result.error || "Gravação não confirmada.");
      confirmedStudents.current = students;
      try { saveStudents(students); } catch {}
      const channel = new BroadcastChannel(STUDENTS_CHANNEL);
      channel.postMessage({type:"refresh"});
      channel.close();
    } catch (error) {
      setRosterError(error instanceof Error ? error.message : "Gravação não confirmada.");
    } finally {
      rosterSaving.current = false;
      setRosterRetry(n => n+1);
    }
  }, 300);
  return () => window.clearTimeout(timer);
}, [students, studentsLoaded, cloudWritable, studentsUnavailable, rosterRetry, rosterError]);

useEffect(() => {
  const beforeUnload = (event: BeforeUnloadEvent) => {
    if (confirmedStudents.current && rosterPending()) { event.preventDefault(); event.returnValue = ""; }
  };
  window.addEventListener("beforeunload", beforeUnload);
  return () => window.removeEventListener("beforeunload", beforeUnload);
}, []);

useEffect(() => {
  if (!studentsLoaded || deepLinkHandled.current) return;
  deepLinkHandled.current = true;
  const params = new URLSearchParams(window.location.search);
  const mode=params.get("mode");
  const studentId = params.get("student");
  const student = students.find(item => item.id === studentId);
  if(!student)return;

  if(mode==="planned-session"){
    const workoutId = params.get("workout");
    const workout = student.workouts.find(item => item.id === workoutId && item.active !== false);
    if(!workout)return;
    setSelectedStudentId(student.id);
    setSelectedWorkoutId(workout.id);
    setView("planned-session");
    return;
  }

  if(mode==="historical-session"){
    const sessionId=params.get("session");
    const session=student.sessions.find(item=>item.id===sessionId);
    if(!session||!session.completedExercises.length)return;
    setSelectedStudentId(student.id);
    setHistoricalSessionPreview({...session,completedExercises:session.completedExercises.map(exercise=>({...exercise}))});
    setView("historical-workout");
  }
}, [studentsLoaded, students]);

useEffect(() => {
  const channel = new BroadcastChannel(STUDENTS_CHANNEL);
  channel.onmessage = async () => {
    if (rosterPending()) return;
    const base = confirmedStudents.current;
    try {
      const response = await fetch("/api/data", {cache:"no-store"});
      const result = await response.json();
      if (response.ok && Array.isArray(result.data) && !rosterPending() && base === confirmedStudents.current) {
        acceptSavedStudents(result.data as Student[]);
      }
    } catch {}
  };
  return () => channel.close();
}, []);
useEffect(() => {
  let cancelled=false;

  const refresh=async()=>{
    try{
      const response=await fetch("/api/notes",{cache:"no-store"});
      const result=await response.json().catch(()=>({}));
      if(!response.ok||!result.ok){
        throw new Error(result.error||"Falha ao carregar recados do Todoist.");
      }
      if(cancelled)return;
      setNotes(Array.isArray(result.data)?result.data:[]);
      setNotesError(String(result.google?.warning||""));
    }catch(error){
      if(cancelled)return;
      console.error("Erro ao carregar recados do Todoist:",error);
      setNotesError(error instanceof Error?error.message:"Falha ao carregar recados do Todoist.");
    }
  };

  const onFocus=()=>{void refresh();};
  const onVisibility=()=>{
    if(document.visibilityState==="visible")void refresh();
  };

  void refresh();
  window.addEventListener("focus",onFocus);
  document.addEventListener("visibilitychange",onVisibility);
  const timer=window.setInterval(()=>{
    if(document.visibilityState==="visible")void refresh();
  },30000);

  return()=>{
    cancelled=true;
    window.removeEventListener("focus",onFocus);
    document.removeEventListener("visibilitychange",onVisibility);
    window.clearInterval(timer);
  };
},[]);

useEffect(()=>{
  if(view!=="today")return;
  let cancelled=false;

  const controller=new AbortController();
  const timeout=window.setTimeout(()=>controller.abort(),15000);
  const day=today();
  const month=day.slice(0,7);
  setTrainingStatus("loading");
  const loadHomePerformance=async()=>{
    try{
      const response=await fetch("/api/performance?homeMonth="+month,{cache:"no-store",signal:controller.signal});
      if(!response.ok)throw Error();
      const result=await response.json();
      const activities:PerformanceActivity[]=result?.data?.activities;
      if(result?.ok===false||(result?.homeMonth!=null&&result.homeMonth!==month)||
         !Array.isArray(activities)||activities.some(a=>!a||typeof a.id!=="string"||typeof a.date!=="string"))throw Error();
      if(cancelled)return;
      const rows=uniqueSessions(activities);
      setHomePerformanceActivities(rows);
      setHomeGears(Array.isArray(result?.data?.gears)?result.data.gears:[]);
      setTodayPerformanceActivities(rows.filter(a=>a.date===day).sort((a,b)=>(b.createdAt||"").localeCompare(a.createdAt||"")));
      setTrainingStatus("ready");
    }catch{
      if(!cancelled)setTrainingStatus("error");
    }finally{window.clearTimeout(timeout);}
  };
  void loadHomePerformance();
  return()=>{cancelled=true;window.clearTimeout(timeout);controller.abort();};
},[view,trainingRetry]);

useEffect(()=>{
  if(view!=="student")return;
  const frame=window.requestAnimationFrame(()=>{
    const jump=homeRecord.current;
    homeRecord.current=null;
    if(jump&&jump.studentId===selectedStudentId&&jump.area===tab){
      const record=document.getElementById((tab==="history"?"history-record-":"assessment-record-")+jump.id);
      if(record){
        if(record instanceof HTMLDetailsElement)record.open=true;
        const target=record.querySelector("summary")||record;
        if(target===record)target.tabIndex=-1;
        target.focus({preventScroll:true});
        record.scrollIntoView({block:"center",behavior:"instant"});
        return;
      }
    }
    window.scrollTo({top:0,left:0,behavior:"auto"});
  });
  return ()=>window.cancelAnimationFrame(frame);
},[view,selectedStudentId]);

async function requestSpotify(action?:"play"|"pause"|"next"|"previous"){
  if(Date.now()<spotifyRetryAt.current)return null;
  if(spotifyRequest.current){
    if(!action)return null;
    await spotifyRequest.current.catch(()=>null);
    if(Boolean(spotifyRequest.current)||Date.now()<spotifyRetryAt.current)return null;
  }
  const pending=fetch("/api/spotify/player",action?{
    method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action})
  }:{cache:"no-store"});
  spotifyRequest.current=pending;
  try{
    const response=await pending;
    if(!response.ok&&response.status!==401){
      const seconds=Number(response.headers.get("Retry-After"));
      spotifyRetryAt.current=Date.now()+1000*(Number.isFinite(seconds)&&seconds>0?seconds:30);
    }
    return response;
  }catch{
    spotifyRetryAt.current=Date.now()+30000;
    return null;
  }finally{spotifyRequest.current=null;}
}

async function readSpotify(cancelled:()=>boolean){
  const response=await requestSpotify();
  if(!response||cancelled())return;
  if(response.status===401){
    setSpotifyState({connected:false});
    setSpotifyProgressMs(0);
    return 401;
  }
  if(!response.ok)return;
  const data=await response.json().catch(()=>null);
  if(cancelled()||data?.connected!==true)return;
  setSpotifyState(data);
  setSpotifyProgressMs(Number(data.progressMs||0));
}

useEffect(()=>{
  if(view!=="today")return;
  let cancelled=false;
  let spotifyUnauthorized=false;
  const loadSpotify=async()=>{
    if(spotifyUnauthorized||cancelled||document.hidden)return;
    if(await readSpotify(()=>cancelled)===401)spotifyUnauthorized=true;
  };
  void loadSpotify();
  const timer=window.setInterval(()=>{void loadSpotify();},5000);
  return()=>{cancelled=true;window.clearInterval(timer);};
},[view]);

useEffect(()=>{
  setSpotifyProgressMs(Number(spotifyState.progressMs||0));

  if(view!=="today" || !spotifyState.isPlaying || !spotifyState.durationMs)return;

  const timer=window.setInterval(()=>{
    setSpotifyProgressMs(current=>
      Math.min(Number(spotifyState.durationMs||0),current+1000)
    );
  },1000);

  return()=>window.clearInterval(timer);
},[
  view,
  spotifyState.progressMs,
  spotifyState.durationMs,
  spotifyState.isPlaying,
  spotifyState.track?.name
]);

useEffect(()=>{
  if(view!=="today")return;
  const desktop=window.matchMedia("(min-width: 901px)").matches;
  const cards=[...document.querySelectorAll<HTMLElement>(".home-main-content > [data-home-size-key]")];
  const legacyIndex:Record<string,number>={highlights:2,weekly:3,calendar:4,notes:5,birthdays:8};
  cards.forEach(card=>{
    const key=card.dataset.homeSizeKey||"";
    if(!desktop){card.style.width="";card.style.height="";return;}
    let saved=localStorage.getItem(`dmp_home-${key}_size`);
    if(!saved&&legacyIndex[key]!==undefined){
      saved=localStorage.getItem(`dmp_home-card-${legacyIndex[key]}_size`);
      if(saved)localStorage.setItem(`dmp_home-${key}_size`,saved);
    }
    if(saved){try{const parsed=JSON.parse(saved);if(parsed.width)card.style.width=`${parsed.width}px`;if(parsed.height)card.style.height=`${parsed.height}px`;}catch{}}
  });
},[view]);

  function formatSpotifyTime(ms:number){
    const total=Math.max(0,Math.floor(ms/1000));
    const minutes=Math.floor(total/60);
    const seconds=total%60;
    return `${minutes}:${String(seconds).padStart(2,"0")}`;
  }

  async function controlSpotify(action:"play"|"pause"|"next"|"previous"){
    if(spotifyBusy||Date.now()<spotifyRetryAt.current)return;
    setSpotifyBusy(true);
    try{
      const command=await requestSpotify(action);
      if(command?.status===401){setSpotifyState({connected:false});setSpotifyProgressMs(0);}
      if(command?.ok)await readSpotify(()=>false);
    }catch{}
    finally{setSpotifyBusy(false);}
  }

  async function addNote(){
    const title=newNoteTitle.trim();
    const text=newNote.trim();
    if(!title)return;
    setNotesBusy(true);
    setNotesError("");
    try{
      const response=await fetch("/api/notes",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
        title,
        text,
        dueDate:newNoteDate,
        dueTime:newNoteDate?newNoteTime:"",
        priority:newNotePriority
      })});
      const result=await response.json().catch(()=>({}));
      if(!response.ok||!result.ok||!result.data)throw new Error(result.error||"Falha ao criar tarefa no Todoist.");
      setNotes(current=>[result.data as DmpNote,...current.filter(note=>note.id!==result.data.id)]);
      setNotesError(String(result.google?.warning||""));
      if(result.google?.changed)void refreshCalendarAutomatic(true);
      setNewNoteTitle("");
      setNewNote("");
      setNewNoteDate("");
      setNewNoteTime("");
      setNewNotePriority(4);
    }catch(error){
      console.error("Erro ao criar tarefa no Todoist:",error);
      setNotesError(error instanceof Error?error.message:"Falha ao criar tarefa no Todoist.");
    }finally{
      setNotesBusy(false);
    }
  }
  async function patchNote(id:string,patch:Partial<DmpNote>){
    const current=notes.find(note=>note.id===id);
    if(!current)return false;
    setNotesBusy(true);
    setNotesError("");
    try{
      const response=await fetch(`/api/notes?id=${encodeURIComponent(id)}`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(patch)});
      const result=await response.json().catch(()=>({}));
      if(!response.ok||!result.ok)throw new Error(result.error||"Falha ao atualizar recado no Todoist.");
      if(patch.done===true){
        setNotes(items=>items.filter(note=>note.id!==id));
      }else if(result.data){
        setNotes(items=>items.map(note=>note.id===id?result.data as DmpNote:note));
      }
      setNotesError(String(result.google?.warning||""));
      if(result.google?.changed)void refreshCalendarAutomatic(true);
      return true;
    }catch(error){
      console.error("Erro ao atualizar recado no Todoist:",error);
      setNotesError(error instanceof Error?error.message:"Falha ao atualizar recado no Todoist.");
      return false;
    }finally{
      setNotesBusy(false);
    }
  }
  async function removeNote(id:string){
    if(!confirm("Excluir este recado do Todoist?"))return;
    const index=notes.findIndex(note=>note.id===id);
    if(index<0)return;
    const note=notes[index];
    setNotesBusy(true);
    setNotesError("");
    try{
      const response=await fetch(`/api/notes?id=${encodeURIComponent(id)}`,{method:"DELETE"});
      const result=await response.json().catch(()=>({}));
      if(!response.ok||!result.ok)throw new Error(result.error||"Falha ao excluir recado do Todoist.");
      setRemovedNote({note,index});
      setNotes(current=>current.filter(item=>item.id!==id));
    }catch(error){
      console.error("Erro ao excluir recado do Todoist:",error);
      setNotesError(error instanceof Error?error.message:"Falha ao excluir recado do Todoist.");
    }finally{
      setNotesBusy(false);
    }
  }
  async function undoNoteRemoval(){
    if(!removedNote)return;
    setNotesBusy(true);
    setNotesError("");
    try{
      const response=await fetch("/api/notes",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
        title:removedNote.note.title||"",
        text:removedNote.note.text||"",
        dueDate:removedNote.note.dueDate||"",
        dueTime:removedNote.note.dueTime||"",
        priority:todoistPriorityValue(removedNote.note)
      })});
      const result=await response.json().catch(()=>({}));
      if(!response.ok||!result.ok||!result.data)throw new Error(result.error||"Falha ao recriar tarefa no Todoist.");
      setNotes(current=>{
        const next=[...current];
        next.splice(Math.min(removedNote.index,next.length),0,result.data as DmpNote);
        return next;
      });
      setRemovedNote(null);
    }catch(error){
      console.error("Erro ao recriar tarefa no Todoist:",error);
      setNotesError(error instanceof Error?error.message:"Falha ao recriar tarefa no Todoist.");
    }finally{
      setNotesBusy(false);
    }
  }
  function startEditingNote(note:DmpNote){
    setEditingNoteId(note.id);
    setEditingNoteTitle(note.title||"");
    setEditingNoteText(note.text);
    setEditingNoteDate(note.dueDate||"");
    setEditingNoteTime(note.dueTime||"");
    setEditingNotePriority(todoistPriorityValue(note));
  }
  function closeEditingNote(){
    setEditingNoteId(null);
    setEditingNoteTitle("");
    setEditingNoteText("");
    setEditingNoteDate("");
    setEditingNoteTime("");
    setEditingNotePriority(4);
  }
  async function saveEditedNote(){
    if(!editingNoteId)return;
    const title=editingNoteTitle.trim();
    const text=editingNoteText.trim();
    if(!title)return;
    const saved=await patchNote(editingNoteId,{
      title,
      text,
      dueDate:editingNoteDate,
      dueTime:editingNoteDate?editingNoteTime:"",
      priority:editingNotePriority
    });
    if(!saved)return;
    closeEditingNote();
  }
  function formatNoteDue(note:DmpNote){
    return todoistDueLabel(note,false);
  }

useEffect(() => {
fetch("/api/google/status")
  .then(async response=>{
    const payload=await response.json().catch(()=>null);
    return response.ok?payload:null;
  })
  .then(payload=>{if(payload)setCalendarStatus(payload);})
  .catch(()=>{});
    try {
      const dailyAt=localStorage.getItem("dmp_calendar_daily_sync")||"";
      const weeklyAt=localStorage.getItem("dmp_calendar_weekly_sync")||"";
      const weeklyCount=Number(localStorage.getItem("dmp_calendar_weekly_count")||"0");
      setCalendarSync({dailyAt,weeklyAt,weeklyCount:Number.isFinite(weeklyCount)?weeklyCount:0});
    } catch {}
  }, []);

  async function refreshCalendarDay(force=false) {
    if (!calendarStatus.connected) return;
    const last=readLocalStorage("dmp_calendar_daily_sync");
    if (!force && calendarLoaded && last && Date.now()-new Date(last).getTime()<CALENDAR_AUTO_REFRESH_MS) return;
    const loadSequence=++calendarLoadSequence.current;
    readingCalendar.current=true;
    setCalendarFailure("");
    setCalendarLoading(true);
    try {
      const monthStart=`${today().slice(0,7)}-01`; const range=view==="agenda"?agendaRequestRange(calendarAnchor,calendarRange,!wideWorkspace):{date:monthStart,days:45}; const response=await fetch(`/api/google/calendar?date=${range.date}&days=${range.days}`,{cache:"no-store"});
      if (!response.ok) {
        const errorData=await response.json().catch(()=>({}));
        if(loadSequence!==calendarLoadSequence.current)return;
        if(response.status===401||errorData?.error==="reauth_required"){
          setCalendarStatus(current=>({...current,connected:false}));
          setCalendarLoaded(false);
          setCalendarEvents([]);
          setCoverage(null);
          setCalendarFailure("Conexão da agenda expirada. Confira sua sessão e a conexão com o Google.");
          return;
        }
        throw new Error("calendar_day_failed");
      }
      const data=await response.json();
      if(loadSequence!==calendarLoadSequence.current)return;
      if(!Array.isArray(data.events))throw Error("calendar_invalid_response");
      setCalendarEvents(matchCalendarEvents(data.events,currentStudents.current).filter(visibleDuringKidsBreak).filter(event=>!(event.calendarRoster?.single?.op.startsWith("absence-")&&event.matchedStudentIds?.length===0&&event.summary==="Aula · sem participantes")));
      setCoverage(range);
      setCalendarLoaded(true);
      const now=new Date().toISOString();
      writeLocalStorage("dmp_calendar_daily_sync",now);
      setCalendarSync(current=>({...current,dailyAt:now}));
    } catch (error) {
      if(loadSequence!==calendarLoadSequence.current)return;
      setCoverage(null);
      setCalendarLoaded(false);
      setCalendarFailure("Não foi possível atualizar a Agenda. Os dados podem estar desatualizados.");
      console.error("Agenda: falha ao atualizar eventos do Google.",error);
    } finally {
      if(loadSequence===calendarLoadSequence.current){
        readingCalendar.current=false;
        setCalendarLoading(false);
      }
    }
  }

  async function refreshCalendarWeek(force=false) {
    if (!calendarStatus.connected || !isSundayInSaoPaulo()) return;
    const last=readLocalStorage("dmp_calendar_weekly_sync");
    if (!force && last && sameSaoPauloDate(last,new Date().toISOString())) return;
    try {
      const response=await fetch(`/api/google/calendar?date=${today()}&days=7`,{cache:"no-store"});
      if (!response.ok) return;
      const data=await response.json();
      const events=Array.isArray(data.events)?data.events:[];
      const now=new Date().toISOString();
      writeLocalStorage("dmp_calendar_week_cache",JSON.stringify(events));
      writeLocalStorage("dmp_calendar_weekly_sync",now);
      writeLocalStorage("dmp_calendar_weekly_count",String(events.length));
      setCalendarSync(current=>({...current,weeklyAt:now,weeklyCount:events.length}));
    } catch (error) {
      console.error(
        "Agenda: falha na atualização semanal do Google.",
        error
      );
    }
  }

  async function refreshCalendarAutomatic(forceDay=false) {
    // A confirmation can arrive after navigation. Always read the visible interval.
    await currentRead.current(forceDay);
    await refreshCalendarWeek(false);
  }

  useEffect(() => {
    if(!calendarStatus.connected){
      setCalendarLoading(false);
      setCalendarEvents([]);
      setCalendarLoaded(false);
      setCoverage(null);
      return;
    }
    if(view==="agenda"){
      void refreshCalendarAutomatic(true);
      return;
    }
    if(view!=="today"&&view!=="reports"&&view!=="workouts-overview"){
      setCalendarLoading(false);
      return;
    }
    void refreshCalendarAutomatic(view==="today");
  }, [view, calendarStatus.connected, agendaKey]);

  useEffect(() => {
    // Student changes need only a local rematch. Pending GETs use the latest list.
    setCalendarEvents(current=>current.length?matchCalendarEvents(current,students):current);
  }, [students]);

  // A ausência registrada no DMP é a fonte de verdade.
  // A sincronização do Google nunca deve apagar automaticamente uma falta já confirmada.
  useEffect(() => {
    if (!calendarStatus.connected||!(view==="today"||view==="agenda"||view==="reports"||view==="workouts-overview")) return;
    const syncWhenActive=()=>{
      if(document.visibilityState==="visible"&&!readingCalendar.current)void refreshCalendarAutomatic(true);
    };
    window.addEventListener("focus",syncWhenActive);
    document.addEventListener("visibilitychange",syncWhenActive);
    const timer=window.setInterval(()=>{
      if(document.visibilityState==="visible"&&!readingCalendar.current)void refreshCalendarAutomatic(false);
    },CALENDAR_AUTO_REFRESH_MS);
    return()=>{
      window.removeEventListener("focus",syncWhenActive);
      document.removeEventListener("visibilitychange",syncWhenActive);
      window.clearInterval(timer);
    };
  }, [calendarStatus.connected,view]);

  const canPreviewWeek=!!(view==="agenda"&&calendarRange==="week"&&agendaInterval&&coverage&&
    coverage.date<=agendaInterval.date&&dateOffset(coverage.date,coverage.days)>=dateOffset(agendaInterval.date,agendaInterval.days));
  const calendarWarning=calendarFailure?<p role="alert">{calendarFailure} {calendarStatus.connected&&<button type="button" onClick={()=>void refreshCalendarAutomatic(true)}>Tentar novamente</button>}</p>:null;

  useEffect(()=>{
    if(view!=="today"&&view!=="agenda")return;
    let cancelled=false;
    const refresh=()=>{
    const sequence=++homeKidsReadSequence.current;
    parallelRead("/api/kids")
      .then(response=>response.ok?response.json():Promise.reject())
      .then(payload=>{
        if(cancelled||sequence!==homeKidsReadSequence.current)return;
        const raw=payload.data as KidsData|null;
        setHomeKidsCardData(raw||null);
        if(!raw){
          setHomeMonthKidsCount(0);
          setHomeMonthKidsRows([]);
          setHomeKidsCalendarEvents([]);
          return;
        }
        const data=normalizeKidsData(raw);
        const monthKey=today().slice(0,7);
        const countedLessons=data.lessons.filter(lesson=>{
          if(taughtBySubstitute(lesson)||lesson.date.slice(0,7)!==monthKey)return false;
          if(lesson.status==="COMPLETED")return true;
          if(lesson.status!=="SCHEDULED")return false;
          const group=data.classes.find(item=>item.id===lesson.classId);
          const endTime=lesson.replacementEndTime||group?.endTime||group?.startTime;
          if(!endTime)return lesson.date<today();
          return new Date(`${lesson.date}T${endTime}:00`).getTime()<=Date.now();
        });
        setHomeMonthKidsCount(countedLessons.length);
        setHomeMonthKidsRows(countedLessons.map(lesson=>{
          const group=data.classes.find(item=>item.id===lesson.classId);
          const category=lesson.replacementCategory||group?.category;
          const time=lesson.replacementStartTime||group?.startTime||"12:00";
          return {id:`dmp-kids:${lesson.id}`,summary:`${lesson.replacementName||group?.name||"Aula Kids"}${category?` · Bola ${categoryLabelForHome(category)}`:""}`,start:`${lesson.date}T${time}:00-03:00`,end:`${lesson.date}T${lesson.replacementEndTime||group?.endTime||time}:00-03:00`} satisfies CalendarEvent;
        }));
        const todayKey=today();
        const localEvents=data.lessons
          .filter(lesson=>(view==="agenda"||lesson.date===todayKey)&&lesson.status!=="CANCELLED"&&lesson.status!=="HOLIDAY"&&(lesson.kind==="REPLACEMENT"||isKidsFifthMonthlyLesson(data,lesson)))
          .flatMap(lesson=>{
            const group=data.classes.find(item=>item.id===lesson.classId);
            const category=lesson.replacementCategory||group?.category;
            const startTime=lesson.replacementStartTime||group?.startTime;
            const endTime=lesson.replacementEndTime||group?.endTime||startTime;
            if(!category||!startTime)return [];
            const categoryLabel=categoryLabelForHome(category);
            const fifthReplacement=lesson.kind!=="REPLACEMENT"&&isKidsFifthMonthlyLesson(data,lesson);
            const baseTitle=fifthReplacement?"5ª aula do mês — reposição":lesson.replacementName||"Aula de reposição";
            const title=normalizeName(baseTitle).includes(normalizeName(categoryLabel))?baseTitle:`${baseTitle} · Bola ${categoryLabel}`;
            const studentCount=fifthReplacement
              ? group?.students.filter(student=>student.active&&(!student.startDate||student.startDate<=lesson.date)).length||0
              :(lesson.replacementStudentIds||[]).length;
            return [{
              id:`dmp-kids:${lesson.id}`,
              summary:title,
              description:fifthReplacement
                ? `Já contabilizada como reposição · ${studentCount} criança${studentCount===1?"":"s"}`
                :`Aula criada no DMP · ${studentCount} criança${studentCount===1?"":"s"}`,
              start:`${lesson.date}T${startTime}:00-03:00`,
              end:`${lesson.date}T${endTime}:00-03:00`,
            } satisfies CalendarEvent];
          });
        setHomeKidsCalendarEvents(localEvents);
      })
      .catch(()=>{
        if(!cancelled&&sequence===homeKidsReadSequence.current){setHomeMonthKidsCount(null);setHomeMonthKidsRows([]);setHomeKidsCalendarEvents([]);setHomeKidsCardData(null);}
      });
    };
    refresh();
    const active=()=>{if(document.visibilityState==="visible")refresh();};
    window.addEventListener("focus",active);
    document.addEventListener("visibilitychange",active);
    const timer=window.setInterval(active,CALENDAR_AUTO_REFRESH_MS);
    return()=>{cancelled=true;homeKidsReadSequence.current++;window.removeEventListener("focus",active);document.removeEventListener("visibilitychange",active);window.clearInterval(timer);};
  },[view]);

  const selectedStudent = students.find(student => student.id === selectedStudentId) || null;
  useEffect(() => {
    document.title = workoutPageTitle(view, tab, selectedStudent?.name);
    return () => { document.title = "DMP - Danilo Modesto Personal"; };
  }, [view, tab, selectedStudent?.name]);
  const selectedWorkout =
    selectedStudent?.workouts.find(workout => workout.id === selectedWorkoutId) ||
    (selectedStudent ? getStudentWorkoutEntries(selectedStudent)[0]?.workout : null) ||
    null;

  const directoryDay = today();
  const directoryRows = useMemo(() => view !== "students" ? [] : students.map(student => {
    const entries = getStudentWorkoutEntries(student);
    const workoutStates = entries.map(({workout,slot}) => ({workout,slot,validity:workoutValidityInfo(student,workout)}));
    const needsRenewal = workoutStates.some(item => item.validity.status === "RENEW" || item.validity.status === "EXPIRED");
    const latestAssessment = student.assessments.slice().sort((a,b) => b.date.localeCompare(a.date))[0];
    const assessmentDays = latestAssessment ? Math.floor((Date.now()-new Date(latestAssessment.date+"T12:00:00").getTime())/86400000) : null;
    const assessmentExpired = assessmentDays !== null && assessmentDays > 60;
    return {student, entries, workoutStates, needsRenewal, latestAssessment, assessmentExpired, band:ageBand(student.birthDate,directoryDay)};
  }), [view, students, directoryDay]);
  const rosterCounts = useMemo(() => directoryCounts(directoryRows), [directoryRows]);
  const visibleStudents = useMemo(() => filterDirectory(directoryRows, studentFilter, search, directoryFilter),
    [directoryRows, studentFilter, search, directoryFilter]);

  const exerciseCatalog = useMemo(() => buildExerciseCatalog(students,personalWorkoutTemplates), [students,personalWorkoutTemplates]);

  function updateStudentRecord(nextStudent: Student) {
    editLocalStudents(current => current.map(student => student.id === nextStudent.id ? nextStudent : student));
  }

  function goStudents() {
    setView("students");
    setSelectedStudentId(null);
    setSelectedWorkoutId(null);
  }

  function openStudent(id: string, initialTab:StudentTab="summary") {
    setSelectedStudentId(id);
    setSelectedWorkoutId(null);
    setWorkoutEditorSlot("A");
    setTab(initialTab);
    setView("student");
  }

  function createStudent(payload: StudentFormPayload) {
    editLocalStudents(current => [{
      ...payload,
      id: crypto.randomUUID(),
      status: "ACTIVE",
      workouts: [],
      sessions: [],
      assessments: []
    }, ...current]);
    setShowStudentForm(false);
  }

  function editStudent(payload: StudentFormPayload) {
    if (!selectedStudent) return;
    updateStudentRecord({...selectedStudent, ...payload});
    setShowEditStudentForm(false);
  }

  function deleteSelectedStudent() {
    if(!selectedStudent)return;
    if(!confirm(`Excluir definitivamente o cadastro de ${selectedStudent.name}?`))return;
    if(!confirm("Esta ação apaga o cadastro, treinos, histórico e avaliações deste aluno. Confirmar exclusão definitiva?"))return;
    editLocalStudents(current=>current.filter(student=>student.id!==selectedStudent.id));
    setSelectedStudentId(null);
    setView("students");
  }

  function saveWorkout(workout: Workout) {
    if (!selectedStudent) return;

    const slot = workout.slot || workoutEditorSlot;
    const entries = getStudentWorkoutEntries(selectedStudent);
    const collision = entries.find(entry => entry.slot === slot && entry.workout.id !== workout.id)?.workout;
    const base = collision
      ? selectedStudent.workouts.filter(item => item.id !== collision.id)
      : selectedStudent.workouts;
    const normalized: Workout = {...workout, slot, active:true};
    const exists = base.some(item => item.id === normalized.id);
    const workouts = exists
      ? base.map(item => item.id === normalized.id ? normalized : item)
      : [...base, normalized];

    updateStudentRecord({...selectedStudent, workouts});
    setSelectedWorkoutId(normalized.id);
    setWorkoutEditorSlot(slot);
    setTab("workouts");
    setView("student");
  }
  async function saveHistoricalSessionAsWorkout(session:Session,slot:WorkoutSlot,protocolOverride?:WorkoutProtocol) {
    if(!selectedStudent)return false;

    try{
      if (rosterPending()) throw Error("Há alterações locais pendentes.");
      const response=await fetch("/api/data",{cache:"no-store"});
      if(!response.ok)throw new Error();
      const result=await response.json();
      if(!Array.isArray(result.data))throw new Error();
      const latest=result.data as Student[];
      const target=latest.find(student=>student.id===selectedStudent.id);
      if(!target)throw new Error();

      const collision=getStudentWorkoutEntries(target).find(entry=>entry.slot===slot)?.workout||null;
      if(collision&&!confirm(`${target.name} já possui o Treino ${slot}. Deseja substituir?\n\nA ficha atual será arquivada e o histórico do aluno não será alterado.`))return false;

      const workout=historicalSessionToWorkout(target,session,slot,protocolOverride);
      const base=collision
        ?target.workouts.map(item=>item.id===collision.id?{...item,active:false,archivedAt:today()}:item)
        :target.workouts;
      const updated={...target,workouts:[...base,workout]};
      const next=latest.map(student=>student.id===updated.id?updated:student);
      const saveResponse=await fetch("/api/data",{method:"PUT",headers:await rosterWriteHeaders(latest),body:JSON.stringify(next)});
      if(!saveResponse.ok)throw new Error();

      acceptExternalStudents(next);
      const channel=new BroadcastChannel(STUDENTS_CHANNEL);
      channel.postMessage({type:"refresh"});
      channel.close();
      setHistoricalSessionPreview(null);
      setSelectedWorkoutId(workout.id);
      setWorkoutEditorSlot(slot);
      setTab("workouts");
      setView("student");
      if(new URLSearchParams(window.location.search).get("mode")==="historical-session")window.history.replaceState(null,"","/app");
      alert(`Treino ${slot} salvo para ${target.name}.`);
      return true;
    }catch{
      alert("Não foi possível salvar este treino como ficha. Confira a conexão e tente novamente.");
      return false;
    }
  }

  function clearWorkout(workout:Workout) {
    if (!selectedStudent || !confirm(`Limpar o Treino ${workout.slot || ""}? O histórico das aulas será preservado.`)) return;
    updateStudentRecord({...selectedStudent, workouts:selectedStudent.workouts.filter(item=>item.id!==workout.id)});
    setSelectedWorkoutId(null);
  }

  function archiveWorkout(workout: Workout) {
    if (!selectedStudent) return;

    const slot = workout.slot || inferWorkoutSlot(workout, 0);
    const confirmed = confirm(`Arquivar o Treino ${slot}? A ficha ficará em Treinos arquivados e a aba ${slot} será liberada. O histórico das aulas não será alterado.`);
    if (!confirmed) return;

    const archivedWorkout: Workout = {
      ...workout,
      slot,
      active: false,
      archivedAt: today()
    };

    updateStudentRecord({
      ...selectedStudent,
      workouts: selectedStudent.workouts.map(item => item.id === workout.id ? archivedWorkout : item)
    });
    setSelectedWorkoutId(null);
    setWorkoutEditorSlot(slot);
    setTab("workouts");
    setView("student");
  }

  function copyWorkoutToStudent(targetStudentId:string,targetSlot:WorkoutSlot) {
    if(!workoutToCopy)return;
    const target=students.find(student=>student.id===targetStudentId);
    if(!target)return;
    const collision=getStudentWorkoutEntries(target).find(entry=>entry.slot===targetSlot)?.workout;
    if(collision&&!confirm(`${target.name} já possui o Treino ${targetSlot}. Substituir essa ficha pela cópia?`))return;
    const copy:Workout={
      ...workoutToCopy,
      id:crypto.randomUUID(),
      slot:targetSlot,
      name:workoutToCopy.name===`Treino ${workoutToCopy.slot||""}`?`Treino ${targetSlot}`:workoutToCopy.name,
      active:true,
      archivedAt:undefined,
      exercises:workoutToCopy.exercises.map(exercise=>({...exercise,id:crypto.randomUUID()}))
    };
    const base=collision?target.workouts.map(item=>item.id===collision.id?{...item,active:false,archivedAt:today()}:item):target.workouts;
    updateStudentRecord({...target,workouts:[...base,copy]});
    setWorkoutToCopy(null);
  }

  function duplicateWorkout() {
    if (!selectedStudent || !selectedWorkout) return;
    const occupied = new Set(getStudentWorkoutEntries(selectedStudent).map(entry => entry.slot));
    const nextSlot = WORKOUT_SLOTS.find(slot => !occupied.has(slot));
    if (!nextSlot) {
      alert("As quatro abas A, B, C e D já possuem treino.");
      return;
    }
    const duplicated: Workout = {
      ...selectedWorkout,
      id: crypto.randomUUID(),
      slot: nextSlot,
      name: `Treino ${nextSlot}`,
      active: true,
      exercises: selectedWorkout.exercises.map(exercise => ({...exercise, id:crypto.randomUUID()}))
    };
    updateStudentRecord({...selectedStudent, workouts:[...selectedStudent.workouts, duplicated]});
    setSelectedWorkoutId(duplicated.id);
    setWorkoutEditorSlot(nextSlot);
    setView("workout-editor");
  }
  async function saveSession(session: Session, applyToCycle = false) {
    if (!selectedStudent) return;
    try {
      if (rosterPending()) throw Error("Há alterações locais pendentes.");
      const response = await fetch("/api/data", {cache:"no-store"});
      if (!response.ok) throw new Error();
      const result = await response.json();
      if (!Array.isArray(result.data)) throw new Error();
      const latest = result.data as Student[];
      const target = latest.find(student => student.id === selectedStudent.id);
      if (!target) throw new Error();

      const savedSession={...session,finishedAt:session.finishedAt||new Date().toISOString()};
      const sessionExercises=session.completedExercises.map(exercise=>({...exercise}));
      let nextWorkouts=target.workouts;

      if(applyToCycle){
        if(!session.workoutId) throw new Error("planned_workout_missing");
        if(!target.workouts.some(item=>item.id===session.workoutId)) throw new Error("planned_workout_not_found");
        nextWorkouts=target.workouts.map(item=>
          item.id===session.workoutId
            ? {...item,exercises:sessionExercises}
            : item
        );
      }

      const updated = {
        ...target,
        workouts:nextWorkouts,
        sessions:[savedSession,...target.sessions.filter(item=>item.id!==session.id)]
      }; // DMP_ESCOPO_SESSAO_V3_20260916
      const next = latest.map(student=>student.id===updated.id?updated:student);
      const saveResponse = await fetch("/api/data",{method:"PUT",headers:await rosterWriteHeaders(latest),body:JSON.stringify(next)});
      if (!saveResponse.ok) throw new Error();
      acceptExternalStudents(next);
      const channel = new BroadcastChannel(STUDENTS_CHANNEL);
      channel.postMessage({type:"refresh"});
      channel.close();
      const openedAsWorkoutTab=new URLSearchParams(window.location.search).get("mode")==="planned-session";
      if(openedAsWorkoutTab){
        window.close();
        return;
      }
      if(wideWorkspace&&sessionReturnView.current==="workouts-overview") setView("workouts-overview");
      else if(sessionReturnView.current==="today") setView("today");
      else { setTab("history"); setView("student"); }
      sessionReturnView.current="student";
    } catch {
      alert("Não foi possível salvar esta sessão. Confira a conexão e tente novamente.");
    }
  }

  async function updateHistoricalSession(studentId:string, session:Session) {
    try {
      if (rosterPending()) throw Error("Há alterações locais pendentes.");
      const response=await fetch("/api/data",{cache:"no-store"});
      if(!response.ok)throw new Error();
      const result=await response.json();
      if(!Array.isArray(result.data))throw new Error();
      const latest=result.data as Student[];
      const target=latest.find(student=>student.id===studentId);
      if(!target)throw new Error();
      const updated={...target,sessions:target.sessions.map(item=>item.id===session.id?{...item,...session}:item)};
      const next=latest.map(student=>student.id===studentId?updated:student);
      const saveResponse=await fetch("/api/data",{method:"PUT",headers:await rosterWriteHeaders(latest),body:JSON.stringify(next)});
      if(!saveResponse.ok)throw new Error();
      acceptExternalStudents(next);
      const channel=new BroadcastChannel(STUDENTS_CHANNEL);
      channel.postMessage({type:"refresh"});
      channel.close();
    } catch {
      alert("Não foi possível atualizar esta sessão. Confira a conexão e tente novamente.");
      throw new Error("historical_session_update_failed");
    }
  }

  async function deleteHistoricalSession(studentId:string, sessionId:string) {
    try {
      if (rosterPending()) throw Error("Há alterações locais pendentes.");
      const response=await fetch("/api/data",{cache:"no-store"});
      if(!response.ok)throw new Error();
      const result=await response.json();
      if(!Array.isArray(result.data))throw new Error();
      const latest=result.data as Student[];
      const target=latest.find(student=>student.id===studentId);
      if(!target)throw new Error();
      const updated={...target,sessions:target.sessions.filter(item=>item.id!==sessionId)};
      const next=latest.map(student=>student.id===studentId?updated:student);
      const saveResponse=await fetch("/api/data",{method:"PUT",headers:await rosterWriteHeaders(latest,{"X-DMP-Session-Delete":"1"}),body:JSON.stringify(next)});
      if(!saveResponse.ok)throw new Error();
      acceptExternalStudents(next);
      const channel=new BroadcastChannel(STUDENTS_CHANNEL);
      channel.postMessage({type:"refresh"});
      channel.close();
    } catch {
      alert("Não foi possível excluir esta sessão. Confira a conexão e tente novamente.");
      throw new Error("historical_session_delete_failed");
    }
  }


  function saveAssessment(assessment: Assessment) {
    if (!selectedStudent) return;
    updateStudentRecord({...selectedStudent, assessments:[assessment, ...selectedStudent.assessments]});
    setShowAssessmentForm(false);
    setTab("assessments");
  }

  function startStudentFlow(studentId:string, mode:"session"|"free"|"attendance", returnTo:View="student") {
    const student = students.find(item => item.id === studentId);
    if (!student) return;

    setSessionToReuse(null);
    setSelectedStudentId(studentId);
    sessionReturnView.current=returnTo;

    if (mode === "attendance") {
      setView("attendance-session");
      return;
    }

    if (mode === "free") {
      setSelectedWorkoutId(null);
      setView("free-session");
      return;
    }

    const planned = getStudentWorkoutEntries(student);

    if (!planned.length) {
      setView("free-session");
      return;
    }

    if (planned.length === 1) {
      setSelectedWorkoutId(planned[0].workout.id);
      setView("planned-session");
      return;
    }

    setSelectedWorkoutId(null);
    setTab("workouts");
    setView("student");
  }

  async function logout() {
    if (rosterPending()) { alert("Aguarde a confirmação das alterações dos alunos antes de sair."); return; }
    try {
      const response = await fetch("/api/auth/logout", {method:"POST"});
      const result = await response.json().catch(()=>({}));
      if (!response.ok || !result.ok) throw Error(result.message || "Não foi possível encerrar a sessão.");
      // Clear confirmed private caches only, not pending operation recovery or layout preferences.
      for(const key of ["dmp_oficial_v2_2026","dmp_finance_v1","dmp_calendar_week_cache","dmp_finance_voice_categories"]){
        try{localStorage.removeItem(key);}catch{}
      }
      for(const key of [FINANCE_UNLOCK_KEY,"dmp_finance_cloud_updated_at","dmp_workout_templates_cloud_updated_at","dmp_kids_cloud_updated_at","dmp_performance_cloud_updated_at"]){
        try{sessionStorage.removeItem(key);}catch{}
      }
      window.location.replace("/login");
    }catch(error){alert(error instanceof Error?error.message:"Não foi possível encerrar a sessão. Tente novamente.");}
  }

  function financeUnlocked() {
    if (typeof window === "undefined") return false;
    const until = Number(window.sessionStorage.getItem(FINANCE_UNLOCK_KEY) || 0);
    return until > Date.now();
  }

  async function navigateMain(target: View) {
    const attempt=++financeAttempt.current;
    if(target==="finance"){
      try{
        const response=await fetch("/api/finance/pin",{cache:"no-store"});const result=await response.json();
        if(attempt!==financeAttempt.current)return;
        if(!response.ok||!result.unlocked){sessionStorage.removeItem(FINANCE_UNLOCK_KEY);setFinancePin("");setFinancePinError("");setShowFinancePin(true);return;}
        sessionStorage.setItem(FINANCE_UNLOCK_KEY,String(result.until));
      }catch{if(attempt===financeAttempt.current){setFinancePin("");setFinancePinError("Não foi possível conferir o acesso. Tente novamente.");setShowFinancePin(true);}return;}
    }
    setShowFinancePin(false);
    if(target==="workouts-overview")setWorkoutsOnly(false);
    if(target==="kids"){setKidsLessonRequest(null);setKidsStudentRequest(null);setKidsEntryKey(current=>current+1);}
    setView(target);
  }

  const absenceSync=useAbsenceRemoval(setStudents,async event=>{
    // Invalidate any GET started before the confirmed mutation.
    calendarLoadSequence.current++;
    if(event)setCalendarEvents(current=>current.map(e=>e.id===event.id?event:e).filter(e=>!e.cancelled&&!(e.calendarRoster?.single?.op.startsWith("absence-")&&e.matchedStudentIds?.length===0&&e.summary==="Aula · sem participantes")));
    await refreshCalendarAutomatic(true);
  });
  async function registerAbsence(student:Student,event:CalendarEvent){
    await absenceSync.register(student,event);
  }
  async function registerStudentAbsence(student:Student){
    const event=calendarEvents.find(item=>calendarEventDate(item)===today()&&getCalendarEventStudents(item,students).some(value=>value.id===student.id));
    if(event){await registerAbsence(student,event);return;}
    const absence:Session={id:crypto.randomUUID(),date:today(),workoutName:"Ausência",notes:"Aus\u00eancia informada.",completedExercises:[],source:"ABSENCE",finishedAt:new Date().toISOString()};
    updateStudentRecord({...student,sessions:[absence,...student.sessions]});
  }
  function openKidsCalendarEvent(event:CalendarEvent){
    const request=kidsCalendarRequest(event);
    if(!request)return;
    setKidsStudentRequest(null);
    setKidsLessonRequest(request);
    setView("kids");
  }
  function openKidsStudent(studentId:string){
    setKidsLessonRequest(null);
    setKidsStudentRequest(studentId);
    setKidsEntryKey(current=>current+1);
    setView("kids");
  }

  // Leaving Performance consumes the selected record from a widget entry as well.
  useEffect(()=>{if(view!=="performance"&&selectedPerformanceActivityId)setSelectedPerformanceActivityId(null);},[view,selectedPerformanceActivityId]);

  // Widget occurrence context is one-shot; leaving Agenda never reopens it later.
  useEffect(()=>{if(view!=="agenda"&&widgetAgendaOccurrence)setWidgetAgendaOccurrence(null);},[view,widgetAgendaOccurrence]);

  // Only widget URLs enter this bridge. Existing Home callbacks and calculations are untouched.
  useEffect(()=>{
  if(!navigationReady||!studentsLoaded)return;
    const target=widgetTarget(widgetQuery);if(!target){widgetNavigationHandled.current=null;return;}
    if(widgetNavigationHandled.current===widgetQuery)return;
    const consume=()=>{widgetNavigationHandled.current=widgetQuery;window.history.replaceState(window.history.state,"","/app");};
    if(target.kind==="home"){consume();setView("today");return;}
    if(target.kind==="student"){const student=students.find(s=>s.id===target.id);consume();if(student)openStudent(student.id);else alert("Aluno não encontrado. O registro pode ter sido removido.");return;}
    if(target.kind==="finance"||target.kind==="kids-home"){consume();void navigateMain(target.kind==="finance"?"finance":"kids");return;}
    if(target.kind==="performance"){consume();setSelectedPerformanceActivityId(target.id||null);setView("performance");return;}
    if(target.kind==="kids"&&target.kids){consume();setKidsStudentRequest(null);setKidsLessonRequest({...target.kids,widgetEventId:target.id});setKidsEntryKey(current=>current+1);setView("kids");return;}
    if(target.kind==="commitment"){const note=notes.find(n=>n.id===target.id);if(!note)return;consume();setView("today");startEditingNote(note);return;}
    setCalendarAnchor(target.date);
    let preferred:string|null=null;
    try{preferred=localStorage.getItem("dmp.agenda.view");}catch{}
    setCalendarRange(widgetCalendarRange(target,preferred));
    setWidgetAgendaOccurrence(null);
    setView("agenda");
    if(target.kind==="new"){consume();setShowGoogleEventForm(true);return;}
    if(target.kind==="agenda"){consume();return;}
    if(target.kind==="event"||target.kind==="kids"){setWidgetAgendaOccurrence({id:target.id,date:target.date});consume();}
  },[navigationReady,studentsLoaded,students,notes,widgetQuery]);

  async function unlockFinance(event?:FormEvent,pinValue=financePin,trustDevice=false) {
    event?.preventDefault();
    if(financeSubmitting.current||pinValue.length!==4)return;
    financeSubmitting.current=true;setFinanceBusy(true);
    const attempt=++financeAttempt.current;
    try{
      const protection=await fetch("/api/finance/pin",{cache:"no-store"});
      const access=await protection.json();if(attempt!==financeAttempt.current)return;
      if(!protection.ok||typeof access.csrfToken!=="string"){setFinancePinError(access.message||"Atualize a página para conferir o acesso.");setFinancePin("");return;}
      const response=await fetch("/api/finance/pin",{method:"POST",headers:{"Content-Type":"application/json","X-DMP-Finance-CSRF":access.csrfToken},body:JSON.stringify({pin:pinValue,trustDevice})});
      const result=await response.json();if(attempt!==financeAttempt.current)return;
      if(!response.ok){setFinancePinError(result.message||"Não foi possível validar o PIN.");setFinancePin("");return;}
      sessionStorage.setItem(FINANCE_UNLOCK_KEY,String(result.until));
      if(trustDevice)setFinanceTrust(false);
      setFinancePin("");setFinancePinError("");setShowFinancePin(false);setView("finance");
    }catch{if(attempt===financeAttempt.current){setFinancePinError("Não foi possível validar o PIN. Tente novamente.");setFinancePin("");}}
    finally{financeSubmitting.current=false;setFinanceBusy(false);}
  }

  if(rosterError) return <main className="app-page"><p role="alert">Alteração de alunos não confirmada. {rosterError}</p><button onClick={()=>{setCloudWritable(true);setRosterError("");setRosterRetry(n=>n+1);}}>Tentar salvar novamente</button><button onClick={()=>{if(confirm("Descartar alterações locais não confirmadas e carregar os dados atuais da nuvem?")){confirmedStudents.current=latestStudents.current;window.location.reload();}}}>Descartar alterações e atualizar</button></main>;
  if(!navigationReady||!studentsLoaded)return <main className="app-page" aria-busy="true">Carregando DMP...</main>;
  if(studentsUnavailable)return <main className="app-page"><p role="alert">Dados do DMP indisponíveis. Nenhum cadastro foi alterado.</p><button onClick={()=>window.location.reload()}>Tentar novamente</button><a href="/login">Entrar novamente</a></main>;

  if (["today","students","workouts-overview","history-overview","assessments-overview","agenda","finance","reports","kids","performance","data","settings","weather"].includes(view)) {
    const activeCount = students.filter(student => student.status === "ACTIVE").length;
    const sessionCount = students.reduce((total, student) => total + student.sessions.length, 0);
    const assessmentCount = students.reduce((total, student) => total + student.assessments.length, 0);
    const todayKey = today();
    const projectedCalendarEvents=projectHomeKidsEvents(calendarEvents,homeKidsCardData,todayKey);
    const mergedAgendaEvents=personalTeachingEvents([...homeKidsCalendarEvents,...projectedCalendarEvents.filter(googleEvent=>{
      const googleKids=kidsCalendarRequest(googleEvent);
      return !homeKidsCalendarEvents.some(localEvent=>{
        const localKids=kidsCalendarRequest(localEvent);
        return Boolean(localKids&&googleKids&&localKids.date===googleKids.date&&localKids.time===googleKids.time&&localKids.category===googleKids.category);
      });
    })],homeKidsCardData);
    const homeAgendaEvents=mergedAgendaEvents.filter(event=>calendarEventDate(event)===todayKey);
    const todaySessions = students.flatMap(student => student.sessions.filter(session => session.date === todayKey && operationalSession(session)).map(session => ({student, session}))).sort((a,b)=>(b.session.finishedAt||b.session.startedAt||"").localeCompare(a.session.finishedAt||a.session.startedAt||""));
    const plannedCount = students.filter(student => student.status === "ACTIVE" && getStudentWorkoutEntries(student).length > 0).length;
    const birthdayStudents = students.filter(student => student.status === "ACTIVE" && isBirthdayToday(student.birthDate));
    const allHistory = students.flatMap(student=>student.sessions.map(session=>({student,session}))).sort((a,b)=>b.session.date.localeCompare(a.session.date));
    const allAssessments = students.flatMap(student=>student.assessments.map(assessment=>({student,assessment}))).sort((a,b)=>a.student.name.localeCompare(b.student.name,"pt-BR")||b.assessment.date.localeCompare(a.assessment.date));
    const filteredHistory = allHistory.filter(({student,session}) => { const q=normalizeName(historySearch); const matchText=!q || normalizeName(`${session.date} ${student.name} ${session.workoutName} ${session.focus||""} ${session.notes} ${session.completedExercises.map(ex=>ex.name).join(" ")}`).includes(q); const matchSource=historySource==="ALL" || (session.source||"PLANNED")===historySource; const now=today(); const cutoff=historyPeriod==="30"?dateOffset(now,-29):historyPeriod==="90"?dateOffset(now,-89):historyPeriod==="YEAR"?`${now.slice(0,4)}-01-01`:""; const matchPeriod=!cutoff||session.date>=cutoff; return matchText&&matchSource&&matchPeriod; });

    const TaskGroup=wideWorkspace?"div":Fragment;
    const board79=wideWorkspace?taskColumns79(notes):null;
    const noteActions79={
      today:todayKey,busy:notesBusy,edit:startEditingNote,priority:todoistPriorityValue,dueLabel:formatNoteDue,
      complete:(note:DmpNote)=>void patchNote(note.id,{done:true}),remove:(note:DmpNote)=>void removeNote(note.id)
    };
    const homeDate=new Date(todayKey+"T12:00:00");
    const homeMonth74=homeDate.toLocaleDateString("pt-BR",{month:"long"});
    const monthLabel74=homeMonth74.charAt(0).toUpperCase()+homeMonth74.slice(1);
    const weekday74=formatWeekday(todayKey);
    const spotifyPlayer=view==="today"?(<div className="spotify-shortcut" style={{position:"relative"}}>
{spotifyState.connected?<SpotifyPanelLink/>:null}
  {spotifyState.connected ? <>
    <div className="spotify-track" title={wideWorkspace?[spotifyState.track?.name,spotifyState.track?.artist].filter(Boolean).join(" · "):undefined}>
      {spotifyState.track?.image ? <img src={spotifyState.track.image} alt=""/> : <span className="spotify-logo">S</span>}
      <div><strong>{spotifyState.track?.name || "Spotify"}</strong><small>{spotifyState.track?.artist || (spotifyState.active ? "Pronto para tocar" : "Abra o Spotify")}</small></div>
    </div>
    {spotifyState.track&&spotifyState.durationMs ? <div className="spotify-progress-block">
      <div className="spotify-progress-bar">
        <i style={{width:`${Math.min(100,Math.max(0,(spotifyProgressMs/Number(spotifyState.durationMs))*100))}%`}}/>
      </div>
      <div className="spotify-progress-times">
        <span>{formatSpotifyTime(spotifyProgressMs)}</span>
        <span>{formatSpotifyTime(Number(spotifyState.durationMs))}</span>
      </div>
    </div> : null}
    <div className="spotify-controls" style={{position:"relative",zIndex:2,pointerEvents:"none"}}>
      <button style={{pointerEvents:"auto"}} type="button" disabled={spotifyBusy} onClick={()=>void controlSpotify("previous")} aria-label="Música anterior">◀</button>
      <button style={{pointerEvents:"auto"}} type="button" disabled={spotifyBusy} onClick={()=>void controlSpotify(spotifyState.isPlaying?"pause":"play")} aria-label={spotifyState.isPlaying?"Pausar":"Tocar"}>{spotifyState.isPlaying?"❚❚":"▶"}</button>
      <button style={{pointerEvents:"auto"}} type="button" disabled={spotifyBusy} onClick={()=>void controlSpotify("next")} aria-label="Próxima música">▶</button>
    </div>
  </> : <a className="spotify-connect" href="/api/spotify/login">Conectar Spotify</a>}
</div>):null;
    return (
      <ModuleSurface choices={moduleAppearance} module={moduleFor(view,tab)}>
      <main data-m53={!wideWorkspace&& !["data","settings","weather"].includes(view)?view:undefined} data-desk={wideWorkspace?view:undefined} data-dmp-visual={sharedAppearance&&(view!=="today"||modernHome)?"2":undefined} id={view==="today"&&modernHome?"dmp-home-modern":undefined} className={`dashboard-shell ${view==="today"&&modernHome?homeVisual.root:""} ${sharedAppearance&&(view!=="today"||modernHome)?sharedVisual.shell:""} ${sharedAppearance&&view==="today"&&modernHome?homeRefinements.refined:""}`}>
        <Sidebar refined={sharedAppearance&&(view!=="today"||modernHome)} modern={sharedAppearance&&(view!=="today"||modernHome)||view==="today"&&modernHome} current={view} onNavigate={navigateMain} logout={logout} students={students} onStudent={openStudent} onKidsStudent={openKidsStudent} onMobileQuick={()=>setShowMobileActions(true)} onMobileVoice={()=>{sessionStorage.setItem("dmp_finance_voice_start","1");navigateMain("finance");}} />
        <div className="dashboard-main">
          {view === "today" ? <>
            <header className="dashboard-topbar"><div className="today-heading"><div><p className="dashboard-eyebrow">Sua central do dia</p>{wideWorkspace?<h1 className="date58" aria-label={formatWeekday(todayKey)+", "+formatCalendarDate(todayKey)}>
              <span className="stamp58" aria-hidden="true"><b>HOJE</b><em>{homeDate.getDate()}</em></span>
              <strong>{weekday74.replace(/-feira$/,"")}{weekday74.endsWith("-feira")&&<span className="weekday-suffix74">-feira</span>}
                <span className="date-line74"><span className="full-month74">{monthLabel74} de </span><span className="short-month74" aria-hidden="true">{monthLabel74.slice(0,3)} </span><small>{homeDate.getFullYear()}</small></span>
              </strong>
            </h1>:<><h1>{formatWeekday(todayKey)}</h1><p>{formatCalendarDate(todayKey)}</p></>}</div><div className={`today-tools ${homeTools.tools}`}>{wideWorkspace?<Horizon75 onOpen={()=>setView("weather")}/>:<WeatherWidget onOpen={()=>setView("weather")}/>}<DigitalClock/>{wideWorkspace?spotifyPlayer:null}<a aria-label={wideWorkspace?"Abrir Google Drive":undefined} className="drive-shortcut drive-shortcut-premium" href="https://drive.google.com/drive/my-drive" target="_blank" rel="noreferrer" title="Abrir meu Google Drive"><span className="shortcut-icon drive-icon" aria-hidden="true"><svg viewBox="0 0 48 48"><path fill="#00832d" d="M14.6 6q1.2-2.1 3.7-2.1h11.4q2.5 0 3.7 2.1L24 14.2Z"/><path fill="#00ac47" d="M2.9 30.8q-1.3-2.2 0-4.4L14.6 6q1.2-2.1 3.7-2.1L24 14.2 15.6 29Z"/><path fill="#ffba00" d="M45.1 30.8q1.3-2.2 0-4.4L33.4 6q-1.2-2.1-3.7-2.1L24 14.2 32.4 29Z"/><path fill="#0066da" d="M2.3 28.9h13.3l-4.7 12a4.3 4.3 0 0 1-3.7-2.1l-4.3-8a4.3 4.3 0 0 1-.6-1.9Z"/><path fill="#ea4335" d="M45.7 28.9H32.4l4.7 12a4.3 4.3 0 0 0 3.7-2.1l4.3-8a4.3 4.3 0 0 0 .6-1.9Z"/><path fill="#2684fc" d="M8.3 40q1 .9 2.6.9h26.2q1.6 0 2.6-.9L32.4 28.9H15.6Z"/></svg></span><span className="drive-shortcut-copy"><strong>Google Drive</strong><small>Abrir arquivos</small></span></a><a className="drive-shortcut bioimpedance-shortcut" href="https://galileuonline.com.br/#/avaliacao" target="_blank" rel="noreferrer" title="Abrir Bioimpedância no Galileu Online" aria-label="Abrir Bioimpedância"><span className="shortcut-icon bio-icon"><img src="/bioimpedancia-bin.png" alt="Bioimpedância"/></span></a><a className="drive-shortcut whatsapp-shortcut" href="https://web.whatsapp.com/" target="_blank" rel="noreferrer" title="Abrir WhatsApp Web" aria-label="Abrir WhatsApp Web"><span className="shortcut-icon whatsapp-icon" aria-hidden="true"><svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="20" fill="#25D366"/><path d="M33.8 28.6c-.5-.3-3-1.5-3.5-1.6-.5-.2-.8-.3-1.2.3-.3.5-1.3 1.6-1.6 2-.3.3-.6.4-1.1.1-.5-.3-2.1-.8-4-2.5-1.5-1.3-2.5-3-2.8-3.5-.3-.5 0-.8.2-1 .2-.2.5-.6.8-.9.3-.3.3-.5.5-.9.2-.3.1-.7 0-.9-.1-.3-1.2-2.8-1.6-3.8-.4-1-.9-.9-1.2-.9h-1c-.4 0-.9.1-1.4.7-.5.5-1.8 1.8-1.8 4.4s1.9 5.1 2.2 5.5c.3.3 3.8 5.8 9.2 8.1 1.3.6 2.3.9 3.1 1.1 1.3.4 2.5.4 3.4.2 1-.1 3-1.2 3.4-2.4.4-1.2.4-2.2.3-2.4-.1-.2-.5-.3-1-.6Z" fill="#fff"/><path d="M12 38l2.1-7.5A15.7 15.7 0 1 1 20.5 36L12 38Z" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinejoin="round"/></svg></span></a></div></div></header>
            <div className="home-desktop-layout">
              {wideWorkspace&&<div className={`home-main-content home-dock74 ${homeCentral.central}`}>
                <div id="home-summary74" className="today-highlight-grid todoist-home-grid"/>
              </div>}
              <section className={`dashboard-content home-main-content home-scroll74 ${homeCentral.central}`}>
              <div data-home-size-key="highlights"><TodayHighlights trainingStatus={trainingStatus} retryTraining={()=>setTrainingRetry(n=>n+1)} wide={wideWorkspace} gears={homeGears} events={homeAgendaEvents} monthEvents={calendarEvents.filter(event=>calendarEventDate(event).slice(0,7)===todayKey.slice(0,7))} monthKidsCount={homeMonthKidsCount} monthKidsRows={homeMonthKidsCount===null?undefined:homeMonthKidsRows} students={students} sessions={todaySessions} notes={notes} performanceActivities={todayPerformanceActivities} monthPerformanceActivities={homePerformanceActivities} onAgenda={(date)=>{setCalendarAnchor(date);setView("agenda");}} onStudent={openStudent} onKids={openKidsCalendarEvent} onKidsModule={()=>{setKidsLessonRequest(null);setView("kids")}} onHistory={()=>setView("history-overview")} onAssessments={()=>setView("assessments-overview")} onPerformance={()=>{setSelectedPerformanceActivityId(null);setView("performance")}} onOpenPerformanceActivity={activity=>{setSelectedPerformanceActivityId(activity.id);setView("performance")}} onOpenNote={note=>window.open(`https://app.todoist.com/app/task/${encodeURIComponent(note.id)}`,"_blank","noopener,noreferrer")} onCompleteNote={note=>void patchNote(note.id,{done:true})} onNotes={()=>{if(wideWorkspace){setComposeTask(true);requestAnimationFrame(()=>document.querySelector<HTMLInputElement>("#desk-compose input")?.focus({preventScroll:true}));}document.getElementById("todoist-notes-panel")?.scrollIntoView({behavior:"smooth",block:"start"});}}/></div>
              <div data-home-size-key="calendar">{calendarWarning}{absenceSync.busy?<p role="status">Registrando ausência…</p>:null}{absenceSync.error?<p role="alert">{absenceSync.error}</p>:null}<CalendarTodayPanel wide lateral={wideWorkspace} desktopUpdated={wideWorkspace?(calendarLoaded&&!calendarLoading&&!calendarFailure?formatSyncTime(calendarSync.dailyAt):""):undefined} desktopTone={wideWorkspace&&showLessonColors} mobileCorrections={!wideWorkspace} onCorrected={next=>{acceptExternalStudents(next);const channel=new BroadcastChannel(STUDENTS_CHANNEL);channel.postMessage({type:"refresh"});channel.close();calendarLoadSequence.current++;void refreshCalendarAutomatic(true);}} kidsData={homeKidsCardData} onKidsData={acceptHomeKidsData} status={calendarStatus} events={homeAgendaEvents} loading={calendarLoading} sync={calendarSync} students={students} todaySessions={todaySessions.filter(({session})=>session.source==="ABSENCE"||isRealizedSession(session,todayKey))}
                onOpenAgenda={()=>{setCalendarAnchor(todayKey);setView("agenda");}} onOpenStudent={openStudent}
                onOpenRecord={openHomeRecord}
                onWhatsApp={student=>{
                  const number=birthdayPhone(student.phone);
                  if(number)window.open("https://wa.me/"+number,"_blank","noopener,noreferrer");
                  else alert("Confira o telefone com DDD no cadastro do aluno.");
                }}
                onStartStudent={(id,mode)=>startStudentFlow(id,mode,"today")}
                onRegisterAt={(studentId,slot)=>{
                  setHomeRegistration({studentId,slot});
                  startStudentFlow(studentId,"free","today");
                }}
                onPresenceAt={(studentId,slot)=>{
                  setHomePresence({studentId,slot});
                  startStudentFlow(studentId,"attendance","today");
                }} onAbsence={registerAbsence} onOpenKids={openKidsCalendarEvent}/></div>
              {!wideWorkspace&&<div id="month-home57" className="today-highlight-grid todoist-home-grid"/>}
              <RoutineToday onOpen={()=>{sessionStorage.setItem("dmp.performance.openRoutine","1");setSelectedPerformanceActivityId(null);setView("performance");}}/>
              <TaskGroup {...(wideWorkspace?{className:"desk-tasks "+tasks79.board,"data-tasks79":""}:{})}>
              {board79?<Commitments79 items={board79.scheduled} actions={noteActions79} add={()=>{
                setComposeTask(true);
                requestAnimationFrame(()=>document.querySelector<HTMLInputElement>("#desk-compose input")?.focus());
              }}/>:<div id="home-desktop-commitments"/>}
              <section className="panel notes-panel todoist-notes-panel" id="todoist-notes-panel" data-home-size-key="notes">
                {board79?<InboxHead79 count={board79.inbox.length} expanded={composeTask} toggle={()=>setComposeTask(value=>!value)}/>:
                <div className="panel-head todoist-panel-head">
                  <div>
                    <p className="todoist-kicker">TODOIST</p>
                    <h2>Entrada</h2>
                    <p className="muted">A mesma Caixa de Entrada que você usa no celular.</p>
                  </div>
                  <button type="button" className="primary" aria-expanded={composeTask} aria-controls="desk-compose" onClick={()=>setComposeTask(value=>!value)}>{composeTask?"Recolher":"+ Nova tarefa"}</button>
                  <a className="secondary todoist-open-link" href="https://app.todoist.com/app/inbox" target="_blank" rel="noreferrer">Abrir Todoist</a>
                </div>}

                <div id="desk-compose" className="todoist-create-box" hidden={!composeTask}>
                  <input className="note-title-input todoist-task-title-input" value={newNoteTitle} onChange={e=>setNewNoteTitle(e.target.value)} placeholder="Nome da tarefa"/>
                  <textarea value={newNote} onChange={e=>setNewNote(e.target.value)} placeholder="Descrição (opcional)" rows={2}/>
                  <div className="todoist-create-meta">
                    <label>
                      <span>Data</span>
                      <input type="date" value={newNoteDate} onChange={e=>{setNewNoteDate(e.target.value);if(!e.target.value)setNewNoteTime("");}}/>
                    </label>
                    <label>
                      <span>Horário</span>
                      <input type="time" value={newNoteTime} disabled={!newNoteDate} onChange={e=>setNewNoteTime(e.target.value)}/>
                    </label>
                    <label>
                      <span>Prioridade</span>
                      <select value={newNotePriority} onChange={e=>setNewNotePriority(Number(e.target.value))}>
                        <option value={1}>P1 · Urgente</option>
                        <option value={2}>P2 · Importante</option>
                        <option value={3}>P3 · Normal</option>
                        <option value={4}>P4 · Sem prioridade</option>
                      </select>
                    </label>
                    <button className="primary todoist-add-button" disabled={notesBusy||!newNoteTitle.trim()} onClick={()=>void addNote()}>{notesBusy?"Sincronizando...":"+ Adicionar tarefa"}</button>
                  </div>
                </div>

                {notesError?<div className="todoist-error"><strong>Integrações</strong><span>{notesError}</span></div>:null}

                {board79?<TaskRows79 items={board79.inbox} actions={noteActions79}/>:notes.length?
                  <div className="todoist-task-list">
                    {notes.map(note=>
                      <article className={`todoist-task-row priority-${todoistPriorityValue(note)}`} key={note.id}>
                        <button className="todoist-complete-button" disabled={notesBusy} onClick={()=>void patchNote(note.id,{done:true})} aria-label={`Concluir ${note.title||"tarefa"}`}><span/></button>
                        <button className="todoist-task-main" onClick={()=>startEditingNote(note)}>
                          <strong>{note.title||"Sem título"}</strong>
                          {note.text?<small>{note.text}</small>:null}
                          <span className="todoist-task-meta">
                            {note.dueDate?<b>{formatNoteDue(note)}</b>:null}
                            <i className={`todoist-priority-dot priority-${todoistPriorityValue(note)}`}>{todoistPriorityLabel(todoistPriorityValue(note))}</i>
                          </span>
                        </button>
                        <button className="todoist-row-delete" disabled={notesBusy} onClick={()=>void removeNote(note.id)} aria-label="Excluir tarefa">×</button>
                      </article>
                    )}
                  </div>
                :<div className="empty-review compact-empty"><strong>Caixa de Entrada vazia</strong><span>Crie aqui ou pelo Todoist do celular.</span></div>}

                {removedNote?<div className="undo-strip"><span>Tarefa excluída do Todoist.</span><button disabled={notesBusy} onClick={()=>void undoNoteRemoval()}>Desfazer</button></div>:null}

                {editingNoteId?
                  <div className="note-modal-backdrop" onMouseDown={closeEditingNote}>
                    <TaskDialog modern={modernHome} onClose={closeEditingNote}>
                      <div className="note-modal-head">
                        <span>Editar tarefa do Todoist</span>
                        <button className="text-button" onClick={closeEditingNote} aria-label="Fechar">×</button>
                      </div>
                      <input className="note-modal-title" value={editingNoteTitle} onChange={e=>setEditingNoteTitle(e.target.value)} placeholder="Nome da tarefa"/>
                      <textarea className="note-modal-text" value={editingNoteText} onChange={e=>setEditingNoteText(e.target.value)} placeholder="Descrição (opcional)"/>
                      <div className="todoist-edit-meta">
                        <label><span>Data</span><input type="date" value={editingNoteDate} onChange={e=>{setEditingNoteDate(e.target.value);if(!e.target.value)setEditingNoteTime("");}}/></label>
                        <label><span>Horário</span><input type="time" value={editingNoteTime} disabled={!editingNoteDate} onChange={e=>setEditingNoteTime(e.target.value)}/></label>
                        <label><span>Prioridade</span><select value={editingNotePriority} onChange={e=>setEditingNotePriority(Number(e.target.value))}><option value={1}>P1 · Urgente</option><option value={2}>P2 · Importante</option><option value={3}>P3 · Normal</option><option value={4}>P4 · Sem prioridade</option></select></label>
                      </div>
                      <div className="note-modal-actions">
                        <button onClick={closeEditingNote}>Cancelar</button>
                        <button className="primary" disabled={notesBusy||!editingNoteTitle.trim()} onClick={()=>void saveEditedNote()}>{notesBusy?"Salvando...":"Salvar no Todoist"}</button>
                      </div>
                    </TaskDialog>
                  </div>
                :null}
              </section>
              </TaskGroup>
              <SpecialDatesHome students={students} onStudent={openStudent} />
            </section><aside className="home-right-rail">{!wideWorkspace?spotifyPlayer:null}{wideWorkspace?<MiniMonthCalendar wide onSelect={(date)=>{setCalendarAnchor(date);setView("agenda");}} notes={notes}/>:null}<DesktopAgendaRail events={calendarEvents} students={students} onOpenAgenda={(date)=>{setCalendarAnchor(date);setView("agenda");}} onOpenStudent={openStudent} onRefresh={()=>void refreshCalendarAutomatic(true)}/></aside></div>
            <div className="mobile-home-logout"><button type="button" onClick={logout}>Sair</button></div>
            {showMobileActions?<MobileQuickActions onClose={()=>setShowMobileActions(false)} onNavigate={target=>{if(target==="extra")sessionStorage.setItem("dmp_finance_quick_action","extra");setShowMobileActions(false);navigateMain(target==="extra"||target==="receive"?"finance":target);}}/>:null}
          </> : null}

          {view === "students" ? <div className="students-directory">
            <section id={directoryStyles.directory} className="dashboard-content students-directory-content">
              <DirectoryToolbar74 counts={rosterCounts} status={studentFilter} filter={directoryFilter}
                search={search} results={visibleStudents.length} onSearch={setSearch} onFilter={setDirectoryFilter}
                onStatus={status=>{setStudentFilter(status);setDirectoryFilter(null);}}
                compact={!wideWorkspace} createLabel="+ Novo aluno" onCreate={()=>setShowStudentForm(true)} />
              {wideWorkspace?<div className="desk-columns"><span>Aluno</span><span>Último atendimento</span><span>Avaliação</span><span>Treino</span><span>Ações</span></div>:null}
              <div className="student-grid dashboard-student-grid compact-student-grid">{visibleStudents.map(row => {
                const {student, entries, workoutStates, needsRenewal, latestAssessment, assessmentExpired} = row;
                const lastSession=student.sessions.slice().sort((a,b)=>b.date.localeCompare(a.date))[0];
                const sequence=studentWorkoutSequence(student,entries);
                const workoutDetails = workoutStates.map(({workout,slot,validity}) =>
                  [workout.name || "Treino "+slot, workout.exercises.length+" exercícios", validity.label,
                    entries.length>1 && sequence.suggested?.workout.id===workout.id ? "Próximo" : ""].filter(Boolean).join(" · ")
                ).join(" / ");
                return <article className={`student-card dashboard-student-card compact-student-card ${needsRenewal?"workout-needs-renewal":""}`} key={student.id}>
                  <button className="student-card-open" onClickCapture={()=>{if(wideWorkspace)directoryScroll.current=window.scrollY;}} onClick={() => openStudent(student.id)}>
                    <span className="student-avatar">{initials(student.name)}</span>
                    <span className="student-card-main">
                      <span className="student-card-headline">
                        <strong><StudentCategoryDot category={student.tennisCategory}/>{student.name}</strong>
                        <span className={latestAssessment?(assessmentExpired?"student-assessment-mini expired":"student-assessment-mini"):"student-assessment-mini none"}>{latestAssessment?`${formatDate(latestAssessment.date)}`:"Sem avaliação"}</span>
                      </span>
                      <span className="student-card-meta-line">
                        <small>{wideWorkspace?(lastSession?formatDate(lastSession.date):"Sem atendimento"):lastSession?`Último atendimento: ${formatDate(lastSession.date)}`:(student.goal||"Sem atendimentos")}</small>
                        <span className="student-workout-summary" title={workoutDetails || undefined}>
                          <span className={directoryStyles.workout} data-kind={!entries.length?"none":needsRenewal?"renew":"ok"} aria-label={workoutDetails || undefined}>
                            {!entries.length ? "Sem treino" : needsRenewal ? "A renovar" : "Treino "+entries.map(e=>e.slot).join("/")}
                          </span>
                          {!wideWorkspace && entries.length > 1 && sequence.suggested ?
                            <small>Próximo: {sequence.suggested.slot}</small> : null}
                        </span>
                        {student.restrictions?<span className="student-row-care" title={student.restrictions}>Cuidados</span>:null}
                      </span>
                    </span>
                    <b className="student-open-arrow">›</b>
                  </button>
                  <div className="card-actions compact-card-actions">
                    <button className="primary" onClick={()=>{setSessionToReuse(null);setSelectedStudentId(student.id);setView("free-session");}}>Registrar</button>
                    {entries.length?<button className="secondary" onClick={() => startStudentFlow(student.id,"session")}>▷ Acompanhar</button>:<button className="secondary" onClick={()=>{setSelectedStudentId(student.id);setWorkoutEditorSlot("A");setSelectedWorkoutId(null);setView("workout-editor");}}>+ Montar treino</button>}
                    <button className="secondary" onClick={()=>{setSelectedStudentId(student.id);setView("attendance-session");}}>✓ Presença</button>
                    <button className="absence-action" onClick={()=>void registerStudentAbsence(student)}>Ausência</button>
                  </div>
                </article>;
              })}</div>
            </section>
          </div> : null}

          {view === "workouts-overview" ? (() => {
  const activeStudents = students.filter(student => student.status === "ACTIVE");
  const monthKey = todayKey.slice(0,7);
  const todayDate = new Date(todayKey + "T12:00:00");

  const monthLedger = buildAttendanceLedger(activeStudents,calendarEvents,monthKey);

  const trainingData = activeStudents.map(student => {
    const sessions = student.sessions
      .filter(session => session.source !== "ABSENCE")
      .slice()
      .sort((a,b) => b.date.localeCompare(a.date));

    const monthSessions = monthLedger.filter(item=>item.student.id===student.id&&item.source!=="ABSENCE");
    const calendarLastDate=monthSessions.slice().sort((a,b)=>b.date.localeCompare(a.date))[0]?.date||null;
    const storedLast=sessions[0]||null;
    const lastDate=[storedLast?.date||"",calendarLastDate||""].sort().at(-1)||null;
    const last=storedLast&&storedLast.date===lastDate?storedLast:null;
    const daysSinceLast = lastDate
      ? Math.max(0, Math.floor((todayDate.getTime() - new Date(lastDate + "T12:00:00").getTime()) / 86400000))
      : null;

    const entries = getStudentWorkoutEntries(student);

    const status =
      !lastDate ? "NEVER" :
      daysSinceLast !== null && daysSinceLast >= 14 ? "STALE" :
      daysSinceLast !== null && daysSinceLast >= 8 ? "WATCH" :
      "RECENT";

    return {student,sessions,monthSessions,last,lastDate,daysSinceLast,entries,status};
  });

  const monthWorkouts = trainingData.reduce((sum,item)=>sum+item.monthSessions.length,0);
  const trainedThisMonth = trainingData.filter(item=>item.monthSessions.length>0).length;
  const average = trainedThisMonth ? Math.round((monthWorkouts/trainedThisMonth)*10)/10 : 0;
  const withoutRecent = trainingData.filter(item=>item.status==="STALE"||item.status==="NEVER").length;

  const priority:Record<string,number>={NEVER:0,STALE:1,WATCH:2,RECENT:3};

  const ordered = trainingData.slice().sort((a,b)=>{
    if(priority[a.status]!==priority[b.status]) return priority[a.status]-priority[b.status];
    if(a.daysSinceLast!==null&&b.daysSinceLast!==null&&a.daysSinceLast!==b.daysSinceLast) return b.daysSinceLast-a.daysSinceLast;
    return a.student.name.localeCompare(b.student.name,"pt-BR");
  });

  return <Overview52 today={todayKey} query={trainingList} set={setTrainingList}
    rows={ordered.map(r=>({student:r.student,date:r.lastDate,days:r.daysSinceLast,status:r.status,count:r.monthSessions.length,last:r.last}))}
    open={id=>student52(id)} history={id=>student52(id,"history")} create={id=>{remember52();startStudentFlow(id,"free","workouts-overview");}}/>;
})() : null}

          {view === "history-overview" ? <><header className="dashboard-topbar"><div><p className="dashboard-eyebrow">Linha do tempo</p><h1>Histórico</h1><p>Pesquise qualquer sessão por aluno, exercício, observação ou tipo de registro.</p></div></header><section className="dashboard-content"><div className="history-toolbar"><input className="search" placeholder="Buscar aluno, exercício, foco ou observação..." value={historySearch} onChange={e=>setHistorySearch(e.target.value)}/><select value={historySource} onChange={e=>setHistorySource(e.target.value as any)}><option value="ALL">Todos os tipos</option><option value="PLANNED">Ficha concluída</option><option value="FREE">Treino registrado</option><option value="ATTENDANCE">Presença</option><option value="IMPORTED">Importado</option></select><select value={historyPeriod} onChange={e=>setHistoryPeriod(e.target.value as any)}><option value="ALL">Todo o período</option><option value="30">Últimos 30 dias</option><option value="90">Últimos 90 dias</option><option value="YEAR">Este ano</option></select><span className="status-chip ok">{filteredHistory.length} registro{filteredHistory.length===1?"":"s"}</span></div><div className="overview-list">{filteredHistory.slice(0,500).map(({student,session})=><button className="overview-row" key={session.id} onClick={()=>openStudent(student.id)}><span><strong>{formatDate(session.date)} · {student.name}</strong><small>{session.focus?`Foco: ${session.focus}`:session.workoutName}{session.notes?` — ${session.notes}`:""}</small></span><span className="status-chip ok">{sessionSourceLabel(session)}</span></button>)}</div></section></> : null}

          {view === "assessments-overview" ? (() => {
  const activeStudents = students.filter(student => student.status === "ACTIVE");

  const assessmentControl = activeStudents.map(student => {
    const latest = student.assessments
      .slice()
      .sort((a,b) => b.date.localeCompare(a.date))[0];

    if (!latest) {
      return {student, latest:null, days:null, status:"NONE"};
    }

    const assessmentDate = new Date(latest.date + "T12:00:00");
    const todayDate = new Date(todayKey + "T12:00:00");
    const days = Math.max(0, Math.floor((todayDate.getTime() - assessmentDate.getTime()) / 86400000));

    const status = days > 60 ? "EXPIRED" : days >= 45 ? "SOON" : "OK";

    return {student, latest, days, status};
  });

  const expired = assessmentControl.filter(item => item.status === "EXPIRED");
  const soon = assessmentControl.filter(item => item.status === "SOON");
  const ok = assessmentControl.filter(item => item.status === "OK");
  const none = assessmentControl.filter(item => item.status === "NONE");

  const priority:Record<string,number> = {EXPIRED:0, SOON:1, NONE:2, OK:3};

  const ordered = assessmentControl.slice().sort((a,b) => {
    if (priority[a.status] !== priority[b.status]) {
      return priority[a.status] - priority[b.status];
    }
    if (a.days !== null && b.days !== null && a.days !== b.days) {
      return b.days - a.days;
    }
    return a.student.name.localeCompare(b.student.name,"pt-BR");
  });

  return <Overview52 assess today={todayKey} query={assessmentList} set={setAssessmentList}
    rows={ordered.map(r=>({student:r.student,date:r.latest?.date,days:r.days,status:r.status,count:r.student.assessments.filter(a=>a.date.startsWith(todayKey.slice(0,7))).length}))}
    open={id=>student52(id)} history={id=>student52(id,"assessments")} create={id=>{student52(id,"assessments");setShowAssessmentForm(true);}}/>;
})() : null}

          {view === "agenda" ? <><header className="dashboard-topbar agenda-mobile-heading"><div><p className="dashboard-eyebrow">Agenda de trabalho</p><h1>Agenda</h1><p>Seus compromissos do Google Calendar dentro do DMP.</p></div></header><section className="dashboard-content"><AbsenceSyncPanel {...absenceSync} students={students} events={calendarEvents} onRetry={absenceSync.retry}/>{calendarWarning}<CalendarAgenda previewWeek={canPreviewWeek} phoneLayout={!wideWorkspace} correctMobile={next=>{acceptExternalStudents(next);const channel=new BroadcastChannel(STUDENTS_CHANNEL);channel.postMessage({type:"refresh"});channel.close();calendarLoadSequence.current++;void refreshCalendarAutomatic(true);}} desktop={wideWorkspace?{scroll:weekScroll,compact:compactWeek,toggle:()=>setCompactWeek(v=>!v),correct:next=>{acceptExternalStudents(next);const channel=new BroadcastChannel(STUDENTS_CHANNEL);channel.postMessage({type:"refresh"});channel.close();calendarLoadSequence.current++;void refreshCalendarAutomatic(true);}}:undefined} widgetOccurrence={widgetAgendaOccurrence} onWidgetAbsence={registerAbsence} status={calendarStatus} events={mergedAgendaEvents} loading={calendarLoading} sync={calendarSync} students={students} range={calendarRange} anchor={calendarAnchor} onRange={next=>{setCalendarRange(next);try{localStorage.setItem("dmp.agenda.view",next);}catch{}}} onAnchor={setCalendarAnchor} onOpenStudent={wideWorkspace?id=>student52(id):openStudent} onStartStudent={startStudentFlow} onOpenKids={openKidsCalendarEvent} onStatusChange={setCalendarStatus} onRefresh={()=>void refreshCalendarAutomatic(true)} onNewEvent={()=>setShowGoogleEventForm(true)} /></section></> : null}
          {view === "finance" ? <FinanceiroPage wideWorkspace={wideWorkspace} students={students} onStudentsChange={acceptExternalStudents} /> : null}
          {view === "reports" ? <>{!wideWorkspace&&<EvolutionReport students={students}/>}<PersonalReportsPage desktop={wideWorkspace?{month:reportMonth,choose:setReportMonth,query:ranking,set:setRanking}:undefined} students={students} calendarEvents={calendarEvents} onStudent={wideWorkspace?id=>student52(id):openStudent} /></> : null}
          {view === "kids" ? <KidsPage goAgenda={day=>{setCalendarAnchor(day);setView("agenda")}} key={kidsEntryKey} openRequest={kidsLessonRequest} openStudentId={kidsStudentRequest} onBack={()=>{setKidsLessonRequest(null);setKidsStudentRequest(null);setView("today");}} /> : null}
          {view === "performance" ? <PerformancePage wideWorkspace={wideWorkspace} openActivityId={selectedPerformanceActivityId} /> : null}
          {view === "data" ? <><DataCenter students={students} onReplace={setStudents} /><BackupCenter /></> : null}
          {view === "settings" ? <SettingsCenter logout={logout} onTrustRevoked={()=>{financeAttempt.current++;setFinanceTrust(false);sessionStorage.removeItem(FINANCE_UNLOCK_KEY);setFinancePin("");setFinancePinError("");}} /> : null}
          {view === "weather" ? <WeatherPage onBack={()=>setView("today")} /> : null}
        </div>
        {showFinancePin ? <FinancePinModal trust={financeTrust} onTrustChange={setFinanceTrust} pin={financePin} error={financePinError} busy={financeBusy} onChange={value => { const next=value.replace(/\D/g, "").slice(0,4);setFinancePin(next);setFinancePinError("");if(next.length===4)void unlockFinance(undefined,next,financeTrust); }} onClose={() => { financeAttempt.current++;setFinanceTrust(false);setShowFinancePin(false); setFinancePin(""); setFinancePinError(""); }} onSubmit={event => void unlockFinance(event,financePin,financeTrust)} /> : null}
        {showStudentForm ? <StudentForm title="Novo aluno" onClose={() => setShowStudentForm(false)} onSave={createStudent} /> : null}
        {showGoogleEventForm ? <GoogleEventForm students={students} onClose={()=>setShowGoogleEventForm(false)} onSaved={()=>{setShowGoogleEventForm(false);void refreshCalendarAutomatic(true);}} /> : null}
      </main>
      </ModuleSurface>
    );
  }

  if (!selectedStudent) return null;

  if (view === "student") {
    const workoutEntries = getStudentWorkoutEntries(selectedStudent);
    const primaryWorkout = workoutEntries[0]?.workout;
    const workoutSlots = workoutEntries.map(entry => entry.slot).join(" · ");

    const consultation = tab === "summary" ? <Consultation student={selectedStudent} events={calendarEvents.filter(event=>getCalendarEventStudents(event,students).some(item=>item.id===selectedStudent.id))} onOpenSession={session=>{setHistoricalSessionPreview({...session,completedExercises:session.completedExercises.map(exercise=>({...exercise}))});setView("historical-workout");}} onOpen={setTab} onAgenda={date=>{setCalendarAnchor(date);setView("agenda");}}/> : null;
    const overview = tab === "summary" ? <StudentDashboardComplete student={selectedStudent} allStudents={students} onOpen={setTab} onReport={()=>void printPersonalStudentReport(selectedStudent)} onStudentUpdate={updateStudentRecord} consultation={wideWorkspace ? consultation : null} /> : null;
    const backFromNotebook = origin52.current ? () => setView(origin52.current?.page || "students") : goStudents;
    return (
      <ModuleSurface choices={moduleAppearance} module={moduleFor(view,tab)}>
      <main className="app-page" data-m53={!wideWorkspace?"notebook":undefined} data-desk={wideWorkspace?"notebook":undefined}>
        {wideWorkspace?<Sidebar refined modern current="students" onNavigate={navigateMain} logout={logout} students={students} onStudent={openStudent} onKidsStudent={openKidsStudent} onMobileQuick={()=>setShowMobileActions(true)} onMobileVoice={()=>navigateMain("finance")}/>:null}
        {!wideWorkspace && <Header title="Caderno do aluno" back={backFromNotebook} />}
        <section className={`content student-profile-page ${notebook.notebook}`}>
          <StudentProfileIdentity
            key={selectedStudent.id}
            side={wideWorkspace && tab==="summary" ? <SideNotes82 student={selectedStudent} onSave={updateStudentRecord}/> : null}
            student={selectedStudent}
            tab={tab}
            setTab={setTab}
            onBack={wideWorkspace ? backFromNotebook : undefined}
            onEdit={() => setShowEditStudentForm(true)}
            onRegisterWorkout={() => {setSessionToReuse(null);sessionReturnView.current="student";setView("free-session");}}
            onRegisterAttendance={() => {sessionReturnView.current="student";setView("attendance-session");}}
            reports={<>
              <button type="button" className="secondary" onClick={()=>void printPersonalStudentReport(selectedStudent)}>Relatório do aluno</button>
              <button type="button" className="secondary" onClick={()=>void shareStudentSummary(selectedStudent,students)}>WhatsApp resumo</button>
            </>}
          >{wideWorkspace ? overview : null}</StudentProfileIdentity>
          {!wideWorkspace && <>{consultation}{overview}</>}
          {tab === "timeline" ? <StudentTimeline student={selectedStudent} /> : null}

          {tab === "workouts" ? <>
            <div className="student-profile-secondary-actions">
              <button
                className="secondary"
                onClick={() => {setSessionToReuse(null);setView("free-session");}}
              >
                🎤 Registrar treino
              </button>

              <button
                className="secondary"
                onClick={() => setView("attendance-session")}
              >
                ✓ Presença
              </button>
            </div>

            <section className={`workflow-strip ${workoutEntries.length ? "has-workout" : "no-workout"}`}>
              <div>
                <strong>{workoutEntries.length ? `Treinos montados: ${workoutSlots}` : "Aluno sem treino montado"}</strong>
                <span>{workoutEntries.length ? "Escolha abaixo a ficha A, B, C ou D para editar, consultar ou iniciar a aula." : "Monte uma ficha abaixo ou registre a aula por voz/texto sem ficha."}</span>
              </div>
              {!workoutEntries.length ? <div className="workflow-strip-actions"><button className="primary" onClick={() => {setWorkoutEditorSlot("A");setSelectedWorkoutId(null);setTab("workouts");setView("workout-editor");}}>Montar Treino A</button></div> : null}
            </section>
          </> : null}
          {tab === "workouts" ? <WorkoutSlotsPanel student={selectedStudent} onEdit={(slot,workout)=>{setWorkoutEditorSlot(slot);setSelectedWorkoutId(workout?.id||null);setView("workout-editor");}} onStart={workout=>{if(window.matchMedia("(min-width: 801px)").matches){window.open(`/app?mode=planned-session&student=${encodeURIComponent(selectedStudent.id)}&workout=${encodeURIComponent(workout.id)}`,"_blank");return;}setSelectedWorkoutId(workout.id);setView("planned-session");}} onArchive={archiveWorkout} onClear={clearWorkout} onCopy={workout=>setWorkoutToCopy(workout)} /> : null}
          {tab === "history" ? <HistoryPanel student={selectedStudent} onCorrected={next=>{acceptExternalStudents(next);const channel=new BroadcastChannel(STUDENTS_CHANNEL);channel.postMessage({type:"refresh"});channel.close();calendarLoadSequence.current++;void refreshCalendarAutomatic(true);}} onSave={session=>updateHistoricalSession(selectedStudent.id,session)} onDelete={sessionId=>deleteHistoricalSession(selectedStudent.id,sessionId)} onUseToday={session=>{setSessionToReuse({...session,completedExercises:session.completedExercises.map(exercise=>({...exercise}))});setSelectedWorkoutId(null);sessionReturnView.current="student";setView("free-session");}} onOpenWorkout={session=>{if(window.matchMedia("(min-width: 801px)").matches){window.open(`/app?mode=historical-session&student=${encodeURIComponent(selectedStudent.id)}&session=${encodeURIComponent(session.id)}`,"_blank");return;}setHistoricalSessionPreview({...session,completedExercises:session.completedExercises.map(exercise=>({...exercise}))});setView("historical-workout");}} /> : null}
          {tab === "assessments" ? <AssessmentPanel student={selectedStudent} onNew={() => setShowAssessmentForm(true)} /> : null}
          {tab === "finance" ? <StudentFinancePanel student={selectedStudent} onEditProfile={() => setShowEditStudentForm(true)} /> : null}
          {tab === "files" ? <StudentFilesPanel student={selectedStudent} /> : null}
          <div className="student-danger-zone"><button className="danger-link" onClick={deleteSelectedStudent}>Excluir cadastro</button><small>Exclusão definitiva do aluno e dos dados vinculados.</small></div>
        </section>

        {showEditStudentForm ? <StudentForm title="Editar aluno" initialStudent={selectedStudent} onLifecycleSaved={next=>{acceptExternalStudents(next);const channel=new BroadcastChannel(STUDENTS_CHANNEL);channel.postMessage({type:"refresh"});channel.close();calendarLoadSequence.current++;void refreshCalendarAutomatic(true);}} onClose={() => setShowEditStudentForm(false)} onSave={editStudent} /> : null}
        {showAssessmentForm ? <AssessmentForm onClose={() => setShowAssessmentForm(false)} onSave={saveAssessment} /> : null}
        {workoutToCopy ? <DuplicateWorkoutModal workout={workoutToCopy} students={students} sourceStudentId={selectedStudent.id} onClose={()=>setWorkoutToCopy(null)} onConfirm={copyWorkoutToStudent} /> : null}
      </main>
      </ModuleSurface>
    );
  }

  if(view==="historical-workout"&&historicalSessionPreview)return <ModuleSurface choices={moduleAppearance} module="treinos"><HistoricalWorkoutScreen student={selectedStudent} session={historicalSessionPreview} onBack={()=>{setHistoricalSessionPreview(null);if(new URLSearchParams(window.location.search).get("mode")==="historical-session"&&window.opener){window.close();return;}setTab("history");setView("student");}} onUseToday={editedSession=>{setSessionToReuse({...editedSession,completedExercises:editedSession.completedExercises.map(exercise=>({...exercise}))});setHistoricalSessionPreview(null);setSelectedWorkoutId(null);sessionReturnView.current="student";if(new URLSearchParams(window.location.search).get("mode")==="historical-session")window.history.replaceState(null,"","/app");setView("free-session");}} onSaveAsWorkout={(slot,editedSession,protocol)=>saveHistoricalSessionAsWorkout(editedSession,slot,protocol)} /></ModuleSurface>;
  if (view === "workout-editor") return <ModuleSurface choices={moduleAppearance} module="treinos"><WorkoutEditor student={selectedStudent} workout={selectedWorkoutId ? selectedWorkout : null} slot={workoutEditorSlot} exerciseCatalog={exerciseCatalog} personalTemplates={personalWorkoutTemplates} onTemplatesChange={setPersonalWorkoutTemplates} onBack={() => {setTab("workouts");setView("student");}} onSave={saveWorkout} /></ModuleSurface>;
  if (view === "planned-session") return <ModuleSurface choices={moduleAppearance} module="treinos"><PlannedSession student={selectedStudent} workout={selectedWorkout} onBack={() => setView("student")} onSave={saveSession} /></ModuleSurface>;
  if (view === "attendance-session") {
    const slot=homePresence?.studentId===selectedStudent.id ? homePresence.slot : undefined;
    return <ModuleSurface choices={moduleAppearance} module="treinos">
      <AttendanceSessionScreen student={selectedStudent} slot={slot} onBack={()=>{
        setView(slot?"today":"student");
        sessionReturnView.current="student";
      }} onSave={saveSession}/>
    </ModuleSurface>;
  }
  const registrationSlot=homeRegistration?.studentId===selectedStudent.id?homeRegistration.slot:null;
  return <ModuleSurface choices={moduleAppearance} module="treinos"><FreeSessionScreen student={selectedStudent}
    initialDate={registrationSlot?calendarEventDate(registrationSlot):undefined} initialSession={sessionToReuse}
    onBack={()=>{setSessionToReuse(null);setView(registrationSlot?"today":wideWorkspace&&sessionReturnView.current==="workouts-overview"?"workouts-overview":"student");sessionReturnView.current="student";}}
    onSave={session=>{
      setSessionToReuse(null);
      if(registrationSlot&&session.date===calendarEventDate(registrationSlot)){
        const {id,summary,start,end,allDay}=registrationSlot;
        void saveSession({...session,calendarEvent:{id,summary,start,end,allDay}});
      }else void saveSession(session);
    }}/></ModuleSurface>;
}


function completedWorkoutStatusLabel(student:Student,session:Session|null|undefined){
  if(!session||session.source==="ABSENCE")return "Treino finalizado";
  if((session.source||"PLANNED")==="PLANNED"){
    if(session.workoutId){
      const index=student.workouts.findIndex(workout=>workout.id===session.workoutId);
      if(index>=0)return `Treino ${inferWorkoutSlot(student.workouts[index],index)} finalizado`;
    }
    const match=(session.workoutName||"").match(/(?:treino\s*)?([ABCD])\b/i);
    if(match)return `Treino ${match[1].toUpperCase()} finalizado`;
  }
  return "Treino finalizado";
}

function CalendarTodayPanel({onOpenRecord,onWhatsApp,onRegisterAt,desktopUpdated,onPresenceAt,lateral=false,wide=false,desktopTone=false,mobileCorrections=false,onCorrected,kidsData,onKidsData,status,events,loading,sync,students,todaySessions,onOpenAgenda,onOpenStudent,onStartStudent,onAbsence,onOpenKids}:{
  onOpenRecord?:(studentId:string,area:"history"|"assessments",id?:string)=>void;
  onWhatsApp?:(student:Student)=>void;
  onRegisterAt?:(studentId:string,slot:CalendarEvent)=>void;
  desktopUpdated?:string;onPresenceAt?:(studentId:string,event:CalendarEvent)=>void;lateral?:boolean;wide?:boolean;desktopTone?:boolean;mobileCorrections?:boolean;onCorrected:(students:Student[])=>void;kidsData:KidsData|null;onKidsData:(data:KidsData)=>void;status:{configured:boolean;connected:boolean};events:CalendarEvent[];loading:boolean;sync:{dailyAt:string;weeklyAt:string;weeklyCount:number};students:Student[];todaySessions:{student:Student;session:Session}[];onOpenAgenda:()=>void;onOpenStudent:(id:string,tab?:StudentTab)=>void;onStartStudent:(id:string,mode:"session"|"free"|"attendance")=>void;onAbsence:(student:Student,event:CalendarEvent)=>void;onOpenKids:(event:CalendarEvent)=>void}) {
  todaySessions=todaySessions.filter(item=>operationalSession(item.session));
  const completedIds=new Set(todaySessions.filter(item=>item.session.source!=="ABSENCE").map(item=>item.student.id));
  const absentIds=new Set(todaySessions.filter(item=>item.session.source==="ABSENCE").map(item=>item.student.id));
  const fixedState=useFixedAppointments();
  const fixed=fixedOccurrences(fixedState.data,localDay());
  const fixedById=new Map(fixed.map(o=>[o.id,o]));
  const displayEvents:CalendarEvent[]=[...events,...fixed.map(o=>({id:o.id,summary:o.title,start:o.start,end:o.end,matchedStudentIds:[]}))];
  todaySessions.filter(item=>item.session.calendarEvent).forEach(({student,session})=>{
    const stored=session.calendarEvent!;
    const found=displayEvents.findIndex(event=>event.id===stored.id);
    if(found>=0){const current=displayEvents[found];const ids=new Set([...(current.matchedStudentIds||[]),student.id]);displayEvents[found]={...current,matchedStudentIds:[...ids]};}
    else displayEvents.push({...stored,matchedStudentId:student.id,matchedStudentIds:[student.id]});
  });
  displayEvents.sort((a,b)=>Date.parse(a.start)-Date.parse(b.start)||a.id.localeCompare(b.id));
  const tones=desktopTone?lessonTones(displayEvents,Date.now(),e=>!e.cancelled&&!fixedById.has(e.id)&&
    (!!kidsCalendarRequest(e)||getCalendarEventStudents(e,students).length>0)):undefined;
  // A historical entry without an event ID cannot identify one of two lessons on the same day.
  const lessonCounts=new Map<string,number>();
  for(const entry of displayEvents){
    const ids=entry.matchedStudentIds?.length?entry.matchedStudentIds:entry.matchedStudentId?[entry.matchedStudentId]:[];
    for(const id of new Set(ids))lessonCounts.set(id,(lessonCounts.get(id)||0)+1);
  }
  function sessionsFor(studentId:string,eventId:string){
    const all=todaySessions.filter(item=>item.student.id===studentId);
    const linked=all.filter(item=>item.session.calendarEvent?.id===eventId);
    return linked.length||lessonCounts.get(studentId)!==1?linked:all.filter(item=>!item.session.calendarEvent);
  }
  // Leave the student lines passive. Mouse release on another control can target
  // their common ancestor, so only explicit buttons may change screens here.
  return <section className="panel calendar-today-panel" onClick={e=>{
    const target=e.target as Element;
    if(!target.closest("button,a,input,select,textarea,label")&&target.closest("[data-fixed-occurrence],article[data-appointment82]"))onOpenAgenda();
  }}><div className="panel-head"><div>
    <h2><button type="button" className="agendaTitle52" onClick={onOpenAgenda}>{desktopUpdated!==undefined&&<span className="glyph58"><HomeIcon58 name="agenda"/></span>}Agenda de hoje</button></h2>
    {loading&&events.length>0?<p className="calendar-auto-sync updating82" role="status">Atualizando agenda…</p>:desktopUpdated!==undefined
      ? status.connected&&desktopUpdated&&<p className="calendar-auto-sync updated58"><HomeIcon58 name="refresh"/>Atualizado às {desktopUpdated}</p>
      : status.connected?<p className="calendar-auto-sync">↻ Atualização automática ativa{sync.dailyAt?` · última ${formatSyncTime(sync.dailyAt)}`:""}</p>:null}</div>{!wide&&<button className="secondary" onClick={onOpenAgenda}>Abrir agenda</button>}</div>
    {displayEvents.length ? <div className="calendar-preview-list">{displayEvents.map(event=>{const own=fixedById.get(event.id);if(own)return <FixedAppointmentRow key={own.id} occurrence={own} coincides={overlapsFixed(own,displayEvents.filter(e=>e.id!==own.id))} onOpen={onOpenAgenda}/>;const slotStudents=getCalendarEventStudents(event,students);const kids=kidsCalendarRequest(event);const tone=tones?.get(event.id);if(Boolean(kids))return <HomeKidsLessonCard tone={tone} key={event.id} event={event} request={kids!} data={kidsData} onData={onKidsData} onOpen={onOpenKids}/>;const localKids=event.id.startsWith("dmp-kids:");const allDone=slotStudents.length>0&&slotStudents.every(student=>sessionsFor(student.id,event.id).length>0);const label=tone==="next"?"Próxima aula":tone==="ended"?allDone?"":"Registro pendente":tone==="current"?"Agora":tone==="future"?"":calendarEventStatus(event);
    const sideTime = lateral && slotStudents.length > 0;
    const countLabel = `${slotStudents.length} aluno${slotStudents.length === 1 ? "" : "s"}`;
    const flag = label && <span data-past={wide&&label==="Horário passou"||undefined} className="status-chip">{label}</span>;
    return <article data-lesson54={tone} data-current={(tone?tone==="current":calendarEventStatus(event)==="Agora")||undefined} data-side-time={sideTime||undefined} data-appointment82={!slotStudents.length||undefined} key={JSON.stringify([event.id,event.start,!!slotStudents.length])} className={`calendar-preview-row central-row calendar-multi-row ${allDone?"event-done":""}`}>
      {!sideTime && <button type="button" className="calendar-time" title="Abrir agenda" onClick={onOpenAgenda}>{formatCalendarTime(event)}</button>}
      <div className="calendar-slot-main">
        {sideTime ? (
          <button type="button" className="calendar-event-main hour73" onClick={onOpenAgenda} title="Abrir agenda">
            <span className="calendar-time">{formatCalendarTime(event)}</span>
            <small>{countLabel}</small>
            {flag}
          </button>
        ) : (
          <button className="calendar-event-main" onClick={kids?()=>onOpenKids(event):onOpenAgenda}>
            {kids||!slotStudents.length?<strong>{event.summary}</strong>:null}
            <small>{kids?(localKids?event.description||"Aula Kids criada no DMP":"Aula Tênis Kids"):slotStudents.length?countLabel+" neste horário":"Compromisso da agenda"}</small>
          </button>
        )}
        {kids?<button className={`primary compact-action kids-action-${kids.category.toLowerCase()}`} onClick={()=>onOpenKids(event)}>🎾 Abrir turma e chamada</button>:slotStudents.length?<div className="calendar-slot-students">{slotStudents.map(student=>{
          const occurrenceSessions=sessionsFor(student.id,event.id).map(item=>item.session);
          const absence=occurrenceSessions.find(session=>session.source==="ABSENCE");
          const completedSessions=occurrenceSessions.filter(session=>session.source!=="ABSENCE");
          const completedSession=completedSessions.find(session=>session.completedExercises?.length)||completedSessions[0];
          const done=!!completedSession,absent=!!absence;
          const latestAssessment=student.assessments.slice().sort((a,b)=>b.date.localeCompare(a.date))[0];
          const assessmentAgeDays=latestAssessment?Math.floor((Date.now()-new Date(latestAssessment.date+"T12:00:00").getTime())/86400000):null;
          const assessmentExpired=assessmentAgeDays!==null&&assessmentAgeDays>60;
          const day=wide?localDay():"";
          const date=wide?lastConfirmedPresence(student.sessions,day):null;
          const last=date?student.sessions.filter(session=>session.date===date&&lastConfirmedPresence([session],day))
            .sort((a,b)=>(b.finishedAt||b.startedAt||b.calendarEvent?.start||"").localeCompare(a.finishedAt||a.startedAt||a.calendarEvent?.start||""))[0]:null;
          const openRecord=(area:"history"|"assessments",id?:string)=>onOpenRecord?onOpenRecord(student.id,area,id):onOpenStudent(student.id,area);
          return <div className="calendar-slot-student" key={student.id}><span className="calendar-student-contact">
  {student.phone?<button
    type="button"
    className="calendar-whatsapp-button"
    title={`Enviar WhatsApp para ${student.name}`}
    aria-label={`Enviar WhatsApp para ${student.name}`}
    key={student.phone}
    onClick={()=>onWhatsApp?.(student)}
  ><svg viewBox="0 0 24 24" aria-hidden="true" className="calendar-whatsapp-icon"><path fill="currentColor" d="M12.04 2a9.84 9.84 0 0 0-8.39 14.98L2 22l5.18-1.62A9.96 9.96 0 1 0 12.04 2Zm0 17.93a8.02 8.02 0 0 1-4.09-1.12l-.29-.17-3.07.96 1-2.99-.19-.31a7.91 7.91 0 1 1 6.64 3.63Zm4.4-5.93c-.24-.12-1.43-.7-1.65-.78-.22-.08-.38-.12-.54.12-.16.24-.62.78-.76.94-.14.16-.28.18-.52.06-.24-.12-1.01-.37-1.93-1.19-.71-.63-1.19-1.42-1.33-1.66-.14-.24-.02-.37.11-.49.11-.11.24-.28.36-.42.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.42-.06-.12-.54-1.3-.74-1.78-.19-.47-.39-.41-.54-.42h-.46c-.16 0-.42.06-.64.3-.22.24-.84.82-.84 2s.86 2.32.98 2.48c.12.16 1.69 2.58 4.1 3.62.57.25 1.02.4 1.37.51.58.18 1.1.16 1.51.1.46-.07 1.43-.58 1.63-1.15.2-.56.2-1.04.14-1.14-.06-.1-.22-.16-.46-.28Z"/></svg></button>:null}
  <button type="button" className="calendar-slot-student-name" title={student.name} onClick={()=>onOpenStudent(student.id)}>{student.name}</button>
  {wide?<button type="button" className="last52" key={"last-"+last?.id} title={date?"Abrir registro de "+formatDate(date):"Abrir histórico"}
    onClick={()=>openRecord("history",last?.id)}>Última presença {date?.slice(5).split("-").reverse().join("/")||"—"}</button>:<LastPresence sessions={student.sessions}/>}
</span>
<button type="button" key={"evaluation-"+latestAssessment?.id} className={latestAssessment?(assessmentExpired?"home-assessment-badge expired":"home-assessment-badge ok"):"home-assessment-badge none"}
  onClick={()=>openRecord("assessments",latestAssessment?.id)}>
  {wide?(latestAssessment?"Avaliação "+formatDate(latestAssessment.date):"Sem avaliação"):latestAssessment?`📏 ${formatDate(latestAssessment.date)}`:"📏 Sem avaliação"}
</button>
{done?<button type="button" className="status-chip ok home-completed-workout" key={"done-"+completedSession.id}
  onClick={()=>openRecord("history",completedSession.id)}
  title={completedSession.completedExercises?.length?"Abrir treino realizado":"Abrir registro no histórico"}>✓ {completedWorkoutStatusLabel(student,completedSession)}</button>:
  absence?<AttendanceCorrection key={absence.id} studentId={student.id} session={absence} onCorrected={onCorrected}/>:null}
<HomeStudentActions settled={done||absent} onHistory={()=>onOpenStudent(student.id,"history")} onRegister={()=>onRegisterAt?onRegisterAt(student.id,event):onStartStudent(student.id,"free")}
    onPresence={()=>onPresenceAt?onPresenceAt(student.id,event):onStartStudent(student.id,"attendance")}
    onAbsence={()=>void onAbsence(student,event)}/></div>})}</div>:null}</div>{!sideTime&&flag}</article>})}</div> : !status.configured ? <div className="calendar-empty"><strong>Integração pronta no aplicativo</strong><span>Falta apenas configurar as credenciais do Google para conectar sua agenda.</span></div> : !status.connected ? <div className="calendar-empty"><strong>Google Agenda ainda não conectado</strong><span>Abra a aba Agenda e toque em “Conectar Google”.</span></div> : loading ? <div className="calendar-empty"><span>Carregando compromissos...</span></div> : <div className="calendar-empty"><strong>Nenhum compromisso hoje</strong><span>Sua agenda Google está conectada.</span></div>}
    {fixedState.error?<p role="alert" className="muted">Compromissos fixos: {fixedState.error} <button type="button" onClick={()=>void fixedState.refresh()}>Tentar novamente</button></p>:null}
    {(!wide||mobileCorrections)&&<AbsenceDateCorrections students={students} onCorrected={onCorrected}/>}
  </section>;
}

function CalendarAgenda({desktop,previewWeek,phoneLayout,correctMobile,widgetOccurrence,onWidgetAbsence,status,events,loading,sync,students,range,anchor,onRange,onAnchor,onOpenStudent,onStartStudent,onOpenKids,onStatusChange,onRefresh,onNewEvent}:{previewWeek?:boolean;phoneLayout?:boolean;correctMobile?:(next:Student[])=>void;desktop?:{scroll:{current:{key:string;y:number}};compact:boolean;toggle:()=>void;correct:(s:Student[])=>void};widgetOccurrence?:WidgetOccurrence|null;onWidgetAbsence?:(student:Student,event:CalendarEvent)=>Promise<void>;status:{configured:boolean;connected:boolean};events:CalendarEvent[];loading:boolean;sync:{dailyAt:string;weeklyAt:string;weeklyCount:number};students:Student[];range:AgendaRange;anchor:string;onRange:(value:AgendaRange)=>void;onAnchor:(value:string)=>void;onOpenStudent:(id:string)=>void;onStartStudent:(id:string,mode:"session"|"free"|"attendance")=>void;onOpenKids:(event:CalendarEvent)=>void;onStatusChange:(value:{configured:boolean;connected:boolean})=>void;onRefresh:()=>void;onNewEvent:()=>void}) {
  const fixedState=useFixedAppointments();
  const [selectedFixed,setSelectedFixed]=useState<FixedOccurrence|null>(null);
  const mobileWeek=phoneLayout&&!desktop&&range==="week";
  const monday=mobileWeek?agendaWeekDays(anchor)[0]:anchor;
  const seven=mobileWeek?Array.from({length:7},(_,i)=>dateOffset(monday,i)):[];
  const fixed=mobileWeek?fixedOccurrences(fixedState.data,monday,seven[6]):fixedAgendaProjection(fixedState.data,anchor,range);
  const fixedById=new Map(fixed.map(o=>[o.id,o]));
  const [slot,setSlot]=useState<Slot|null>(null);
  const [full,setFull]=useState(false);
  useEffect(()=>{
    if(!full)return;
    const exit=(e:KeyboardEvent)=>{if(e.key==="Escape"&&!document.querySelector('[role=dialog],.modal-backdrop'))setFull(false)};
    window.addEventListener("keydown",exit);
    return ()=>window.removeEventListener("keydown",exit);
  },[full]);
  const [showMobileEncaixe,setShowMobileEncaixe]=useState(false);
  const [showAgendaOptions,setShowAgendaOptions]=useState(false);
  const [timeEvent,setTimeEvent]=useState<CalendarEvent|null>(null);
  const [addingEvent,setAddingEvent]=useState<CalendarEvent|null>(null);
  const [appointmentEvent,setAppointmentEvent]=useState<CalendarEvent|null>(null);
  const [widgetEditingEvent,setWidgetEditingEvent]=useState<CalendarEvent|null>(null);
  const widgetRoster=useRef<CalendarEvent|null>(null);
  const [returnToPhone,setReturnToPhone]=useState(false);
  const closeRoster=()=>{widgetRoster.current=null;setAddingEvent(null);};
  function confirmedWidgetRoster(){
    // Consume just the originally opened occurrence. Other editors keep their normal navigation.
    if(!addingEvent||widgetRoster.current!==addingEvent||!widgetOccurrence||widgetOccurrence.id!==addingEvent.id||widgetOccurrence.date!==calendarEventDate(addingEvent))return;
    widgetRoster.current=null;
    setReturnToPhone(true);
    try{window.location.assign("dmp-widget://refresh");}catch{/* keep the explicit link for browsers that require a tap */}
  }
  const widgetEventOpened=useRef<WidgetOccurrence|null>(null);
  const widgetEvent=widgetOccurrence?events.find(e=>widgetOccurrenceDestination(e,students,widgetOccurrence)!=="history"):undefined;
  useEffect(()=>{widgetRoster.current=null;setReturnToPhone(false);setAddingEvent(null);setTimeEvent(null);setAppointmentEvent(null);setWidgetEditingEvent(null);},[widgetOccurrence]);
  useEffect(()=>{
    if(!widgetOccurrence||widgetEventOpened.current===widgetOccurrence||loading||!widgetEvent)return;
    widgetEventOpened.current=widgetOccurrence;
    setAddingEvent(null);setTimeEvent(null);setAppointmentEvent(null);setWidgetEditingEvent(null);
    const destination=widgetOccurrenceDestination(widgetEvent,students,widgetOccurrence);
    if(destination==="kids")onOpenKids(widgetEvent);
    else if(destination==="students"){widgetRoster.current=widgetEvent;setAddingEvent(widgetEvent);}
    else if(destination==="appointment")setAppointmentEvent(widgetEvent);
  },[widgetOccurrence,widgetEvent,students,loading,onOpenKids]);
  async function disconnect(){await fetch("/api/google/disconnect",{method:"POST"});onStatusChange({...status,connected:false});}
  async function removeEvent(id:string){if(!confirm("Excluir este compromisso do Google Calendar?"))return;const r=await fetch(`/api/google/events?id=${encodeURIComponent(id)}`,{method:"DELETE"});if(r.ok)onRefresh();else alert("Não foi possível excluir o compromisso.");}
  const visible:CalendarEvent[]=[...events.filter(event=>agendaRangeIncludes(event,anchor,range)),...fixed.map(o=>({id:o.id,summary:o.title,start:o.start,end:o.end,matchedStudentIds:[]}))].sort((a,b)=>Date.parse(a.start)-Date.parse(b.start)||a.id.localeCompare(b.id));
  const navigate=(direction:-1|1)=>{
    if(desktop&&(range==="month"||range==="year")){
      const target=monthKeyOffset(anchor.slice(0,7),direction*(range==="year"?12:1));
      onAnchor(target+"-01");
    }else onAnchor(shiftAgendaAnchor(anchor,range,direction));
  };
  const days=desktop?agendaWeekDays(anchor):[];
  const weekEvents=desktop?visible.filter(e=>days.some(d=>e.start.slice(0,10)===d||(e.start.slice(0,10)<d&&e.end.slice(0,10)>=d&&Date.parse(e.end)>Date.parse(d+"T00:00:00-03:00")))):[];
  const desktopWeek=desktop&&range==="week";
  const openEvent=(event:CalendarEvent)=>{const own=fixedById.get(event.id);if(own){setSelectedFixed(own);return;}const kids=kidsCalendarRequest(event);if(kids){onOpenKids(event);return;}if(!getCalendarEventStudents(event,students).length){setAppointmentEvent(event);return;}setAddingEvent(event);};
  return <>
    {returnToPhone?<div role="status" className="panel">Alteração salva. <a className="secondary" href="dmp-widget://refresh">Voltar à tela inicial do celular</a> <button type="button" className="secondary" onClick={()=>setReturnToPhone(false)}>Ficar na agenda</button></div>:null}
    {widgetOccurrence&&!returnToPhone&&!loading&&!widgetEvent?<WidgetOccurrenceHistory eventId={widgetOccurrence.id} date={widgetOccurrence.date} students={students} onOpenStudent={onOpenStudent}/>:null}
    <FixedAppointmentsManager anchor={anchor} events={events} selection={selectedFixed} onSelectionClose={()=>setSelectedFixed(null)} renderTrigger={onFixed=>desktop?<div data-fullweek={full}>
      <AgendaHead52 range={range} onRange={onRange} date={anchor} period={agendaPeriodLabel(anchor,range)} count={desktopWeek?weekEvents.length:visible.length}
        change={onAnchor} move={navigate} newEvent={onNewEvent} fixed={onFixed} connect={status.connected} refresh={onRefresh} disconnect={disconnect}
        last={sync.weeklyAt?"Última revisão "+formatSyncDateTime(sync.weeklyAt):sync.dailyAt?"Última atualização "+formatSyncTime(sync.dailyAt):"Aguardando atualização"}
        today={localDay()} compact={desktop.compact} toggle={desktop.toggle} more={showAgendaOptions} options={()=>setShowAgendaOptions(v=>!v)}
        full={full} expand={()=>setFull(v=>!v)}/></div>:<AgendaToolbar range={range} anchor={anchor} period={mobileWeek?formatDate(monday)+" a "+formatDate(seven[6]):agendaPeriodLabel(anchor,range)} count={visible.length} connected={status.connected} optionsOpen={showAgendaOptions} onRange={onRange} onAnchor={onAnchor} onNavigate={navigate} onNew={onNewEvent} onFixed={onFixed} onEncaixe={()=>setShowMobileEncaixe(true)} onOptions={()=>setShowAgendaOptions(value=>!value)}/>}/>
    {(desktop?showAgendaOptions:status.connected)?<div id="agenda-maintenance-options" className={showAgendaOptions?"agenda-maintenance-options is-open":"agenda-maintenance-options"}>{status.connected&&<><PersonalBatchCancellation anchor={anchor} onRefresh={onRefresh}/><PersonalAgendaTools anchor={anchor} onRefresh={onRefresh}/></>}
      {desktop?<AbsenceDateCorrections students={students} onCorrected={desktop.correct}/>:correctMobile&&<AbsenceDateCorrections students={students} onCorrected={correctMobile}/>}</div>:null}
    {!status.configured?<section className="panel setup-panel"><h2>Uma configuração única</h2><p>Para ativar, crie as credenciais OAuth no Google Cloud e configure <code>GOOGLE_CLIENT_ID</code>, <code>GOOGLE_CLIENT_SECRET</code> e <code>APP_URL</code>. Depois o mesmo login funciona no computador e no celular.</p></section>:null}
    {desktopWeek&&desktop?<>{loading&&<p role="status">Atualizando agenda…</p>}<Week52 days={days} events={weekEvents} today={localDay()} scroll={desktop.scroll}
       compact={desktop.compact} connected={status.connected&&!loading} fit={setSlot} student={onOpenStudent} open={openEvent}
       info={event=>{const ball=kidsCalendarRequest(event)?.category,own=fixedById.has(event.id);return {fixed:own,ball,people:ball||own?[]:getCalendarEventStudents(event,students),absent:s=>agendaStudentAbsent(s,event)}}}/></>:status.connected||fixed.length?<section className="panel agenda-period-panel" data-phone-week={mobileWeek||undefined}><div className="panel-head"><div><h2>{agendaRangeTitle(range)}</h2><p className="muted">{agendaPeriodLabel(anchor,range)}</p></div><span className="status-chip ok">{visible.length} evento{visible.length===1?"":"s"}</span></div>{loading&&status.connected&&mobileWeek&&previewWeek&&<span role="status">Atualizando agenda…</span>}{loading&&status.connected&&!fixed.length&&!(mobileWeek&&previewWeek)?<div className="calendar-empty">Carregando agenda...</div>:mobileWeek?<MobileWeek days={seven} events={visible} today={localDay()} pick={d=>{onAnchor(d);onRange("day");}}
      connected={status.connected&&!loading} fit={date=>setSlot({date,start:480})}
      open={openEvent} dayOf={calendarEventDate} timeOf={formatCalendarTime}
      info={event=>{const ball=kidsCalendarRequest(event)?.category,own=fixedById.has(event.id);return {ball,fixed:own,people:ball||own?[]:getCalendarEventStudents(event,students),absent:s=>agendaStudentAbsent(s,event)}}}/>:<AgendaRangeContent range={range} anchor={anchor} events={visible} fixed={fixed} students={students} onOpenEvent={openEvent} onOpenStudent={onOpenStudent} onStartStudent={onStartStudent} onOpenKids={onOpenKids} onAddStudent={setAddingEvent} onRemoveEvent={removeEvent} onSelectDate={date=>{onAnchor(date);onRange("day");}} onSelectMonth={date=>{onAnchor(date);onRange("month");}}/>}</section>:null}
    {fixedState.error?<p role="alert" className="muted">Compromissos fixos: {fixedState.error} <button type="button" onClick={()=>void fixedState.refresh()}>Tentar novamente</button></p>:null}
    {!desktop&&<details className="panel agenda-connect agenda-connect-bottom m53-google" open={!status.connected}><summary>Google Calendar · {status.connected?"Conectado":"Ver conexão"}</summary><div className="agenda-icon">📅</div><div className="agenda-connect-main"><h2>Google Calendar</h2><p>O Google continua sendo a agenda oficial. O DMP mantém os nomes e horários como estão na sua agenda e abre os treinos dos alunos daquele horário.</p><div className="agenda-roadmap"><span>✓ Atualiza ao abrir/voltar ao DMP</span><span>✓ Revisa o dia a cada 5 min em uso</span><span>✓ Domingo: pré-carrega 7 dias</span><span>✓ Vários alunos no mesmo horário</span><span>✓ Criar/excluir compromisso pelo DMP</span></div>{status.connected?<div className="agenda-sync-summary"><strong>Sincronização automática ativa</strong><span>Hoje{sync.dailyAt?` atualizado às ${formatSyncTime(sync.dailyAt)}`:" aguardando primeira atualização"}.</span><span>{sync.weeklyAt?`Última revisão semanal: ${formatSyncDateTime(sync.weeklyAt)} · ${sync.weeklyCount} compromissos.`:"A revisão dos próximos 7 dias acontece automaticamente no primeiro uso de domingo."}</span></div>:null}</div><div className="agenda-actions">{!status.configured?<span className="status-chip">Configuração pendente</span>:status.connected?<><span className="status-chip ok">Conectado</span><button className="primary" onClick={onNewEvent}>+ Compromisso</button><button className="secondary" onClick={onRefresh}>Atualizar</button><button className="secondary" onClick={disconnect}>Desconectar</button></>:<a className="primary button-link" href="/api/google/auth">Conectar Google</a>}</div></details>}
    {mobileWeek&&slot?<GoogleEventForm slot={slot} students={students}
      dayFit={{events:visible,edit:event=>{setSlot(null);openEvent(event)}}}
      onClose={()=>setSlot(null)} onSaved={()=>{setSlot(null);onRefresh()}}/>:null}
    {desktop&&slot?<GoogleEventForm slot={slot} students={students} onClose={()=>setSlot(null)} onSaved={()=>{setSlot(null);onRefresh();}}/>:null}
    {widgetEditingEvent?<WidgetEventEditor event={widgetEditingEvent} students={getCalendarEventStudents(widgetEditingEvent,students)} onClose={()=>setWidgetEditingEvent(null)} onSaved={()=>{setWidgetEditingEvent(null);onRefresh();}} onStudents={()=>{setAddingEvent(widgetEditingEvent);setWidgetEditingEvent(null);}} onStudent={id=>{setWidgetEditingEvent(null);onOpenStudent(id);}} onPresence={id=>{setWidgetEditingEvent(null);onStartStudent(id,"attendance");}} onAbsence={student=>onWidgetAbsence?onWidgetAbsence(student,widgetEditingEvent):Promise.resolve()}/>:null}
    {showMobileEncaixe?<GoogleEventForm students={students} onClose={()=>setShowMobileEncaixe(false)} onSaved={()=>{setShowMobileEncaixe(false);onRefresh();}}/>:null}
    {timeEvent?<CalendarTimeEditor event={timeEvent} onClose={()=>setTimeEvent(null)} onSaved={()=>{setTimeEvent(null);setAddingEvent(null);onRefresh();}}/>:null}
    {appointmentEvent?<CalendarAppointmentDetails event={appointmentEvent} onClose={()=>setAppointmentEvent(null)} onSaved={onRefresh}/>:null}
    {addingEvent&&!timeEvent?<AddStudentsToCalendarEventModal event={addingEvent} students={students} onClose={closeRoster} onSaved={()=>{closeRoster();onRefresh();}} onRosterConfirmed={widgetRoster.current===addingEvent?confirmedWidgetRoster:undefined} onChangeTime={!addingEvent.allDay&&!kidsCalendarRequest(addingEvent)?()=>{widgetRoster.current=null;setTimeEvent(addingEvent);}:undefined} onDetails={widgetOccurrence&&addingEvent.id===widgetOccurrence.id&&!addingEvent.allDay?()=>{setWidgetEditingEvent(addingEvent);closeRoster();}:undefined}/>:null}
  </>;
}

function AddStudentsToCalendarEventModal(props:{event:CalendarEvent;students:Student[];onClose:()=>void;onSaved:()=>void;onRosterConfirmed?:()=>void;onChangeTime?:()=>void;onDetails?:()=>void}){const wide=useWideWorkspace();return <CalendarRosterEditor wide={wide} {...props}/>;}

function AgendaRangeContent({range,anchor,events,fixed=[],students,onOpenEvent,onOpenStudent,onStartStudent,onOpenKids,onAddStudent,onRemoveEvent,onSelectDate,onSelectMonth}:{range:AgendaRange;anchor:string;events:CalendarEvent[];fixed?:FixedOccurrence[];students:Student[];onOpenEvent:(event:CalendarEvent)=>void;onOpenStudent:(id:string)=>void;onStartStudent:(id:string,mode:"session"|"free"|"attendance")=>void;onOpenKids:(event:CalendarEvent)=>void;onAddStudent:(event:CalendarEvent)=>void;onRemoveEvent:(id:string)=>void;onSelectDate:(date:string)=>void;onSelectMonth:(date:string)=>void}){
  const fixedById=new Map(fixed.map(o=>[o.id,o]));
  if(range==="week")return <AgendaWeekView anchor={anchor} events={events} fixed={fixed} students={students} onOpenEvent={onOpenEvent} onOpenStudent={onOpenStudent}/>;
  if(range==="month")return <AgendaMonthView anchor={anchor} events={events} onOpenEvent={onOpenEvent} onSelectDate={onSelectDate}/>;
  if(range==="year")return <AgendaYearView anchor={anchor} events={events} onSelectMonth={onSelectMonth}/>;
  return events.length?<div className="agenda-event-list">{events.map(event=>{const own=fixedById.get(event.id);if(own)return <AgendaAppointmentCard key={own.id} event={event} fixed time={own.start.slice(11,16)} endTime={own.end.slice(11,16)} dateLabel={range==="list"?own.date.split("-").reverse().join("/"):undefined} coincides={overlapsFixed(own,events.filter(e=>e.id!==own.id))} onOpen={()=>onOpenEvent(event)}/>;return <AgendaEventDetails key={event.id} event={event} students={students} compact={range==="list"} onOpenEvent={onOpenEvent} onOpenStudent={onOpenStudent} onStartStudent={onStartStudent} onOpenKids={onOpenKids} onAddStudent={onAddStudent} onRemoveEvent={onRemoveEvent}/>;})}</div>:<div className="calendar-empty">Nenhum compromisso encontrado neste período.</div>;
}

function agendaStudentAbsent(student:Student,event:CalendarEvent){return student.sessions.some(session=>session.source==="ABSENCE"&&operationalSession(session)&&session.calendarEvent?.id===event.id&&session.date===calendarEventDate(event));}

function AgendaEventDetails({event,students,compact,onOpenEvent,onOpenStudent,onStartStudent,onOpenKids,onAddStudent,onRemoveEvent}:{event:CalendarEvent;students:Student[];compact:boolean;onOpenEvent:(event:CalendarEvent)=>void;onOpenStudent:(id:string)=>void;onStartStudent:(id:string,mode:"session"|"free"|"attendance")=>void;onOpenKids:(event:CalendarEvent)=>void;onAddStudent:(event:CalendarEvent)=>void;onRemoveEvent:(id:string)=>void}){
  const matchedStudents=getCalendarEventStudents(event,students);const kids=kidsCalendarRequest(event);
  if(!kids&&!matchedStudents.length)return <AgendaAppointmentCard event={event} time={formatCalendarTime(event)} endTime={formatCalendarTime({...event,start:event.end})} dateLabel={compact?formatRailDate(event):undefined} onOpen={()=>onOpenEvent(event)}/>;
  return <article className={`agenda-event-row agenda-event-row-multi ${compact?"agenda-list-row":""}`}><div className="agenda-event-time">{compact?<><small>{formatRailDate(event)}</small><strong>{formatCalendarTime(event)}</strong></>:formatCalendarTime(event)}</div><div className="agenda-event-body"><button className="agenda-event-title-button" onClick={()=>onOpenEvent(event)}>{event.summary}</button>{event.location?<small>📍 {event.location}</small>:null}{event.description?<small>{event.description}</small>:null}{kids?<button className="primary compact-action" onClick={()=>onOpenKids(event)}>🎾 Abrir turma e chamada</button>:matchedStudents.length?<div className="slot-workouts"><div className="slot-workouts-head"><span>🏋️ Treinos do horário</span><small>{matchedStudents.length} aluno{matchedStudents.length===1?"":"s"}</small></div>{matchedStudents.map(student=>{const absent=agendaStudentAbsent(student,event);const latestAssessment=student.assessments.slice().sort((a,b)=>b.date.localeCompare(a.date))[0];const assessmentAgeDays=latestAssessment?Math.floor((Date.now()-new Date(latestAssessment.date+"T12:00:00").getTime())/86400000):null;const assessmentExpired=assessmentAgeDays!==null&&assessmentAgeDays>60;return <div className="slot-workout-student" key={student.id}><button className="calendar-student-link" onClick={()=>onAddStudent(event)}>👤 {student.name}</button><span className={latestAssessment?(assessmentExpired?"home-assessment-badge expired":"home-assessment-badge ok"):"home-assessment-badge none"}>{latestAssessment?`📏 ${formatDate(latestAssessment.date)}`:"📏 Sem avaliação"}</span>{absent?<span className="status-chip absent">Ausente</span>:<><span className="slot-ficha-label">{getStudentWorkoutEntries(student).length>0?"Treino montado":"Sem treino"}</span>{getStudentWorkoutEntries(student).length>0?<button className="primary compact-action" onClick={()=>onStartStudent(student.id,"session")}>▶ Iniciar</button>:null}<button className={getStudentWorkoutEntries(student).length>0?"secondary compact-action":"primary compact-action"} onClick={()=>onStartStudent(student.id,"free")}>✍ Registrar</button><button className="secondary compact-action" onClick={()=>onStartStudent(student.id,"attendance")}>✓ Presença</button></>}</div>})}</div>:event.allDay?<small className="muted">Evento de dia inteiro.</small>:<small className="muted">Compromisso · {formatCalendarTime(event)}–{formatCalendarTime({...event,start:event.end})}</small>}</div><div className="agenda-event-actions">{matchedStudents.length||kids?<button className="secondary compact-action" onClick={()=>onAddStudent(event)}>✎ Editar alunos</button>:null}{event.htmlLink?<a className="secondary button-link compact-action" href={event.htmlLink} target="_blank" rel="noreferrer">Google</a>:null}{matchedStudents.length||kids?<button className="danger-link" onClick={()=>onRemoveEvent(event.id)}>Excluir</button>:null}</div></article>;
}

function AgendaWeekView({anchor,events,fixed=[],students,onOpenEvent,onOpenStudent}:{anchor:string;events:CalendarEvent[];fixed?:FixedOccurrence[];students:Student[];onOpenEvent:(event:CalendarEvent)=>void;onOpenStudent:(id:string)=>void}){
  const fixedById=new Map(fixed.map(o=>[o.id,o]));
  const days=agendaWeekDays(anchor);
  return <div className="agenda-week-grid">{days.map(date=>{const dayEvents=events.filter(event=>calendarEventDate(event)===date);return <section key={date} className="agenda-week-day"><header><strong>{new Date(`${date}T12:00:00`).toLocaleDateString("pt-BR",{weekday:"short"})}</strong><span>{new Date(`${date}T12:00:00`).toLocaleDateString("pt-BR",{day:"2-digit",month:"2-digit"})}</span></header>{dayEvents.length?dayEvents.map(event=>{const own=fixedById.get(event.id);if(own)return <AgendaAppointmentCard key={own.id} event={event} fixed week time={own.start.slice(11,16)} endTime={own.end.slice(11,16)} coincides={overlapsFixed(own,events.filter(e=>e.id!==own.id))} onOpen={()=>onOpenEvent(event)}/>;const people=getCalendarEventStudents(event,students);const kids=kidsCalendarRequest(event);if(!kids&&!people.length)return <AgendaAppointmentCard key={event.id} event={event} week time={formatCalendarTime(event)} endTime={formatCalendarTime({...event,start:event.end})} onOpen={()=>onOpenEvent(event)}/>;return <article key={event.id} className={kids?"kids":""}><button onClick={()=>onOpenEvent(event)}><small>{formatCalendarTime(event)}</small>{kids||!people.length?<strong>{event.summary}</strong>:null}{!kids&&!people.length?<small>{event.allDay?"Compromisso · Dia inteiro":`Compromisso · ${formatCalendarTime(event)}–${formatCalendarTime({...event,start:event.end})}`}</small>:null}</button>{people.map(student=><button className="agenda-week-student" key={student.id} onClick={()=>onOpenEvent(event)}>{student.name}{agendaStudentAbsent(student,event)?<span className="status-chip absent">Ausente</span>:null}</button>)}</article>}):<p>Sem aulas</p>}</section>})}</div>;
}

function AgendaMonthView({anchor,events,onOpenEvent,onSelectDate}:{anchor:string;events:CalendarEvent[];onOpenEvent:(event:CalendarEvent)=>void;onSelectDate:(date:string)=>void}){
  const base=new Date(`${anchor.slice(0,7)}-01T12:00:00`);const year=base.getFullYear();const month=base.getMonth();const first=base.getDay();const days=new Date(year,month+1,0).getDate();
  return <div className="agenda-month"><div className="agenda-month-week"><b>Dom</b><b>Seg</b><b>Ter</b><b>Qua</b><b>Qui</b><b>Sex</b><b>Sáb</b></div><div className="agenda-month-days">{Array.from({length:first},(_,index)=><i key={`empty-${index}`}/>)}{Array.from({length:days},(_,index)=>{const day=index+1;const date=`${year}-${String(month+1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;const dayEvents=events.filter(event=>calendarEventDate(event)===date);return <section key={date} className={date===today()?"today":""}><button className="agenda-month-number" onClick={()=>onSelectDate(date)}>{day}</button>{dayEvents.slice(0,3).map(event=><button key={event.id} className={kidsCalendarRequest(event)?"kids":""} onClick={()=>onOpenEvent(event)}><small>{formatCalendarTime(event)}</small>{event.summary}</button>)}{dayEvents.length>3?<button className="agenda-month-more" onClick={()=>onSelectDate(date)}>+{dayEvents.length-3} compromissos</button>:null}</section>})}</div></div>;
}

function AgendaYearView({anchor,events,onSelectMonth}:{anchor:string;events:CalendarEvent[];onSelectMonth:(date:string)=>void}){
  const year=Number(anchor.slice(0,4));
  return <div className="agenda-year-grid">{Array.from({length:12},(_,month)=>{const monthKey=`${year}-${String(month+1).padStart(2,"0")}`;const count=events.filter(event=>calendarEventDate(event).startsWith(monthKey)).length;return <button key={month} onClick={()=>onSelectMonth(`${monthKey}-01`)}><span>{new Date(year,month,1).toLocaleDateString("pt-BR",{month:"long"})}</span><strong>{count}</strong><small>compromisso{count===1?"":"s"}</small></button>})}</div>;
}

function GoogleEventForm({slot,dayFit,students,onClose,onSaved}:{dayFit?:{events:CalendarEvent[];edit:(event:CalendarEvent)=>void};slot?:Slot;students:Student[];onClose:()=>void;onSaved:()=>void}) {
  const [studentIds,setStudentIds]=useState<string[]>([]);
  const [summary,setSummary]=useState("");
  const [description,setDescription]=useState("");
  const [location,setLocation]=useState("");
  const [date,setDate]=useState(slot?.date||today());
  const [lookup,setLookup]=useState("");
  const [startTime,setStartTime]=useState(slot?hhmm(slot.start):"08:00");
  const [endTime,setEndTime]=useState(slot?hhmm(Math.min(1439,slot.start+60)):"09:00");
  const lock=useRef(false);
  const [warning,setWarning]=useState("");
  const [uncertain,setUncertain]=useState(false);
  const [saving,setSaving]=useState(false);
  const [repeatWeekly,setRepeatWeekly]=useState(false);const [repeatUntil,setRepeatUntil]=useState("");
  const atTime=dayFit?.events.filter(e=>!e.allDay&&!e.cancelled&&calendarEventDate(e)===date&&formatCalendarTime(e)===startTime)??[];
  const existing=atTime.length===1&&getCalendarEventStudents(atTime[0],students).length&&!kidsCalendarRequest(atTime[0])?atTime[0]:null;
  function chooseStudent(id:string){if(!id)return;setLookup("");setStudentIds(current=>current.includes(id)?current.filter(value=>value!==id):[...current,id]);const next=studentIds.includes(id)?studentIds.filter(v=>v!==id):[...studentIds,id];const names=students.filter(item=>(slot?next:[...studentIds,id]).includes(item.id)).map(item=>calendarStudentDisplayName(item));if(slot&&!names.length)setSummary("");else if(names.length)setSummary("Aula · "+names.join(" · "));}
  async function save(event:FormEvent){
    event.preventDefault();

    if(!summary.trim()||lock.current||uncertain||(dayFit&&atTime.length))return;
    lock.current=true;
    setSaving(true);
    if(slot){
      setWarning("");
      try{await checkSlot(date,startTime,endTime,repeatUntil,repeatWeekly);}
      catch(e){setWarning(e instanceof Error?e.message:"Não foi possível conferir a agenda.");lock.current=false;setSaving(false);return;}
    }

    try{
      const start=
        `${date}T${startTime}:00-03:00`;

      const end=
        `${date}T${endTime}:00-03:00`;

      const recurrence=
        repeatWeekly
          ?[
              `RRULE:FREQ=WEEKLY${
                repeatUntil
                  ?`;UNTIL=${repeatUntil.replaceAll("-","")}T235959Z`
                  :""
              }`
            ]
          :[];

      const response=await fetch(
        "/api/google/events",
        {
          method:"POST",
          headers:{
            "content-type":"application/json"
          },
          body:JSON.stringify({
            summary,
            description,
            location,
            start,
            end,
            recurrence
          })
        }
      );

      if(!response.ok){
        throw new Error(
          "google_event_create_failed"
        );
      }

      if(slot&&!(await response.json())?.event?.id)throw Error("confirmação ausente");
      onSaved();
    }catch(error){
      if(slot){setUncertain(true);setWarning("Não foi possível confirmar a gravação. Feche e atualize a agenda antes de tentar de novo.");return;}
      console.error(
        "Agenda: falha ao criar compromisso no Google.",
        error
      );

      alert(
        "Não foi possível criar o compromisso. Confira a conexão com o Google e tente novamente."
      );
    }finally{
      lock.current=false;setSaving(false);
    }
  }
  return <div className="modal-backdrop"><section className="modal"><div className="modal-head"><div><h2>{slot?"Encaixe":"Novo compromisso"}</h2><p className="muted">Cria diretamente no Google Calendar.</p></div><button className="text-button" disabled={!!slot&&saving} onClick={onClose}>Fechar</button></div>{warning&&<p role="alert">{warning}</p>}<form className="form-grid" onSubmit={save} inert={!!slot&&(saving||uncertain)}>
    {dayFit&&<>
      <label className="full">Data<input type="text" readOnly value={date.split("-").reverse().join("/")}/></label>
      <label>Início<input type="time" required value={startTime} onChange={e=>{
        const t=e.target.value;setStartTime(t);
        if(t)setEndTime(hhmm(Math.min(1439,Number(t.slice(0,2))*60+Number(t.slice(3))+60)));
      }}/></label>
      <label>Fim<input type="time" required value={endTime} onChange={e=>setEndTime(e.target.value)}/></label>
      {atTime.length?<div role="status" className="full">Horário ocupado. {existing?<button type="button" className="secondary" onClick={()=>dayFit.edit(existing)}>Editar alunos da aula das {startTime}</button>:"Confira a agenda ou escolha outro horário."}</div>:
        <label className="full">Buscar aluno<input type="search" value={lookup} onChange={e=>setLookup(e.target.value)} placeholder="Nome do aluno"/></label>}
    </>}
    <label className="full">Adicionar alunos<select disabled={!!dayFit&&!!atTime.length} value="" onChange={e=>chooseStudent(e.target.value)}><option value="">Selecione um ou mais alunos</option>{students.filter(s=>s.status==="ACTIVE"&&!studentIds.includes(s.id)&&(!dayFit||!lookup.trim()||normalizeName(s.name).includes(normalizeName(lookup)))).sort((a,b)=>a.name.localeCompare(b.name,"pt-BR")).map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>{studentIds.length?<div className="full selected-students">{studentIds.map(id=>{const student=students.find(item=>item.id===id);return student?<button type="button" key={id} onClick={()=>chooseStudent(id)}>{student.name} ×</button>:null;})}</div>:null}<label className="full">Título<input value={summary} onChange={e=>setSummary(e.target.value)} required/></label>{!dayFit&&<><label>Data<input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label></>}<label>Local<input value={location} onChange={e=>setLocation(e.target.value)} placeholder="Academia, DS Tennis..."/></label>{!dayFit&&<><label>Início<input type="time" value={startTime} onChange={e=>setStartTime(e.target.value)}/></label><label>Fim<input type="time" value={endTime} onChange={e=>setEndTime(e.target.value)}/></label></>}<label className="full repeat-option"><input type="checkbox" checked={repeatWeekly} onChange={e=>setRepeatWeekly(e.target.checked)}/> Repetir semanalmente</label>{repeatWeekly?<label className="full">Repetir até<input type="date" value={repeatUntil} min={date} onChange={e=>setRepeatUntil(e.target.value)}/></label>:null}<label className="full">Observação<textarea rows={3} value={description} onChange={e=>setDescription(e.target.value)}/></label><button className="primary full" disabled={saving||uncertain||!!dayFit&&!!atTime.length}>{saving?"Salvando...":"Salvar no Google Calendar"}</button></form></section></div>;
}

function DataCenter({students,onReplace}:{students:Student[];onReplace:(students:Student[])=>void}) {
  const sessions=students.reduce((sum,s)=>sum+s.sessions.length,0);
  const assessments=students.reduce((sum,s)=>sum+s.assessments.length,0);
  function exportBackup(){const payload={version:1,exportedAt:new Date().toISOString(),students};downloadText(`DMP_backup_${today()}.json`,JSON.stringify(payload,null,2),"application/json");}
  async function importBackup(files:FileList|null){const file=files?.[0];if(!file)return;try{const parsed=JSON.parse(await file.text());const incoming=Array.isArray(parsed)?parsed:parsed.students;if(!Array.isArray(incoming))throw new Error();if(!confirm(`Restaurar ${incoming.length} alunos deste backup? Os dados atuais serão substituídos.`))return;onReplace(incoming);}catch{alert("Arquivo de backup inválido.");}}
  function exportAllCsv(){const header=["Aluno","Data","Tipo","Treino","Exercício","Séries","Repetições","Carga","Observações"];const rows=students.flatMap(student=>student.sessions.flatMap(session=>session.completedExercises.length?session.completedExercises.map(ex=>[student.name,session.date,sessionSourceLabel(session),session.workoutName,ex.name,ex.sets,ex.reps,ex.load,session.notes]):[[student.name,session.date,sessionSourceLabel(session),session.workoutName,"","","","",session.notes]]));const csv=[header,...rows].map(row=>row.map(v=>`"${String(v??"").replaceAll('"','""')}"`).join(";")).join("\n");downloadText(`DMP_historico_${today()}.csv`,"\ufeff"+csv,"text/csv;charset=utf-8");}
  return <><header className="dashboard-topbar"><div><p className="dashboard-eyebrow">Segurança e portabilidade</p><h1>Dados</h1><p>Backup, restauração e exportação do seu histórico.</p></div></header><section className="dashboard-content"><div className="dashboard-stats"><Stat icon="👥" label="Alunos" value={students.length}/><Stat icon="✅" label="Sessões" value={sessions}/><Stat icon="📏" label="Avaliações" value={assessments}/></div><div className="data-grid"><article className="panel"><h2>Backup completo</h2><p>Salva alunos, fichas, sessões, avaliações, observações e restrições em um arquivo JSON.</p><button className="primary" onClick={exportBackup}>⬇ Baixar backup</button></article><article className="panel"><h2>Restaurar backup</h2><p>Use um arquivo gerado pelo próprio DMP. A restauração substitui os dados locais atuais.</p><label className="secondary button-link file-button">Selecionar backup<input type="file" accept="application/json,.json" onChange={e=>importBackup(e.target.files)}/></label></article><article className="panel"><h2>Exportar histórico</h2><p>Gera um CSV único com todas as sessões de todos os alunos.</p><button className="secondary" onClick={exportAllCsv}>Exportar CSV geral</button></article><article className="panel"><h2>Importação de planilhas</h2><p>Estrutura reservada para a migração das planilhas históricas. Não altera os dados atuais até você confirmar a importação.</p><span className="status-chip">Próxima etapa</span></article></div></section></>;
}


type DmpProfileSettings={birthdayImage?:string;birthdayMessage?:string;studentSummaryMessage?:string};
const DEFAULT_STUDENT_SUMMARY_MESSAGE="Olá, {nome}! Segue um resumo do seu acompanhamento comigo:\n\n• Treinos realizados em {mes}: {treinos_mes}\n• Último treino: {ultimo_treino}\n{avaliacao}\n\nSeguimos acompanhando sua evolução! 💪";
function SettingsCenter({logout,onTrustRevoked}:{logout:()=>void;onTrustRevoked:()=>void}){
  const [trustRevoked,setTrustRevoked]=useState(false);
  const [profile,setProfile]=useState<DmpProfileSettings>({birthdayMessage:"Parabéns pelo seu dia! 🎉 Desejo muita saúde, felicidade e um excelente novo ciclo. Abraço!",studentSummaryMessage:DEFAULT_STUDENT_SUMMARY_MESSAGE});
  const [health,setHealth]=useState<{database?:string;backup?:string;google?:string;strava?:string;spotify?:string;updatedAt?:string}>({});
  const [savingProfile,setSavingProfile]=useState(false);
  useEffect(()=>{
    fetch("/api/settings/profile",{cache:"no-store"}).then(r=>r.json()).then(d=>{if(d?.data){const saved=String(d.data.studentSummaryMessage||"");const legacy=/\{frequencia\}|\{evolucao\}/.test(saved);setProfile(current=>({...current,...d.data,studentSummaryMessage:legacy?DEFAULT_STUDENT_SUMMARY_MESSAGE:(saved||current.studentSummaryMessage)}));}}).catch(()=>{});
    let active=true;
    const controller=new AbortController();
    const timeout=window.setTimeout(()=>controller.abort(),16000);
    const read=async(path:string)=>{
      try{
        const res=await fetch(path,{cache:"no-store",signal:controller.signal});
        if(!res.ok)return null;
        return await res.json();
      }catch{return null;}
    };
    const status=(v:{connected?:boolean;configured?:boolean;ok?:boolean}|null)=>
      !v||v.ok===false||typeof v.connected!=="boolean"?"Indisponível":v.connected?"Conectado":v.configured===false?"Não configurado":"Desconectado";
    void Promise.all(["/api/settings/health","/api/google/status","/api/strava/status","/api/spotify/player"].map(read)).then(([info,google,strava,spotify])=>{
      window.clearTimeout(timeout);
      if(!active)return;
      setHealth({database:info?.database?"Online":"Indisponível",updatedAt:info?.updatedAt||"",
        backup:info?.backup?(info.latestBackup?"Último: "+new Date(info.latestBackup).toLocaleString("pt-BR"):"Sem registro"):"Indisponível",
        google:status(google),strava:status(strava),spotify:status(spotify)});
    });
    return()=>{active=false;window.clearTimeout(timeout);controller.abort();};
  },[]);
  async function saveProfile(next=profile){setSavingProfile(true);try{const r=await fetch("/api/settings/profile",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(next)});if(!r.ok)throw new Error();setProfile(next);alert("Configuração de comunicação salva.");}catch{alert("Não foi possível salvar a configuração.");}finally{setSavingProfile(false);}}
  function chooseImage(files:FileList|null){const file=files?.[0];if(!file)return;if(file.size>2_000_000){alert("Use uma imagem de até 2 MB.");return;}const reader=new FileReader();reader.onload=()=>setProfile(current=>({...current,birthdayImage:String(reader.result||"")}));reader.readAsDataURL(file);}
  const healthItems=[['Banco de dados',health.database,health.updatedAt?`Dados: ${new Date(health.updatedAt).toLocaleString("pt-BR")}`:null],['Backup',health.backup,null],['Google Agenda',health.google,null],['Strava',health.strava,null],['Spotify',health.spotify,null]];
  return <><header className="dashboard-topbar"><div><p className="dashboard-eyebrow">Preferências e segurança</p><h1>Configurações</h1><p>Acesso, comunicação e saúde das integrações do DMP.</p></div></header><section className={"dashboard-content "+settingsSections.groups}>
    <details className={settingsSections.group} open><summary>Segurança e dispositivos</summary><div className={settingsSections.body+" "+settingsSections.security}><div className={settingsSections.access}><AccessSettings compact/></div><article className="panel"><h2>Confiança deste dispositivo</h2><p className="muted">Gerencie o acesso ao Financeiro neste aparelho. A revogação só ocorre quando você escolher a opção e confirmar.</p><FinanceDeviceTrust onRevoked={()=>{onTrustRevoked();setTrustRevoked(true);}}/>{trustRevoked?<p className={settingsSections.status} role="status">Confiança revogada. O próximo acesso ao Financeiro exigirá o PIN.</p>:<p className="muted">O botão aparece quando há confiança ativa neste dispositivo.</p>}</article><article className="panel settings-session-panel"><div className="panel-head"><div><h2>Sessão</h2><p className="muted">Use esta opção somente quando quiser encerrar seu acesso ao DMP neste aparelho.</p></div></div><button className="secondary settings-logout-button" onClick={logout}>Sair do DMP</button></article></div></details>
    <details className={settingsSections.group}><summary>Comunicação e preferências</summary><div className={settingsSections.body+" settings-center-grid"}><article className="panel"><div className="panel-head"><div><h2>Comunicação de aniversário</h2><p className="muted">Imagem e mensagem usadas pelo aviso da Home.</p></div></div><label className="settings-image-upload">Imagem padrão<input type="file" accept="image/*" onChange={e=>chooseImage(e.target.files)}/></label>{profile.birthdayImage?<div className="settings-birthday-preview"><img src={profile.birthdayImage} alt="Imagem padrão de aniversário"/><button className="danger-link" onClick={()=>setProfile(current=>({...current,birthdayImage:""}))}>Remover imagem</button></div>:<p className="muted">Nenhuma imagem carregada.</p>}<label className="settings-message-label">Mensagem padrão<textarea rows={4} value={profile.birthdayMessage||""} onChange={e=>setProfile(current=>({...current,birthdayMessage:e.target.value}))}/></label><button className="primary" disabled={savingProfile} onClick={()=>void saveProfile()}>{savingProfile?"Salvando...":"Salvar comunicação"}</button></article><article className="panel"><div className="panel-head"><div><h2>Resumo do aluno para WhatsApp</h2><p className="muted">Edite o texto usado no botão WhatsApp resumo. Campos automáticos: {"{nome}"}, {"{mes}"}, {"{treinos_mes}"}, {"{ultimo_treino}"} e {"{avaliacao}"}.</p></div></div><label className="settings-message-label">Mensagem padrão<textarea rows={8} value={profile.studentSummaryMessage||""} onChange={e=>setProfile(current=>({...current,studentSummaryMessage:e.target.value}))}/></label><button className="primary" disabled={savingProfile} onClick={()=>void saveProfile()}>{savingProfile?"Salvando...":"Salvar mensagem do resumo"}</button></article></div></details>
    <details className={settingsSections.group}><summary>Integrações e dados</summary><div className={settingsSections.body}><article className="panel settings-health-panel"><div className="panel-head"><div><h2>Central de saúde do DMP</h2><p className="muted">Visão rápida dos serviços essenciais.</p></div></div><div className="settings-health-list">{healthItems.map(([label,status,detail])=><div key={String(label)}><span className={`health-dot ${String(status||"").includes("Conectado")||String(status)==="Online"||String(status).startsWith("Último")||String(status)==="Pronto"?"ok":"warn"}`}/><div><strong>{label}</strong><small>{status||"Verificando..."}{detail?` · ${detail}`:""}</small></div></div>)}</div></article></div></details>
  </section></>;
}
function AccessSettings({compact=false}:{compact?:boolean}){
  const [email,setEmail]=useState("");const [currentPassword,setCurrentPassword]=useState("");const [newPassword,setNewPassword]=useState("");const [confirmPassword,setConfirmPassword]=useState("");const [message,setMessage]=useState("");const [saving,setSaving]=useState(false);
  useEffect(()=>{fetch("/api/settings/access",{cache:"no-store"}).then(r=>r.json()).then(data=>{if(data?.email)setEmail(data.email);}).catch(()=>{});},[]);
  async function save(event:FormEvent){event.preventDefault();setMessage("");if(!email.trim()){setMessage("Informe o login / e-mail.");return;}if(!currentPassword){setMessage("Informe sua senha atual.");return;}if(!newPassword){setMessage("Defina uma nova senha para concluir a configuração do acesso.");return;}if(newPassword!==confirmPassword){setMessage("A confirmação da nova senha não confere.");return;}if(newPassword.length<12){setMessage("A nova senha deve ter pelo menos 12 caracteres.");return;}setSaving(true);try{const response=await fetch("/api/settings/access",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({email:email.trim(),currentPassword,newPassword})});const data=await response.json();setMessage(response.ok?"Acesso atualizado. As outras sessões do site foram encerradas; esta sessão foi renovada.":data?.message||"Não foi possível atualizar o acesso.");if(response.ok){setCurrentPassword("");setNewPassword("");setConfirmPassword("");}}catch{setMessage("Não foi possível atualizar o acesso.");}finally{setSaving(false);}}
  return <>{!compact?<header className="dashboard-topbar"><div><p className="dashboard-eyebrow">Segurança da conta</p><h1>Configurações</h1><p>Defina seu e-mail e sua senha definitiva de acesso ao DMP.</p></div></header>:null}<section className={compact?"":"dashboard-content"}><article className="panel access-settings-panel"><div className="panel-head"><div><h2>Acesso ao DMP</h2><p className="muted">Para alterar o acesso, confirme sua senha atual e defina a nova senha.</p></div><span className="status-chip ok">Sessão protegida</span></div><form className="form-grid" onSubmit={save} autoComplete="off"><label className="full">Login / e-mail<input type="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="username" required/></label><label className="full">Senha atual<input type="password" value={currentPassword} onChange={e=>setCurrentPassword(e.target.value)} autoComplete="current-password" placeholder="Digite sua senha atual"/></label><label>Nova senha<input type="password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} autoComplete="new-password" placeholder="Mínimo 12 caracteres" required/></label><label>Confirmar nova senha<input type="password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} autoComplete="new-password" required/></label>{message?<div className="full access-settings-message">{message}</div>:null}<button className="primary full" disabled={saving}>{saving?"Salvando...":"Cadastrar acesso definitivo"}</button></form></article></section></>;
}

function FinancePinModal({trust,onTrustChange,pin,error,busy,onChange,onClose,onSubmit}:{trust:boolean;onTrustChange:(value:boolean)=>void;pin:string;error:string;busy:boolean;onChange:(value:string)=>void;onClose:()=>void;onSubmit:(event:FormEvent)=>void}) {
  const [canTrust,setCanTrust]=useState(false);
  useEffect(()=>{setCanTrust(window.matchMedia("(pointer: coarse)").matches);},[]);
  return <div className="modal-backdrop"><section className="modal"><div className="modal-head"><div><h2>Financeiro protegido</h2><p className="muted">Digite seu PIN para acessar. O Financeiro ficará liberado por 10 minutos.</p></div><button className="text-button" onClick={onClose}>Fechar</button></div><form className="form-grid" autoComplete="off" onSubmit={onSubmit}><label className="full">PIN<input autoFocus className="finance-pin-input" type="text" name="dmp-finance-pin" inputMode="numeric" autoComplete="one-time-code" maxLength={4} disabled={busy} value={pin} onChange={event=>onChange(event.target.value)} placeholder="••••" /></label>{canTrust?<label className="full" style={{display:"flex",alignItems:"center",gap:10}}><input type="checkbox" style={{width:20,height:20}} checked={trust} disabled={busy} onChange={event=>onTrustChange(event.target.checked)} />Confiar neste dispositivo por 30 dias</label>:null}<p className="full muted">No celular pessoal, marque “Confiar neste dispositivo” antes de digitar o PIN para acessar diretamente nos próximos 30 dias. A confiança pode ser revogada em Configurações → Segurança.</p>{error?<div className="full restriction-mini">⚠ {error}</div>:null}<button className="primary full" disabled={busy||pin.length!==4}>{busy?"Validando...":"Entrar no Financeiro"}</button></form></section></div>;
}

function Sidebar({refined=false,modern=false,current,onNavigate,logout,students,onStudent,onKidsStudent,onMobileQuick,onMobileVoice}:{refined?:boolean;modern?:boolean;current:View;onNavigate:(view:View)=>void;logout:()=>void;students:Student[];onStudent:(id:string)=>void;onKidsStudent:(id:string)=>void;onMobileQuick:()=>void;onMobileVoice:()=>void}) {
  const [mobile, setMobile] = useState(false);
  const wideScreen=useWideWorkspace();
  const wideMenu=wideScreen;
  const compactNav=!wideScreen && !["data","settings","weather"].includes(current);

  const [studentSearch,setStudentSearch]=useState("");
  const [kidsSearchStudents,setKidsSearchStudents]=useState<KidsStudent[]>([]);
  useEffect(() => { setMobile(isPhoneDevice());for(const panel of ["sidebar","rail"]){const saved=localStorage.getItem(`dmp_${panel}_width`);if(saved)document.documentElement.style.setProperty(panel==="sidebar"?"--dmp-sidebar-width":"--dmp-agenda-rail-width",`${saved}px`);}}, []);
  useEffect(()=>{
    if(mobile){setKidsSearchStudents([]);return;}
    let cancelled=false;
    parallelRead("/api/kids")
      .then(response=>response.ok?response.json():null)
      .then(payload=>{
        if(cancelled)return;
        const raw=payload?.data as KidsData|null;
        if(!raw){setKidsSearchStudents([]);return;}
        const data=normalizeKidsData(raw);
        const unique=new Map<string,KidsStudent>();
        data.classes.flatMap(group=>group.students||[]).forEach(student=>{
          if(student?.id&&!unique.has(student.id))unique.set(student.id,student);
        });
        setKidsSearchStudents([...unique.values()]);
      })
      .catch(()=>{if(!cancelled)setKidsSearchStudents([]);});
    return()=>{cancelled=true;};
  },[mobile]);
  const items:{view:View;icon?:string;label:string}[]=[{view:"today",icon:"🏠",label:"Hoje"},{view:"finance",label:"Financeiro"},{view:"performance",icon:"\u{1F4C8}",label:"Performance"},{view:"kids",label:"Aulas Kids"},{view:"students",icon:"👥",label:"Alunos"},{view:"assessments-overview",label:"Avaliações"},{view:"workouts-overview",label:"Treinos"},{view:"agenda",icon:"📅",label:"Agenda"},{view:"reports",icon:"📊",label:"Relatórios"},{view:"data",icon:"💾",label:"Dados"},{view:"settings",icon:"⚙️",label:"Configurações"}];
  const menuIcon=(item:typeof items[number])=>{
    const {view}=item;
    if(view==="kids")return <img className="ds-menu63" src="/ds-menu63.svg" alt="" aria-hidden="true"/>;
    if(view==="today"||view==="finance"||view==="assessments-overview"||view==="workouts-overview")return <MenuIcon64 name={view}/>;
    if(view==="performance"||view==="students"||view==="agenda"||view==="reports"||view==="data"||view==="settings")return <MenuIcon65 name={view}/>;
    return compactNav||wideMenu||modern?<HomeIcon name={view}/>:item.icon;
  };
  const mobileOrder:View[]=["today","kids","finance","performance","agenda","reports","students","workouts-overview","assessments-overview","data","settings"];
  const priority:View[]=["today","finance","performance","agenda","kids","students","assessments-overview","workouts-overview","reports","data","settings"];
  const orderedItems = compactNav?priority.map(view=>items.find(item=>item.view===view)!):mobile && !wideMenu ? mobileOrder.map(view=>items.find(item=>item.view===view)!).filter(Boolean) : items;
  const normalizedSearch=normalizeName(studentSearch);
  const quickStudents=studentSearch.trim()?students.filter(student=>student.status==="ACTIVE"&&normalizeName(student.name).includes(normalizedSearch)).slice(0,6):[];
  const quickKids=studentSearch.trim()?kidsSearchStudents.filter(student=>normalizeName(`${student.name} ${student.fatherName||""} ${student.motherName||""} ${student.financialResponsible||""} ${student.notes||""}`).includes(normalizedSearch)).slice(0,6):[];
  return (
    <aside className="dashboard-sidebar">
      <div className={`dashboard-logo-card ${logoPresentation.sidebar}`} role="button" tabIndex={0} title="Voltar para Hoje" onClick={()=>onNavigate("today")} onKeyDown={event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();onNavigate("today");}}}>
        <a href="/app?home=1" aria-label="Ir para a Home do DMP" onClick={event=>{event.preventDefault();onNavigate("today");}}><img src={wideMenu?"/dmp-symbol.svg":"/logo-danilo.jpg"} alt="Danilo Modesto Personal Trainer" className="dashboard-sidebar-logo" /></a>
      </div>
      {(compactNav||mobile)&&current==="today"?<div className="sidebar-mobile-actions"><button className="mobile-quick-launch" onClick={onMobileQuick} aria-label="Abrir ações rápidas">＋</button><button className="mobile-voice-launch" onClick={onMobileVoice} aria-label="Falar lançamento financeiro">🎤</button></div>:null}
      <NavigationStrip enabled={refined||compactNav} current={current}>
        {orderedItems.map((item,i)=>
          <button type="button" key={item.view} aria-label={item.label}
            className={"dashboard-nav-item"+(current===item.view?" active":"")}
            aria-current={item.view===current?"page":undefined} onClick={()=>onNavigate(item.view)}>
            {menuIcon(item)}
            {wideMenu?<span>{item.label}</span>:
              item.view==="kids"||item.view==="assessments-overview"?null:
              compactNav?<span>{["Hoje","Finanças","Atividade","Agenda"][i]||item.label}</span>:item.label}
          </button>)}
      </NavigationStrip>
      {!compactNav&&!mobile?<div className="sidebar-student-search"><div className="sidebar-student-search-box"><span>⌕</span><input aria-label="Buscar aluno" id="sidebar-student-search" value={studentSearch} onChange={event=>setStudentSearch(event.target.value)} placeholder="Buscar aluno..." autoComplete="off"/></div>{quickStudents.length||quickKids.length?<div className="sidebar-student-search-results">{quickStudents.map(student=><button key={`personal-${student.id}`} onClick={()=>{setStudentSearch("");onStudent(student.id);}}><strong>{student.name}</strong><small>Personal · Abrir Dashboard</small></button>)}{quickKids.map(student=><button key={`kids-${student.id}`} onClick={()=>{setStudentSearch("");onKidsStudent(student.id);}}><strong>{student.name}</strong><small>Kids · Abrir ficha</small></button>)}</div>:studentSearch.trim()?<div className="sidebar-student-search-empty">Nenhum aluno encontrado.</div>:null}</div>:null}
      {!mobile?<span className="sidebar-resize-handle" onPointerDown={event=>beginPanelResize(event,"sidebar")}/>:null}
    </aside>
  );
}

type WeatherData={temperature:number;wind:number;rainChance:number;code:number;hours:{time:string;rain:number}[]};
// Segmentos a–f em sentido horário, a partir do topo. g é a barra central.
const clockDigits=["abcdef","bc","abdeg","abcdg","bcfg","acdfg","acdefg","abc","abcdefg","abcdfg"];
const clockSegments=[
  "M1.15 0H14.85L12 2.85H4Z",
  "M16 1L13.05 3.95V11.4L16 13.7Z",
  "M16 27L13.05 24.05V16.6L16 14.3Z",
  "M1.15 28H14.85L12 25.15H4Z",
  "M0 27L2.95 24.05V16.6L0 14.3Z",
  "M0 1L2.95 3.95V11.4L0 13.7Z",
  "M1 14L4 12.5H12L15 14L12 15.5H4Z"
];
function DigitalClock(){
  const [hours,setHours]=useState("--:--");
  useEffect(()=>{
    let timer:number;
    const refresh=()=>{
      window.clearTimeout(timer);
      if(document.hidden)return;
      const now=new Date();
      const two=(value:number)=>String(value).padStart(2,"0");
      setHours(two(now.getHours())+":"+two(now.getMinutes()));
      timer=window.setTimeout(refresh,60000-now.getTime()%60000);
    };
    refresh();
    document.addEventListener("visibilitychange",refresh);
    return()=>{window.clearTimeout(timer);document.removeEventListener("visibilitychange",refresh);};
  },[]);
  const digits=hours.replace(":","");
  return <div className="header-clock" aria-label={`Horário atual ${hours}`}>
    <time dateTime={hours==="--:--"?undefined:hours} aria-label={hours}>
      <svg className="clock64" viewBox="0 0 84 28" width="86" height="29" fill="#d4f577" aria-hidden="true">
        {[0,20,48,68].map((x,index)=>{
          const lit=clockDigits[Number(digits[index])]||"g";
          const path=clockSegments.filter((_,i)=>lit.includes("abcdefg"[i])).join("");
          return <path key={x} transform={`translate(${x} 0)`} d={path}/>;
        })}
        <circle cx="42" cy="9" r="1.95"/><circle cx="42" cy="19" r="1.95"/>
      </svg>
    </time>
  </div>;
}
function WeatherWidget({onOpen}:{onOpen:()=>void}){
  const [weather,setWeather]=useState<WeatherData|null>(null);
  const [status,setStatus]=useState<"loading"|"ready"|"denied"|"error">("loading");
  useEffect(()=>{
    let cancelled=false;
    const load=(latitude:number,longitude:number)=>{
      const url=`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code,wind_speed_10m&hourly=precipitation_probability&forecast_days=1&timezone=auto`;
      fetch(url).then(r=>{if(!r.ok)throw new Error("weather");return r.json();}).then(data=>{
        if(cancelled)return;
        const now=Date.now();
        const times:string[]=data.hourly?.time||[]; const rains:number[]=data.hourly?.precipitation_probability||[];
        const upcoming=times.map((time,i)=>({time,rain:Number(rains[i]||0)})).filter(item=>new Date(item.time).getTime()>=now-30*60*1000).slice(0,4);
        setWeather({temperature:Number(data.current?.temperature_2m||0),wind:Number(data.current?.wind_speed_10m||0),rainChance:upcoming.length?Math.max(...upcoming.map(i=>i.rain)):0,code:Number(data.current?.weather_code||0),hours:upcoming});setStatus("ready");
      }).catch(()=>{if(!cancelled)setStatus("error");});
    };
    if(!navigator.geolocation){setStatus("error");return;}
    navigator.geolocation.getCurrentPosition(pos=>load(pos.coords.latitude,pos.coords.longitude),()=>setStatus("denied"),{enableHighAccuracy:false,timeout:8000,maximumAge:30*60*1000});
    return()=>{cancelled=true;};
  },[]);
  const icon=weather?weatherIcon(weather.code):"🌦️";
  return <section className="header-weather" role="button" tabIndex={0} onClick={onOpen} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();onOpen();}}} title="Abrir previsão completa">
    <span className="header-weather-icon" aria-hidden="true">{icon}</span>
    <div>{status==="loading"?<small>Carregando clima...</small>:status==="denied"?<small>Permita a localização para ver o clima.</small>:status==="error"?<small>Previsão indisponível.</small>:weather?<><div className="header-weather-main"><b>{Math.round(weather.temperature)}°C</b><span>{weatherDescription(weather.code)}</span></div>
      <div className="header-weather-meta">
        <span>Chuva {Math.round(weather.rainChance)}%</span>
        <span className="wind64">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" role="img" aria-label="Vento"><path d="M2 8h9a3 3 0 1 0-3-3M2 12h17a3 3 0 1 0-3-3M4 16h10a3 3 0 1 1-3 3"/></svg>
          {Math.round(weather.wind)} km/h
        </span>
      </div>
    </>:null}</div>
  </section>;
}
function weatherIcon(code:number){if(code===0)return"☀️";if(code<=3)return"⛅";if(code<=48)return"🌫️";if(code<=67)return"🌧️";if(code<=77)return"🌨️";if(code<=82)return"🌦️";return"⛈️";}
function weatherDescription(code:number){if(code===0)return"Céu limpo";if(code<=3)return"Parcialmente nublado";if(code<=48)return"Neblina";if(code<=67)return"Chuva";if(code<=77)return"Granizo/neve";if(code<=82)return"Pancadas";return"Temporal";}

type WeatherDay={date:string;min:number;max:number;rain:number;wind:number;code:number};
function WeatherPage({onBack}:{onBack:()=>void}){
  const [status,setStatus]=useState<"loading"|"ready"|"denied"|"error">("loading");
  const [days,setDays]=useState<WeatherDay[]>([]);
  const [current,setCurrent]=useState<{temperature:number;wind:number;code:number}|null>(null);
  useEffect(()=>{
    if(!navigator.geolocation){setStatus("error");return;}
    navigator.geolocation.getCurrentPosition(({coords:{latitude,longitude}})=>{
      const url=`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max&forecast_days=7&timezone=auto`;
      fetch(url).then(r=>{if(!r.ok)throw new Error("weather");return r.json();}).then(data=>{
        setCurrent({temperature:Number(data.current?.temperature_2m||0),wind:Number(data.current?.wind_speed_10m||0),code:Number(data.current?.weather_code||0)});
        const d=(data.daily?.time||[]).map((date:string,i:number)=>({date,min:Number(data.daily.temperature_2m_min?.[i]||0),max:Number(data.daily.temperature_2m_max?.[i]||0),rain:Number(data.daily.precipitation_probability_max?.[i]||0),wind:Number(data.daily.wind_speed_10m_max?.[i]||0),code:Number(data.daily.weather_code?.[i]||0)}));
        setDays(d);setStatus("ready");
      }).catch(()=>setStatus("error"));
    },err=>setStatus(err.code===1?"denied":"error"),{enableHighAccuracy:false,timeout:8000,maximumAge:600000});
  },[]);
  return <><header className="dashboard-topbar"><div><p className="dashboard-eyebrow">Planejamento das aulas</p><h1>Previsão do tempo</h1><p>Clima local para os próximos 7 dias.</p></div><BackButton onClick={onBack}/></header><section className="dashboard-content weather-page">
    {status==="loading"?<div className="panel"><strong>Carregando previsão...</strong></div>:status==="denied"?<div className="panel"><strong>Localização não autorizada.</strong><p className="muted">Permita a localização no navegador para consultar a previsão local.</p></div>:status==="error"?<div className="panel"><strong>Previsão indisponível.</strong><p className="muted">O restante do DMP continua funcionando normalmente.</p></div>:<>
      {current?<section className="panel weather-current"><div><span className="weather-big-icon">{weatherIcon(current.code)}</span><div><p className="dashboard-eyebrow">Agora</p><h2>{Math.round(current.temperature)}°C</h2><p>{weatherDescription(current.code)} · Vento {Math.round(current.wind)} km/h</p></div></div></section>:null}
      <div className="weather-days">{days.map((day,i)=><article className="panel weather-day" key={day.date}><div className="weather-day-head"><span>{weatherIcon(day.code)}</span><div><strong>{i===0?"Hoje":new Date(`${day.date}T12:00:00`).toLocaleDateString("pt-BR",{weekday:"long"})}</strong><small>{new Date(`${day.date}T12:00:00`).toLocaleDateString("pt-BR",{day:"2-digit",month:"2-digit"})}</small></div></div><h3>{Math.round(day.min)}° / {Math.round(day.max)}°</h3><p>🌧️ Chuva {Math.round(day.rain)}%</p><p>💨 Vento até {Math.round(day.wind)} km/h</p><small>{weatherDescription(day.code)}</small></article>)}</div>
    </>}
  </section></>;
}


function whatsappLink(phone?:string){const digits=(phone||"").replace(/\D/g,"");if(digits.length<10)return null;const normalized=digits.startsWith("55")?digits:`55${digits}`;return `https://wa.me/${normalized}`;}


function monthKeyOffset(key:string,delta:number){const [y,m]=key.split("-").map(Number);const d=new Date(y,m-1+delta,1);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`;}
function monthLabel(key:string){return new Date(`${key}-01T12:00:00`).toLocaleDateString("pt-BR",{month:"long",year:"numeric"});}
function sessionIsPresence(session:Session){return session.source!=="ABSENCE";}
type AttendanceLedgerRow={student:Student;date:string;source:"CALENDAR"|"SESSION"|"ABSENCE";eventId?:string};
function buildAttendanceLedger(students:Student[],_events:CalendarEvent[],key:string):AttendanceLedgerRow[]{
  const currentKey=today().slice(0,7);
  if(key>currentKey)return [];

  return students
    .flatMap(student=>
      student.sessions
        .filter(session=>session.date.startsWith(key))
        .map(session=>({
          student,
          date:session.date,
          source:session.source==="ABSENCE"?"ABSENCE" as const:"SESSION" as const,
          eventId:session.calendarEvent?.id
        }))
    )
    .sort((a,b)=>b.date.localeCompare(a.date));
}function monthStudentStats(student:Student,ledger:AttendanceLedgerRow[]){const rows=ledger.filter(item=>item.student.id===student.id);const done=rows.filter(item=>item.source!=="ABSENCE").length;const absences=rows.filter(item=>item.source==="ABSENCE").length;return{done,absences,total:done+absences,presence:done+absences?Math.round(done/(done+absences)*100):0};}
function PersonalReportsPage({students,calendarEvents,onStudent,desktop}:{students:Student[];calendarEvents:CalendarEvent[];onStudent:(id:string)=>void;desktop?:{month:string;choose:(v:string)=>void;query:Query;set:(q:Query)=>void}}){
  const [mobileMonth,setMonth]=useState(today().slice(0,7));const [finance,setFinance]=useState<FinanceData|null>(null);
  useEffect(()=>{let cancelled=false;const local=loadFinanceData(emptyFinanceView);setFinance(local);fetchFinanceCloud(emptyFinanceView).then(d=>{if(!cancelled&&d)setFinance(d)}).catch(error=>{console.error("Relatórios: falha ao carregar Financeiro da nuvem.",error);});return()=>{cancelled=true}},[]);
  const month=desktop?.month||mobileMonth;
  const previous=monthKeyOffset(month,-1);const active=students.filter(s=>s.status==="ACTIVE"&&normalizeName(s.name)!=="daniela lima");
    const dated=(s:string)=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
    const canSlice=!!desktop&&!!finance&&finance.personalInvoices.every(i=>i.excludedFromTotals||i.payments.every(p=>dated(p.date)))&&active.every(s=>s.sessions.every(a=>dated(a.date))&&s.assessments.every(a=>dated(a.date)));
  const makeStats=(key:string,until?:string)=>{
    const ledger=buildAttendanceLedger(active,calendarEvents,key).filter(s=>!until||s.date<=until);const rows=active.map(student=>({student,...monthStudentStats(student,ledger)}));const done=rows.reduce((n,r)=>n+r.done,0),absences=rows.reduce((n,r)=>n+r.absences,0),evaluations=active.reduce((n,s)=>n+s.assessments.filter(a=>a.date.startsWith(key)&&(!until||a.date<=until)).length,0);
    // Filter only dated receipts. Expected amounts always refer to the full competence.
    const source=finance&&until?{...finance,personalInvoices:finance.personalInvoices.map(i=>({...i,payments:i.payments.filter(p=>!canSlice||p.date<=until)}))}:finance;
    const fs=source?financeSummary(source,key):null;return{rows,done,absences,evaluations,studentsWithSessions:rows.filter(r=>r.done>0).length,received:fs?.personalReceived||0,expected:fs?.personalExpected||0};};
  const current=makeStats(month,canSlice?cutoffs(month,previous,today()).end:undefined),prev=makeStats(previous);const rank=[...current.rows].filter(r=>r.total>0).sort((a,b)=>b.presence-a.presence||b.done-a.done||a.student.name.localeCompare(b.student.name,"pt-BR"));
  const delta=(a:number,b:number)=>`${a-b>0?"+":""}${a-b}`;
  function printReport(){const popup=window.open("","_blank");if(!popup)return;const rows=rank.map((r,i)=>`<tr><td>${i+1}</td><td>${r.student.name}</td><td>${r.done}</td><td>${r.absences}</td><td>${r.presence}%</td></tr>`).join("");popup.document.write(`<html><head><title>Relatório Personal - ${monthLabel(month)}</title><style>body{font-family:Arial;padding:32px;color:#263238}h1{color:#166b91}.cards{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}.card{border:1px solid #ddd;padding:14px;border-radius:12px}table{width:100%;border-collapse:collapse;margin-top:20px}td,th{padding:8px;border-bottom:1px solid #ddd;text-align:left}@media print{button{display:none}}</style></head><body><button onclick="print()">Imprimir / salvar PDF</button><h1>DMP · Fechamento ${monthLabel(month)}</h1><div class="cards"><div class="card"><b>Sessões</b><h2>${current.done}</h2></div><div class="card"><b>Faltas</b><h2>${current.absences}</h2></div><div class="card"><b>Avaliações</b><h2>${current.evaluations}</h2></div><div class="card"><b>Recebido Personal</b><h2>${formatStudentMoney(current.received)}</h2></div></div><h2>Ranking de assiduidade</h2><table><tr><th>#</th><th>Aluno</th><th>Sessões</th><th>Faltas</th><th>Presença</th></tr>${rows}</table></body></html>`);popup.document.close();}
  if(desktop){
    return <Reports52 {...desktop} previous={previous} today={today()} make={makeStats} ready={!!finance} canSlice={canSlice}
      open={onStudent} print={printReport} evolution={<EvolutionReport students={students}/>}/>;
  }
  return <><header className="dashboard-topbar"><div><p className="dashboard-eyebrow">Gestão do Personal</p><h1>Relatórios</h1><p>Fechamento mensal, comparação e assiduidade.</p></div><div className="report-head-actions"><input type="month" value={month} onChange={e=>setMonth(e.target.value)}/><button className="primary" onClick={printReport}>Gerar relatório</button></div></header><section className="dashboard-content"><div className="report-metric-grid"><ReportMetric label="Sessões realizadas" value={String(current.done)} compare={`${delta(current.done,prev.done)} vs. ${monthLabel(previous)}`}/><ReportMetric label="Faltas" value={String(current.absences)} compare={`${delta(current.absences,prev.absences)} vs. mês anterior`}/><ReportMetric label="Avaliações" value={String(current.evaluations)} compare={`${delta(current.evaluations,prev.evaluations)} vs. mês anterior`}/><ReportMetric label="Alunos atendidos" value={String(current.studentsWithSessions)} compare={`${delta(current.studentsWithSessions,prev.studentsWithSessions)} vs. mês anterior`}/><ReportMetric label="Recebido Personal" value={formatStudentMoney(current.received)} compare={`${formatStudentMoney(current.received-prev.received)} de diferença`}/><ReportMetric label="Previsto Personal" value={formatStudentMoney(current.expected)} compare={`${formatStudentMoney(current.expected-prev.expected)} de diferença`}/></div><section className="panel month-comparison-panel"><div className="panel-head"><div><h2>{monthLabel(month)} × {monthLabel(previous)}</h2><p className="muted">Comparação automática com o mês anterior.</p></div></div><div className="month-comparison-bars">{[["Sessões",current.done,prev.done],["Faltas",current.absences,prev.absences],["Avaliações",current.evaluations,prev.evaluations],["Alunos atendidos",current.studentsWithSessions,prev.studentsWithSessions]].map(([label,now,before])=><div key={String(label)}><strong>{label}</strong><span><i style={{width:`${Math.max(4,Math.min(100,Number(now)/(Math.max(Number(now),Number(before),1))*100))}%`}}/> {now}</span><span className="previous"><i style={{width:`${Math.max(4,Math.min(100,Number(before)/(Math.max(Number(now),Number(before),1))*100))}%`}}/> {before}</span></div>)}</div></section><section className="panel attendance-ranking"><div className="panel-head"><div><h2>Ranking de assiduidade</h2><p className="muted">Uso interno · presença do mês selecionado.</p></div></div>{rank.length?<div className="attendance-table">{rank.map((row,index)=><button key={row.student.id} onClick={()=>onStudent(row.student.id)}><b>{index+1}</b><strong>{row.student.name}</strong><span>{row.done} sessões</span><span>{row.absences} faltas</span><em>{row.presence}%</em></button>)}</div>:<p className="muted">Nenhum registro no mês.</p>}</section></section></>;
}
function ReportMetric({label,value,compare}:{label:string;value:string;compare:string}){return <article className="report-metric"><small>{label}</small><strong>{value}</strong><span>{compare}</span></article>}

function StudentTimeline({student}:{student:Student}){const [filter,setFilter]=useState<"ALL"|"SESSION"|"ASSESSMENT"|"FINANCE"|"NOTE">("ALL");const [finance,setFinance]=useState<FinanceData|null>(null);useEffect(()=>{const local=loadFinanceData(emptyFinanceView);setFinance(local);fetchFinanceCloud(emptyFinanceView).then(d=>d&&setFinance(d)).catch(error=>{console.error("Linha do tempo: falha ao carregar Financeiro da nuvem.",error);})},[]);const items:any[]=[...student.sessions.map(x=>({type:"SESSION",date:x.date,title:x.source==="ABSENCE"?"Falta registrada":`Treino · ${x.workoutName||"Sessão"}`,detail:x.notes||x.focus||sessionSourceLabel(x)})),...student.assessments.map(x=>({type:"ASSESSMENT",date:x.date,title:"Avaliação física",detail:[x.weight!=null?`${x.weight} kg`:"",x.bodyFatPercent!=null?`${x.bodyFatPercent}% gordura`:""].filter(Boolean).join(" · ")})),...(student.notes?[{type:"NOTE",date:student.notesUpdatedAt?.slice(0,10)||student.startDate,title:"Observação do aluno",detail:student.notes}]:[]),...(finance?.personalInvoices||[]).filter(i=>i.studentId===student.id||normalizeName(i.studentName)===normalizeName(student.name)).flatMap(i=>[{type:"FINANCE",date:`${i.competence}-${String(i.dueDay||1).padStart(2,"0")}`,title:`Financeiro · ${i.competence}`,detail:`Previsto ${formatStudentMoney(i.expectedAmount)}`},...i.payments.map(p=>({type:"FINANCE",date:p.date,title:"Pagamento registrado",detail:formatStudentMoney(p.amount)}))])].sort((a,b)=>b.date.localeCompare(a.date));const shown=filter==="ALL"?items:items.filter(x=>x.type===filter);const labels:any={ALL:"Tudo",SESSION:"Treinos e presença",ASSESSMENT:"Avaliações",FINANCE:"Financeiro",NOTE:"Observações"};return <section className="panel student-timeline-panel"><div className="panel-head"><div><h2>Linha do tempo</h2><p className="muted">A história do aluno reunida em um só lugar.</p></div></div><div className="timeline-filters">{Object.keys(labels).map(k=><button key={k} className={filter===k?"active":""} onClick={()=>setFilter(k as any)}>{labels[k]}</button>)}</div><div className="timeline-list">{shown.map((item,index)=><article key={`${item.type}-${item.date}-${index}`}><div className={`timeline-dot ${item.type.toLowerCase()}`}/><time>{formatDate(item.date)}</time><div><strong>{item.title}</strong><p>{item.detail||"Sem observações adicionais."}</p></div></article>)}{!shown.length?<p className="muted">Nenhum registro neste filtro.</p>:null}</div></section>}

function AssessmentTrendChart({student}:{student:Student}){const [period,setPeriod]=useState<"ALL"|"3"|"6"|"12">("ALL");const sorted=[...student.assessments].sort((a,b)=>a.date.localeCompare(b.date));const cutoff=period==="ALL"?"":dateOffset(today(),-(Number(period)*30));const data=cutoff?sorted.filter(a=>a.date>=cutoff):sorted;const metrics=[{label:"Peso",unit:"kg",value:(a:Assessment)=>assessmentNumber(a.weight)},{label:"Gordura corporal",unit:"%",value:(a:Assessment)=>assessmentNumber(a.bodyFatPercent)},{label:"Massa muscular (kg)",unit:"kg",value:(a:Assessment)=>assessmentNumber(a.muscleMass)},{label:"Massa magra (kg)",unit:"kg",value:(a:Assessment)=>assessmentLeanMassKg(a)}];return <section className="assessment-trends"><div className="assessment-trends-head"><div><h3>Histórico visual</h3><p>Evolução de peso e composição corporal.</p></div><select value={period} onChange={e=>setPeriod(e.target.value as any)}><option value="3">3 meses</option><option value="6">6 meses</option><option value="12">1 ano</option><option value="ALL">Todo histórico</option></select></div><div className="assessment-trend-grid">{metrics.map(metric=><MiniTrend key={metric.label} label={metric.label} unit={metric.unit} points={data.flatMap(a=>{const value=metric.value(a);return value===null?[]:[{date:a.date,value}]})}/>)}</div></section>}
function MiniTrend({label,unit,points}:{label:string;unit:string;points:{date:string;value:number}[]}){if(points.length<2)return <article className="mini-trend"><strong>{label}</strong><p className="muted">Dados insuficientes para gráfico.</p></article>;const vals=points.map(p=>p.value),min=Math.min(...vals),max=Math.max(...vals),span=max-min||1;const coords=points.map((p,i)=>`${(i/(points.length-1))*100},${90-((p.value-min)/span)*70}`).join(" ");const last=points[points.length-1],first=points[0],diff=last.value-first.value;return <article className="mini-trend"><div><strong>{label}</strong><span>{last.value.toFixed(1)} {unit} <small>{diff>0?"+":""}{diff.toFixed(1)}</small></span></div><svg viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points={coords} fill="none" stroke="currentColor" strokeWidth="2.5" vectorEffect="non-scaling-stroke"/></svg><footer><span>{formatDate(first.date)}</span><span>{formatDate(last.date)}</span></footer></article>}

function SpecialDatesHome({students,onStudent}:{students:Student[];onStudent:(id:string)=>void}){const {sendBirthday,dialog}=useBirthdayWhatsApp();const now=today(),md=now.slice(5);const birthdays=students.filter(s=>s.status==="ACTIVE"&&s.birthDate?.slice(5)===md).map(s=>({student:s,kind:"birthday" as const,label:`Aniversário: ${s.name}`,detail:`${calculateAge(s.birthDate)} anos hoje`}));const anniversaries=students.filter(s=>s.status==="ACTIVE"&&s.startDate?.slice(5)===md&&s.startDate.slice(0,4)!==now.slice(0,4)).map(s=>{const years=Number(now.slice(0,4))-Number(s.startDate.slice(0,4));return{student:s,kind:"anniversary" as const,label:`${s.name} · ${years} ano${years===1?"":"s"} de DMP`,detail:"Aniversário de acompanhamento"}});const dates=[...birthdays,...anniversaries];
return dates.length?<><section className="panel special-dates-home"><div className="panel-head"><div><h2>Hoje é dia especial 🎉</h2><p className="muted">{dates.length===1?"1 data importante hoje":`${dates.length} datas importantes hoje`}.</p></div></div><div className="special-date-list">{dates.map((item,index)=><article key={`${item.student.id}-${item.kind}-${index}`}><button className="special-date-main" onClick={()=>onStudent(item.student.id)}><span>{item.kind==="birthday"?"🎂":"🏅"}</span><div><strong>{item.label}</strong><small>{item.detail}</small></div></button>{item.kind==="birthday"?<button className="primary compact-action" onClick={()=>void sendBirthday(item.student)}>Enviar parabéns</button>:null}</article>)}</div></section>{dialog}</>:null}


async function shareStudentSummary(student:Student,allStudents:Student[]){
  const sorted=assessmentSorted(student),latest=sorted[0];
  const first=student.name.trim().split(/\s+/)[0]||student.name;
  const monthKey=today().slice(0,7);
  const monthName=new Date(`${monthKey}-01T12:00:00`).toLocaleDateString("pt-BR",{month:"long"});
  const completed=student.sessions.filter(session=>session.source!=="ABSENCE");
  const monthCompleted=completed.filter(session=>session.date.slice(0,7)===monthKey).length;
  const latestCompleted=[...completed].sort((a,b)=>
    b.date.localeCompare(a.date)||
    (b.finishedAt||b.startedAt||"").localeCompare(a.finishedAt||a.startedAt||"")
  )[0];
  const lastWorkoutText=latestCompleted
    ?formatDate(latestCompleted.date)
    :"Nenhum treino registrado";  const assessmentText=latest?`• Última avaliação: ${formatDate(latest.date)}${latest.weight!=null?` · ${latest.weight} kg`:""}${latest.bodyFatPercent!=null?` · ${latest.bodyFatPercent}% de gordura`:""}.`:"";
  let template=DEFAULT_STUDENT_SUMMARY_MESSAGE;
  try{
    const response=await fetch("/api/settings/profile",{cache:"no-store"});
    const payload=await response.json();
    const saved=String(payload?.data?.studentSummaryMessage||"").trim();
    if(response.ok&&saved&&!/\{frequencia\}|\{evolucao\}/.test(saved))template=saved;
  }catch{}
  const text=template
    .replaceAll("{nome}",first)
    .replaceAll("{mes}",monthName)
    .replaceAll("{treinos_mes}",String(monthCompleted))
    .replaceAll("{ultimo_treino}",lastWorkoutText)
    .replaceAll("{avaliacao}",assessmentText)
    .replaceAll("{frequencia}","")
    .replaceAll("{evolucao}","")
    .replace(/\n{3,}/g,"\n\n")
    .trim();
  const link=whatsappLink(student.phone);if(link)window.open(`${link}?text=${encodeURIComponent(text)}`,"_blank");else{navigator.clipboard?.writeText(text);alert("Resumo copiado. Cadastre o WhatsApp do aluno para abrir a conversa diretamente.");}
}

function StudentCategoryDot({category}:{category?:TennisCategory}) { return category?<span className={`tennis-category-dot ${category.toLowerCase()}`} title={`Categoria ${category.toLowerCase()}`}/>:null; }
function Stat({icon,label,value,onClick}:{icon:string;label:string;value:number;onClick?:()=>void}) { return onClick?<button type="button" className="stat-card stat-card-button" onClick={onClick}><div className="stat-card-icon"><ModuleMetricIcon icon={icon}/></div><div><span>{label}</span><strong>{value}</strong></div></button>:<article className="stat-card"><div className="stat-card-icon"><ModuleMetricIcon icon={icon}/></div><div><span>{label}</span><strong>{value}</strong></div></article>; }

function HomePendingSection({students}:{students:Student[]}){
  const active=students.filter(student=>student.status==="ACTIVE");
  const renewals=active.flatMap(student=>
    getStudentWorkoutEntries(student)
      .map(({workout,slot})=>({student,workout,slot,validity:workoutValidityInfo(student,workout)}))
      .filter(item=>item.validity.status==="RENEW"||item.validity.status==="EXPIRED")
  );
  const assessmentAlerts=active.map(student=>{
    const latest=student.assessments.slice().sort((a,b)=>b.date.localeCompare(a.date))[0]||null;
    const days=latest?Math.floor((Date.now()-new Date(latest.date+"T12:00:00").getTime())/86400000):null;
    return {student,latest,days};
  }).filter(item=>item.days===null||item.days>60);
  const withoutWorkout=active.filter(student=>getStudentWorkoutEntries(student).length===0);
  const total=renewals.length+assessmentAlerts.length+withoutWorkout.length;

  return <details className="home-pending-section">
    <summary>
      <div><span>PENDÊNCIAS</span><strong>{total?`${total} itens para revisar`:"Tudo em dia"}</strong></div>
      <small>{renewals.length} treinos · {assessmentAlerts.length} avaliações · {withoutWorkout.length} sem ficha</small>
    </summary>
    <div className="home-pending-grid">
      <section>
        <header><span>🏋️</span><div><strong>Treinos a renovar</strong><small>{renewals.length} pendente{renewals.length===1?"":"s"}</small></div></header>
        {renewals.length?<div className="home-pending-list">{renewals.slice(0,12).map(item=><article key={item.student.id+"-"+item.workout.id}><b>{item.student.name}</b><span>Treino {item.slot} · {item.validity.label}</span></article>)}</div>:<p>Nenhum treino precisa de renovação.</p>}
      </section>
      <section>
        <header><span>📏</span><div><strong>Avaliações atrasadas</strong><small>{assessmentAlerts.length} aluno{assessmentAlerts.length===1?"":"s"}</small></div></header>
        {assessmentAlerts.length?<div className="home-pending-list">{assessmentAlerts.slice(0,12).map(item=><article key={item.student.id}><b>{item.student.name}</b><span>{item.latest?`Última ${formatDate(item.latest.date)} · ${item.days} dias`:"Sem avaliação registrada"}</span></article>)}</div>:<p>Nenhuma avaliação atrasada.</p>}
      </section>
      <section>
        <header><span>🗂️</span><div><strong>Sem treino montado</strong><small>{withoutWorkout.length} aluno{withoutWorkout.length===1?"":"s"}</small></div></header>
        {withoutWorkout.length?<div className="home-pending-list">{withoutWorkout.slice(0,12).map(student=><article key={student.id}><b>{student.name}</b><span>Cadastro ativo sem ficha de treino</span></article>)}</div>:<p>Todos os alunos ativos têm treino montado.</p>}
      </section>
    </div>
  </details>;
}

function GlobalSearch({value,onChange,students,events,onStudent,onAgenda,onKidsStudent}:{value:string;onChange:(value:string)=>void;students:Student[];events:CalendarEvent[];onStudent:(id:string)=>void;onAgenda:(date:string)=>void;onKidsStudent:(id:string)=>void}){
  const q=normalizeName(value.trim());
  const [finance,setFinance]=useState<FinanceData|null>(null);
  const [kids,setKids]=useState<KidsStudent[]>([]);
  useEffect(()=>{if(!q){setKids([]);return;}let cancelled=false;const local=loadFinanceData(emptyFinanceView);setFinance(local);fetchFinanceCloud(emptyFinanceView).then(data=>{if(!cancelled&&data)setFinance(data);}).catch(()=>{});fetch("/api/kids",{cache:"no-store"}).then(r=>r.ok?r.json():null).then(payload=>{if(cancelled)return;const groups=(payload?.data?.classes||[]) as {students?:KidsStudent[]}[];const unique=new Map<string,KidsStudent>();groups.flatMap(group=>group.students||[]).forEach(student=>{if(student?.id&&!unique.has(student.id))unique.set(student.id,student);});setKids([...unique.values()]);}).catch(()=>{if(!cancelled)setKids([]);});return()=>{cancelled=true};},[q]);
  if(!q)return <div className="global-search"><span>⌕</span><input value={value} onChange={e=>onChange(e.target.value)} placeholder="Buscar no DMP..."/></div>;
  const studentHits=students.map(student=>{const session=student.sessions.find(x=>normalizeName(`${x.date} ${x.workoutName} ${x.focus||""} ${x.notes} ${x.completedExercises.map(e=>e.name).join(" ")}`).includes(q));const assessment=student.assessments.find(a=>normalizeName(`${a.date} ${a.weight??""} ${a.bodyFatPercent??""} ${a.muscleMass??""} ${a.notes}`).includes(q));const base=normalizeName(`${student.name} ${student.phone} ${student.email||""} ${student.goal} ${student.notes} ${student.restrictions} ${student.profession||""}`);if(base.includes(q))return{student,label:"Personal",detail:student.goal||"Abrir cadastro"};if(session)return{student,label:"Personal · Treino / histórico",detail:`${formatDate(session.date)} · ${session.workoutName}`};if(assessment)return{student,label:"Personal · Avaliação",detail:`${formatDate(assessment.date)} · ${assessment.weight??"—"} kg`};return null;}).filter(Boolean).slice(0,8) as {student:Student;label:string;detail:string}[];
  const kidsHits=kids.filter(student=>student.active!==false&&normalizeName(`${student.name} ${student.fatherName||""} ${student.motherName||""} ${student.financialResponsible||""} ${student.notes||""}`).includes(q)).slice(0,8);
  const financeHits=(finance?.personalInvoices||[]).filter(i=>normalizeName(`${i.studentName} ${i.competence} ${i.expectedAmount}`).includes(q)).slice(0,5);
  const eventHits=events.filter(event=>normalizeName(`${event.summary} ${event.description||""} ${event.location||""}`).includes(q)).slice(0,5);
  return <div className="global-search global-search-open"><span>⌕</span><input autoFocus value={value} onChange={e=>onChange(e.target.value)} placeholder="Buscar Personal, Kids, treino, avaliação, financeiro..."/><div className="global-search-results">{studentHits.map(hit=><button key={`${hit.student.id}-${hit.label}`} onClick={()=>{onChange("");onStudent(hit.student.id)}}><b>{hit.student.name}</b><small>{hit.label} · {hit.detail}</small></button>)}{kidsHits.map(student=><button key={`kids-${student.id}`} onClick={()=>{onChange("");onKidsStudent(student.id)}}><b>{student.name}</b><small>Kids · Abrir ficha da criança</small></button>)}{financeHits.map(item=>{const st=students.find(s=>normalizeName(s.name)===normalizeName(item.studentName));return <button key={`fin-${item.id}`} onClick={()=>{onChange("");if(st)onStudent(st.id)}}><b>{item.studentName}</b><small>Financeiro · {item.competence} · {formatStudentMoney(item.expectedAmount)}</small></button>})}{eventHits.map(event=><button key={`ev-${event.id}`} onClick={()=>{onChange("");onAgenda(calendarEventDate(event))}}><b>{event.summary}</b><small>Agenda · {formatDate(calendarEventDate(event))}</small></button>)}{!studentHits.length&&!kidsHits.length&&!financeHits.length&&!eventHits.length?<p>Nenhum resultado encontrado.</p>:null}</div></div>;
}
function TodayHighlights({trainingStatus="ready",retryTraining,wide=false,gears=[],events,monthEvents,monthKidsCount,monthKidsRows,notes,students,sessions,performanceActivities,monthPerformanceActivities,onAgenda,onStudent,onKids,onKidsModule,onHistory,onAssessments,onPerformance,onOpenPerformanceActivity,onNotes,onOpenNote,onCompleteNote}:{trainingStatus?:"loading"|"ready"|"error";retryTraining?:()=>void;wide?:boolean;events:CalendarEvent[];monthEvents:CalendarEvent[];monthKidsCount:number|null;monthKidsRows?:CalendarEvent[];notes:DmpNote[];students:Student[];sessions:{student:Student;session:Session}[];performanceActivities:PerformanceActivity[];monthPerformanceActivities:PerformanceActivity[];gears?:PerformanceGear[];onAgenda:(date:string)=>void;onStudent:(id:string,tab?:StudentTab)=>void;onKids:(event:CalendarEvent)=>void;onKidsModule:()=>void;onHistory:()=>void;onAssessments:()=>void;onPerformance:()=>void;onOpenPerformanceActivity:(activity:PerformanceActivity)=>void;onNotes:()=>void;onOpenNote:(note:DmpNote)=>void;onCompleteNote:(note:DmpNote)=>void}){
  const [showSummary,setShowSummary]=useState(false);
  const [showMonthClosing,setShowMonthClosing]=useState(false);
  const [desktop,setDesktop]=useState(false);
  const [selectedMetric,setSelectedMetric]=useState<string|null>(null);
  const [commitmentsReady,setCommitmentsReady]=useState(false);
  useEffect(()=>{
    const media=window.matchMedia("(min-width:901px)");
    const update=()=>{setDesktop(media.matches);setSelectedMetric(null);};
    setCommitmentsReady(true);update();media.addEventListener("change",update);return()=>media.removeEventListener("change",update);
  },[]);
  useEffect(()=>{
    if(wide){setShowMonthClosing(false);setShowSummary(false);setSelectedMetric(null);}
  },[wide]);
  const trainingReady=trainingStatus==="ready";
  const trainingMessage=trainingStatus==="error"?"Treinos indisponíveis":"Carregando…";
  const workouts=wide&&trainingReady?workouts73(dayWorkouts(performanceActivities,gears),gears):[];
  const isDay=selectedMetric?["programmed","attended","absent","remaining","workouts"].includes(selectedMetric):showSummary;
  const expanded=selectedMetric||showMonthClosing||showSummary;
  // A pinned counter can be opened far down the day. Reveal its panel and
  // return to that same class after closing (including Escape and toggles).
  const agendaPosition72=useRef<number|null>(null);
  useLayoutEffect(()=>{
    const column=wide?document.querySelector<HTMLElement>('main[data-desk=today] .home-scroll74'):null;
    if(!column){agendaPosition72.current=null;return;}
    if(isDay&&expanded){
      if(agendaPosition72.current===null)agendaPosition72.current=column.scrollTop;
      column.scrollTop=0;
    }else if(agendaPosition72.current!==null){
      if(!expanded)column.scrollTop=agendaPosition72.current;
      agendaPosition72.current=null;
    }
  },[wide,isDay,expanded]);
  const closeDetails=()=>{
    if(wide)document.querySelector<HTMLElement>('.today-highlight-grid [aria-expanded="true"]')?.focus({preventScroll:true});
    setShowSummary(false);setShowMonthClosing(false);setSelectedMetric(null);
  };
  useEffect(()=>{
    if(!wide||!expanded)return;
    const escape=(e:KeyboardEvent)=>{
      if(e.key==="Escape"&&!e.defaultPrevented&&!document.querySelector('[aria-modal="true"],dialog[open],.note-modal-backdrop'))closeDetails();
    };
    document.addEventListener("keydown",escape);
    return ()=>document.removeEventListener("keydown",escape);
  },[wide,expanded]);
  const openMetric=(key:string)=>{
    if(selectedMetric===key){closeDetails();return;}
    setShowSummary(false);setShowMonthClosing(false);setSelectedMetric(key);
  };
  const metricAction=(key:string)=>({
    role:"button" as const,tabIndex:0,"data-home-metric":key,
    "aria-expanded":selectedMetric===key,
    "aria-controls":selectedMetric===key?"desk-home-details":undefined,
    "aria-label":`${selectedMetric===key?"Fechar":"Abrir"} ${{workouts:"meus treinos",programmed:"alunos programados",attended:"atendidos",absent:"ausências",remaining:"ainda faltam",sessions:"atendimentos",assessments:"avaliações",kids:"aulas Kids",cycling:"ciclismo",strength:"musculação",spinning:"spinning"}[key as "programmed"]}`,
    onClick:()=>openMetric(key),onKeyDown:(event:React.KeyboardEvent)=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();openMetric(key);}}
  });

  const timed=events
    .filter(event=>!event.allDay)
    .sort((a,b)=>a.start.localeCompare(b.start));

  const programmedStudents=new Map<string,Student>();

  timed
    .filter(event=>!kidsCalendarRequest(event))
    .forEach(event=>{
      getCalendarEventStudents(event,students)
        .forEach(student=>programmedStudents.set(student.id,student));
    });

  sessions.forEach(item=>programmedStudents.set(item.student.id,item.student));

  const attendedIds=new Set(
    sessions
      .filter(item=>item.session.source!=="ABSENCE"&&programmedStudents.has(item.student.id))
      .map(item=>item.student.id)
  );

  const absentIds=new Set(
    sessions
      .filter(item=>item.session.source==="ABSENCE"&&programmedStudents.has(item.student.id))
      .map(item=>item.student.id)
  );

  const attended=[...programmedStudents.values()].filter(student=>attendedIds.has(student.id));
  const absent=[...programmedStudents.values()].filter(student=>absentIds.has(student.id));
  const remaining=[...programmedStudents.values()].filter(student=>!attendedIds.has(student.id)&&!absentIds.has(student.id));

  const programmed=programmedStudents.size;

  const kids=timed
    .map(event=>({event,kids:kidsCalendarRequest(event)}))
    .filter((item):item is {event:CalendarEvent;kids:KidsLessonOpenRequest}=>Boolean(item.kids));

  const scheduledNotes=notes
    .filter(note=>!note.done&&Boolean(note.dueDate))
    .sort((a,b)=>{
      const aKey=`${a.dueDate||""}T${a.dueTime||"23:59"}`;
      const bKey=`${b.dueDate||""}T${b.dueTime||"23:59"}`;
      return aKey.localeCompare(bKey);
    });
  const monthKey=today().slice(0,7);
  const monthSessionRows=students.flatMap(student=>
    student.sessions
      .filter(session=>
        session.date.slice(0,7)===monthKey&&
        session.date<=today()&&
        session.source!=="ABSENCE"
      )
      .map(session=>({student,session}))
  );
  const monthAttended=monthSessionRows.length;
const monthAssessmentRows=students.flatMap(student=>student.assessments.filter(item=>item.date.slice(0,7)===monthKey).map(assessment=>({student,assessment}))).sort((a,b)=>b.assessment.date.localeCompare(a.assessment.date));
  const monthAssessments=monthAssessmentRows.length;
  const monthPerformance=trainingReady?monthPerformanceActivities.filter(item=>item.date.slice(0,7)===monthKey):[];
  const monthKids=monthKidsCount??monthEvents.filter(event=>Boolean(kidsCalendarRequest(event))).length;
  const rows=monthPerformance;
  const {cards:[outdoor,,indoor]}=monthlyCards(rows,gears);
  const monthCycling=rows.filter(item=>summarySport(item,gears)==="CYCLING");

  const monthStrength=rows.filter(item=>item.type==="STRENGTH");
  const monthSpinning=rows.filter(item=>summarySport(item,gears)==="SPINNING");
  const workoutLabel=(a:PerformanceActivity,text:string)=>summarySport(a,gears)==="SPINNING"?
    <><Velocity57/> {text.replace(/^🚴\s*/,"")}</>:text;

  const renderPeople=(title:string,list:Student[],empty:string,statusClass:string)=>
    <section className="today-summary-group">
      <div><strong>{title}</strong><span>{list.length}</span></div>
      {list.length
        ?<div className="today-summary-people">
          {list.map(student=>
            <button key={`${statusClass}-${student.id}`} onClick={()=>onStudent(student.id)}>
              <span className="student-avatar small">{student.name.slice(0,1).toUpperCase()}</span>
              <strong>{student.name}</strong>
            </button>
          )}
        </div>
        :<small>{empty}</small>}
    </section>;

  const durationText=(minutes:number)=>{
    const total=Math.round(minutes);
    const h=Math.floor(total/60);
    const m=total%60;
    if(!h)return `${m} min`;
    return m?`${h}h${String(m).padStart(2,"0")}`:`${h}h`;
  };

  const cyclingTodayKind=(activity:PerformanceActivity)=>{
    if(activity.cyclingKind==="SPEED")return "Speed";
    if(activity.cyclingKind==="MTB")return "MTB";
    if(activity.cyclingKind==="INDOOR")return "Indoor";
    const text=`${activity.title||""} ${activity.description||""} ${activity.notes||""}`.toLowerCase();
    if(/\bmtb\b|mountain bike/.test(text))return "MTB";
    if(/indoor|rolo|virtual/.test(text))return "Indoor";
    if(/speed|estrada|road/.test(text))return "Speed";
    return "Ciclismo";
  };

  const activityTodayLine=(activity:PerformanceActivity)=>{
    if(activity.type==="STRENGTH"){
      const focus=(activity.title||"").trim();
      const generic=/^(muscula[cç][aã]o|for[cç]a|strength|treino de for[cç]a)$/i.test(focus);
      return `🏋️ Musculação${focus&&!generic?` — ${focus}`:""}`;
    }
    if(summarySport(activity,gears)==="SPINNING")return dayWorkouts([activity],gears)[0]?.summary||"Spinning";
    if(activity.type==="CYCLING"){
      const distance=activity.distanceKm&&activity.distanceKm>0
        ?` — ${activity.distanceKm.toLocaleString("pt-BR",{maximumFractionDigits:1})} km`
        :"";
      const stravaTitle=activity.source==="STRAVA"?(activity.title||"").trim():"";
      const genericStravaTitle=/^(ciclismo|pedalada|ride|bike|speed|mtb|indoor)$/i.test(stravaTitle);
      const stravaName=stravaTitle&&!genericStravaTitle?` — ${stravaTitle}`:"";
      return `🚴 ${cyclingTodayKind(activity)}${stravaName}${distance}`;
    }
    if(activity.type==="PILATES")return "🤸 Pilates";
    if(activity.type==="TENNIS"){
      const minutes=activity.durationMinutes||activity.elapsedMinutes||0;
      return `🎾 Tênis${minutes>0?` — ${durationText(minutes)}`:""}`;
    }
    return activity.title||"Atividade";
  };

  const commitmentsCard=(<section
        className="today-highlight-card today-notes-card todoist-inbox-widget todoist-inbox-clickable"
        role="link"
        tabIndex={0}
        aria-label="Abrir Todoist"
        onClick={()=>window.open("https://app.todoist.com/app/inbox","_blank","noopener,noreferrer")}
        onKeyDown={event=>{
          if(event.key==="Enter"&&(!wide||event.currentTarget===event.target)){
            event.preventDefault();
            window.open("https://app.todoist.com/app/inbox","_blank","noopener,noreferrer");
          }
        }}
      >
        <div className="todoist-widget-head">
          <div className="todoist-widget-title"><span className="todoist-widget-logo">✓</span><strong>Compromissos</strong></div>
          <button
            type="button"
            className="todoist-widget-add"
            onClick={event=>{event.stopPropagation();onNotes();}}
            aria-label="Adicionar tarefa"
            title="Adicionar tarefa"
          >+</button>
        </div>

        {scheduledNotes.length?
          <div className="todoist-widget-list">
            {scheduledNotes.map(note=>
              <div className={`todoist-widget-task priority-${todoistPriorityValue(note)}`} key={note.id}>
                <button
                  className="todoist-widget-circle"
                  onClick={event=>{event.stopPropagation();onCompleteNote(note);}}
                  aria-label={`Concluir ${note.title||"tarefa"}`}
                  title="Concluir tarefa"
                ><span/></button>
                <button
                  className="todoist-widget-copy"
                  onClick={event=>{event.stopPropagation();onOpenNote(note);}}
                  title="Abrir tarefa no Todoist"
                >
                  <strong>{note.title||"Sem título"}</strong>
                  <small>{todoistDueLabel(note,true)}</small>
                </button>
              </div>
            )}
          </div>
        :<div className="todoist-widget-empty"><strong>Nenhuma tarefa com data</strong><small>As tarefas sem data continuam no Todoist.</small></div>}

        {scheduledNotes.length>5?
          <button
            className="todoist-widget-more"
            onClick={event=>{
              event.stopPropagation();
              window.open("https://app.todoist.com/app/inbox","_blank","noopener,noreferrer");
            }}
          >+ {scheduledNotes.length-5} com data</button>
        :null}
      </section>);

  const details=<>
    {selectedMetric?<section className="home-exact-detail panel" aria-live="polite">
      <div className="panel-head"><h2>{({workouts:"Meus treinos",programmed:"Alunos programados",attended:"Atendidos",absent:"Ausências",remaining:"Ainda faltam",sessions:"Atendimentos",assessments:"Avaliações",kids:"Aulas Kids",cycling:"Ciclismo",strength:"Musculação",spinning:"Spinning"} as Record<string,string>)[selectedMetric]}</h2><button type="button" className="secondary" onClick={wide?closeDetails:()=>setSelectedMetric(null)}>{wide?"Fechar ×":"Fechar"}</button></div>
      <p className="muted">{["programmed","attended","absent","remaining","workouts"].includes(selectedMetric)?`Dia ${formatDate(today())}`:`Mês ${new Date(`${monthKey}-01T12:00:00`).toLocaleDateString("pt-BR",{month:"long",year:"numeric"})}`}</p>
      {wide&&selectedMetric==="workouts"&&<div className="workouts54">
        {workouts.length?workouts.map(({activity,sport,label,details})=>
          <button type="button" key={activity.id} onClick={()=>onOpenPerformanceActivity(activity)}>
            <b className="workoutName73"><WorkoutIcon73 sport={sport}/>{label}</b><span>{activity.title}</span><strong>{details}</strong><span aria-hidden="true">›</span>
          </button>
        ):<p>{trainingReady?"Nenhum treino registrado hoje.":trainingMessage}</p>}
        <button type="button" className="secondary" onClick={onPerformance}>Abrir Performance</button>
      </div>}
      {selectedMetric==="programmed"?renderPeople("Alunos programados",[...programmedStudents.values()],"Nenhum aluno programado.","programmed"):null}
      {selectedMetric==="attended"?renderPeople("Atendidos",attended,"Nenhum atendimento concluído.","done"):null}
      {selectedMetric==="absent"?renderPeople("Ausências",absent,"Nenhuma ausência registrada.","absent"):null}
      {selectedMetric==="remaining"?renderPeople("Ainda faltam",remaining,"Nenhum atendimento pendente.","pending"):null}
      {selectedMetric==="sessions"?<div className="month-closing-detail-list">{monthSessionRows.map(({student,session})=><button key={student.id+session.id} onClick={()=>onStudent(student.id)}><span>{formatDate(session.date)} · {session.workoutName||"Atendimento"}</span><strong>{student.name}</strong></button>)}{!monthSessionRows.length?<p>Nenhum atendimento neste mês.</p>:null}</div>:null}
      {selectedMetric==="assessments"?<div className="month-closing-detail-list">{monthAssessmentRows.map(({student,assessment})=><button key={student.id+assessment.id} onClick={()=>onStudent(student.id,"assessments")}><span>{formatDate(assessment.date)}</span><strong>{student.name}</strong></button>)}{!monthAssessmentRows.length?<p>Nenhuma avaliação neste mês.</p>:null}</div>:null}
      {selectedMetric==="kids"?<div className="month-closing-detail-list">{(monthKidsRows??monthEvents.filter(event=>Boolean(kidsCalendarRequest(event)))).map(event=><button key={event.id} onClick={()=>kidsCalendarRequest(event)?onKids(event):onKidsModule()}><span>{formatDate(event.start.slice(0,10))} · {formatCalendarTime(event)}</span><strong>{event.summary}</strong></button>)}{monthKids===0?<p>Nenhuma aula Kids neste mês.</p>:null}</div>:null}
      {["cycling","strength","spinning"].includes(selectedMetric)&&!trainingReady?<p>{trainingMessage}</p>:["cycling","strength","spinning"].includes(selectedMetric)?<div className="month-closing-detail-list">{(selectedMetric==="cycling"?monthCycling:selectedMetric==="strength"?monthStrength:monthSpinning).map(activity=><button key={activity.id} onClick={()=>onOpenPerformanceActivity(activity)}><span>{formatDate(activity.date)}{selectedMetric==="cycling"?` · ${(activity.distanceKm||0).toLocaleString("pt-BR",{maximumFractionDigits:1})} km`:""}</span><strong>{workoutLabel(activity,activity.title||activityTodayLine(activity))}</strong></button>)}{!(selectedMetric==="cycling"?monthCycling:selectedMetric==="strength"?monthStrength:monthSpinning).length?<p>Nenhum registro neste mês.</p>:null}{selectedMetric==="cycling"?<p>Total: {outdoor.detail}</p>:selectedMetric==="spinning"?<p>{indoor.detail}</p>:null}</div>:null}
    </section>:null}

    {showMonthClosing?
      <section className="month-closing-detail panel">
        <div className="panel-head">
          <div>
            <h2>Fechamento do mês</h2>
            <p className="muted">Detalhes dos registros de {new Date(`${monthKey}-01T12:00:00`).toLocaleDateString("pt-BR",{month:"long",year:"numeric"})}.</p>
          </div>
          <button className="secondary" onClick={wide?closeDetails:()=>setShowMonthClosing(false)}>{wide?"Fechar ×":"Fechar"}</button>
        </div>
        <div className="month-closing-detail-grid">
          <article>
            <header><strong>Atendimentos</strong><b>{monthAttended}</b></header>
            <div className="month-closing-detail-list">{monthSessionRows.slice(0,6).map(({student,session})=><button key={student.id+session.id} onClick={()=>onStudent(student.id)}><span>{formatDate(session.date)}</span><strong>{student.name}</strong></button>)}</div>
            <button className="secondary compact-action" onClick={onHistory}>Abrir Histórico</button>
          </article>
          <article>
            <header><strong>Avaliações</strong><b>{monthAssessments}</b></header>
            <div className="month-closing-detail-list">{monthAssessmentRows.slice(0,6).map(({student,assessment})=><button key={student.id+assessment.id} onClick={()=>onStudent(student.id)}><span>{formatDate(assessment.date)}</span><strong>{student.name}</strong></button>)}</div>
            <button className="secondary compact-action" onClick={onAssessments}>Abrir Avaliações</button>
          </article>
          <article>
            <header><strong>Aulas Kids</strong><b>{monthKids}</b></header>
            <p className="muted">Aulas realizadas no mês pelo histórico oficial do módulo Kids.</p>
            <button className="secondary compact-action" onClick={onKidsModule}>Abrir Aulas Kids</button>
          </article>
          <article>
            <header><strong>Ciclismo</strong><b>{trainingReady?monthCycling.length:"—"}</b></header>
            <p className="muted">{trainingReady?outdoor.detail:trainingMessage}</p>
            <div className="month-closing-detail-list">{monthCycling.slice(0,5).map(activity=><button key={activity.id} onClick={()=>onOpenPerformanceActivity(activity)}><span>{formatDate(activity.date)}</span><strong>{activity.title}</strong></button>)}</div>
            <button className="secondary compact-action" onClick={onPerformance}>Abrir Performance</button>
          </article>
          <article>
            <header><strong>Musculação</strong><b>{trainingReady?monthStrength.length:"—"}</b></header>
            <div className="month-closing-detail-list">{monthStrength.slice(0,5).map(activity=><button key={activity.id} onClick={()=>onOpenPerformanceActivity(activity)}><span>{formatDate(activity.date)}</span><strong>{activity.title}</strong></button>)}</div>
            <button className="secondary compact-action" onClick={onPerformance}>Abrir Performance</button>
          </article>
          <article>
            <header><strong><Velocity57/> Spinning</strong><b>{trainingReady?monthSpinning.length:"—"}</b></header>
            <p className="muted">{trainingReady?indoor.detail:trainingMessage}</p>
            <div className="month-closing-detail-list">{monthSpinning.slice(0,5).map(activity=><button key={activity.id} onClick={()=>onOpenPerformanceActivity(activity)}><span>{formatDate(activity.date)}</span><strong>{activity.title}</strong></button>)}</div>
            <button className="secondary compact-action" onClick={onPerformance}>Abrir Performance</button>
          </article>
        </div>
      </section>
    :null}

    {showSummary?
      <section className="today-summary-detail panel">
        <div className="panel-head">
          <div>
            <h2>Atendimentos de hoje</h2>
            <p className="muted">Resumo dos alunos programados, já atendidos, pendentes e ausentes.</p>
          </div>

          <button className="secondary" onClick={wide?closeDetails:()=>setShowSummary(false)}>{wide?"Fechar ×":"Fechar"}</button>
        </div>

        <div className="today-summary-columns">
          {renderPeople("Atendidos",attended,"Nenhum atendimento concluído ainda.","done")}
          {renderPeople("Ainda faltam",remaining,"Nenhum atendimento pendente.","pending")}
          {renderPeople("Ausentes",absent,"Nenhuma ausência registrada.","absent")}
        </div>
      </section>
    :null}
  </>;
  const inlineDetails=expanded?<div key={selectedMetric||String(showSummary)} className={wide?"desk-details":"m53-details"} id="desk-home-details" data-period={isDay?"day":"month"}>{details}</div>:null;
  const [monthTarget,setMonthTarget]=useState<HTMLElement|null>(null);
  const [summaryTarget,setSummaryTarget]=useState<HTMLElement|null>(null);
  useLayoutEffect(()=>{setSummaryTarget(wide?document.getElementById("home-summary74"):null)},[wide]);
  useLayoutEffect(()=>{setMonthTarget(wide?null:document.getElementById("month-home57"))},[wide]);
  const summaryCard=(
      <section
        className="today-highlight-card today-summary-card"
      >
        <div>
          <strong><button type="button" className="home-card-title-toggle" aria-expanded={showSummary} aria-controls={wide&&showSummary?"desk-home-details":undefined} onClick={()=>{setShowMonthClosing(false);setSelectedMetric(null);setShowSummary(value=>!value);}}>{wide?<><span className="glyph58"><HomeIcon58 name="summary"/></span><span className="summary-title64">Resumo{" "}<br/>do dia</span></>:"Resumo do dia"}</button></strong>

          <span className="highlight-lines summary-metrics64">
            <small {...metricAction("programmed")}><b>{programmed}</b><span className="home-metric-label">{wide?"Programados":"alunos programados"}</span></small>
            <small {...metricAction("attended")}><b>{attended.length}</b><span className="home-metric-label">{wide?"Atendidos":"atendidos"}</span></small>
            <small {...metricAction("absent")}><b>{absent.length}</b><span className="home-metric-label">{wide?"Ausências":"ausências"}</span></small>
            <small {...metricAction("remaining")}><b>{remaining.length}</b><span className="home-metric-label">{wide?"Ainda faltam":"ainda faltam"}</span></small>
            {wide&&<small {...metricAction("workouts")} data-ride73={workouts.length?workouts[0].sport:undefined}
              aria-label={workouts.length?
                [selectedMetric==="workouts"?"Fechar meus treinos":"Abrir meus treinos",
                 workouts.length===1?"1 treino":workouts.length+" treinos",workouts[0].label,
                 workouts[0].exerciseLabel||[workouts[0].distance,workouts[0].time].filter(Boolean).join(" · ")].filter(Boolean).join(" · "):metricAction("workouts")["aria-label"]}>
              {workouts.length?<WorkoutTile73 workouts={workouts}/>:<>
                <b>{trainingReady?0:"—"}</b><span className="home-metric-label">Meus treinos</span>
                <span className="lines54" data-training72={trainingReady?"empty":"info"}>
                  <span>{trainingReady?"Nenhum treino":trainingMessage}</span>
                </span>
              </>}
            </small>}
            <DayProgress64 segments={daySegments65({
              timed,sessions,programmedStudents,attendedIds,absentIds,
              roster:event=>getCalendarEventStudents(event,students),formatCalendarTime
            })}/>
          </span>

          {kids.length===0?null:!wide?
            <div className="kids-summary63" role="group" aria-label="Aulas Kids de hoje">
              <div className="kids-heading63">Aulas Kids <span>{kids.length}</span></div>
              <div className="kids-grid63" data-count={kids.length}>
                {kids.map(({event,kids:item})=>
                  <button type="button" key={event.id} data-ball={item.category}
                    aria-label={`Abrir aula das ${formatCalendarTime(event)} · ${kidsCategoryName(item.category)}`}
                    onClick={e=>{e.stopPropagation();onKids(event);}}>
                    <b>{formatCalendarTime(event)}</b>
                    <span>{kidsCategoryName(item.category)}</span>
                  </button>
                )}
              </div>
            </div>:
            <span className="today-kids-inline kids64" role="group" aria-label="Aulas Kids de hoje">
              <span className="kids64-title"><span aria-hidden="true"/>Aulas<br/>Kids</span>
              <span className="lessons72">
              {kids.map(({event,kids:item})=>
                <span
                  className="today-kids-inline-row"
                  data-ball={item.category}
                  title={wide?event.summary:undefined}
                  aria-label={wide?formatCalendarTime(event)+" "+kidsCategoryName(item.category):undefined}
                  role="button" tabIndex={0} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();onKids(event);}}}
                  key={event.id}
                  onClick={click=>{
                    click.stopPropagation();
                    onKids(event);
                  }}
                >
                  <b>{formatCalendarTime(event)}</b>
                  <span><span className="ball72" aria-hidden="true"/><span className="prefix72">Bola </span>{categoryLabelForHome(item.category)}</span>
                </span>
              )}
              </span>
            </span>}
        </div>
      </section>
  );
  const closing=<>
      <section
        className="today-highlight-card month-closing-today-card"
      >
        <div>
          <strong><button type="button" className="home-card-title-toggle" aria-expanded={showMonthClosing} aria-controls={wide&&showMonthClosing?"desk-home-details":undefined} onClick={()=>{setShowSummary(false);setSelectedMetric(null);setShowMonthClosing(value=>!value);}}>{wide&&<MiniDate58 date={new Date(monthKey+"-01T12:00:00")} monthOnly/>}{wide?<span className="month-title74">Fechamento<br/>do mês</span>:"Fechamento do mês"}</button></strong>
          <span className="highlight-lines">
            <small {...metricAction("sessions")}><b>{monthAttended}</b><span className="home-metric-label">atendimentos</span></small>
            <small {...metricAction("assessments")}><b>{monthAssessments}</b><span className="home-metric-label">avaliações</span></small>
            <small {...metricAction("kids")}><b>{monthKids}</b><span className="home-metric-label">aulas Kids</span></small>
            <small {...metricAction("strength")}><b>{trainingReady?monthStrength.length:"—"}</b><span className="home-metric-label">musculação</span></small>
            {([["cycling",outdoor],["spinning",indoor]] as const).map(([id,card])=>
              <small key={id} {...metricAction(id)} data-sport57={id}>
                <b>{trainingReady?card.count:"—"}</b><span className="home-metric-label">{id==="spinning"?<Velocity57/>:"🚴"} {card.title}
                <span className="home-metric-distance"><b>{trainingReady?card.detail.replace(" no total",""):"—"}</b></span></span>
              </small>)}
          </span>
        </div>
      </section>


      {!isDay?inlineDetails:null}
  </>;
  return <>
    <div className="today-highlight-grid todoist-home-grid">

      {!wide?<MiniMonthCalendar onSelect={onAgenda} notes={notes}/>:null}

      {!wide&&(desktop?(()=>{const slot=document.getElementById("home-desktop-commitments");return slot?createPortal(commitmentsCard,slot):null;})():commitmentsReady?(()=>{const slot=document.getElementById("home-desktop-commitments");return slot?createPortal(commitmentsCard,slot):null;})():null)}

      {wide&&summaryTarget?createPortal(summaryCard,summaryTarget):summaryCard}


      {trainingStatus==="error"&&<div role="status" style={{gridColumn:"1 / -1"}}><button type="button" className="secondary compact-action" onClick={retryTraining}>Tentar carregar treinos</button></div>}
      {isDay?inlineDetails:null}
      {wide?closing:monthTarget?createPortal(closing,monthTarget):null}
      {!wide&&<button
        className={`today-highlight-card performance-today-card ${performanceActivities.length?"":"performance-today-empty"}`}
        onClick={onPerformance}
      >
        <div>
          <strong>Treino do dia</strong>
          {trainingReady&&performanceActivities.length?
            <span className="performance-today-list">
              {performanceActivities.map(activity=>
                <span className="performance-today-row" key={activity.id} role="button" tabIndex={0} onClick={event=>{event.stopPropagation();onOpenPerformanceActivity(activity);}} onKeyDown={event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();event.stopPropagation();onOpenPerformanceActivity(activity);}}}>
                  <b style={{fontWeight:400}}>{workoutLabel(activity,activityTodayLine(activity))}</b>
                </span>
              )}
            </span>
          :<span className="empty-training64">{trainingReady?"Nenhum treino pessoal registrado hoje.":trainingMessage}</span>}
        </div>
      </button>}

    </div>


  </>;
}

function MiniMonthCalendar({onSelect,notes,wide=false}:{wide?:boolean;onSelect:(date:string)=>void;notes:DmpNote[]}){
  const todoistDates=todoistCalendarDates(notes);
  const now=new Date();
  const [cursor,setCursor]=useState(()=>new Date(now.getFullYear(),now.getMonth(),1));
  const [eventData,setEventData]=useState<import("@/types/kids").KidsEvent[]>([]);
  const [selectedDate,setSelectedDate]=useState<string|null>(null);
  const year=cursor.getFullYear();
  const month=cursor.getMonth();
  // Calendário da Home em ordem brasileira de trabalho: segunda a domingo.
  const first=(new Date(year,month,1).getDay()+6)%7;
  const days=new Date(year,month+1,0).getDate();

  useEffect(()=>{
    let cancelled=false;
    parallelRead("/api/kids")
      .then(response=>response.ok?response.json():Promise.reject())
      .then(raw=>{
        if(cancelled)return;
        const data=normalizeKidsData(raw?.data??raw);
        const source=(data?.events||[]).filter(event=>event.status!=="CANCELLED");

        // Um evento de um dia mantém sua identidade, mesmo com nome/ano repetidos.
        // Intervalos multi-dia preservam a seleção legada do menor intervalo válido.
        const unique=new Map<string,typeof source[number]>();
        const span=(event:typeof source[number])=>{
          const startDate=event.startDate;
          const endDate=event.endDate||event.startDate;
          if(!/^\d{4}-\d{2}-\d{2}$/.test(startDate)||!/^\d{4}-\d{2}-\d{2}$/.test(endDate))return Number.POSITIVE_INFINITY;
          const a=new Date(`${startDate}T12:00:00`).getTime();
          const b=new Date(`${endDate}T12:00:00`).getTime();
          if(!Number.isFinite(a)||!Number.isFinite(b)||b<a)return Number.POSITIVE_INFINITY;
          return Math.floor((b-a)/86400000)+1;
        };

        source.forEach(event=>{
          const singleDay=!event.endDate||event.endDate===event.startDate;
          const key=singleDay?`single|${event.id}`:`${normalizeName(event.name)}|${event.year||event.startDate.slice(0,4)}`;
          const previous=unique.get(key);
          if(!previous||span(event)<span(previous))unique.set(key,event);
        });

        setEventData([...unique.values()]);
      })
      .catch(()=>{if(!cancelled)setEventData([]);});

    return()=>{cancelled=true;};
  },[]);

  const eventsByDate=new Map<string,typeof eventData>();

  eventData.forEach(event=>{
    const startDate=event.startDate;
    const endDate=event.endDate||event.startDate;
    if(!/^\d{4}-\d{2}-\d{2}$/.test(startDate)||!/^\d{4}-\d{2}-\d{2}$/.test(endDate))return;

    const start=new Date(`${startDate}T12:00:00`);
    const finish=new Date(`${endDate}T12:00:00`);
    if(Number.isNaN(start.getTime())||Number.isNaN(finish.getTime())||finish<start)return;

    // Protecao: um registro anormalmente longo nao colore o mes inteiro.
    const length=Math.floor((finish.getTime()-start.getTime())/86400000)+1;
    if(length>7){
      const list=eventsByDate.get(startDate)||[];
      eventsByDate.set(startDate,[...list,event]);
      return;
    }

    const current=new Date(start);
    while(current<=finish){
      const key=localDateKey(current);
      const list=eventsByDate.get(key)||[];
      eventsByDate.set(key,[...list,event]);
      current.setDate(current.getDate()+1);
    }
  });

  const selectedEvents=selectedDate?(eventsByDate.get(selectedDate)||[]):[];

  return <article className="mini-month">
    <div className="mini-month-nav">
      <button onClick={()=>{setSelectedDate(null);setCursor(new Date(year,month-1,1));}}>‹</button>
      {wide?<CalendarMonth58 cursor={cursor}/>:(<strong>{cursor.toLocaleDateString("pt-BR",{month:"long",year:"numeric"})}</strong>)}
      <button onClick={()=>{setSelectedDate(null);setCursor(new Date(year,month+1,1));}}>›</button>
    </div>
    <div className="mini-month-actions"><button className="mini-month-today" onClick={()=>{setSelectedDate(null);setCursor(new Date(now.getFullYear(),now.getMonth(),1));onSelect(today());}}>Hoje</button><button type="button" className="mini-month-agenda" onClick={()=>onSelect(selectedDate||today())}>Agenda</button></div>
    <div className="mini-month-week"><b>S</b><b>T</b><b>Q</b><b>Q</b><b>S</b><b>S</b><b>D</b></div>
    <div className="mini-month-days">
      {Array.from({length:first},(_,index)=><i key={`e-${index}`}/>)}
      {Array.from({length:days},(_,index)=>{
        const day=index+1;
        const value=`${year}-${String(month+1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
        const hasEvent=eventsByDate.has(value);
        const isToday=value===today();
        const hasTodoist=todoistDates.has(value);
        const className=[isToday?"today":"",hasEvent?"event-day":"",hasTodoist?"todoist-day":"",selectedDate===value?"event-selected":""].filter(Boolean).join(" ");
        return <button
          key={day}
          className={className}
          title={[...(eventsByDate.get(value)||[]).map(event=>event.name),...(todoistDates.get(value)||[]).map(title=>`Todoist: ${title}`)].join(" · ")||undefined}
          onClick={()=>{
            if(hasEvent){setSelectedDate(value);return;}
            setSelectedDate(null);
            onSelect(value);
          }}
        >{day}{hasTodoist?<span className="todoist-date-marker" aria-label="Compromisso Todoist"/>:null}</button>;
      })}
    </div>
    {selectedDate&&selectedEvents.length?
      <div className="mini-month-event-detail">
        <div className="mini-month-event-detail-head">
          <strong>{formatDate(selectedDate)}</strong>
          <button onClick={()=>setSelectedDate(null)}>×</button>
        </div>
        {selectedEvents.map(event=>
          <button key={event.id} className="mini-month-event-detail-item" onClick={()=>onSelect(selectedDate)}>
            <span/>
            <div>
              <strong>{event.name}</strong>
              {event.description?<small>{event.description}</small>:null}
            </div>
          </button>
        )}
      </div>
    :null}
  </article>;
}
function DesktopAgendaRail({events,students,onOpenAgenda,onOpenStudent,onRefresh}:{events:CalendarEvent[];students:Student[];onOpenAgenda:(date:string)=>void;onOpenStudent:(id:string)=>void;onRefresh:()=>void}){
  const [addingEvent,setAddingEvent]=useState<CalendarEvent|null>(null);
  const [appointment,setAppointment]=useState<CalendarEvent|null>(null);
  const [selectedFixed,setSelectedFixed]=useState<FixedOccurrence|null>(null);
  const [showEncaixe,setShowEncaixe]=useState(false);
  const [desktop,setDesktop]=useState(false);
  useEffect(()=>{const media=window.matchMedia("(min-width:901px)");const update=()=>setDesktop(media.matches);update();media.addEventListener("change",update);return()=>media.removeEventListener("change",update);},[]);
  const fixedState=useFixedAppointments(desktop);
  const now=Date.now();
  const todayKey=localDay();
  const tomorrowDate=new Date(`${todayKey}T12:00:00Z`);
  tomorrowDate.setUTCDate(tomorrowDate.getUTCDate()+1);
  const tomorrowKey=tomorrowDate.toISOString().slice(0,10);
  const dateOf=(event:CalendarEvent)=>event.allDay?event.start.slice(0,10):localDay(new Date(event.start));
  const lastDate=events.reduce((last,event)=>dateOf(event)>last?dateOf(event):last,tomorrowKey);
  const own=desktop?fixedOccurrences(fixedState.data,todayKey,lastDate):[];
  const ownById=new Map(own.map(o=>[o.id,o]));
  const combined:CalendarEvent[]=[...events,...own.map(o=>({id:o.id,summary:o.title,start:o.start,end:o.end,description:o.notes}))];
  const upcoming=combined.filter(event=>{
    const date=dateOf(event);
    if(date<todayKey)return false;
    if(date>todayKey||event.allDay)return true;
    return new Date(event.end||event.start).getTime()>now;
  }).sort((a,b)=>Date.parse(a.start)-Date.parse(b.start)||a.id.localeCompare(b.id));
  // Keep the original occurrence for editing. Only project visible participants in this rail.
  const peopleByEvent=new Map<CalendarEvent,Student[]>();
  const visibleUpcoming=upcoming.filter(event=>{
    if(ownById.has(event.id)||kidsCalendarRequest(event))return true;
    const roster=getCalendarEventStudents(event,students);
    if(!roster.length)return true;
    const day=dateOf(event);
    const visible=roster.filter(student=>!student.sessions.some(session=>
      session.source==="ABSENCE"&&session.date===day&&session.calendarEvent?.id===event.id
    ));
    peopleByEvent.set(event,visible);
    return visible.length>0;
  });
  const hasToday=visibleUpcoming.some(event=>dateOf(event)===todayKey);
  const timeOf=(value:string)=>new Date(value).toLocaleTimeString("pt-BR",{timeZone:"America/Sao_Paulo",hour:"2-digit",minute:"2-digit"});
  let previousDate="";

  return <>
    <aside className={`desktop-agenda-rail ${agendaRail.rail}`} aria-label="Próximos horários">
      <span className="rail-resize-handle" onPointerDown={event=>beginPanelResize(event,"rail")}/>
      <div className={`agenda-rail-scroll ${agendaRail.scroll}`}>
        {!hasToday?<div className="agenda-rail-day agenda-rail-day-empty"><span><HomeIcon58 name="today"/>Hoje</span><strong>{railDate(todayKey)}</strong><button className="agenda-rail-encaixe" onClick={()=>setShowEncaixe(true)}>+ Encaixe</button></div>:null}
        {visibleUpcoming.length?visibleUpcoming.map(event=>{
          const fixed=ownById.get(event.id);
          const kids=fixed?null:kidsCalendarRequest(event);
          const people=peopleByEvent.get(event)??[];
          const date=dateOf(event);
          const changed=date!==previousDate;
          previousDate=date;
          const dayLabel=date===todayKey?"Hoje":date===tomorrowKey?"Amanhã":"Dia seguinte";
          const kind=kids?"kids":people.length?"personal":"appointment";
          const time=event.allDay?"Dia todo":timeOf(event.start);
          const duration=event.allDay?"Dia inteiro":`${time}–${timeOf(event.end||event.start)}`;
          const open=()=>{if(fixed){setSelectedFixed(fixed);return;}if(kids){onOpenAgenda(date);return;}if(people.length){event.allDay?onOpenAgenda(date):setAddingEvent(event);return;}setAppointment(event);};
          return <section className={`agenda-rail-group ${agendaRail.group}`} key={event.id}>
            {changed?<div className="agenda-rail-day">{date===todayKey?<span><HomeIcon58 name="today"/>{dayLabel}</span>:<span>{dayLabel}</span>}<strong>{railDate(date)}</strong>{date===todayKey?<button className="agenda-rail-encaixe" onClick={()=>setShowEncaixe(true)}>+ Encaixe</button>:null}</div>:null}
            <article className={agendaRail.card} data-kind={kind} data-category={kids?.category.toLowerCase()} data-event-id={event.id} onClick={open}>
              <button type="button" className={agendaRail.open} aria-label={`Abrir ${people.length?"aula de "+people.map(s=>s.name).join(", "):event.summary}, ${duration}`} onClick={e=>{e.stopPropagation();open();}}/>
              <time className={agendaRail.time} dateTime={event.start}>{time}</time>
              <div className={agendaRail.content}>
                {people.length?people.map(student=><button type="button" className={agendaRail.student} key={student.id} onClick={e=>{e.stopPropagation();onOpenStudent(student.id);}} title={`Abrir Dashboard de ${student.name}`}>{student.name}</button>):<><strong className={agendaRail.title}>{event.summary}</strong><small className={agendaRail.meta}>{kind==="appointment"?<HomeIcon name="agenda"/>:null}{fixed?"Compromisso fixo":kids?"Aula Kids":"Compromisso"} · {duration}</small></>}
              </div>
            </article>
          </section>;
        }):<p>Nenhum próximo compromisso.</p>}
        {fixedState.error?<small role="status" className={agendaRail.error}>Compromissos fixos: {fixedState.error}</small>:null}
      </div>
    </aside>
    {addingEvent?<AddStudentsToCalendarEventModal event={addingEvent} students={students} onClose={()=>setAddingEvent(null)} onSaved={()=>{setAddingEvent(null);onRefresh();}}/>:null}
    {appointment?<CalendarAppointmentDetails event={appointment} onClose={()=>setAppointment(null)} onSaved={onRefresh}/>:null}
    {selectedFixed?<div className={agendaRail.fixedManager}><FixedAppointmentsManager anchor={selectedFixed.date} events={events} selection={selectedFixed} onSelectionClose={()=>setSelectedFixed(null)}/></div>:null}
    {showEncaixe?<GoogleEventForm students={students} onClose={()=>setShowEncaixe(false)} onSaved={()=>{setShowEncaixe(false);onRefresh();}}/>:null}
  </>;
}

function beginPanelResize(event:any,panel:"sidebar"|"rail"){
  event.preventDefault();
  const move=(pointer:PointerEvent)=>{const width=panel==="sidebar"?pointer.clientX:window.innerWidth-pointer.clientX;const bounded=Math.max(panel==="sidebar"?205:260,Math.min(panel==="sidebar"?360:480,width));document.documentElement.style.setProperty(panel==="sidebar"?"--dmp-sidebar-width":"--dmp-agenda-rail-width",`${bounded}px`);localStorage.setItem(`dmp_${panel}_width`,String(bounded));};
  const stop=()=>{window.removeEventListener("pointermove",move);window.removeEventListener("pointerup",stop);};
  window.addEventListener("pointermove",move);window.addEventListener("pointerup",stop);
}

function MobileQuickActions({onClose,onNavigate}:{onClose:()=>void;onNavigate:(target:"extra"|"receive"|"students"|"kids")=>void}){
  return <div className="mobile-actions-backdrop" onClick={onClose}><section className="mobile-actions-sheet" onClick={event=>event.stopPropagation()}><div><strong>Ações rápidas</strong><button onClick={onClose}>×</button></div><button className="primary" onClick={()=>onNavigate("extra")}>💸 Lançar gasto extra</button><button onClick={()=>onNavigate("receive")}>💰 Registrar recebimento</button><button onClick={()=>onNavigate("students")}>✍ Registrar treino ou presença</button><button onClick={()=>onNavigate("kids")}>🎾 Abrir Aulas Kids</button></section></div>;
}
function kidsCategoryName(category:KidsCategory){return category==="RED"?"Bola vermelha":category==="ORANGE"?"Bola laranja":category==="GREEN"?"Bola verde":"Bola amarela";}
function Header({title,back,titleClassName}:{title:string;back?:()=>void;titleClassName?:string}) { return <PageHeader title={title} back={back} titleClassName={titleClassName}/>; }

function StudentProfileIdentity({student, tab, setTab, reports, side, children, ...actions}:{
  side?: React.ReactNode;
  children?: React.ReactNode;
  student: Student;
  tab: StudentTab;
  setTab: (value:StudentTab) => void;
  onBack?: () => void;
  onEdit: () => void;
  onRegisterWorkout: () => void;
  onRegisterAttendance: () => void;
  reports: React.ReactNode;
}) {
  const startDate = studentStartDateDisplay(student.startDate);
  const months = startDate ? monthsSince(student.startDate) : null;
  const pause = pauseLabel(student);
  return <NotebookHeader76 {...actions}
    side={side}
    avatar={<StudentPhoto82 key={student.id} studentId={student.id} name={student.name} compact={!side}/>}
    name={student.name}
    active={!pause && student.status === "ACTIVE"}
    status={pause || (student.status === "ACTIVE" ? "Ativo" : "Inativo")}
    age={calculateAge(student.birthDate)}
    date={startDate || ""}
    duration={months === null ? "" : formatMonths(months)}
    schedule={student.trainingSchedule}
    frequency={student.weeklyFrequency}
    whatsapp={whatsappLink(student.phone)}
    area={tab}
    onArea={setTab}
    reports={<>
      {reports}
      <EvolutionReport key={student.id} students={[student]} initialStudent={student.id}/>
      <AnnualReview key={"annual-" + student.id} student={student}/>
    </>}
  >{children}</NotebookHeader76>;
}

function normalizeStudentFinanceName(value:string){
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9 ]/g," ").replace(/\s+/g," ").trim();
}

function studentFinanceInvoices(finance:FinanceData|null,student:Student){
  if(!finance)return [] as FinanceData["personalInvoices"];
  const normalizedName=normalizeStudentFinanceName(student.name);
  const matches=finance.personalInvoices.filter(invoice=>
    invoice.studentId===student.id||(!invoice.studentId&&normalizeStudentFinanceName(invoice.studentName)===normalizedName)
  );
  const visible=matches.filter(invoice=>{
    if(!invoice.excludedFromTotals)return true;
    if(!invoice.payments?.length)return false;
    return !matches.some(other=>other.id!==invoice.id&&!other.excludedFromTotals&&other.competence===invoice.competence);
  });
  const seen=new Set<string>();
  return visible.filter(invoice=>{if(seen.has(invoice.id))return false;seen.add(invoice.id);return true;}).sort((a,b)=>b.competence.localeCompare(a.competence));
}

function useStudentFinanceSnapshot(student:Student){
  const [finance,setFinance]=useState<FinanceData|null>(null);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  async function reload(){
    setLoading(true);setError("");
    const local=loadFinanceData(emptyFinanceView);
    setFinance(local);
    try{
      const cloud=await fetchFinanceCloud(emptyFinanceView);
      if(cloud)setFinance(cloud);
    }catch{
      // No localhost, a API pode não ter acesso ao banco da produção.
      // Mantém o mesmo fallback local já usado pelo Financeiro geral.
      setFinance(local);
    }finally{setLoading(false);}
  }
  useEffect(()=>{void reload();},[student.id,student.name]);
  return {finance,setFinance,loading,error,reload,invoices:studentFinanceInvoices(finance,student)};
}

function formatStudentMoney(value:number){return Number(value||0).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});}
function financePaid(invoice:FinanceData["personalInvoices"][number]){return invoice.payments.reduce((sum,payment)=>sum+Number(payment.amount||0),0);}
function financeRemaining(invoice:FinanceData["personalInvoices"][number]){return Math.max(0,Number(invoice.expectedAmount||0)-financePaid(invoice));}
function financeMonthLabel(value:string){if(!/^\d{4}-\d{2}$/.test(value))return value;return new Date(`${value}-01T12:00:00`).toLocaleDateString("pt-BR",{month:"long",year:"numeric"});}
function financeCalendarCompetence(){return today().slice(0,7);}
function financeInvoiceDueDate(invoice:FinanceData["personalInvoices"][number]){
  const match=invoice.competence.match(/^(\d{4})-(\d{2})$/);
  if(!match)return "";
  const year=Number(match[1]);const month=Number(match[2]);
  const lastDay=new Date(year,month,0).getDate();
  const day=Math.min(Math.max(1,Number(invoice.dueDay)||1),lastDay);
  return `${match[1]}-${match[2]}-${String(day).padStart(2,"0")}`;
}
function financeDashboardDueLabel(invoice:FinanceData["personalInvoices"][number],remaining:number){
  const dueDate=financeInvoiceDueDate(invoice);
  if(!dueDate)return "Vencimento não informado";
  if(remaining<=0)return `Vencimento ${formatDate(dueDate)}`;
  return dueDate<today()?`Vencido em ${formatDate(dueDate)}`:`Vence em ${formatDate(dueDate)}`;
}
function daysSinceDate(value:string){if(!value)return null;return Math.max(0,Math.floor((new Date(`${today()}T12:00:00`).getTime()-new Date(`${value}T12:00:00`).getTime())/86400000));}
function studentMonthKeys(count=6){const [year,month]=today().slice(0,7).split("-").map(Number);return Array.from({length:count},(_,index)=>{const date=new Date(year,month-1-(count-1-index),1);return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}`;});}
function shortMonthLabel(value:string){return new Date(`${value}-01T12:00:00`).toLocaleDateString("pt-BR",{month:"short"}).replace(".","");}
function assessmentNumber(value:number|null|undefined){return value===null||value===undefined||!Number.isFinite(Number(value))?null:Number(value);}
function signedAssessmentDelta(current:number|null|undefined,previous:number|null|undefined,suffix:string){const a=assessmentNumber(current),b=assessmentNumber(previous);if(a===null||b===null)return null;const diff=a-b;return `${diff>0?"+":""}${diff.toLocaleString("pt-BR",{maximumFractionDigits:1})}${suffix}`;}

function StudentMiniLineChart({title,unit,series}:{title:string;unit:string;series:{label:string;value:number}[]}){
  if(series.length<2)return <article className="student-trend-card student-trend-empty"><div><span>{title}</span><strong>Histórico insuficiente</strong>{series.length===1?<small className="desk-only">{series[0].label} · {series[0].value.toLocaleString("pt-BR")}{unit}</small>:null}</div><small>São necessárias pelo menos 2 avaliações.</small></article>;
  const values=series.map(item=>item.value);const min=Math.min(...values),max=Math.max(...values);const range=Math.max(.0001,max-min);
  const points=series.map((item,index)=>{const x=series.length===1?50:(index/(series.length-1))*100;const y=84-((item.value-min)/range)*64;return `${x},${y}`;}).join(" ");
  const latest=series[series.length-1];
  return <article className="student-trend-card"><div className="student-trend-card-head"><span>{title}</span><strong>{latest.value.toLocaleString("pt-BR",{maximumFractionDigits:1})}{unit}</strong></div><svg className="student-mini-line" viewBox="0 0 100 92" preserveAspectRatio="none" aria-hidden="true"><polyline points={points}/>{series.map((item,index)=>{const x=series.length===1?50:(index/(series.length-1))*100;const y=84-((item.value-min)/range)*64;return <circle key={item.label} cx={x} cy={y} r="2.1"/>;})}</svg><div className="student-trend-labels"><small>{series[0].label}</small><small>{latest.label}</small></div></article>;
}

function StudentTrainingBars({student}:{student:Student}){
  const keys=studentMonthKeys(6);
  const data=keys.map(key=>({key,label:shortMonthLabel(key),value:student.sessions.filter(session=>session.source!=="ABSENCE"&&session.date.slice(0,7)===key).length}));
  const max=Math.max(1,...data.map(item=>item.value));
  return <article className="student-training-chart"><div className="student-chart-head"><div><span>Ritmo de treinamento</span><strong>Últimos 6 meses</strong></div><small>{data.reduce((sum,item)=>sum+item.value,0)} sessões</small></div><div className="student-training-bars">{data.map(item=><div key={item.key}><b>{item.value}</b><span><i style={{height:`${Math.max(6,(item.value/max)*100)}%`}}/></span><small>{item.label}</small></div>)}</div></article>;
}

function StudentQuickNotes({student,onStudentUpdate}:{student:Student;onStudentUpdate:(student:Student)=>void}){
  const [editing,setEditing]=useState(false);const [value,setValue]=useState(student.notes||"");
  useEffect(()=>{if(!editing)setValue(student.notes||"");},[student.id,student.notes,editing]);
  function save(){onStudentUpdate({...student,notes:value.trim(),notesUpdatedAt:new Date().toISOString()});setEditing(false);}
  return <section className="student-quick-notes"><div className="student-section-title"><div><span>OBSERVAÇÕES RÁPIDAS</span><h3>O que eu preciso lembrar sobre este aluno?</h3></div>{editing?<div><button className="secondary" onClick={()=>{setValue(student.notes||"");setEditing(false);}}>Cancelar</button><button className="primary" onClick={save}>Salvar</button></div>:<button className="secondary" onClick={()=>setEditing(true)}>✎ Editar</button>}</div>{editing?<textarea autoFocus rows={4} value={value} onChange={event=>setValue(event.target.value)} placeholder="Ex.: viaja na próxima semana, objetivo de prova, preferência de exercício, recado para o próximo atendimento..."/>:<div className={`student-quick-note-body ${student.notes?"":"empty"}`}><strong>{student.notes||"Nenhuma observação rápida registrada."}</strong><small>{student.notesUpdatedAt?`Atualizado em ${new Date(student.notesUpdatedAt).toLocaleString("pt-BR")}`:"Use este espaço para recados operacionais do dia a dia."}</small></div>}</section>;
}

function StudentDashboardTimeline({student,invoices}:{student:Student;invoices:FinanceData["personalInvoices"]}){
  const items=[
    ...student.sessions.map(session=>({id:`session-${session.id}`,date:session.date,at:session.finishedAt||session.startedAt||`${session.date}T12:00:00`,icon:session.source==="ABSENCE"?"○":"🏋️",title:session.source==="ABSENCE"?"Ausência registrada":session.workoutName||"Treino registrado",detail:session.focus||session.notes||"Sessão de treinamento"})),
    ...student.assessments.map(assessment=>({id:`assessment-${assessment.id}`,date:assessment.date,at:`${assessment.date}T13:00:00`,icon:"📏",title:"Avaliação física",detail:assessment.weight?`Peso ${Number(assessment.weight).toLocaleString("pt-BR",{maximumFractionDigits:1})} kg`:"Avaliação registrada"})),
    ...invoices.flatMap(invoice=>invoice.payments.map(payment=>({id:`payment-${invoice.id}-${payment.id}`,date:payment.date,at:`${payment.date}T14:00:00`,icon:"💰",title:"Pagamento recebido",detail:`${formatStudentMoney(payment.amount)} · ${financeMonthLabel(invoice.competence)}`})))
  ].sort((a,b)=>b.at.localeCompare(a.at)).slice(0,8);
  return <section className="student-timeline-panel"><div className="student-section-title"><div><span>LINHA DO TEMPO</span><h3>Últimas movimentações</h3></div></div>{items.length?<div className="student-timeline-list">{items.map(item=><article key={item.id}><span>{item.icon}</span><div><strong>{item.title}</strong><small>{formatDate(item.date)} · {item.detail}</small></div></article>)}</div>:<div className="student-empty-soft">Ainda não há movimentações registradas para este aluno.</div>}</section>;
}

function StudentDashboardComplete({student,allStudents,onOpen,onReport,onStudentUpdate,consultation}:{consultation?:React.ReactNode;student:Student;allStudents:Student[];onOpen:(tab:StudentTab)=>void;onReport:()=>void;onStudentUpdate:(student:Student)=>void}) {
  const monthKey=today().slice(0,7);
  const monthSessions=student.sessions.filter(session=>session.date.slice(0,7)===monthKey&&session.source!=="ABSENCE");
  const monthAbsences=student.sessions.filter(session=>session.date.slice(0,7)===monthKey&&session.source==="ABSENCE");
  const latestSession=student.sessions.filter(session=>session.source!=="ABSENCE").slice().sort((a,b)=>b.date.localeCompare(a.date))[0];
  const sortedAssessments=student.assessments.slice().sort((a,b)=>b.date.localeCompare(a.date));
  const latestAssessment=sortedAssessments[0];const previousAssessment=sortedAssessments[1];
  const workouts=getStudentWorkoutEntries(student);
  const workoutLabel=workouts.length?workouts.map(entry=>entry.slot).join(" · "):"Sem ficha";
  const workoutDetail=workouts.length?`${workouts.reduce((total,entry)=>total+entry.workout.exercises.length,0)} exercícios nas fichas ativas`:"Nenhum treino montado";
  const attendanceBase=monthSessions.length+monthAbsences.length;
  const attendanceRate=attendanceBase?Math.round((monthSessions.length/attendanceBase)*100):null;
  const assessmentAge=latestAssessment?daysSinceDate(latestAssessment.date):null;
  const financeState=useStudentFinanceSnapshot(student);
  const calendarCompetence=financeCalendarCompetence();
  const currentInvoice=financeState.invoices.find(invoice=>invoice.competence===calendarCompetence)||null;
  const latestFinanceInvoice=financeState.invoices[0]||null;
  const hasFinanceReference=student.financialActive===true||Boolean(latestFinanceInvoice);
  const paidCurrent=currentInvoice?financePaid(currentInvoice):0;const remainingCurrent=currentInvoice?financeRemaining(currentInvoice):0;
  const assessmentChronological=student.assessments.slice().sort((a,b)=>a.date.localeCompare(b.date)).slice(-6);
  const weightSeries=assessmentChronological.flatMap(item=>{const value=assessmentNumber(item.weight);return value===null?[]:[{label:formatDate(item.date),value}];});
  const fatSeries=assessmentChronological.flatMap(item=>{const value=assessmentNumber(item.bodyFatPercent);return value===null?[]:[{label:formatDate(item.date),value}];});
  const leanSeries=assessmentChronological.flatMap(item=>{const value=assessmentLeanMassKg(item);return value===null?[]:[{label:formatDate(item.date),value}];});
  if(consultation){
    const validity=workouts.flatMap(({slot,workout})=>{
      const v=workoutValidityInfo(student,workout);
      return v.status==="NONE"?[]:[slot+" · "+v.label];
    });
    const financialValue=financeState.loading?"Carregando…":currentInvoice?formatStudentMoney(currentInvoice.expectedAmount):hasFinanceReference?"Sem lançamento no mês":"Sem cobrança";
    const financialDetail=financeState.loading?null:currentInvoice?<><b>{remainingCurrent>0?(paidCurrent>0?formatStudentMoney(remainingCurrent)+" em aberto":"Em aberto"):"Pago"}</b> · {financeDashboardDueLabel(currentInvoice,remainingCurrent)}{paidCurrent>0 && " · "+formatStudentMoney(paidCurrent)+" recebido"}</>:latestFinanceInvoice?"Último vínculo: "+financeMonthLabel(latestFinanceInvoice.competence)+" · "+formatStudentMoney(latestFinanceInvoice.expectedAmount):student.financialActive?financeMonthLabel(calendarCompetence):"Financeiro não ativado no cadastro";
    return <>
      <Overview82 student={student} months={studentMonthKeys(12)} today={today()} onOpen={onOpen} entries={[
        {area:"workouts",title:"Treino atual",value:workoutLabel,detail:workouts.length?[workoutDetail,...validity].join(" · "):<b>Ver fichas →</b>},
        {area:"assessments",title:"Última avaliação",value:latestAssessment?formatDate(latestAssessment.date):"Sem avaliação",detail:latestAssessment?(assessmentAge===0?"Hoje":assessmentAge===1?"Ontem":"Há "+assessmentAge+" dias")+" · "+student.assessments.length+" no histórico":"Abrir avaliações →"},
        {area:"finance",title:"Financeiro",value:financialValue,detail:financialDetail}
      ]}/>
      {consultation}
      <section className="student-dashboard-analytics">
        <div className="student-section-title"><h3>Evolução das avaliações</h3></div>
        <div className="student-assessment-trends">
          <StudentMiniLineChart title="Peso" unit=" kg" series={weightSeries}/>
          <StudentMiniLineChart title="Gordura corporal" unit="%" series={fatSeries}/>
          <StudentMiniLineChart title="Massa magra (kg)" unit=" kg" series={leanSeries}/>
        </div>
      </section>
      <StudentDashboardTimeline student={student} invoices={financeState.invoices}/>
    </>;
  }
  const shareSummary=()=>void shareStudentSummary(student,allStudents);
  return <section className="student-dashboard-stage-one student-dashboard-complete">
    <div className="student-dashboard-stage-head"><div><span>DASHBOARD DO ALUNO</span><h2>Visão geral</h2></div><button className="primary" onClick={shareSummary}>WhatsApp resumo</button><button type="button" className="secondary" onClick={onReport}>🖨️ Relatório</button></div>
    <div className="student-dashboard-quick-grid">
      <button type="button" className="student-dashboard-quick-card" onClick={()=>onOpen("history")}><span>Treinos no mês<small className="desk-only">{financeMonthLabel(monthKey)}</small></span><strong>{monthSessions.length}</strong><small className="desk-only">{monthAbsences.length} ausência{monthAbsences.length===1?"":"s"} · {attendanceRate===null?"Sem base":`${attendanceRate}% de presença`}</small><small>{latestSession?`Último: ${formatDate(latestSession.date)}`:"Nenhum treino registrado"}</small></button>
      <button type="button" className="student-dashboard-quick-card" onClick={()=>onOpen("workouts")}><span>Treino atual</span><strong>{workoutLabel}</strong><small>{workoutDetail}</small><small className="desk-only">{workouts.map(({workout,slot})=>{const v=workoutValidityInfo(student,workout);return v.status==="NONE"?null:<span key={slot}>{slot} · {v.label} </span>})}</small></button>
      <button type="button" className="student-dashboard-quick-card" onClick={()=>onOpen("assessments")}><span>Última avaliação</span><strong>{latestAssessment?formatDate(latestAssessment.date):"Sem avaliação"}</strong><small>{latestAssessment?`${assessmentAge} dias atrás · ${student.assessments.length} no histórico`:"Clique para abrir Avaliações"}</small></button>
    </div>

    <StudentProfileCare student={student}/>

    <div className="student-dashboard-status-grid">
      <button className="student-status-card" onClick={()=>onOpen("history")}><span>CONSISTÊNCIA DO MÊS</span><strong>{attendanceRate===null?"Sem base":`${attendanceRate}%`}</strong><small>{monthSessions.length} treino{monthSessions.length===1?"":"s"}{monthAbsences.length?` · ${monthAbsences.length} ausência${monthAbsences.length===1?"":"s"}`:" · sem ausência registrada"}</small></button>
      <button className="student-status-card" onClick={()=>onOpen("assessments")}><span>EVOLUÇÃO DA AVALIAÇÃO</span><strong>{latestAssessment?`${assessmentAge} dias desde a última`:"Sem avaliação"}</strong><small>{latestAssessment&&previousAssessment?[signedAssessmentDelta(latestAssessment.weight,previousAssessment.weight," kg")&&`Peso ${signedAssessmentDelta(latestAssessment.weight,previousAssessment.weight," kg")}`,signedAssessmentDelta(latestAssessment.bodyFatPercent,previousAssessment.bodyFatPercent," pp")&&`Gordura ${signedAssessmentDelta(latestAssessment.bodyFatPercent,previousAssessment.bodyFatPercent," pp")}`].filter(Boolean).join(" · ")||"Sem métricas comparáveis":"Clique para consultar o histórico"}</small></button>
      <button className="student-status-card" onClick={()=>onOpen("finance")}><span>FINANCEIRO ATUAL</span>{currentInvoice?<b className="desk-only">{formatStudentMoney(currentInvoice.expectedAmount)}</b>:null}<strong>{financeState.loading?"Carregando...":currentInvoice?remainingCurrent>0?`${formatStudentMoney(remainingCurrent)} em aberto`:"Pago":hasFinanceReference?"Sem lançamento no mês":"Sem cobrança"}</strong><small>{currentInvoice?`${financeDashboardDueLabel(currentInvoice,remainingCurrent)} · ${formatStudentMoney(paidCurrent)} recebido`:latestFinanceInvoice?`Último vínculo: ${financeMonthLabel(latestFinanceInvoice.competence)} · ${formatStudentMoney(latestFinanceInvoice.expectedAmount)}`:student.financialActive?`${financeMonthLabel(calendarCompetence)} · sem lançamento vinculado`:"Financeiro não ativado no cadastro"}</small></button>
    </div>

    <StudentQuickNotes student={student} onStudentUpdate={onStudentUpdate}/>

    <section className="student-dashboard-analytics"><div className="student-section-title"><div><span>ESTATÍSTICAS E EVOLUÇÃO</span><h3>Treinamento e avaliações</h3></div></div><div className="student-analytics-grid"><StudentTrainingBars student={student}/><div className="student-assessment-trends"><StudentMiniLineChart title="Peso" unit=" kg" series={weightSeries}/><StudentMiniLineChart title="Gordura corporal" unit="%" series={fatSeries}/><StudentMiniLineChart title="Massa magra (kg)" unit=" kg" series={leanSeries}/></div></div></section>

    <StudentDashboardTimeline student={student} invoices={financeState.invoices}/>
  </section>;
}

function StudentProfileCare({student}:{student:Student}) {
  const alerts=[student.restrictions,student.injuries].filter(Boolean);
  return alerts.length
    ? <section className="snapshot-alert student-profile-care-bottom"><span>⚠ Lembretes importantes</span><strong>{alerts.join(" · ")}</strong></section>
    : <section className="snapshot-alert clear student-profile-care-bottom"><span>✓ Cuidados</span><strong>Nenhuma restrição ou dor registrada</strong></section>;
}

function StudentFinancePaymentModal({invoice,payment,onClose,onSaved}:{invoice:FinanceData["personalInvoices"][number];payment?:FinanceData["personalInvoices"][number]["payments"][number];onClose:()=>void;onSaved:(next:FinanceData)=>void}){
  const [date,setDate]=useState(payment?.date||today());const [amount,setAmount]=useState(String(payment?.amount??financeRemaining(invoice)));const [note,setNote]=useState(payment?.note||"");const [saving,setSaving]=useState(false);
  async function save(){
    const numeric=Number(String(amount).replace(",","."));if(!Number.isFinite(numeric)||numeric<=0){alert("Informe um valor válido.");return;}
    const available=financeRemaining(invoice)+(payment?Number(payment.amount||0):0);
    if(!payment&&available<=0){alert("Esta competência já está quitada. Não há saldo para registrar outro pagamento.");return;}
    if(numeric>available+0.005){alert(`O valor informado ultrapassa o saldo disponível de ${formatStudentMoney(available)}.`);return;}
    setSaving(true);
    try{
      const latest=await fetchFinanceCloud(emptyFinanceView);if(!latest)throw new Error();let finance=latest;
      if(finance.competences[invoice.competence]?.status==="CLOSED"){alert("Esta competência está fechada. Reabra o mês no Financeiro geral antes de alterar pagamentos históricos.");return;}
      const occurredAt=new Date().toISOString();
      if(payment){
        finance={...finance,personalInvoices:finance.personalInvoices.map(item=>item.id===invoice.id?{...item,payments:item.payments.filter(value=>value.id!==payment.id)}:item),history:[...(finance.history||[]),{id:`history-${crypto.randomUUID()}`,occurredAt,competence:invoice.competence,kind:"PERSONAL_PAYMENT_DELETED",description:`Recebimento de ${invoice.studentName} removido para edição.`,amount:payment.amount,entityId:invoice.id}]};
      }
      const newPayment={id:`payment-${crypto.randomUUID()}`,date,amount:numeric,note:note.trim()||undefined};
      finance={...finance,personalInvoices:finance.personalInvoices.map(item=>item.id===invoice.id?{...item,payments:[...item.payments,newPayment]}:item),history:[...(finance.history||[]),{id:`history-${crypto.randomUUID()}`,occurredAt:new Date().toISOString(),competence:invoice.competence,kind:"PERSONAL_PAYMENT_ADDED",description:`Recebimento de ${invoice.studentName} ${payment?"atualizado":"registrado"}.`,amount:numeric,entityId:invoice.id}]};
      await saveFinanceCloud(finance);onSaved(finance);onClose();
    }catch{alert("Não foi possível salvar o pagamento. Nenhum outro dado do aluno foi alterado.");}finally{setSaving(false);}
  }
  return <div className="modal-backdrop"><section className="modal"><div className="modal-head"><div><h2>{payment?"Editar pagamento":"Registrar pagamento"}</h2><p className="muted">{invoice.studentName} · {financeMonthLabel(invoice.competence)}</p></div><button className="text-button" onClick={onClose}>Fechar</button></div><div className="form-grid"><label>Valor recebido<input autoFocus inputMode="decimal" value={amount} onChange={event=>setAmount(event.target.value)}/></label><label>Data<input type="date" value={date} onChange={event=>setDate(event.target.value)}/></label><label className="full">Observação<input value={note} onChange={event=>setNote(event.target.value)} placeholder="Opcional"/></label><button className="primary full" disabled={saving} onClick={()=>void save()}>{saving?"Salvando...":"Salvar pagamento"}</button></div></section></div>;
}

function StudentFinancePanel({student,onEditProfile}:{student:Student;onEditProfile:()=>void}){
  const state=useStudentFinanceSnapshot(student);const [paymentTarget,setPaymentTarget]=useState<{invoice:FinanceData["personalInvoices"][number];payment?:FinanceData["personalInvoices"][number]["payments"][number]}|null>(null);
  const calendarCompetence=financeCalendarCompetence();
  const current=state.invoices.find(invoice=>invoice.competence===calendarCompetence)||null;
  const latest=state.invoices[0]||null;
  const referenceInvoice=current||latest;
  const hasFinanceReference=student.financialActive===true||Boolean(referenceInvoice);
  const totalExpected=state.invoices.reduce((sum,invoice)=>sum+invoice.expectedAmount,0);const totalPaid=state.invoices.reduce((sum,invoice)=>sum+financePaid(invoice),0);
  const paymentHistory=state.invoices.flatMap(invoice=>invoice.payments.map(payment=>({invoice,payment}))).sort((a,b)=>b.payment.date.localeCompare(a.payment.date));
  const latestPayment=paymentHistory[0]||null;
  async function deletePayment(
    invoice:FinanceData["personalInvoices"][number],
    payment:FinanceData["personalInvoices"][number]["payments"][number]
  ){
    if(!state.finance)return;

    if(
      state.finance.competences[invoice.competence]?.status==="CLOSED"
    ){
      alert(
        "Esta competência está fechada. Reabra o mês no Financeiro geral antes de excluir um pagamento histórico."
      );
      return;
    }

    if(
      !confirm(
        `Excluir o recebimento de ${formatStudentMoney(payment.amount)} em ${formatDate(payment.date)}?`
      )
    )return;

    try{
      const latest=await fetchFinanceCloud(emptyFinanceView);

      if(!latest)throw new Error();

      const latestInvoice=latest.personalInvoices.find(
        item=>item.id===invoice.id
      );

      if(!latestInvoice){
        state.setFinance(latest);
        alert(
          "Este lançamento financeiro não existe mais. Os dados atuais foram recarregados."
        );
        return;
      }

      const latestPayment=latestInvoice.payments.find(
        item=>item.id===payment.id
      );

      if(!latestPayment){
        state.setFinance(latest);
        alert(
          "Este pagamento já foi alterado ou excluído. Os dados atuais foram recarregados."
        );
        return;
      }

      if(
        latest.competences[invoice.competence]?.status==="CLOSED"
      ){
        state.setFinance(latest);
        alert(
          "Esta competência foi fechada desde que a ficha foi aberta. Os dados atuais foram recarregados."
        );
        return;
      }

      const next={
        ...latest,
        personalInvoices:latest.personalInvoices.map(item=>
          item.id===invoice.id
            ?{
                ...item,
                payments:item.payments.filter(
                  value=>value.id!==payment.id
                )
              }
            :item
        ),
        history:[
          ...(latest.history||[]),
          {
            id:`history-${crypto.randomUUID()}`,
            occurredAt:new Date().toISOString(),
            competence:invoice.competence,
            kind:"PERSONAL_PAYMENT_DELETED" as const,
            description:`Recebimento de ${invoice.studentName} removido.`,
            amount:latestPayment.amount,
            entityId:invoice.id
          }
        ]
      };

      await saveFinanceCloud(next);
      state.setFinance(next);
    }catch(error){
      if(
        error instanceof Error &&
        error.message==="FINANCE_CONFLICT"
      ){
        alert(
          "O Financeiro foi alterado em outra aba ou dispositivo. A exclusão foi bloqueada para proteger os dados. Atualize a ficha antes de tentar novamente."
        );
        return;
      }

      alert("Não foi possível excluir o pagamento.");
    }
  }
  return <section className="student-finance-panel"><div className="student-section-title"><div><span>FINANCEIRO DO ALUNO</span><h2>Mensalidade e pagamentos</h2></div><button className="secondary" onClick={onEditProfile}>✎ Editar valor e vencimento</button></div>
    {state.loading?<div className="student-empty-soft">Carregando histórico financeiro...</div>:state.error?<div className="student-empty-soft">{state.error}</div>:<>
      <div className="student-finance-summary-grid"><article><span>Valor mensal</span><strong>{student.financialActive===true&&Number.isFinite(student.monthlyAmount)?formatStudentMoney(Number(student.monthlyAmount)):referenceInvoice?formatStudentMoney(referenceInvoice.expectedAmount):"Não informado"}</strong><small>{student.financeDueDay?`Vencimento dia ${student.financeDueDay}`:referenceInvoice?`Vencimento dia ${referenceInvoice.dueDay}`:"Vencimento não informado"}</small></article><article><span>Competência atual</span><strong>{financeMonthLabel(calendarCompetence)}</strong><small>{current?financeRemaining(current)>0?`${formatStudentMoney(financeRemaining(current))} em aberto`:"✓ Quitada":hasFinanceReference?"Sem lançamento vinculado nesta competência":"Financeiro não ativado"}</small></article><article><span>Histórico financeiro</span><strong>{state.invoices.length} mês{state.invoices.length===1?"":"es"}</strong><small>{formatStudentMoney(totalPaid)} recebido de {formatStudentMoney(totalExpected)} previsto</small></article><article><span>Último pagamento</span><strong>{latestPayment?formatStudentMoney(latestPayment.payment.amount):"Nenhum"}</strong><small>{latestPayment?`${formatDate(latestPayment.payment.date)} · ${financeMonthLabel(latestPayment.invoice.competence)}`:"Ainda não há pagamento registrado"}</small></article></div>
      {state.invoices.length?<div className="student-finance-history">{state.invoices.map(invoice=>{const paid=financePaid(invoice),remaining=financeRemaining(invoice),closed=state.finance?.competences[invoice.competence]?.status==="CLOSED";return <article key={invoice.id} className="student-finance-month"><header><div><span>{financeMonthLabel(invoice.competence)}</span><strong>{formatStudentMoney(invoice.expectedAmount)}</strong><small>Vence dia {invoice.dueDay}<span className="desk-only">{financeInvoiceDueDate(invoice)?formatDate(financeInvoiceDueDate(invoice)):""}</span>{closed?" · competência fechada":""}</small></div><div><strong>{remaining>0?`${formatStudentMoney(remaining)} em aberto`:"✓ Quitada"}</strong><small>{formatStudentMoney(paid)} recebido</small>{remaining>0?<button className="primary compact-action" disabled={closed} onClick={()=>setPaymentTarget({invoice})}>+ Pagamento</button>:null}</div></header><CompactActions label={`Recebimentos (${invoice.payments.length})`}><div className="student-payment-history">{invoice.payments.length?invoice.payments.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(payment=><div key={payment.id}><span><b>{formatDate(payment.date)}</b>{payment.note?<small>{payment.note}</small>:null}</span><strong>{formatStudentMoney(payment.amount)}</strong><button className="text-button" disabled={closed} onClick={()=>setPaymentTarget({invoice,payment})}>Editar</button><button className="danger-link" disabled={closed} onClick={()=>void deletePayment(invoice,payment)}>Excluir</button></div>):<span className="muted">Nenhum pagamento registrado nesta competência.</span>}</div></CompactActions></article>;})}</div>:<div className="student-empty-soft">Nenhuma mensalidade financeira está vinculada a este aluno. Use “Editar valor e vencimento” para conferir o cadastro financeiro.</div>}
    </>}
    {paymentTarget?<StudentFinancePaymentModal invoice={paymentTarget.invoice} payment={paymentTarget.payment} onClose={()=>setPaymentTarget(null)} onSaved={next=>state.setFinance(next)}/>:null}
  </section>;
}

function kidsCalendarRequest(event:CalendarEvent):KidsLessonOpenRequest|null{
  if(event.kidsLesson)return event.kidsLesson;
  if(event.allDay)return null;
  const name=normalizeName(event.summary);
  let category:KidsCategory|null=null;
  if(/\b(?:kids|bola)\b.*\b(?:branco|branca)\b/.test(name))category="WHITE";
  else if(/\b(?:kids|bola)\b.*\b(?:roxo|roxa)\b/.test(name))category="PURPLE";
  else if(/\b(vermelho|vermelha)\b/.test(name))category="RED";
  else if(/\blaranja\b/.test(name))category="ORANGE";
  else if(/\bverde\b/.test(name))category="GREEN";
  else if(/\b(amarelo|amarela)\b/.test(name))category="YELLOW";
  if(!category)return null;
  const date=new Date(event.start);
  const parts=new Intl.DateTimeFormat("sv-SE",{timeZone:"America/Sao_Paulo",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hour12:false}).formatToParts(date);
  const read=(type:string)=>parts.find(part=>part.type===type)?.value||"";
  const lessonId=event.id.startsWith("dmp-kids:")?event.id.slice("dmp-kids:".length):undefined;
  return {date:`${read("year")}-${read("month")}-${read("day")}`,time:`${read("hour")}:${read("minute")}`,category,lessonId};
}

function categoryLabelForHome(category:KidsCategory){
  if(category==="WHITE")return "Branca";
  if(category==="PURPLE")return "Roxa";
  if(category==="RED")return "Vermelha";
  if(category==="ORANGE")return "Laranja";
  if(category==="GREEN")return "Verde";
  return "Amarela";
}

async function printPersonalStudentReport(student:Student){
  const popup=window.open("","_blank");
  if(!popup){alert("Permita a abertura de janelas para gerar o relatório.");return;}
  popup.document.write("<p style='font-family:Arial;padding:24px'>Preparando relatório...</p>");
  let finance:FinanceData|null=null;
  try{const response=await fetch("/api/finance",{cache:"no-store"});if(response.ok)finance=(await response.json()).data||null;}catch{}
  const invoices=(finance?.personalInvoices||[]).filter(item=>item.studentId===student.id||normalizeName(item.studentName)===normalizeName(student.name)).sort((a,b)=>b.competence.localeCompare(a.competence));
  const expected=invoices.reduce((total,item)=>total+item.expectedAmount,0);
  const paid=invoices.reduce((total,item)=>total+item.payments.reduce((sum,payment)=>sum+payment.amount,0),0);
  const months=new Map<string,Session[]>();
  student.sessions.forEach(session=>{const key=session.date.slice(0,7);months.set(key,[...(months.get(key)||[]),session]);});
  const esc=(value:unknown)=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]!));
  const money=(value:number)=>value.toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
  const monthLabel=(value:string)=>new Date(`${value}-01T12:00:00`).toLocaleDateString("pt-BR",{month:"long",year:"numeric"});
  const html=`<!doctype html><html><head><meta charset="utf-8"><title>Relatório · ${esc(student.name)}</title><style>@page{size:A4;margin:14mm}*{box-sizing:border-box}body{font-family:Arial;color:#13202b;margin:0}header{display:flex;justify-content:space-between;align-items:center;border-bottom:4px solid #abd92f;padding-bottom:12px}header img{width:170px}h1{margin:0;font-size:25px}h2{font-size:17px;margin:22px 0 8px;color:#126d94}.muted{color:#65717b}.cards{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:18px 0}.card{border:1px solid #dfe5e8;border-radius:10px;padding:10px}.card small{display:block;color:#65717b}.card strong{font-size:18px}table{width:100%;border-collapse:collapse;font-size:12px}th,td{text-align:left;padding:7px;border-bottom:1px solid #e3e7e9;vertical-align:top}th{background:#f2f7e9}footer{margin-top:28px;border-top:1px solid #ddd;padding-top:8px;font-size:11px;color:#777}@media print{button{display:none}}</style></head><body><header><div><p class="muted">RELATÓRIO INDIVIDUAL</p><h1>${esc(student.name)}</h1><p>${esc(student.goal||"Objetivo não informado")}</p></div><a href="${location.origin}/app?home=1" aria-label="Ir para a Home do DMP"><img src="/logo-danilo.jpg"></a></header><div class="cards"><div class="card"><small>Sessões</small><strong>${student.sessions.length}</strong></div><div class="card"><small>Avaliações</small><strong>${student.assessments.length}</strong></div><div class="card"><small>Recebido</small><strong>${money(paid)}</strong></div><div class="card"><small>Em aberto</small><strong>${money(Math.max(0,expected-paid))}</strong></div></div><h2>Frequência por mês</h2><table><thead><tr><th>Mês</th><th>Registros</th><th>Fichas</th><th>Treinos livres</th><th>Presenças</th></tr></thead><tbody>${[...months.entries()].sort((a,b)=>b[0].localeCompare(a[0])).map(([key,list])=>`<tr><td>${monthLabel(key)}</td><td>${list.length}</td><td>${list.filter(item=>(item.source||"PLANNED")==="PLANNED").length}</td><td>${list.filter(item=>item.source==="FREE").length}</td><td>${list.filter(item=>item.source==="ATTENDANCE").length}</td></tr>`).join("")||"<tr><td colspan='5'>Nenhum registro.</td></tr>"}</tbody></table><h2>Treinos e evolução recente</h2><table><thead><tr><th>Data</th><th>Treino</th><th>Exercícios / cargas</th></tr></thead><tbody>${student.sessions.slice().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,30).map(session=>`<tr><td>${formatDate(session.date)}</td><td>${esc(session.workoutName)}</td><td>${session.completedExercises.map(exercise=>`${esc(exercise.name)}${exercise.sets||exercise.reps?` · ${esc(exercise.sets)}×${esc(exercise.reps)}`:""}${exercise.load?` · ${esc(exercise.load)}`:""}`).join("<br>")||"Presença sem detalhamento"}</td></tr>`).join("")||"<tr><td colspan='3'>Nenhuma sessão.</td></tr>"}</tbody></table><h2>Financeiro</h2><table><thead><tr><th>Competência</th><th>Vencimento</th><th>Previsto</th><th>Pago</th><th>Saldo</th></tr></thead><tbody>${invoices.map(item=>{const received=item.payments.reduce((sum,payment)=>sum+payment.amount,0);return `<tr><td>${esc(item.competence)}</td><td>Dia ${item.dueDay}</td><td>${money(item.expectedAmount)}</td><td>${money(received)}</td><td>${money(Math.max(0,item.expectedAmount-received))}</td></tr>`}).join("")||"<tr><td colspan='5'>Nenhum lançamento financeiro localizado.</td></tr>"}</tbody></table><footer>Danilo Modesto Personal Trainer · Emitido em ${new Date().toLocaleString("pt-BR")}</footer><script>window.onload=()=>setTimeout(()=>window.print(),300)<\/script></body></html>`;
  popup.document.open();popup.document.write(html);popup.document.close();
}

function StudentSummary({student}:{student:Student}) {
  const age = calculateAge(student.birthDate);
  const months = monthsSince(student.startDate);
  const workouts=getStudentWorkoutEntries(student);
  const slotLabel=workouts.length?workouts.map(entry=>`Treino ${entry.slot}`).join(", "):"Sem treino montado";
  return <div className="detail-grid"><article className="panel"><h2>Resumo rápido</h2><dl className="summary-list"><div><dt>Aluno desde</dt><dd>{student.startDate ? formatDate(student.startDate) : "Não informado"}</dd></div><div><dt>Tempo com você</dt><dd>{months === null ? "Não informado" : formatMonths(months)}</dd></div><div><dt>Nascimento</dt><dd>{student.birthDate ? `${formatDate(student.birthDate)}${age !== null ? ` (${age} anos)` : ""}` : "Não informado"}</dd></div><div><dt>Telefone</dt><dd>{student.phone || "Não informado"}</dd></div><div><dt>E-mail</dt><dd>{student.email || "Não informado"}</dd></div><div><dt>Profissão</dt><dd>{student.profession || "Não informado"}</dd></div><div><dt>Modalidade</dt><dd>{student.modality || "Não informado"}</dd></div><div><dt>Frequência</dt><dd>{student.weeklyFrequency || "Não informado"}</dd></div><div><dt>Treinos montados</dt><dd>{slotLabel}</dd></div></dl></article><article className="panel safety-panel"><h2>⚠ Cuidados do aluno</h2><div className="safety-block important"><strong>Restrições / cuidados</strong><p>{student.restrictions || "Nenhuma restrição registrada."}</p></div><div className="safety-block"><strong>Lesões / dores</strong><p>{student.injuries || "Nenhuma lesão ou dor registrada."}</p></div><div className="safety-block"><strong>Medicações / informações relevantes</strong><p>{student.medications || "Nenhuma informação registrada."}</p></div><div className="safety-block"><strong>Observações gerais</strong><p>{student.notes || "Nenhuma observação registrada."}</p></div>{student.emergencyContact||student.emergencyPhone?<div className="safety-block"><strong>Contato de emergência</strong><p>{[student.emergencyContact,student.emergencyPhone].filter(Boolean).join(" · ")}</p></div>:null}</article></div>;
}

function HomeClosingSummary({students,performanceActivities}:{students:Student[];performanceActivities:PerformanceActivity[]}){
  const todayKey=today();
  const monthKey=todayKey.slice(0,7);

  const sessions=students.flatMap(student=>student.sessions.map(session=>({student,session})));
  const assessments=students.flatMap(student=>student.assessments.map(assessment=>({student,assessment})));

  const previousDates=[
    ...sessions.map(item=>item.session.date),
    ...assessments.map(item=>item.assessment.date),
    ...performanceActivities.map(item=>item.date)
  ].filter(date=>date<todayKey).sort();

  const lastDate=previousDates.length?previousDates[previousDates.length-1]:null;

  const lastSessions=lastDate?sessions.filter(item=>item.session.date===lastDate):[];
  const lastAssessments=lastDate?assessments.filter(item=>item.assessment.date===lastDate):[];
  const lastPerformance=lastDate?performanceActivities.filter(item=>item.date===lastDate):[];

  const monthSessions=sessions.filter(item=>item.session.date.slice(0,7)===monthKey);
  const monthAssessments=assessments.filter(item=>item.assessment.date.slice(0,7)===monthKey);
  const monthPerformance=performanceActivities.filter(item=>item.date.slice(0,7)===monthKey);

  const lastAttended=lastSessions.filter(item=>item.session.source!=="ABSENCE").length;
  const lastAbsent=lastSessions.filter(item=>item.session.source==="ABSENCE").length;
  const lastDetailed=lastSessions.filter(item=>item.session.source!=="ABSENCE"&&item.session.completedExercises.length>0).length;

  const monthAttended=monthSessions.filter(item=>item.session.source!=="ABSENCE").length;
  const monthAbsent=monthSessions.filter(item=>item.session.source==="ABSENCE").length;
  const monthDetailed=monthSessions.filter(item=>item.session.source!=="ABSENCE"&&item.session.completedExercises.length>0).length;
  const monthDistance=monthPerformance.reduce((total,item)=>total+(item.distanceKm||0),0);

  return <section className="home-closing-section">
    <div className="panel-head">
      <div>
        <h2>Fechamentos</h2>
        <p className="muted">Uma leitura rápida do trabalho realizado, sem dados financeiros.</p>
      </div>
    </div>

    <div className="home-closing-grid">
      <article className="home-closing-card">
        <div className="home-closing-title">
          <span>✓</span>
          <div>
            <small>FECHAMENTO DO ÚLTIMO DIA</small>
            <strong>{lastDate?formatDate(lastDate):"Sem registro anterior"}</strong>
          </div>
        </div>

        {lastDate?<div className="home-closing-metrics">
          <div><span>Atendimentos</span><b>{lastAttended}</b></div>
          <div><span>Ausências</span><b>{lastAbsent}</b></div>
          <div><span>Treinos detalhados</span><b>{lastDetailed}</b></div>
          <div><span>Avaliações</span><b>{lastAssessments.length}</b></div>
          <div><span>Seu treino</span><b>{lastPerformance.length}</b></div>
          <div><span>Registros totais</span><b>{lastSessions.length}</b></div>
        </div>:<p className="muted">Ainda não existe atividade anterior para resumir.</p>}
      </article>

      <article className="home-closing-card month">
        <div className="home-closing-title">
          <span>☰</span>
          <div>
            <small>FECHAMENTO DO MÊS</small>
            <strong>{new Date(todayKey+"T12:00:00").toLocaleDateString("pt-BR",{month:"long",year:"numeric"})}</strong>
          </div>
        </div>

        <div className="home-closing-metrics">
          <div><span>Atendimentos</span><b>{monthAttended}</b></div>
          <div><span>Ausências</span><b>{monthAbsent}</b></div>
          <div><span>Treinos detalhados</span><b>{monthDetailed}</b></div>
          <div><span>Avaliações</span><b>{monthAssessments.length}</b></div>
          <div><span>Seus treinos</span><b>{monthPerformance.length}</b></div>
          <div><span>Distância pessoal</span><b>{monthDistance?monthDistance.toLocaleString("pt-BR",{maximumFractionDigits:1})+" km":"—"}</b></div>
        </div>
      </article>
    </div>
  </section>;
}

function HistoryPanel({student,onSave,onDelete,onUseToday,onOpenWorkout,onCorrected}:{student:Student;onCorrected:(students:Student[])=>void;onSave:(session:Session)=>Promise<void>;onDelete:(sessionId:string)=>Promise<void>;onUseToday:(session:Session)=>void;onOpenWorkout:(session:Session)=>void}) {
  const [consultation,setConsultation]=useState<{title:string;records:ConsultationRecord[]}|null>(null);
  const [query,setQuery]=useState("");
  const [source,setSource]=useState<"ALL"|"PLANNED"|"FREE"|"ATTENDANCE"|"IMPORTED">("ALL");
  const [period,setPeriod]=useState<"ALL"|"30"|"90"|"YEAR">("ALL");
  const [editing,setEditing]=useState<Session|null>(null);
  const [saving,setSaving]=useState(false);
  const todayKey=today();
  const cutoffDate=new Date();
  cutoffDate.setDate(cutoffDate.getDate()-29);
  const cutoffKey=cutoffDate.toISOString().slice(0,10);

  const sortedSessions=student.sessions.slice().sort((a,b)=>b.date.localeCompare(a.date));
  const recentSessions=sortedSessions.filter(session=>session.date>=cutoffKey && session.date<=todayKey);
  const recentAttendances=recentSessions.filter(session=>isRealizedSession(session,todayKey));
  const recentAbsences=recentSessions.filter(session=>session.source==="ABSENCE");
  const recentAssessments=student.assessments.filter(assessment=>assessment.date>=cutoffKey && assessment.date<=todayKey);
  const latestSession=sortedSessions.find(session=>isRealizedSession(session,todayKey))||null;
  const latestAssessment=assessmentSorted(student)[0]||null;
  const visibleSessions=sortedSessions.filter(session=>{
    if(!isRealizedSession(session,todayKey))return false;
    const q=normalizeName(query);
    const matchesText=!q||normalizeName(`${session.date} ${session.workoutName} ${session.focus||""} ${session.notes} ${session.completedExercises.map(ex=>`${ex.name} ${ex.load} ${ex.notes||""}`).join(" ")}`).includes(q);
    const matchesSource=source==="ALL"||(session.source||"PLANNED")===source;
    const cutoff=period==="30"?dateOffset(todayKey,-29):period==="90"?dateOffset(todayKey,-89):period==="YEAR"?`${todayKey.slice(0,4)}-01-01`:"";
    return matchesText&&matchesSource&&(!cutoff||session.date>=cutoff);
  });

  function patchEditing(patch:Partial<Session>){setEditing(current=>current?{...current,...patch}:current);}
  function patchExercise(id:string,patch:Partial<Exercise>){setEditing(current=>current?{...current,completedExercises:current.completedExercises.map(ex=>ex.id===id?{...ex,...patch}:ex)}:current);}
  function addExercise(){setEditing(current=>current?{...current,completedExercises:[...current.completedExercises,{id:crypto.randomUUID(),block:"",name:"",sets:"",reps:"",load:"",notes:""}]}:current);}
  function removeExercise(id:string){setEditing(current=>current?{...current,completedExercises:current.completedExercises.filter(ex=>ex.id!==id)}:current);}
  async function saveEdit(){if(!editing)return;setSaving(true);try{await onSave({...editing,completedExercises:editing.completedExercises.filter(ex=>ex.name.trim())});setEditing(null);}finally{setSaving(false);}}
  async function removeSession(session:Session){if(!confirm(`Excluir definitivamente a sessão de ${formatDate(session.date)}?\n\nEsta ação remove somente este registro do histórico e não altera a ficha de treino do aluno.`))return;setSaving(true);try{await onDelete(session.id);if(editing?.id===session.id)setEditing(null);}finally{setSaving(false);}}

  const sessionConsultation=(title:string,items:Session[])=>setConsultation({title,records:items.map(item=>({id:item.id,date:item.date,title:item.source==="ABSENCE"?"Ausência registrada":item.workoutName,notes:item.notes,lines:item.completedExercises.map(exercise=>`${exercise.name} · ${exercise.sets}×${exercise.reps} · ${exercise.load}`)}))});
  const assessmentConsultation=()=>setConsultation({title:"Avaliações nos últimos 30 dias",records:recentAssessments.map(item=>({id:item.id,date:item.date,title:"Avaliação registrada",notes:item.notes,lines:[item.weight!=null?`Peso: ${item.weight} kg`:"Peso: não disponível",item.bodyFatPercent!=null?`Gordura corporal: ${item.bodyFatPercent}%`:"Gordura corporal: não disponível"]}))});
  const consultationTrigger=(title:string,open:()=>void)=>({role:"button",tabIndex:0,className:consultationStyles.trigger,"aria-label":`${title}. Ver registros dos últimos 30 dias.`,onClick:open,onKeyDown:(event:React.KeyboardEvent<HTMLElement>)=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();open();}}});
  return <div id="history74" className="student-history-stack">
    {consultation?<RecordsConsultation title={consultation.title} records={consultation.records} onClose={()=>setConsultation(null)}/>:null}
    <section className="history74-overview">
      <div className="history74-band">
        <div><h2>Histórico inteligente</h2><span>Últimos 30 dias</span></div>
        <article {...consultationTrigger("Registros",()=>sessionConsultation("Aulas realizadas nos últimos 30 dias",recentAttendances))}><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none"><path d="M5 4h3m8 0h3a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1M9 2h6v4H9zM8 11h8m-8 5h6"/></svg><span>Registros</span><strong>{recentAttendances.length}</strong></article>
        <article {...consultationTrigger("Atendimentos",()=>sessionConsultation("Atendimentos dos últimos 30 dias",recentAttendances))}><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none"><path d="M22 12a10 10 0 1 1-10-10 10 10 0 0 1 10 10ZM7 12l3 3 7-7"/></svg><span>Atendimentos</span><strong>{recentAttendances.length}</strong></article>
        <article><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none"><path d="M15 21v-2a6 6 0 0 0-6-6H7a6 6 0 0 0-6 6v2M12 6a4 4 0 1 1-8 0 4 4 0 1 1 8 0Zm5 2 5 5m0-5-5 5"/></svg><span>{"Ausências"}</span><strong>{recentAbsences.length}</strong></article>
        <article {...consultationTrigger("Avaliações",assessmentConsultation)}><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none"><path d="M2 12h5l3-9 4 18 3-9h5"/></svg><span>{"Avaliações"}</span><strong>{recentAssessments.length}</strong></article>
      </div>
      <div className="intelligent-history-details">
        <div><span>{"Última sessão"}</span><strong>{latestSession?formatDate(latestSession.date):"—"}</strong><small>{latestSession?.focus?`Foco: ${latestSession.focus}`:latestSession?.workoutName||"Nenhum registro"}</small></div>
        <div><span>{"Última avaliação"}</span><strong>{latestAssessment?formatDate(latestAssessment.date):"—"}</strong><small>{latestAssessment?"Avaliação registrada":"Nenhuma avaliação"}</small></div>
      </div>
    </section>

    <section className="history74-list">
      <div className="history74-head">
        <h2>Histórico de sessões</h2>
        <span role="status">{visibleSessions.length} {visibleSessions.length===1?"sessão":"sessões"}</span>
        <button type="button" className="secondary" title="Exportar todas as sessões realizadas" onClick={() => exportStudentSessionsCsv({...student,sessions:student.sessions.filter(session=>isRealizedSession(session,todayKey))})}>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/></svg> Exportar CSV
        </button>
      </div>
      <div id="history74-filters" className="student-history-toolbar"><input aria-label="Buscar sessão" className="search" placeholder="Buscar exercício, foco ou observação..." value={query} onChange={e=>setQuery(e.target.value)}/><select aria-label="Tipo de sessão" value={source} onChange={e=>setSource(e.target.value as any)}><option value="ALL">Todos os tipos</option><option value="PLANNED">Ficha concluída</option><option value="FREE">Treino registrado</option><option value="ATTENDANCE">Presença</option><option value="IMPORTED">Importado</option></select><select aria-label="Período das sessões" value={period} onChange={e=>setPeriod(e.target.value as any)}><option value="ALL">Todo o período</option><option value="30">Últimos 30 dias</option><option value="90">Últimos 90 dias</option><option value="YEAR">Este ano</option></select></div>
      <div className="history74-labels" aria-hidden="true"><span>Data</span><span>Tipo</span><span>Foco / Detalhes</span><span>Situação</span></div>
      {visibleSessions.length?visibleSessions.map(session=><details className="history-item" key={session.id} id={`history-record-${session.id}`}>
        <summary>
          <strong>{formatDate(session.date)}</strong>
          <span className="history74-type" data-source={session.source||"PLANNED"}>{sessionSourceLabel(session)}</span>
          <span className="history74-focus">{session.focus || session.workoutName || "Sem detalhes"}</span>
          <span className="history74-state">Realizada</span>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none"><path d="m9 6 6 6-6 6"/></svg>
        </summary>{session.completedExercises.length?<ul className="simple-list">{session.completedExercises.map(exercise=><li key={exercise.id}>{exercise.block?`${exercise.block} · `:""}{exercise.name}{exercise.sets||exercise.reps?` · ${exercise.sets}×${exercise.reps}`:""}{exercise.load?` · ${exercise.load}`:""}{exercise.notes?` · ${exercise.notes}`:""}</li>)}</ul>:<p className="muted">{"Presença registrada sem detalhamento de exercícios."}</p>}<p>{session.notes||"Sem observações."}</p><div className="history-item-actions">{session.completedExercises.length?<><button className="secondary compact-button" onClick={e=>{e.preventDefault();onOpenWorkout(session);}}>Abrir treino</button><button className="primary compact-button" onClick={e=>{e.preventDefault();onUseToday(session);}}>Usar hoje</button></>:null}<button className="secondary compact-button" onClick={e=>{e.preventDefault();setEditing({...session,completedExercises:session.completedExercises.map(ex=>({...ex}))});}}>Editar</button><button className="danger-link" disabled={saving||Boolean(session.attendanceCorrections?.length)} title={session.attendanceCorrections?.length?"Registro preservado pela auditoria de presença":undefined} onClick={e=>{e.preventDefault();void removeSession(session);}}>Excluir registro</button></div></details>):<p className="muted">{"Nenhuma sessão encontrada com estes filtros."}</p>}
    </section>

    {editing?<div className="modal-backdrop" onMouseDown={()=>!saving&&setEditing(null)}><section className="modal history-edit-modal" onMouseDown={e=>e.stopPropagation()}><div className="modal-head"><div><h2>Editar sessão</h2><p className="muted">A ficha original do aluno não será alterada.</p></div><button className="text-button" disabled={saving} onClick={()=>setEditing(null)}>Fechar</button></div><div className="form-grid"><label>Data<input type="date" disabled={Boolean(editing.attendanceCorrections?.length)} value={editing.date} onChange={e=>patchEditing({date:e.target.value})}/></label><label>Foco da sessão<input value={editing.focus||""} onChange={e=>patchEditing({focus:e.target.value})} placeholder="Ex.: Pernas, Dorsal + core..."/></label><label className="full">Nome do registro<input value={editing.workoutName} onChange={e=>patchEditing({workoutName:e.target.value})}/></label><label>Início<input type="datetime-local" value={isoToLocalInput(editing.startedAt)} onChange={e=>patchEditing({startedAt:localInputToIso(e.target.value)})}/></label><label>Fim<input type="datetime-local" value={isoToLocalInput(editing.finishedAt)} onChange={e=>patchEditing({finishedAt:localInputToIso(e.target.value)})}/></label></div><div className="panel-head history-edit-exercises-head"><div><h3>Exercícios realizados</h3><p className="muted">Corrija bloco, exercício, séries, repetições, carga e observação.</p></div><button className="secondary compact-button" onClick={addExercise}>+ Exercício</button></div><div className="history-edit-exercises">{editing.completedExercises.map(ex=><div className="history-edit-row" key={ex.id}><input placeholder="Bloco" value={ex.block||""} onChange={e=>patchExercise(ex.id,{block:e.target.value})}/><input className="history-edit-name" placeholder="Exercício" value={ex.name} onChange={e=>patchExercise(ex.id,{name:e.target.value})}/><input placeholder="Séries" value={ex.sets} onChange={e=>patchExercise(ex.id,{sets:e.target.value})}/><input placeholder="Reps" value={ex.reps} onChange={e=>patchExercise(ex.id,{reps:e.target.value})}/><input placeholder="Carga" value={ex.load} onChange={e=>patchExercise(ex.id,{load:e.target.value})}/><input placeholder="Observação" value={ex.notes||""} onChange={e=>patchExercise(ex.id,{notes:e.target.value})}/><button className="danger-link" onClick={()=>removeExercise(ex.id)}>×</button></div>)}</div><label className="form-stack">Observações da sessão<textarea rows={4} value={editing.notes} onChange={e=>patchEditing({notes:e.target.value})}/></label><div className="history-edit-actions"><button className="danger-link" disabled={saving||Boolean(editing.attendanceCorrections?.length)} title={editing.attendanceCorrections?.length?"Registro preservado pela auditoria de presença":undefined} onClick={()=>void removeSession(editing)}>Excluir registro</button><span/><button className="secondary" disabled={saving} onClick={()=>setEditing(null)}>Cancelar</button><button className="primary" disabled={saving} onClick={()=>void saveEdit()}>{saving?"Salvando...":"Salvar alterações"}</button></div></section></div>:null}
  </div>;
}


function historicalSessionBlockMarker(exercise:Exercise){
  const raw=(exercise.name||"").trim();
  const normalized=normalizeName(raw);
  if(!/^(?:bloco|sequencia)\b/.test(normalized))return null;
  const protocol=detectWorkoutProtocol(raw);
  if(!protocol||protocol==="CONVENTIONAL")return null;
  return {label:raw,protocol};
}

function historicalSessionMetadataProtocol(exercise:Exercise):WorkoutProtocol|null{
  const raw=(exercise.name||"").trim();
  const normalized=normalizeName(raw);
  if(!raw)return null;
  if(/^treino\s+(?:convencional|tradicional)\b/.test(normalized))return "CONVENTIONAL";
  if(/^treino\s+(?:em\s+)?(?:sistema|protocolo|metodo)\b/.test(normalized))return detectWorkoutProtocol(raw);
  if(/^(?:sistema|protocolo|metodo)\b/.test(normalized))return detectWorkoutProtocol(raw);
  return null;
}

function historicalSessionExerciseIsMetadata(exercise:Exercise){
  return Boolean(historicalSessionMetadataProtocol(exercise)||historicalSessionBlockMarker(exercise));
}

function historicalSessionWorkoutExercises(session:Session){
  const named=session.completedExercises.filter(exercise=>exercise.name.trim());
  const output:Exercise[]=[];
  let pendingBlock:{label:string;remaining:number}|null=null;

  for(const exercise of named){
    const marker=historicalSessionBlockMarker(exercise);
    if(marker){
      pendingBlock={label:marker.label,remaining:Math.max(1,defaultSequenceSize(marker.protocol))};
      continue;
    }
    if(historicalSessionMetadataProtocol(exercise))continue;

    const next={...exercise,notes:exercise.notes||""};
    if(pendingBlock&&!next.block?.trim()){
      next.block=pendingBlock.label;
      pendingBlock.remaining-=1;
      if(pendingBlock.remaining<=0)pendingBlock=null;
    }
    output.push(next);
  }

  return output.length?output:named.filter(exercise=>!historicalSessionExerciseIsMetadata(exercise));
}

function historicalSessionProtocol(student:Student,session:Session):WorkoutProtocol{
  const linked=student.workouts.find(workout=>workout.id===session.workoutId);
  if(linked?.protocol)return linked.protocol;

  for(const exercise of session.completedExercises){
    const metadataProtocol=historicalSessionMetadataProtocol(exercise);
    if(metadataProtocol)return metadataProtocol;
  }

  const sessionLevel=detectWorkoutProtocol([session.workoutName,session.focus||"",session.notes||""].join(" "));
  if(sessionLevel)return sessionLevel;

  const exercises=historicalSessionWorkoutExercises(session);
  const blockCounts=new Map<string,number>();
  let ungrouped=0;
  exercises.forEach(exercise=>{
    const block=(exercise.block||"").trim();
    if(block)blockCounts.set(block,(blockCounts.get(block)||0)+1);
    else ungrouped+=1;
  });
  const grouped=[...blockCounts.values()].filter(count=>count>1);
  if(grouped.length&&ungrouped===0){
    if(grouped.every(count=>count===2))return "BISET";
    if(grouped.every(count=>count===3))return "TRISET";
    if(grouped.every(count=>count>=4))return "CIRCUIT";
    return "MIXED";
  }
  return "CONVENTIONAL";
}

function historicalSessionSequenceSize(student:Student,session:Session,protocol:WorkoutProtocol){
  const linked=student.workouts.find(workout=>workout.id===session.workoutId);
  if(linked?.sequenceSize)return linked.sequenceSize;
  if(protocol==="CONVENTIONAL")return 1;
  const blockCounts=new Map<string,number>();
  historicalSessionWorkoutExercises(session).forEach(exercise=>{
    const block=(exercise.block||"").trim();
    if(block)blockCounts.set(block,(blockCounts.get(block)||0)+1);
  });
  const counts=[...blockCounts.values()].filter(count=>count>1);
  if(counts.length){
    const frequencies=new Map<number,number>();
    counts.forEach(count=>frequencies.set(count,(frequencies.get(count)||0)+1));
    return [...frequencies.entries()].sort((a,b)=>b[1]-a[1]||a[0]-b[0])[0][0];
  }
  if(protocol==="B7")return 2;
  return defaultSequenceSize(protocol);
}

function historicalSessionToWorkout(student:Student,session:Session,slot:WorkoutSlot,protocolOverride?:WorkoutProtocol):Workout{
  const protocol=protocolOverride||historicalSessionProtocol(student,session);
  const sequenceSize=historicalSessionSequenceSize(student,session,protocol);
  const linked=student.workouts.find(workout=>workout.id===session.workoutId);
  const notes=[
    session.focus?.trim()?`Foco original: ${session.focus.trim()}`:"",
    session.notes?.trim()||linked?.notes?.trim()||""
  ].filter(Boolean).join("\n");

  return{
    id:crypto.randomUUID(),
    name:`Treino ${slot}`,
    week:1,
    active:true,
    slot,
    protocol,
    sequenceSize,
    notes,
    validityMode:"NONE",
    exercises:historicalSessionWorkoutExercises(session).map(exercise=>({...exercise,id:crypto.randomUUID(),notes:exercise.notes||""}))
  };
}

function HistoricalWorkoutScreen({student,session,onBack,onUseToday,onSaveAsWorkout}:{student:Student;session:Session;onBack:()=>void;onUseToday:(session:Session)=>void;onSaveAsWorkout:(slot:WorkoutSlot,session:Session,protocol:WorkoutProtocol)=>Promise<boolean>}){
  const protocol=historicalSessionProtocol(student,session);
  const sequenceSize=historicalSessionSequenceSize(student,session,protocol);
  const [exercises,setExercises]=useState<Exercise[]>(()=>historicalSessionWorkoutExercises(session).map((exercise,index)=>({...exercise,block:exercise.block?.trim()||(protocol==="CONVENTIONAL"?"Individual":`${workoutProtocolLabel(protocol)} ${Math.floor(index/Math.max(1,sequenceSize))+1}`)})));
  const [completed,setCompleted]=useState<Record<string,boolean>>(()=>Object.fromEntries(historicalSessionWorkoutExercises(session).map(exercise=>[exercise.id,false])));
  const [savingSlot,setSavingSlot]=useState<WorkoutSlot|null>(null);

  function patchExercise(id:string,patch:Partial<Exercise>){
    setExercises(current=>current.map(exercise=>exercise.id===id?{...exercise,...patch}:exercise));
  }

  function editedSession(){
    return {...session,completedExercises:draftExercisesForReuse(exercises)};
  }

  const rawGroups:{key:string;label:string;items:{exercise:Exercise;index:number}[]}[]=[];
  exercises.forEach((exercise,index)=>{
    const explicit=(exercise.block||"").trim();
    const automatic=explicit==="Individual"?`__single_${index}`:explicit||`__single_${index}`;
    const previous=rawGroups[rawGroups.length-1];
    if(previous&&previous.key===automatic&&!automatic.startsWith("__single_"))previous.items.push({exercise,index});
    else rawGroups.push({key:automatic,label:automatic.startsWith("__single_")?"":automatic,items:[{exercise,index}]});
  });

  let combinedIndex=0;
  const groups=rawGroups.map(group=>{
    const grouped=group.items.length>1;
    const letter=grouped?String.fromCharCode(65+Math.min(combinedIndex++,25)):"";
    return{...group,grouped,letter};
  });
  const completedCount=exercises.filter(exercise=>completed[exercise.id]).length;

  function validDraft(){if(!exercises.length||exercises.some(ex=>!ex.name.trim())){alert("Informe o nome de todos os exercícios antes de reutilizar ou salvar.");return false;}return true;}

  async function saveAs(slot:WorkoutSlot){
    if(!validDraft())return;
    if(savingSlot)return;
    setSavingSlot(slot);
    try{await onSaveAsWorkout(slot,editedSession(),"MIXED");}finally{setSavingSlot(null);}
  }

  return <main className="app-page">
    <Header title={`${student.name} — Treino do histórico`} back={onBack} titleClassName="workout-student-header-title"/>
    <section className="content narrow">
      <div className="planned-student-identity"><span>ALUNO</span><strong>{student.name}</strong><small>{formatDate(session.date)}</small></div>
      {student.restrictions||student.injuries?<div className="session-alert"><strong>⚠ Atenção com {student.name}</strong><span>{[student.restrictions,student.injuries].filter(Boolean).join(" · ")}</span></div>:null}

      <div className="session-mode-banner">
        <span>🕘 Histórico · {formatDate(session.date)} · {workoutProtocolLabel(protocol)}</span>
        <strong>{session.focus||session.workoutName||"Treino realizado"}</strong>
        <small>{completedCount}/{exercises.length} marcados nesta visualização · abrir este treino não cria um novo registro.</small>
        <button className="primary compact-button" disabled={!exercises.length} onClick={()=>{if(validDraft())onUseToday(editedSession());}}>Usar hoje</button>
      </div>

      <section className="panel">
        <div className="panel-head"><div><h2>Salvar como ficha do aluno</h2><p className="muted">Transforma este treino histórico em uma ficha A, B, C ou D. O registro original continua intacto.</p></div></div>
        <div className="hero-actions">
          {WORKOUT_SLOTS.map(slot=><button key={slot} className="secondary" disabled={!!savingSlot||!exercises.length} onClick={()=>void saveAs(slot)}>{savingSlot===slot?"Salvando...":`Salvar como Treino ${slot}`}</button>)}
        </div>
      </section>

      {session.notes?.trim()?<div className="planned-note">📌 {session.notes}</div>:null}

      <button type="button" className="secondary" onClick={()=>setExercises(current=>[...current,{id:crypto.randomUUID(),name:"",sets:"3",reps:"",load:"",block:"Individual"}])}>Adicionar exercício</button>
      <datalist id="historical-blocks">{Array.from(new Set(exercises.map(ex=>ex.block).filter(Boolean))).map(block=><option key={block} value={block}/>)}<option value="Bi-set A"/><option value="Tri-set A"/></datalist>
      <div className="session-list">{groups.map((group,groupIndex)=>{
        const localProtocol=detectWorkoutProtocol(group.label||"");
        const groupProtocol=localProtocol&&localProtocol!=="CONVENTIONAL"?localProtocol:protocol;
        const groupType=group.grouped?groupProtocol==="B7"?"B7":groupProtocol==="CIRCUIT"?"CIRCUITO":group.items.length===2?"BI-SET":group.items.length===3?"TRI-SET":"COMBINADO":"";
        return <section className={`planned-exercise-group ${group.grouped?"combined":"single"}`} key={`${group.key}-${groupIndex}`}>
          {group.grouped?<div className="planned-sequence-header"><div className="planned-sequence-heading"><span>{groupType}</span><strong>{group.label||`Bloco ${group.letter}`}</strong></div><small>{group.items.length} exercícios juntos</small></div>:null}
          <div className="planned-sequence-items">{group.items.map(({exercise,index},position)=><article className={`session-exercise planned-row ${completed[exercise.id]?"is-done":""}`} key={exercise.id}>
            <label className="exercise-check"><input type="checkbox" checked={completed[exercise.id]??false} onChange={event=>setCompleted(current=>({...current,[exercise.id]:event.target.checked}))}/><span>Feito</span></label>
            <div className="planned-exercise-main">
              <div className="planned-title-line">
                {group.grouped?<span className="planned-sequence-code">{group.letter}{position+1}</span>:exercise.block?<span className="status-chip">{exercise.block}</span>:<span className="status-chip">#{index+1}</span>}
                <input className="planned-name" value={exercise.name} onChange={event=>patchExercise(exercise.id,{name:event.target.value})} aria-label="Exercício do histórico"/>
              </div>
              <div className="planned-fields planned-fields-core">
                <input value={exercise.sets||""} placeholder="Séries" onChange={event=>patchExercise(exercise.id,{sets:event.target.value})} aria-label="Séries"/>
                <input value={exercise.reps||""} placeholder="Repetições" onChange={event=>patchExercise(exercise.id,{reps:event.target.value})} aria-label="Repetições"/>
                <input value={exercise.load||""} placeholder="Carga" onChange={event=>patchExercise(exercise.id,{load:event.target.value})} aria-label="Carga"/>
              </div>
              <div className="historical-edit-controls">
                <label>Grupo<input list="historical-blocks" value={exercise.block||"Individual"} onChange={event=>patchExercise(exercise.id,{block:event.target.value})}/></label>
                <label>Observações<input value={exercise.notes||""} onChange={event=>patchExercise(exercise.id,{notes:event.target.value})}/></label>
                <button type="button" disabled={index===0} onClick={()=>setExercises(current=>moveDraftExercise(current,index,-1))} aria-label={`Mover ${exercise.name||"exercício"} para cima`}>↑</button>
                <button type="button" disabled={index===exercises.length-1} onClick={()=>setExercises(current=>moveDraftExercise(current,index,1))} aria-label={`Mover ${exercise.name||"exercício"} para baixo`}>↓</button>
                <button type="button" onClick={()=>{if(confirm(`Excluir ${exercise.name||"este exercício"} da cópia?`))setExercises(current=>current.filter(ex=>ex.id!==exercise.id));}}>Excluir</button>
                {group.grouped?<button type="button" onClick={()=>{const added={id:crypto.randomUUID(),name:"",sets:"3",reps:"",load:"",block:group.label};setExercises(current=>[...current.slice(0,index+1),added,...current.slice(index+1)]);}}>Adicionar ao grupo</button>:null}
              </div>
            </div>
          </article>)}</div>
        </section>;
      })}</div>
    </section>
  </main>;
}

function assessmentMetric(value:number|null|undefined,suffix=""){return value===null||value===undefined||Number.isNaN(value)?"—":`${value.toLocaleString("pt-BR",{maximumFractionDigits:1})}${suffix}`;}
function assessmentDelta(current:number|null|undefined,previous:number|null|undefined,suffix=""){if(current===null||current===undefined||previous===null||previous===undefined)return null;const delta=current-previous;return `${delta>0?"+":""}${delta.toLocaleString("pt-BR",{maximumFractionDigits:1})}${suffix}`;}
function assessmentBmi(assessment:Assessment){if(assessment.bmi!==null&&assessment.bmi!==undefined)return assessment.bmi;if(!assessment.weight||!assessment.height)return null;const meters=assessment.height>3?assessment.height/100:assessment.height;return meters>0?assessment.weight/(meters*meters):null;}
function assessmentLeanMassKg(assessment:Assessment){const weight=assessmentNumber(assessment.weight),fat=assessmentNumber(assessment.fatMass),bodyFatPercent=assessmentNumber(assessment.bodyFatPercent),raw=assessmentNumber(assessment.leanMass);const derivedFromFatMass=weight!==null&&fat!==null?Math.max(0,weight-fat):null;const derivedFromPercent=weight!==null&&bodyFatPercent!==null?Math.max(0,weight*(1-bodyFatPercent/100)):null;const derived=derivedFromFatMass??derivedFromPercent;if(raw===null)return derived;if(derived!==null&&Math.abs(raw-derived)>Math.max(3,(weight??0)*0.08))return derived;return raw;}
function assessmentLeanPercent(assessment:Assessment){const weight=assessmentNumber(assessment.weight),leanKg=assessmentLeanMassKg(assessment);if(weight!==null&&weight>0&&leanKg!==null)return leanKg/weight*100;const raw=assessmentNumber(assessment.leanMassPercent);return raw!==null&&raw>=0&&raw<=100?raw:null;}
function assessmentSorted(student:Student){return student.assessments.slice().sort((a,b)=>b.date.localeCompare(a.date));}
function assessmentPrevious(student:Student,assessment:Assessment){const sorted=student.assessments.slice().sort((a,b)=>a.date.localeCompare(b.date));const index=sorted.findIndex(item=>item.id===assessment.id);return index>0?sorted[index-1]:null;}
function assessmentSparkline(values:{label:string;value:number}[],label:string,suffix:string){if(values.length<2)return"";const width=720,height=180,pad=28;const min=Math.min(...values.map(v=>v.value)),max=Math.max(...values.map(v=>v.value));const span=Math.max(.1,max-min);const points=values.map((item,index)=>{const x=pad+(width-pad*2)*(index/Math.max(1,values.length-1));const y=height-pad-(height-pad*2)*((item.value-min)/span);return{x,y,...item};});const path=points.map((p,index)=>`${index?"L":"M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");return `<div class="chart"><div class="chart-title"><strong>${label}</strong><span>${assessmentMetric(values[values.length-1].value,suffix)}</span></div><svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Evolução de ${label}"><line x1="${pad}" x2="${width-pad}" y1="${height-pad}" y2="${height-pad}" stroke="#dce5e8"/><path d="${path}" fill="none" stroke="#1d7ca6" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>${points.map(p=>`<circle cx="${p.x}" cy="${p.y}" r="5" fill="#a8c93b"><title>${p.label}: ${assessmentMetric(p.value,suffix)}</title></circle>`).join("")}</svg><div class="chart-labels"><span>${values[0].label}</span><span>${values[values.length-1].label}</span></div></div>`;}
function openAssessmentReport(student:Student,assessment:Assessment){
  const popup=window.open("","_blank");if(!popup){alert("Permita a abertura de janelas para visualizar o relatório.");return;}
  const previous=assessmentPrevious(student,assessment);const history=student.assessments.slice().sort((a,b)=>a.date.localeCompare(b.date));
  const esc=(value:unknown)=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]!));
  const metric=(label:string,value:number|null|undefined,suffix:string,prev:number|null|undefined,accent="")=>`<article class="metric ${accent}"><span>${label}</span><strong>${assessmentMetric(value,suffix)}</strong>${prev!==null&&prev!==undefined&&value!==null&&value!==undefined?`<small>${assessmentDelta(value,prev,suffix)} vs. anterior</small>`:"<small>Sem comparação anterior</small>"}</article>`;
  const bmi=assessmentBmi(assessment),prevBmi=previous?assessmentBmi(previous):null,leanPct=assessmentLeanPercent(assessment),prevLeanPct=previous?assessmentLeanPercent(previous):null;
  const measurements=Object.entries(assessment.measurements||{}).filter(([,value])=>String(value||"").trim()).map(([key,value])=>`<tr><td>${esc(MEASUREMENT_LABELS[key]||key)}</td><td>${esc(value)} cm</td>${previous?.measurements?.[key as keyof Measurements]?`<td>${esc(previous.measurements[key as keyof Measurements])} cm</td>`:"<td>—</td>"}</tr>`).join("");
  const series=(pick:(a:Assessment)=>number|null|undefined)=>history.map(a=>({label:formatDate(a.date),value:pick(a)})).filter((item):item is {label:string;value:number}=>item.value!==null&&item.value!==undefined&&!Number.isNaN(item.value));
  const html=`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Avaliação · ${esc(student.name)} · ${formatDate(assessment.date)}</title><style>@page{size:A4;margin:12mm}*{box-sizing:border-box}body{margin:0;background:#eef2ef;color:#17232a;font-family:Arial,Helvetica,sans-serif}.sheet{width:min(1000px,calc(100% - 32px));margin:20px auto;background:#fff;border-radius:24px;overflow:hidden;box-shadow:0 22px 70px rgba(20,39,44,.14)}header{padding:28px 34px;background:linear-gradient(135deg,#143f38,#1d6f66);color:#fff;display:flex;justify-content:space-between;gap:24px;align-items:center}header img{width:170px;border-radius:12px;background:#fff}header p{margin:0 0 7px;font-size:12px;letter-spacing:.12em;font-weight:800;color:#dce9a8}h1{margin:0;font-size:30px}header .date{margin-top:8px;color:#d9e8e5}.content{padding:28px 34px}.hero{display:grid;grid-template-columns:1.25fr .75fr;gap:18px;margin-bottom:22px}.hero-card{padding:20px;border:1px solid #dfe8e3;border-radius:18px;background:#fbfcfa}.hero-card h2{margin:0 0 8px;font-size:19px;color:#166b91}.hero-card p{margin:4px 0;color:#5d6d72}.comparison{display:flex;align-items:center;justify-content:center;text-align:center;background:#f4f8e7}.comparison strong{font-size:25px;color:#597319}.comparison span{display:block;font-size:12px;color:#6e7b7d;margin-top:5px}.metrics{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}.metric{border:1px solid #dfe7e4;border-radius:15px;padding:14px;background:#fff}.metric span,.metric small{display:block;color:#738084;font-size:11px}.metric strong{display:block;font-size:22px;margin:6px 0;color:#143f38}.metric.primary{background:#f4f9df;border-color:#dbe8a9}.metric.blue{background:#edf7fb;border-color:#cbe4ef}.section{margin-top:28px}.section h2{font-size:18px;color:#166b91;margin:0 0 12px}.charts{display:grid;grid-template-columns:1fr 1fr;gap:14px}.chart{border:1px solid #dfe7e4;border-radius:16px;padding:14px}.chart-title{display:flex;justify-content:space-between;align-items:center}.chart-title span{font-weight:800;color:#597319}.chart svg{width:100%;height:145px}.chart-labels{display:flex;justify-content:space-between;font-size:10px;color:#788588}table{width:100%;border-collapse:collapse;border:1px solid #e1e7e5;border-radius:14px;overflow:hidden}th,td{padding:9px 10px;border-bottom:1px solid #e6ece9;text-align:left;font-size:12px}th{background:#f2f7e8;color:#41551f}.notes{padding:16px;border-radius:14px;background:#f7f9f8;white-space:pre-wrap}.photos{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}.photos img{width:100%;max-height:360px;object-fit:contain;border:1px solid #e1e7e5;border-radius:14px;background:#fafafa}footer{margin-top:28px;padding-top:12px;border-top:1px solid #e1e6e4;display:flex;justify-content:space-between;font-size:10px;color:#7a8688}.printbar{position:sticky;top:0;display:flex;justify-content:flex-end;gap:8px;padding:10px 16px;background:#fff;border-bottom:1px solid #e1e6e4;z-index:5}.printbar button{border:0;border-radius:9px;padding:9px 13px;font-weight:800;cursor:pointer}.printbar .primary{background:#a8c93b;color:#24310d}@media(max-width:760px){.hero,.charts{grid-template-columns:1fr}.metrics{grid-template-columns:1fr 1fr}.sheet{width:100%;margin:0;border-radius:0}header,.content{padding:20px}header img{width:120px}}@media print{body{background:#fff}.sheet{width:100%;margin:0;box-shadow:none;border-radius:0}.printbar{display:none}.content{padding:18px 20px}.metrics{grid-template-columns:repeat(4,1fr)}.chart svg{height:115px}}</style></head><body><div class="sheet"><div class="printbar"><button onclick="window.close()">Fechar</button><button class="primary" onclick="window.print()">Imprimir / Salvar PDF</button></div><header><div><p>AVALIAÇÃO CORPORAL · DMP</p><h1>${esc(student.name)}</h1><div class="date">${formatDate(assessment.date)} · ${esc(student.goal||"Objetivo não informado")}</div></div><a href="${location.origin}/app?home=1" aria-label="Ir para a Home do DMP"><img src="/logo-danilo.jpg" alt="Danilo Modesto Personal"></a></header><div class="content"><div class="hero"><div class="hero-card"><h2>Resumo da avaliação</h2><p>Relatório consolidado com composição corporal, medidas e evolução registrada no DMP.</p><p>${previous?`Comparação com ${formatDate(previous.date)}.`:"Primeira avaliação disponível para comparação."}</p></div><div class="hero-card comparison"><div><strong>${history.length}</strong><span>avaliação${history.length===1?"":"ões"} no histórico</span></div></div></div><div class="metrics">${metric("Peso",assessment.weight," kg",previous?.weight,"primary")}${metric("IMC",bmi,"",prevBmi,"blue")}${metric("Gordura corporal",assessment.bodyFatPercent,"%",previous?.bodyFatPercent,"primary")}${metric("Massa de gordura",assessment.fatMass," kg",previous?.fatMass,"blue")}${metric("Massa magra (kg)",assessmentLeanMassKg(assessment)," kg",previous?assessmentLeanMassKg(previous):null,"primary")}${metric("Massa magra (%)",leanPct,"%",prevLeanPct,"blue")}${metric("Água corporal",assessment.waterPercent,"%",previous?.waterPercent,"primary")}${metric("Massa muscular",assessment.muscleMass," kg",previous?.muscleMass,"blue")}${metric("Metabolismo basal",assessment.basalMetabolicRate," kcal",previous?.basalMetabolicRate,"primary")}${metric("Ângulo de fase",assessment.phaseAngle,"°",previous?.phaseAngle,"blue")}${metric("Gordura visceral",assessment.visceralFat,"",previous?.visceralFat,"primary")}${metric("Massa celular",assessment.bodyCellMass," kg",previous?.bodyCellMass,"blue")}${metric("Índice de hidratação",assessment.hydrationIndex,"",previous?.hydrationIndex,"primary")}${metric("Água corporal total",assessment.totalBodyWaterLiters," L",previous?.totalBodyWaterLiters,"blue")}${metric("Água na massa magra",assessment.waterLeanPercent,"%",previous?.waterLeanPercent,"primary")}${metric("Água intracelular",assessment.intracellularWaterLiters," L",previous?.intracellularWaterLiters,"blue")}${metric("Água extracelular",assessment.extracellularWaterLiters," L",previous?.extracellularWaterLiters,"primary")}${metric("Água intracelular",assessment.intracellularWaterPercent,"%",previous?.intracellularWaterPercent,"blue")}${metric("Massa muscular",assessment.muscleMassPercent,"%",previous?.muscleMassPercent,"primary")}${metric("Razão músculo/gordura",assessment.muscleFatRatio,"",previous?.muscleFatRatio,"blue")}${metric("Idade celular",assessment.cellularAge," anos",previous?.cellularAge,"primary")}</div>${history.length>1?`<section class="section"><h2>Evolução corporal</h2><div class="charts">${assessmentSparkline(series(a=>a.weight),"Peso"," kg")}${assessmentSparkline(series(a=>a.bodyFatPercent),"Gordura corporal","%")}${assessmentSparkline(series(a=>assessmentLeanMassKg(a)),"Massa magra (kg)"," kg")}${assessmentSparkline(series(a=>assessmentLeanPercent(a)),"Massa magra (%)","%")}</div></section>`:""}${measurements?`<section class="section"><h2>Perimetria</h2><table><thead><tr><th>Medida</th><th>Atual</th><th>Anterior</th></tr></thead><tbody>${measurements}</tbody></table></section>`:""}${assessment.notes?`<section class="section"><h2>Observações</h2><div class="notes">${esc(assessment.notes)}</div></section>`:""}${assessment.photos?.length?`<section class="section"><h2>Imagens da avaliação</h2><div class="photos">${assessment.photos.map(photo=>`<img src="${photo}" alt="Imagem da avaliação">`).join("")}</div></section>`:""}<footer><span>Danilo Modesto Personal Trainer</span><span>Relatório emitido em ${new Date().toLocaleString("pt-BR")}</span></footer></div></div></body></html>`;
  popup.document.open();popup.document.write(html);popup.document.close();
}
const MEASUREMENT_LABELS:Record<string,string>={neck:"Pescoço",shoulders:"Ombros",chest:"Tórax",waist:"Cintura",abdomen:"Abdômen",hips:"Quadril",rightArm:"Braço direito",leftArm:"Braço esquerdo",rightForearm:"Antebraço direito",leftForearm:"Antebraço esquerdo",rightThigh:"Coxa direita",leftThigh:"Coxa esquerda",rightCalf:"Panturrilha direita",leftCalf:"Panturrilha esquerda"};

function AssessmentPanel({student,onNew}:{student:Student;onNew:()=>void}) {
  const sorted=assessmentSorted(student);
  const latest=sorted[0]||null;
  const previous=latest?assessmentPrevious(student,latest):null;

  const comparison=latest?[
    {label:"Peso",value:assessmentMetric(latest.weight," kg"),delta:previous?assessmentDelta(latest.weight,previous.weight," kg"):null},
    {label:"Gordura corporal",value:assessmentMetric(latest.bodyFatPercent,"%"),delta:previous?assessmentDelta(latest.bodyFatPercent,previous.bodyFatPercent,"%"):null},
    {label:"Massa magra (kg)",value:assessmentMetric(assessmentLeanMassKg(latest)," kg"),delta:previous?assessmentDelta(assessmentLeanMassKg(latest),assessmentLeanMassKg(previous)," kg"):null},
    {label:"Massa magra (%)",value:assessmentMetric(assessmentLeanPercent(latest),"%"),delta:previous?assessmentDelta(assessmentLeanPercent(latest),assessmentLeanPercent(previous),"%"):null}
  ]:[];

  return <section className="panel assessment-history-panel">
    <div className="panel-head">
      <div>
        <h2>Avaliações</h2>
        <p className="muted">Histórico corporal e evolução do aluno.</p>
      </div>
      <button className="primary" onClick={onNew}>+ Nova avaliação</button>
    </div>

    <AssessmentInsights assessments={student.assessments} preferenceKey={student.id} onOpenRecord={id=>document.getElementById(`assessment-record-${id}`)?.scrollIntoView({behavior:"smooth",block:"center"})}/>
    {latest?
      <section className="assessment-comparison">
        <div className="assessment-comparison-head">
          <div>
            <span>COMPARAÇÃO MAIS RECENTE</span>
            <strong>{formatDate(latest.date)}</strong>
          </div>
          <small>{previous?`Comparado com ${formatDate(previous.date)}`:"Primeira avaliação registrada"}</small>
        </div>

        <div className="assessment-compare-grid">
          {comparison.map(item=>
            <article key={item.label}>
              <span>{item.label}</span>
              <strong>{item.value}</strong>
              <small>{item.delta?`${item.delta} vs. anterior`:"Sem comparação anterior"}</small>
            </article>
          )}
        </div>
      </section>
    :null}

    {sorted.length>1?<AssessmentTrendChart student={student}/>:null}

    {sorted.length?
      <div className="assessment-history-list">
        {sorted.map(assessment=>{
          const previousAssessment=assessmentPrevious(student,assessment);
          return <article id={`assessment-record-${assessment.id}`} className="assessment-card assessment-card-rich" key={assessment.id}>
            <div className="assessment-card-main">
              <div className="assessment-card-date">
                <small>Avaliação</small>
                <strong>{formatDate(assessment.date)}</strong>
              </div>

              <div className="assessment-card-metrics">
                <span><small>Peso</small><b>{assessmentMetric(assessment.weight," kg")}</b></span>
                <span><small>Gordura</small><b>{assessmentMetric(assessment.bodyFatPercent,"%")}</b></span>
                <span><small>Massa magra (kg)</small><b>{assessmentMetric(assessmentLeanMassKg(assessment)," kg")}</b></span>
                <span><small>Massa magra (%)</small><b>{assessmentMetric(assessmentLeanPercent(assessment),"%")}</b></span>
              </div>

              <div className="assessment-card-actions">
                <button className="primary" onClick={()=>openAssessmentReport(student,assessment)}>Ver relatório</button>
                {previousAssessment?<small>Comparação com {formatDate(previousAssessment.date)}</small>:<small>Primeira avaliação</small>}
              </div>
            </div>

            {assessment.photos.length?
              <div className="assessment-photos">
                {assessment.photos.slice(0,4).map((photo,photoIndex)=>
                  <img key={photoIndex} src={photo} alt={`Avaliação ${photoIndex+1}`}/>
                )}
              </div>
            :null}
          </article>
        })}
      </div>
    :<p className="muted">Nenhuma avaliação registrada.</p>}
  </section>;
}


type StudentFileCategory =
  | "MEDICAL_CERTIFICATE"
  | "EXAM"
  | "ASSESSMENT"
  | "REPORT"
  | "DOCUMENT"
  | "OTHER";

type StudentFileRecord = {
  id:string;
  studentId:string;
  name:string;
  category:StudentFileCategory;
  date:string;
  notes:string;
  mimeType:string;
  size:number;
  dataUrl:string;
  createdAt:string;
};

function studentFileCategoryLabel(category:StudentFileCategory){
  if(category==="MEDICAL_CERTIFICATE")return "Atestado médico";
  if(category==="EXAM")return "Exame";
  if(category==="ASSESSMENT")return "Avaliação";
  if(category==="REPORT")return "Laudo";
  if(category==="DOCUMENT")return "Documento";
  return "Outro";
}

function StudentFilesPanel({student}:{student:Student}) {
  const [files,setFiles]=useState<StudentFileRecord[]>([]);
  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState(false);
  const [selectedFile,setSelectedFile]=useState<File|null>(null);
  const [category,setCategory]=useState<StudentFileCategory>("DOCUMENT");
  const [date,setDate]=useState(today());
  const [notes,setNotes]=useState("");

  async function loadFiles(){
    setLoading(true);
    try{
      const response=await fetch(`/api/student-files?studentId=${encodeURIComponent(student.id)}`,{cache:"no-store"});
      const result=await response.json();
      setFiles(Array.isArray(result.data)?result.data:[]);
    }catch{
      setFiles([]);
    }finally{
      setLoading(false);
    }
  }

  useEffect(()=>{
    void loadFiles();
  },[student.id]);

  async function saveFile(){
    if(!selectedFile)return;

    if(selectedFile.size>5*1024*1024){
      alert("O arquivo deve ter no máximo 5 MB.");
      return;
    }

    const allowed=
      selectedFile.type==="application/pdf"||
      selectedFile.type.startsWith("image/");

    if(!allowed){
      alert("Envie um arquivo PDF ou uma imagem.");
      return;
    }

    setSaving(true);

    try{
      const dataUrl=await fileToDataUrl(selectedFile);

      const response=await fetch("/api/student-files",{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({
          studentId:student.id,
          name:selectedFile.name,
          category,
          date,
          notes:notes.trim(),
          mimeType:selectedFile.type,
          size:selectedFile.size,
          dataUrl
        })
      });

      const result=await response.json();

      if(!response.ok||!result.ok){
        throw new Error(result.error||"Erro ao salvar arquivo");
      }

      setSelectedFile(null);
      setNotes("");
      setDate(today());
      await loadFiles();
    }catch(error){
      console.error(error);
      alert("Não foi possível salvar o arquivo.");
    }finally{
      setSaving(false);
    }
  }

  async function removeFile(file:StudentFileRecord){
    if(!confirm(`Excluir “${file.name}”?`))return;

    try{
      const response=await fetch(`/api/student-files?id=${encodeURIComponent(file.id)}`,{
        method:"DELETE"
      });

      if(!response.ok)throw new Error();
      setFiles(current=>current.filter(item=>item.id!==file.id));
    }catch{
      alert("Não foi possível excluir o arquivo.");
    }
  }

  return <section className="panel student-files-panel">
    <div className="panel-head">
      <div>
        <h2>📁 Arquivos do aluno</h2>
        <p className="muted">Atestados, exames, avaliações, laudos e outros documentos vinculados a {student.name}.</p>
      </div>
    </div>

    <div className="student-file-upload">
      <label className="student-file-picker">
        <span>Arquivo</span>
        <input
          type="file"
          accept="application/pdf,image/*"
          onChange={event=>setSelectedFile(event.target.files?.[0]||null)}
        />
        <strong>{selectedFile?.name||"Selecionar PDF ou imagem"}</strong>
      </label>

      <label>
        Categoria
        <select
          value={category}
          onChange={event=>setCategory(event.target.value as StudentFileCategory)}
        >
          <option value="MEDICAL_CERTIFICATE">Atestado médico</option>
          <option value="EXAM">Exame</option>
          <option value="ASSESSMENT">Avaliação</option>
          <option value="REPORT">Laudo</option>
          <option value="DOCUMENT">Documento</option>
          <option value="OTHER">Outro</option>
        </select>
      </label>

      <label>
        Data
        <input
          type="date"
          value={date}
          onChange={event=>setDate(event.target.value)}
        />
      </label>

      <label className="student-file-notes">
        Observação
        <input
          value={notes}
          onChange={event=>setNotes(event.target.value)}
          placeholder="Ex.: retorno médico, exame de joelho..."
        />
      </label>

      <button
        className="primary"
        disabled={!selectedFile||saving}
        onClick={()=>void saveFile()}
      >
        {saving?"Enviando...":"+ Adicionar arquivo"}
      </button>
    </div>

    {loading?
      <div className="empty-review">
        <span>Carregando arquivos...</span>
      </div>
    :files.length?
      <div className="student-file-list">
        {files.map(file=>
          <article className="student-file-row" key={file.id}>
            <div className="student-file-icon">
              {file.mimeType==="application/pdf"?"PDF":"IMG"}
            </div>

            <div className="student-file-info">
              <strong>{file.name}</strong>
              <span>
                {studentFileCategoryLabel(file.category)}
                {" · "}
                {formatDate(file.date)}
              </span>
              {file.notes?<small>{file.notes}</small>:null}
            </div>

            <div className="student-file-actions">
              <a
                className="secondary button-link"
                href={file.dataUrl}
                target="_blank"
                rel="noreferrer"
              >
                Abrir
              </a>

              <button
                className="danger-link"
                onClick={()=>void removeFile(file)}
              >
                Excluir
              </button>
            </div>
          </article>
        )}
      </div>
    :
      <div className="empty-review">
        <strong>Nenhum arquivo</strong>
        <span>Use esta área para organizar documentos importantes deste aluno.</span>
      </div>
    }
  </section>;
}

type StudentFormPayload = Pick<Student,"name"|"phone"|"email"|"goal"|"profession"|"modality"|"weeklyFrequency"|"trainingSchedule"|"financialActive"|"monthlyAmount"|"financeDueDay"|"notes"|"restrictions"|"injuries"|"medications"|"emergencyContact"|"emergencyPhone"|"startDate"|"birthDate"|"gender"|"tennisCategory"> & {status?: Student["status"]};
function StudentForm({title,initialStudent,onClose,onSave,onLifecycleSaved}:{title:string;initialStudent?:Student;onClose:()=>void;onSave:(payload:StudentFormPayload)=>void;onLifecycleSaved?:(students:Student[])=>void}) {
  const [form,setForm]=useState<StudentFormPayload>({name:initialStudent?.name||"",phone:initialStudent?.phone||"",email:initialStudent?.email||"",goal:initialStudent?.goal||"",profession:initialStudent?.profession||"",modality:initialStudent?.modality||"",weeklyFrequency:initialStudent?.weeklyFrequency||"",trainingSchedule:initialStudent?.trainingSchedule||"",financialActive:initialStudent?.financialActive,monthlyAmount:initialStudent?.monthlyAmount,financeDueDay:initialStudent?.financeDueDay,notes:initialStudent?.notes||"",restrictions:initialStudent?.restrictions||"",injuries:initialStudent?.injuries||"",medications:initialStudent?.medications||"",emergencyContact:initialStudent?.emergencyContact||"",emergencyPhone:initialStudent?.emergencyPhone||"",startDate:initialStudent?.startDate||"",birthDate:initialStudent?.birthDate||"",gender:initialStudent?.gender,tennisCategory:initialStudent?.tennisCategory||null,status:initialStudent?.status});
  const age=calculateAge(form.birthDate);
  useEffect(()=>{
    if(!initialStudent||initialStudent.financialActive!==undefined)return;
    let cancelled=false;
    const normalizeFinanceName=(value:string)=>value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9 ]/g," ").replace(/\s+/g," ").trim();
    fetch("/api/finance",{cache:"no-store"})
      .then(response=>response.ok?response.json():Promise.reject())
      .then(payload=>{
        if(cancelled||!payload?.data)return;
        const finance=payload.data as FinanceData;
        const current=finance.personalInvoices.filter(invoice=>invoice.competence===finance.currentCompetence&&!invoice.excludedFromTotals);
        const byId=current.filter(invoice=>invoice.studentId===initialStudent.id);
        const byName=current.filter(invoice=>!invoice.studentId&&normalizeFinanceName(invoice.studentName)===normalizeFinanceName(initialStudent.name));
        const invoice=byId.length===1?byId[0]:byId.length===0&&byName.length===1?byName[0]:null;
        if(!invoice)return;
        setForm(currentForm=>currentForm.financialActive===undefined?{
          ...currentForm,
          financialActive:true,
          monthlyAmount:invoice.expectedAmount,
          financeDueDay:invoice.dueDay,
        }:currentForm);
      })
      .catch(()=>{});
    return()=>{cancelled=true;};
  },[initialStudent]);
  function submit(event:FormEvent){event.preventDefault();if(!form.name.trim())return;onSave({...form,name:form.name.trim()});}
  return <div className="modal-backdrop"><section className="modal modal-large"><div className="modal-head"><div><h2>{title}</h2><p className="muted">Cadastro completo para atendimento e segurança.</p></div><button className="text-button" onClick={onClose}>Fechar</button></div><form className="form-grid" onSubmit={submit}>
    <label>Nome<input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required /></label><label>Telefone<input value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} /></label>
    <label>E-mail<input type="email" value={form.email||""} onChange={e=>setForm({...form,email:e.target.value})} /></label><label>Profissão<input value={form.profession||""} onChange={e=>setForm({...form,profession:e.target.value})} /></label>
    <label>Data de início<input type="date" value={form.startDate} onChange={e=>setForm({...form,startDate:e.target.value})} /></label><label>Data de nascimento<input type="date" value={form.birthDate} onChange={e=>setForm({...form,birthDate:e.target.value})} />{age!==null?<small>Idade atual: {age} anos</small>:null}</label><label>Sexo<select value={form.gender||""} onChange={e=>setForm({...form,gender:(e.target.value||undefined) as Student["gender"]})}><option value="">Não informado</option><option value="MALE">Masculino</option><option value="FEMALE">Feminino</option></select></label>
    {initialStudent?<fieldset className="full student-finance-box"><legend>Situação do cadastro</legend><p>{initialStudent.status==="ARCHIVED"?"Inativo":"Ativo"}</p><StudentLifecycle student={initialStudent} onSaved={next=>{const updated=next.find(x=>x.id===initialStudent.id);if(updated)setForm(f=>({...f,status:updated.status,financialActive:updated.financialActive,monthlyAmount:updated.monthlyAmount,financeDueDay:updated.financeDueDay,trainingSchedule:updated.trainingSchedule}));onLifecycleSaved?.(next);}}/><small>A inativação confere agenda e mensalidades automaticamente. Os demais campos deste formulário são gravados em Salvar aluno.</small></fieldset>:null}
    <label>Modalidade<input value={form.modality||""} onChange={e=>setForm({...form,modality:e.target.value})} placeholder="Ex.: musculação, tênis, corrida" /></label><label>Frequência semanal<input value={form.weeklyFrequency||""} onChange={e=>setForm({...form,weeklyFrequency:e.target.value})} placeholder="Ex.: 2x por semana" /></label>
    <label className="full">Dias e horários fixos<input value={form.trainingSchedule||""} onChange={e=>setForm({...form,trainingSchedule:e.target.value})} placeholder="Ex.: segunda 7h · quarta 7h" /><small>Informação exibida no topo do Dashboard do Aluno.</small></label>
    <fieldset className="full student-finance-box"><legend>Financeiro do Personal</legend><label className="student-finance-toggle"><input type="checkbox" checked={form.financialActive===true} onChange={e=>setForm({...form,financialActive:e.target.checked})}/><span><strong>Ativar no Financeiro</strong><small>Alunos antigos entram preenchidos com a mensalidade e o vencimento já existentes quando o vínculo é seguro.</small></span></label>{form.financialActive===true?<div className="student-finance-grid"><label>Mensalidade (R$)<input type="number" min="0" step="0.01" value={form.monthlyAmount??""} onChange={e=>setForm({...form,monthlyAmount:e.target.value===""?undefined:Number(e.target.value)})} required /></label><label>Vencimento (dia)<input type="number" min="1" max="31" value={form.financeDueDay??""} onChange={e=>setForm({...form,financeDueDay:e.target.value===""?undefined:Number(e.target.value)})} required /></label><small className="full">O cadastro passa a comandar as próximas mensalidades. Pagamentos e competências anteriores continuam preservados.</small></div>:<small className="student-finance-off">Desativado: não cria novas cobranças automáticas. O histórico existente não é apagado.</small>}</fieldset>
    <fieldset className="full tennis-category-picker"><legend>Categoria DS Tênis</legend>{([null,"RED","ORANGE","GREEN"] as const).map(category=><button type="button" key={category||"NONE"} className={form.tennisCategory===category?"selected":""} onClick={()=>setForm({...form,tennisCategory:category})}><StudentCategoryDot category={category}/>{category===null?"Sem categoria":category==="RED"?"Vermelha":category==="ORANGE"?"Laranja":"Verde"}</button>)}</fieldset>
    <label className="full">Objetivo<input value={form.goal} onChange={e=>setForm({...form,goal:e.target.value})} /></label>
    <label className="full">⚠ Restrições / cuidados importantes<textarea rows={3} value={form.restrictions} onChange={e=>setForm({...form,restrictions:e.target.value})} placeholder="O que você precisa lembrar antes de prescrever ou iniciar a aula." /></label>
    <label className="full">Lesões / dores<textarea rows={3} value={form.injuries||""} onChange={e=>setForm({...form,injuries:e.target.value})} /></label>
    <label className="full">Medicações / informações relevantes<textarea rows={2} value={form.medications||""} onChange={e=>setForm({...form,medications:e.target.value})} /></label>
    <label>Contato de emergência<input value={form.emergencyContact||""} onChange={e=>setForm({...form,emergencyContact:e.target.value})} /></label><label>Telefone emergência<input value={form.emergencyPhone||""} onChange={e=>setForm({...form,emergencyPhone:e.target.value})} /></label>
    <label className="full">Observações gerais<textarea rows={4} value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})} /></label><button className="primary full">Salvar aluno</button></form></section></div>;
}

function DuplicateWorkoutModal({workout,students,sourceStudentId,onClose,onConfirm}:{workout:Workout;students:Student[];sourceStudentId:string;onClose:()=>void;onConfirm:(studentId:string,slot:WorkoutSlot)=>void}){
  const targets=students.filter(student=>student.status==="ACTIVE"&&student.id!==sourceStudentId).sort((a,b)=>a.name.localeCompare(b.name,"pt-BR"));
  const [studentId,setStudentId]=useState(targets[0]?.id||"");
  const [slot,setSlot]=useState<WorkoutSlot>(workout.slot||"A");
  return <div className="modal-backdrop"><section className="modal"><div className="modal-head"><div><h2>Duplicar ficha</h2><p className="muted">Copie “{workout.name}” para outro aluno. A cópia poderá ser editada normalmente.</p></div><button className="text-button" onClick={onClose}>Fechar</button></div><div className="form-grid"><label className="full">Aluno<select value={studentId} onChange={event=>setStudentId(event.target.value)}>{targets.map(student=><option key={student.id} value={student.id}>{student.name}</option>)}</select></label><label className="full">Destino<select value={slot} onChange={event=>setSlot(event.target.value as WorkoutSlot)}>{WORKOUT_SLOTS.map(value=><option key={value} value={value}>Treino {value}</option>)}</select></label><button className="primary full" disabled={!studentId} onClick={()=>onConfirm(studentId,slot)}>Duplicar ficha</button></div></section></div>;
}

function WorkoutSlotsPanel({student,onEdit,onStart,onArchive,onClear,onCopy}:{student:Student;onEdit:(slot:WorkoutSlot,workout:Workout|null)=>void;onStart:(workout:Workout)=>void;onArchive:(workout:Workout)=>void;onClear:(workout:Workout)=>void;onCopy:(workout:Workout)=>void}) {
  const entries=getStudentWorkoutEntries(student);
  const archived=getArchivedWorkouts(student);

  return <div className="workout-section-stack">
    <section className="panel workout-library-panel">
      <div className="panel-head workout-library-head">
        <div><h2>Treinos planejados</h2><p className="muted">Cada aba é independente. Monte A, B, C e D com o protocolo que quiser.</p></div>
        <span className="status-chip ok">{entries.length}/4 montados</span>
      </div>
      <div className="workout-tabs-grid">{WORKOUT_SLOTS.map(slot=>{
        const entry=entries.find(item=>item.slot===slot);
        const workout=entry?.workout;
        const validity=workout?workoutValidityInfo(student,workout):null;
        return <article className={`workout-slot-card ${workout?"filled":"empty"}`} key={slot}>
          <div className="workout-slot-head">{workout?.validityStartDate&&/^\d{4}-\d\d-\d\d/.test(workout.validityStartDate)?<small className="desk-only">Início da validade · {formatDate(workout.validityStartDate.slice(0,10))}</small>:null}<span className="workout-slot-badge">Treino {slot}</span>{workout?<span className="protocol-chip">{workoutProtocolLabel(workout.protocol)}</span>:<span className="status-chip">Vazio</span>}</div>
          {workout?<><h3>{workout.name||`Treino ${slot}`}</h3><p className="workout-slot-meta">{workout.exercises.length} exercício{workout.exercises.length===1?"":"s"} · {workout.sequenceSize||defaultSequenceSize(workout.protocol||"CONVENTIONAL")} por sequência</p>{validity&&validity.status!=="NONE"?<div className={`workout-validity-badge ${validity.status.toLowerCase()}`}><strong>{validity.label}</strong>{workout.validityMode==="PERIOD"&&validity.endDate?<small>Termina em {formatDate(validity.endDate)}</small>:workout.validityMode==="SESSIONS"?<small>{validity.completed}/{workout.validitySessionTarget||0} sessões realizadas</small>:null}</div>:null}{workout.notes?<p className="workout-slot-note">{workout.notes}</p>:null}<ul className="workout-slot-preview">{workout.exercises.slice(0,6).map((exercise,index)=><li key={exercise.id}><strong>{index+1}.</strong> {exercise.name}<small>{exercise.sets||exercise.reps?`${exercise.sets}×${exercise.reps}`:""}{exercise.load?` · ${exercise.load}`:""}</small></li>)}</ul>{workout.exercises.length>6?<small className="muted">+ {workout.exercises.length-6} exercícios</small>:null}<div className="workout-slot-actions workout-slot-actions-share"><button className="secondary" onClick={()=>onEdit(slot,workout)}>Editar</button><button className="secondary" onClick={()=>onCopy(workout)}>Duplicar</button><button className="secondary" onClick={()=>openWorkoutSharePreview(student,workout)}>Compartilhar</button><CompactActions label="Outras ações"><button className="secondary archive-workout-button" onClick={()=>onArchive(workout)}>Arquivar</button><button className="secondary clear-workout-button" onClick={()=>onClear(workout)}>🗑 Limpar treino</button></CompactActions><button className="primary" onClick={()=>onStart(workout)}>▶ Iniciar treino</button></div></>:<><div className="workout-slot-empty"><strong>Treino {slot} ainda não montado</strong><span>Escolha o protocolo e adicione os exercícios.</span></div><button className="primary" onClick={()=>onEdit(slot,null)}>+ Montar Treino {slot}</button></>}
        </article>
      })}</div>
    </section>

    <section className="panel archived-workouts-panel">
      <div className="panel-head workout-library-head">
        <div><h2>Treinos arquivados</h2><p className="muted">Fichas antigas ficam guardadas aqui para consulta. Arquivar não altera o histórico das aulas.</p></div>
        <span className="status-chip">{archived.length} arquivado{archived.length===1?"":"s"}</span>
      </div>
      {archived.length?<div className="archived-workout-list">{archived.map(workout=>{
        const slot=workout.slot;
        const archivedName=slot?`Treino ${slot} · ${workout.name||`Treino ${slot}`}`:workout.name||"Ficha anterior";
        return <details className="archived-workout-item" key={workout.id}>
          <summary>
            <span><strong>{archivedName}</strong><small>{workoutProtocolLabel(workout.protocol)} · {workout.exercises.length} exercício{workout.exercises.length===1?"":"s"}</small></span>
            <span className="archived-workout-date">{workout.archivedAt?`Arquivado em ${formatDate(workout.archivedAt)}`:"Arquivado anteriormente"}</span>
          </summary>
          {workout.notes?<p className="workout-slot-note">{workout.notes}</p>:null}
          <ul className="simple-list archived-exercise-list">{workout.exercises.map((exercise,index)=><li key={exercise.id}><strong>{index+1}. {exercise.block?`${exercise.block} · `:""}{exercise.name}</strong>{exercise.sets||exercise.reps?` — ${exercise.sets}×${exercise.reps}`:""}{exercise.load?` — ${exercise.load}`:""}{exercise.notes?` — ${exercise.notes}`:""}</li>)}</ul>
        </details>
      })}</div>:<div className="empty-review"><strong>Nenhum treino arquivado</strong><span>Quando você trocar uma ficha, use “Arquivar” para guardar o planejamento antigo e liberar a aba.</span></div>}
    </section>
  </div>;
}

function WorkoutEditor({student,workout,slot,exerciseCatalog,personalTemplates,onTemplatesChange,onBack,onSave}:{student:Student;workout:Workout|null;slot:WorkoutSlot;exerciseCatalog:string[];personalTemplates:PersonalWorkoutTemplate[];onTemplatesChange:(templates:PersonalWorkoutTemplate[])=>void;onBack:()=>void;onSave:(workout:Workout)=>void}) {
  const initialProtocol=workout?.protocol||"CONVENTIONAL";
  const [name,setName]=useState(workout?.name||`Treino ${slot}`);
  const [week,setWeek]=useState(workout?.week||1);
  const [protocol,setProtocol]=useState<WorkoutProtocol>(initialProtocol);
  const [sequenceSize,setSequenceSize]=useState(workout?.sequenceSize||defaultSequenceSize(initialProtocol));
  const [workoutNotes,setWorkoutNotes]=useState(workout?.notes||"");
  const [validityMode,setValidityMode]=useState<"NONE"|"PERIOD"|"SESSIONS">(workout?.validityMode||"NONE");
  const [validityStartDate,setValidityStartDate]=useState(workout?.validityStartDate||today());
  const [validityWeeks,setValidityWeeks]=useState(workout?.validityWeeks||3);
  const [validitySessionTarget,setValiditySessionTarget]=useState(workout?.validitySessionTarget||12);
  const [exercises,setExercises]=useState<Exercise[]>((workout?.exercises||[]).map(ex=>({...ex,notes:ex.notes||""})));
  const [dictation,setDictation]=useState("");
  const [dictating,setDictating]=useState(false);
  const [removedExercise,setRemovedExercise]=useState<{exercise:Exercise;index:number}|null>(null);
  useEffect(()=>{
    const previousTitle=document.title;
    document.title=`${student.name} · Treino ${slot} · DMP`;
    return()=>{document.title=previousTitle;};
  },[student.name,slot]);

  function applyDictation(){
    const text=dictation.trim(); if(!text)return;
    const detected=detectWorkoutProtocol(text); if(detected){setProtocol(detected);setSequenceSize(defaultSequenceSize(detected));}
    const parsed=organizeQuickTranscript(text.replace(/treino\s+em\s+sistema\s+(?:convencional|b7|bi[- ]?set|tri[- ]?set|circuito|personalizado)[.,;:]?/i,"").replace(/fim\s+do\s+treino[.!]?/i,""));
    if(parsed.length)setExercises(parsed.map((ex,index)=>({...ex,block:ex.block?`Bloco ${ex.block}`:sequenceBlockLabel(detected||protocol,index,defaultSequenceSize(detected||protocol)),notes:ex.notes||""})));
  }
  function listenWorkout(){
    const SpeechRecognition=(window as any).SpeechRecognition||(window as any).webkitSpeechRecognition;

    if(!SpeechRecognition){
      alert("O reconhecimento de voz não está disponível neste navegador. Você pode colar ou digitar o treino.");
      return;
    }

    const voiceWindow=window as any;

    // Segundo toque: encerra o ditado.
    if(voiceWindow.__dmpWorkoutShouldListen){
      voiceWindow.__dmpWorkoutShouldListen=false;

      const activeRecognition=voiceWindow.__dmpWorkoutRecognition;
      if(activeRecognition){
        activeRecognition.onend=null;
        try{activeRecognition.stop();}catch{}
      }

      voiceWindow.__dmpWorkoutRecognition=null;
      voiceWindow.__dmpWorkoutLastFinalText="";
      voiceWindow.__dmpWorkoutLastFinalAt=0;
      setDictating(false);
      return;
    }

    const normalizeVoiceText=(value:string)=>
      value
        .toLocaleLowerCase("pt-BR")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g,"")
        .replace(/[^\p{L}\p{N}\s]/gu," ")
        .replace(/\s+/g," ")
        .trim();

    const appendWithoutDuplicate=(current:string,incoming:string)=>{
      const cleanIncoming=incoming.replace(/\s+/g," ").trim();
      if(!cleanIncoming)return current;

      const now=Date.now();
      const normalizedIncoming=normalizeVoiceText(cleanIncoming);
      const lastFinal=String(voiceWindow.__dmpWorkoutLastFinalText||"");
      const normalizedLast=normalizeVoiceText(lastFinal);
      const lastAt=Number(voiceWindow.__dmpWorkoutLastFinalAt||0);

      if(normalizedLast && now-lastAt<3500){
        if(normalizedIncoming===normalizedLast){
          voiceWindow.__dmpWorkoutLastFinalAt=now;
          return current;
        }

        if(normalizedIncoming.startsWith(normalizedLast+" ")){
          const previousWords=lastFinal.trim().split(/\s+/).filter(Boolean).length;
          const incomingWords=cleanIncoming.split(/\s+/).filter(Boolean);
          const delta=incomingWords.slice(previousWords).join(" ").trim();

          voiceWindow.__dmpWorkoutLastFinalText=cleanIncoming;
          voiceWindow.__dmpWorkoutLastFinalAt=now;

          if(!delta)return current;
          return current.trim() ? `${current.trim()} ${delta}` : delta;
        }

        if(normalizedLast.startsWith(normalizedIncoming+" ")){
          voiceWindow.__dmpWorkoutLastFinalAt=now;
          return current;
        }
      }

      const currentWords=current.trim().split(/\s+/).filter(Boolean);
      const incomingWords=cleanIncoming.split(/\s+/).filter(Boolean);
      let overlap=0;
      const maxOverlap=Math.min(12,currentWords.length,incomingWords.length);

      for(let size=maxOverlap;size>=1;size--){
        const currentTail=normalizeVoiceText(currentWords.slice(-size).join(" "));
        const incomingHead=normalizeVoiceText(incomingWords.slice(0,size).join(" "));

        if(currentTail && currentTail===incomingHead){
          overlap=size;
          break;
        }
      }

      const remainder=incomingWords.slice(overlap).join(" ").trim();

      voiceWindow.__dmpWorkoutLastFinalText=cleanIncoming;
      voiceWindow.__dmpWorkoutLastFinalAt=now;

      if(!remainder)return current;

      const base=current.trim();
      return base ? `${base} ${remainder}` : remainder;
    };

    const startRecognition=()=>{
      if(!voiceWindow.__dmpWorkoutShouldListen)return;

      const recognition=new SpeechRecognition();
      voiceWindow.__dmpWorkoutRecognition=recognition;

      recognition.lang="pt-BR";
      recognition.continuous=true;
      recognition.interimResults=false;
      recognition.maxAlternatives=1;

      let processedResults=0;

      recognition.onstart=()=>setDictating(true);

      recognition.onresult=(event:any)=>{
        let finalText="";
        const resultIndex=typeof event.resultIndex==="number" ? event.resultIndex : 0;
        const startIndex=Math.max(resultIndex,processedResults);

        for(let i=startIndex;i<event.results.length;i++){
          const result=event.results[i];

          if(result?.isFinal){
            const spoken=String(result[0]?.transcript||"").trim();

            if(spoken)finalText+=`${spoken} `;
            processedResults=Math.max(processedResults,i+1);
          }
        }

        if(finalText.trim()){
          setDictation(current=>appendWithoutDuplicate(current,finalText.trim()));
        }
      };

      recognition.onerror=(event:any)=>{
        if(
          event.error==="not-allowed" ||
          event.error==="service-not-allowed" ||
          event.error==="audio-capture"
        ){
          voiceWindow.__dmpWorkoutShouldListen=false;
          voiceWindow.__dmpWorkoutRecognition=null;
          voiceWindow.__dmpWorkoutLastFinalText="";
          voiceWindow.__dmpWorkoutLastFinalAt=0;
          setDictating(false);
        }
      };

      recognition.onend=()=>{
        voiceWindow.__dmpWorkoutRecognition=null;

        if(voiceWindow.__dmpWorkoutShouldListen){
          setDictating(true);

          window.setTimeout(()=>{
            if(voiceWindow.__dmpWorkoutShouldListen){
              startRecognition();
            }
          },350);
        }else{
          setDictating(false);
        }
      };

      try{
        recognition.start();
      }catch{
        if(voiceWindow.__dmpWorkoutShouldListen){
          window.setTimeout(startRecognition,350);
        }
      }
    };

    voiceWindow.__dmpWorkoutShouldListen=true;
    voiceWindow.__dmpWorkoutLastFinalText="";
    voiceWindow.__dmpWorkoutLastFinalAt=0;
    startRecognition();
  }

  function updateExercise(id:string,patch:Partial<Exercise>){setExercises(current=>current.map(item=>item.id===id?{...item,...patch}:item));}
  function addExercise(){setExercises(current=>[...current,{id:crypto.randomUUID(),block:"",name:"",sets:"3",reps:"12",load:"",notes:""}]);}
  function moveExercise(id:string,direction:-1|1){
    setExercises(current=>{
      const index=current.findIndex(item=>item.id===id);
      if(index<0)return current;
      const target=index+direction;
      if(target<0||target>=current.length)return current;
      const next=[...current];
      const temporary=next[index];
      next[index]=next[target];
      next[target]=temporary;
      return next;
    });
  }

  function workoutExportPayload(){
    return {
      studentName:student.name,
      slot,
      workoutName:name||`Treino ${slot}`,
      protocolLabel:workoutProtocolLabel(protocol),
      week,
      notes:workoutNotes,
      exercises:exercises
        .filter(exercise=>exercise.name.trim())
        .map((exercise,index)=>({
          ...exercise,
          block:exercise.block?.trim()||sequenceBlockLabel(protocol,index,sequenceSize),
          name:exercise.name.trim()
        }))
    };
  }
  function removeExercise(id:string){setExercises(current=>{const index=current.findIndex(item=>item.id===id);if(index<0)return current;setRemovedExercise({exercise:current[index],index});return current.filter(item=>item.id!==id);});}
  function undoExerciseRemoval(){if(!removedExercise)return;setExercises(current=>{const next=[...current];next.splice(Math.min(removedExercise.index,next.length),0,removedExercise.exercise);return next;});setRemovedExercise(null);}
  function changeProtocol(next:WorkoutProtocol){setProtocol(next);setSequenceSize(defaultSequenceSize(next));}
  function organizeSequences(){setExercises(current=>current.map((exercise,index)=>({...exercise,block:sequenceBlockLabel(protocol,index,sequenceSize)})));}
  function applyPersonalTemplate(template:PersonalWorkoutTemplate){
    if(exercises.some(exercise=>exercise.name.trim())&&!confirm(`Substituir os exercícios atuais pelo modelo “${template.name}”?`))return;

    setName(template.name);
    setProtocol(template.protocol);
    setSequenceSize(template.sequenceSize);
    setWorkoutNotes(template.notes||"");

    setExercises(template.exercises.map((exercise,index)=>({
      ...exercise,
      id:crypto.randomUUID(),
      block:exercise.block||sequenceBlockLabel(template.protocol,index,template.sequenceSize),
      name:cleanExerciseCatalogName(exercise.name)||exercise.name.trim(),
      load:"",
      notes:exercise.notes||""
    })));
  }

  function saveAsPersonalTemplate(){
    const cleanExercises=exercises
      .filter(exercise=>exercise.name.trim())
      .map((exercise,index)=>({
        ...exercise,
        id:crypto.randomUUID(),
        block:exercise.block?.trim()||sequenceBlockLabel(protocol,index,sequenceSize),
        name:exercise.name.trim(),
        sets:exercise.sets.trim(),
        reps:exercise.reps.trim(),
        load:"",
        notes:exercise.notes?.trim()||""
      }));

    if(!cleanExercises.length){
      alert("Adicione pelo menos um exercício antes de salvar como modelo.");
      return;
    }

    const suggested=name.trim()||`Treino ${slot}`;
    const templateName=prompt("Nome do modelo:",suggested)?.trim();

    if(!templateName)return;

    if(personalTemplates.some(item=>normalizeName(item.name)===normalizeName(templateName))){
      alert("Já existe um modelo com esse nome. Escolha outro nome para evitar duplicidade na biblioteca.");
      return;
    }

    const description=prompt(
      "Descrição curta do modelo:",
      `${workoutProtocolLabel(protocol)} · ${cleanExercises.length} exercícios`
    )?.trim()||"";

    const now=new Date().toISOString();

    const template:PersonalWorkoutTemplate={
      id:crypto.randomUUID(),
      name:templateName,
      description,
      protocol,
      sequenceSize:Math.max(1,sequenceSize),
      notes:workoutNotes.trim(),
      exercises:cleanExercises,
      createdAt:now,
      updatedAt:now
    };

    onTemplatesChange([template,...personalTemplates]);
    alert(`Modelo “${templateName}” salvo na Biblioteca de Treinos.`);
  }

  function renamePersonalTemplate(template:PersonalWorkoutTemplate){
    const nextName=prompt("Novo nome do modelo:",template.name)?.trim();
    if(!nextName||nextName===template.name)return;
    if(personalTemplates.some(item=>item.id!==template.id&&normalizeName(item.name)===normalizeName(nextName))){
      alert("Já existe outro modelo com esse nome.");
      return;
    }

    onTemplatesChange(personalTemplates.map(item=>
      item.id===template.id
        ?{...item,name:nextName,updatedAt:new Date().toISOString()}
        :item
    ));
  }

  function deletePersonalTemplate(template:PersonalWorkoutTemplate){
    if(!confirm(`Excluir o modelo “${template.name}” da biblioteca?`))return;
    onTemplatesChange(personalTemplates.filter(item=>item.id!==template.id));
  }

  function applyTemplate(template:WorkoutTemplate){
    if(exercises.some(exercise=>exercise.name.trim())&&!confirm(`Substituir os exercícios atuais pelo modelo “${template.label}”?`))return;
    setProtocol(template.protocol);
    setSequenceSize(template.sequenceSize);
    setWorkoutNotes(template.notes||"");
    setExercises(template.exercises.map((exercise,index)=>({id:crypto.randomUUID(),block:exercise.block||sequenceBlockLabel(template.protocol,index,template.sequenceSize),name:exercise.name||"",sets:exercise.sets||"3",reps:exercise.reps||"12",load:"",notes:""})));
  }

  const save=()=>{
    const cleanExercises=exercises.filter(exercise=>exercise.name.trim()).map((exercise,index)=>({
      ...exercise,
      block:exercise.block?.trim()||sequenceBlockLabel(protocol,index,sequenceSize),
      name:cleanExerciseCatalogName(exercise.name)||exercise.name.trim(),
      sets:exercise.sets.trim(),
      reps:exercise.reps.trim(),
      load:exercise.load.trim(),
      notes:exercise.notes?.trim()||""
    }));

    onSave({
      id:workout?.id||crypto.randomUUID(),
      slot,
      name:name.trim()||`Treino ${slot}`,
      week,
      active:true,
      protocol,
      sequenceSize:Math.max(1,sequenceSize),
      notes:workoutNotes.trim(),
      validityMode,
      validityStartDate:validityMode==="NONE" ? undefined : validityStartDate,
      validityWeeks:validityMode==="PERIOD" ? Math.max(1,validityWeeks) : undefined,
      validitySessionTarget:validityMode==="SESSIONS" ? Math.max(1,validitySessionTarget) : undefined,
      exercises:cleanExercises
    });
  };

  const validityEndPreview=(()=>{
    if(validityMode!=="PERIOD"||!validityStartDate)return "";
    const end=new Date(validityStartDate+"T12:00:00");
    end.setDate(end.getDate()+(Math.max(1,validityWeeks)*7)-1);
    return end.toISOString().slice(0,10);
  })();

  return <main className="app-page"><Header title={`${student.name} — Treino ${slot}`} back={onBack} titleClassName="workout-student-header-title"/><section className="content workout-editor-page">
    {student.restrictions||student.injuries?<div className="session-alert"><strong>⚠ Atenção com {student.name}</strong><span>{[student.restrictions,student.injuries].filter(Boolean).join(" · ")}</span></div>:null}
    <section className="panel workout-config-panel">

      <div className="workout-editor-title">
        <div>
          <span className="workout-slot-badge large">Treino {slot}</span>
          <h1>Montagem da ficha</h1>
          <p>Monte o treino e defina por quanto tempo esta ficha ficará ativa para o aluno.</p>
        </div>

        <button
          className="primary"
          disabled={!exercises.some(ex=>ex.name.trim())}
          onClick={save}
        >
          Salvar Treino {slot}
        </button>
      </div>

      <section className="workout-validity-main">
        <div className="workout-validity-main-head">
          <div>
            <span className="workout-validity-kicker">VIGÊNCIA DO TREINO</span>
            <h2>Por quanto tempo este treino será utilizado?</h2>
            <p>Defina agora para o DMP avisar quando estiver perto da renovação.</p>
          </div>
        </div>

        <div className="workout-validity-options">
          <button
            type="button"
            className={`workout-validity-choice ${validityMode==="NONE"?"active":""}`}
            onClick={()=>setValidityMode("NONE")}
          >
            <span>∞</span>
            <strong>Sem controle</strong>
            <small>O treino permanece ativo até você trocar ou arquivar.</small>
          </button>

          <button
            type="button"
            className={`workout-validity-choice ${validityMode==="PERIOD"?"active":""}`}
            onClick={()=>setValidityMode("PERIOD")}
          >
            <span>📅</span>
            <strong>Por período</strong>
            <small>Defina a quantidade de semanas do treino.</small>
          </button>

          <button
            type="button"
            className={`workout-validity-choice ${validityMode==="SESSIONS"?"active":""}`}
            onClick={()=>setValidityMode("SESSIONS")}
          >
            <span>🏋️</span>
            <strong>Por quantidade de treinos</strong>
            <small>O DMP conta as sessões realizadas até a renovação.</small>
          </button>
        </div>

        {validityMode!=="NONE"?
          <div className="workout-validity-details">
            <label>
              Data de início
              <input
                type="date"
                value={validityStartDate}
                onChange={e=>setValidityStartDate(e.target.value)}
              />
            </label>

            {validityMode==="PERIOD"?
              <label>
                Duração
                <div className="workout-validity-number">
                  <input
                    type="number"
                    min="1"
                    max="52"
                    value={validityWeeks}
                    onChange={e=>setValidityWeeks(Math.max(1,Number(e.target.value)||1))}
                  />
                  <span>semanas</span>
                </div>
              </label>
            :
              <label>
                Quantidade prevista
                <div className="workout-validity-number">
                  <input
                    type="number"
                    min="1"
                    max="200"
                    value={validitySessionTarget}
                    onChange={e=>setValiditySessionTarget(Math.max(1,Number(e.target.value)||1))}
                  />
                  <span>treinos</span>
                </div>
              </label>
            }

            <div className="workout-validity-preview">
              <span>RESUMO DA VIGÊNCIA</span>

              {validityMode==="PERIOD"?
                <>
                  <strong>{validityWeeks} semana{validityWeeks===1?"":"s"}</strong>
                  <small>
                    {validityEndPreview
                      ?`Treino válido até ${formatDate(validityEndPreview)}`
                      :"Informe a data de início"}
                  </small>
                </>
              :
                <>
                  <strong>{validitySessionTarget} treino{validitySessionTarget===1?"":"s"}</strong>
                  <small>O DMP avisará quando restarem somente 2 sessões.</small>
                </>
              }
            </div>
          </div>
        :
          <div className="workout-validity-no-control">
            <strong>Sem prazo de renovação definido</strong>
            <span>Você poderá alterar a vigência deste treino depois.</span>
          </div>
        }
      </section>

      <div className="workout-config-grid">
        <label>
          Nome / foco
          <input value={name} onChange={e=>setName(e.target.value)} placeholder={`Treino ${slot}`}/>
        </label>

        <label>
          Semana
          <input type="number" min="1" value={week} onChange={e=>setWeek(Number(e.target.value))}/>
        </label>

        <label>
          Protocolo
          <select value={protocol} onChange={e=>changeProtocol(e.target.value as WorkoutProtocol)}>
            {WORKOUT_PROTOCOL_OPTIONS.map(option=>
              <option key={option.value} value={option.value}>{option.label}</option>
            )}
          </select>
        </label>

        <label>
          Exercícios por sequência
          <input
            type="number"
            min="1"
            max="12"
            value={sequenceSize}
            onChange={e=>setSequenceSize(Math.max(1,Number(e.target.value)||1))}
          />
        </label>
      </div>

      <div className="protocol-help">
        <strong>{workoutProtocolLabel(protocol)}</strong>
        <span>{protocolDescription(protocol,sequenceSize)}</span>
        <button className="secondary compact-action" onClick={organizeSequences}>
          Organizar blocos automaticamente
        </button>
      </div>

      <label>
        Observações da ficha
        <textarea
          rows={3}
          value={workoutNotes}
          onChange={e=>setWorkoutNotes(e.target.value)}
          placeholder="Ex.: atenção ao intervalo, progressão planejada, ordem especial..."
        />
      </label>

    </section>

    <section className="panel workout-template-panel">
      <div className="panel-head">
        <div>
          <h2>🧩 Biblioteca de Treinos</h2>
          <p className="muted">Reaproveite fichas prontas ou transforme o treino atual em um modelo para outros alunos.</p>
        </div>

        <button
          type="button"
          className="primary"
          disabled={!exercises.some(ex=>ex.name.trim())}
          onClick={saveAsPersonalTemplate}
        >
          ⭐ Salvar como modelo
        </button>
      </div>

      <div className="personal-workout-library">
        <div className="personal-workout-library-title">
          <strong>Meus modelos</strong>
          <span>{personalTemplates.length} salvo{personalTemplates.length===1?"":"s"}</span>
        </div>

        {personalTemplates.length?
          <div className="personal-workout-template-grid">
            {personalTemplates.map(template=>
              <article className="personal-workout-template-card" key={template.id}>
                <div>
                  <span className="workout-slot-badge">{workoutProtocolLabel(template.protocol)}</span>
                  <h3>{template.name}</h3>
                  <p>{template.description||`${template.exercises.length} exercícios`}</p>
                  <small>{template.exercises.length} exercício{template.exercises.length===1?"":"s"}</small>
                </div>

                <div className="personal-workout-template-actions">
                  <button
                    type="button"
                    className="primary"
                    onClick={()=>applyPersonalTemplate(template)}
                  >
                    Usar modelo
                  </button>

                  <button
                    type="button"
                    className="secondary"
                    onClick={()=>renamePersonalTemplate(template)}
                  >
                    Renomear
                  </button>

                  <button
                    type="button"
                    className="danger-link"
                    onClick={()=>deletePersonalTemplate(template)}
                  >
                    Excluir
                  </button>
                </div>
              </article>
            )}
          </div>
        :
          <div className="empty-review compact-empty">
            <strong>Nenhum modelo pessoal ainda</strong>
            <span>Monte uma ficha e toque em “Salvar como modelo”.</span>
          </div>
        }
      </div>

      <div className="workout-template-divider">
        <strong>Modelos rápidos do DMP</strong>
        <span>Estruturas prontas para começar do zero.</span>
      </div>

      <div className="workout-template-grid">
        {WORKOUT_TEMPLATES.map(template=>
          <button
            type="button"
            className="secondary"
            key={template.id}
            onClick={()=>applyTemplate(template)}
          >
            <strong>{template.label}</strong>
            <small>{template.description}</small>
          </button>
        )}
      </div>
    </section>

    <section className="panel workout-grid-panel"><div className="panel-head"><div><h2>Exercícios do Treino {slot}</h2><p className="muted">Comece a digitar um exercício já usado para ver sugestões.</p></div><button className="primary" onClick={addExercise}>+ Exercício</button></div><datalist id="dmp-exercise-catalog">{exerciseCatalog.map(name=><option key={name} value={name}/>)}</datalist>{exercises.length?<div className="workout-table"><div className="workout-table-head"><span>#</span><span>Seq.</span><span>Exercício</span><span>Séries</span><span>Reps</span><span>Carga</span><span>Observação</span><span></span></div>{exercises.map((exercise,index)=><div className="workout-table-row" key={exercise.id}><strong>{index+1}</strong><input aria-label="Sequência" placeholder={sequenceBlockLabel(protocol,index,sequenceSize)||"—"} value={exercise.block||""} onChange={e=>updateExercise(exercise.id,{block:e.target.value})}/><input className="workout-exercise-name" list="dmp-exercise-catalog" placeholder="Exercício" value={exercise.name} onChange={e=>updateExercise(exercise.id,{name:e.target.value})}/><input placeholder="Séries" value={exercise.sets} onChange={e=>updateExercise(exercise.id,{sets:e.target.value})}/><input placeholder="Reps" value={exercise.reps} onChange={e=>updateExercise(exercise.id,{reps:e.target.value})}/><input placeholder="Carga" value={exercise.load} onChange={e=>updateExercise(exercise.id,{load:e.target.value})}/><input placeholder="Observação" value={exercise.notes||""} onChange={e=>updateExercise(exercise.id,{notes:e.target.value})}/><div className="workout-row-actions"><button type="button" className="secondary workout-move" disabled={index===0} onClick={()=>moveExercise(exercise.id,-1)} title="Mover para cima">↑</button><button type="button" className="secondary workout-move" disabled={index===exercises.length-1} onClick={()=>moveExercise(exercise.id,1)} title="Mover para baixo">↓</button><button className="danger-link workout-remove" onClick={()=>removeExercise(exercise.id)}>×</button></div></div>)}</div>:<div className="empty-review"><strong>Nenhum exercício ainda</strong><span>Toque em “+ Exercício” para começar a montar o Treino {slot}.</span></div>}{removedExercise?<div className="undo-strip"><span>Exercício removido.</span><button onClick={undoExerciseRemoval}>Desfazer</button></div>:null}<div className="workout-editor-footer"><button className="secondary" onClick={addExercise}>+ Adicionar exercício</button><div className="workout-editor-actions"><button type="button" className="secondary" disabled={!exercises.some(ex=>ex.name.trim())} onClick={()=>exportWorkoutPdf(workoutExportPayload())}>PDF</button><button type="button" className="secondary" disabled={!exercises.some(ex=>ex.name.trim())} onClick={()=>exportWorkoutJpeg(workoutExportPayload())}>JPEG</button><button className="primary" disabled={!exercises.some(ex=>ex.name.trim())} onClick={save}>Salvar Treino {slot}</button></div></div></section>

    <section className="panel workout-dictation-panel"><div className="panel-head"><div><h2>📋 Importar treino por texto</h2><p className="muted">Cole aqui o treino organizado e transforme em ficha para revisão. Nada é salvo automaticamente.</p></div></div><textarea rows={8} value={dictation} onChange={e=>setDictation(e.target.value)} placeholder={'Treino em sistema B7\n\nBloco 1\nSupino reto — 3x15 — 30 kg\nAgachamento livre — 3x15\n\nBloco 2\nSupino inclinado — 3x12 — 12 kg de cada lado\nCadeira extensora — 3x15'}/><div className="hero-actions"><button className="primary" onClick={applyDictation} disabled={!dictation.trim()||dictating}>Interpretar texto</button><button className="secondary" onClick={listenWorkout}>{dictating?"■ Parar áudio":"🎤 Falar"}</button></div><small className="muted">Depois de interpretar, confira protocolo, blocos, séries, repetições e cargas na tabela abaixo. Toque em “Falar” para iniciar e em “Parar áudio” quando terminar. Depois revise antes de salvar.</small></section>
  </section></main>;
}

function PlannedSession({student,workout,onBack,onSave,initialDate}:{student:Student;workout:Workout|null;onBack:()=>void;onSave:(session:Session,applyToCycle?:boolean)=>void;initialDate?:string}) {
  const [exercises,setExercises]=useState<Exercise[]>((workout?.exercises||[]).map(ex=>({...ex,notes:ex.notes||""})));
  const [completed,setCompleted]=useState<Record<string,boolean>>(() => Object.fromEntries((workout?.exercises||[]).map(ex=>[ex.id,false])));
  const [notes,setNotes]=useState("");
  const [sessionDate,setSessionDate]=useState(initialDate||today());
  const [lessonMode,setLessonMode]=useState(false);
  const [applyToCycle,setApplyToCycle]=useState(false);
  const [currentIndex,setCurrentIndex]=useState(0);
  const [startedAt]=useState(()=>new Date().toISOString());
  function updateExercise(id:string, patch:Partial<Exercise>){setExercises(current=>current.map(item=>item.id===id?{...item,...patch}:item));}
  function nextSessionBlock(){
    const numbers=exercises.map(ex=>Number((ex.block||"").match(/\d+/)?.[0]||0)).filter(Boolean);
    return `Bloco ${Math.max(0,...numbers)+1}`;
  }
  function addSessionExercise(block=""){
    const id=crypto.randomUUID();
    setExercises(current=>[...current,{id,block,name:"",sets:"3",reps:"12",load:"",notes:""}]);
    setCompleted(current=>({...current,[id]:false}));
  }
  function addSessionBlock(){addSessionExercise(nextSessionBlock());}
  function removeSessionExercise(id:string){
    const target=exercises.find(ex=>ex.id===id);
    if(!target)return;
    if(!confirm(`Excluir "${target.name||"este exercício"}" ${applyToCycle?"da sessão de hoje e da ficha do ciclo":"somente da sessão de hoje"}?`))return;
    setExercises(current=>current.filter(ex=>ex.id!==id));
    setCompleted(current=>{const next={...current};delete next[id];return next;});
    setCurrentIndex(current=>Math.max(0,Math.min(current,Math.max(0,exercises.length-2))));
  }
  function removeSessionBlock(block:string){
    const clean=block.trim();
    if(!clean)return;
    const group=exercises.filter(ex=>(ex.block||"").trim()===clean);
    if(!group.length)return;
    if(!confirm(`Excluir ${clean} inteiro (${group.length} exercício${group.length===1?"":"s"}) ${applyToCycle?"da sessão de hoje e da ficha do ciclo":"somente da sessão de hoje"}?`))return;
    const ids=new Set(group.map(ex=>ex.id));
    setExercises(current=>current.filter(ex=>!ids.has(ex.id)));
    setCompleted(current=>{const next={...current};ids.forEach(id=>delete next[id]);return next;});
    setCurrentIndex(0);
  }
  const completedCount=exercises.filter(ex=>completed[ex.id]).length;
  const currentExercise=exercises[currentIndex];
  const currentPrevious=currentExercise?findPreviousExercise(student,currentExercise.name):null; // DMP_CARGA_ANTERIOR_V2
  const slot=workout?.slot||inferWorkoutSlot(workout,0);
  const protocol=workout?.protocol||"CONVENTIONAL";
  const sessionSequenceSize=workout?.sequenceSize||defaultSequenceSize(protocol);

  const rawSessionGroups:{
    key:string;
    label:string;
    items:{exercise:Exercise;index:number}[]
  }[]=[];

  exercises.forEach((exercise,index)=>{
    const explicit=(exercise.block||"").trim();

    const automatic=
      explicit||
      sequenceBlockLabel(protocol,index,sessionSequenceSize)||
      `__single_${index}`;

    const previousGroup=rawSessionGroups[rawSessionGroups.length-1];

    if(
      previousGroup &&
      previousGroup.key===automatic &&
      !automatic.startsWith("__single_")
    ){
      previousGroup.items.push({exercise,index});
    }else{
      rawSessionGroups.push({
        key:automatic,
        label:automatic.startsWith("__single_")?"":automatic,
        items:[{exercise,index}]
      });
    }
  });

  let sessionCombinedIndex=0;

  const sessionGroups=rawSessionGroups.map(group=>{
    const grouped=group.items.length>1;

    const letter=grouped
      ? String.fromCharCode(65+Math.min(sessionCombinedIndex++,25))
      : "";

    return {...group,grouped,letter};
  });
  useEffect(()=>{
    const previousTitle=document.title;
    document.title=`${student.name} · Treino ${slot} · DMP`;
    return()=>{document.title=previousTitle;};
  },[student.name,slot]);

  if(lessonMode && currentExercise){
return <main className="app-page lesson-mode-page"><Header title={`${student.name} — Treino ${slot}`} back={()=>setLessonMode(false)} titleClassName="workout-student-header-title"/><section className="content lesson-mode-content"><div className="planned-student-identity"><span>ALUNO</span><strong>{student.name}</strong><small>Treino {slot}</small></div>
      {student.restrictions||student.injuries?<div className="session-alert"><strong>⚠ Atenção com {student.name}</strong><span>{[student.restrictions,student.injuries].filter(Boolean).join(" · ")}</span></div>:null}
      <div className="lesson-progress"><span>{workoutProtocolLabel(protocol)} · Exercício {currentIndex+1} de {exercises.length}</span><div><i style={{width:`${((currentIndex+1)/Math.max(1,exercises.length))*100}%`}}/></div></div>
      <article className="panel lesson-card"><div className="lesson-card-top"><span className="status-chip">{currentExercise.block||`#${currentIndex+1}`}</span><label className="exercise-check"><input type="checkbox" checked={completed[currentExercise.id]??true} onChange={e=>setCompleted(current=>({...current,[currentExercise.id]:e.target.checked}))}/><span>Realizado</span></label></div><h1>{currentExercise.name}</h1>{currentExercise.notes?<div className="planned-note">📌 {currentExercise.notes}</div>:null}{currentPrevious?<div className="previous-load"><span>Última execução</span><strong>{currentPrevious.sets&&currentPrevious.reps?`${currentPrevious.sets}×${currentPrevious.reps}`:""}{currentPrevious.load?` · ${currentPrevious.load}`:""}</strong><small>{formatDate(currentPrevious.date)}</small></div>:<div className="previous-load muted">Sem execução anterior encontrada.</div>}<div className="planned-fields lesson-fields"><label>Séries<input value={currentExercise.sets} onChange={e=>updateExercise(currentExercise.id,{sets:e.target.value})}/></label><label>Repetições<input value={currentExercise.reps} onChange={e=>updateExercise(currentExercise.id,{reps:e.target.value})}/></label><label>Carga<input value={currentExercise.load} onChange={e=>updateExercise(currentExercise.id,{load:e.target.value})}/></label></div><label className="lesson-exercise-note">Observação de hoje<input value={currentExercise.notes||""} onChange={e=>updateExercise(currentExercise.id,{notes:e.target.value})} placeholder="Ajuste feito hoje..."/></label><div className="lesson-actions"><button className="secondary" disabled={currentIndex===0} onClick={()=>setCurrentIndex(i=>Math.max(0,i-1))}>← Anterior</button><button className="primary" onClick={()=>{setCompleted(current=>({...current,[currentExercise.id]:true}));setCurrentIndex(i=>Math.min(exercises.length-1,i+1));}}>{currentIndex===exercises.length-1?"✓ Último exercício":"Concluir e próximo →"}</button></div></article>
      <button className="secondary" onClick={()=>setLessonMode(false)}>Voltar para ficha completa</button>
    </section></main>;
  }

  return <main className="app-page"><Header title={`${student.name} — Treino ${slot}`} back={onBack} titleClassName="workout-student-header-title"/><section className="content narrow"><div className="planned-student-identity"><span>ALUNO</span><strong>{student.name}</strong><small>Treino {slot}</small></div>
    {student.restrictions||student.injuries ? <div className="session-alert"><strong>⚠ Atenção com {student.name}</strong><span>{[student.restrictions,student.injuries].filter(Boolean).join(" · ")}</span></div> : null}<div className="session-mode-banner"><span>📋 Treino {slot} · {workoutProtocolLabel(protocol)}</span><strong>{workout?.name||`Treino ${slot}`}</strong><small>{completedCount}/{exercises.length} exercícios marcados{workout?.notes?` · ${workout.notes}`:""}</small><button className="secondary compact-button" disabled={!exercises.length} onClick={()=>setLessonMode(true)}>▶ Modo aula</button></div>
    <div className="session-edit-toolbar">
      <div className="hero-actions session-edit-actions">
        <button type="button" className="secondary compact-button" onClick={()=>addSessionExercise(exercises[exercises.length-1]?.block||"")}>+ Exercício</button>
        <button type="button" className="secondary compact-button" onClick={addSessionBlock}>+ Bloco</button>
      </div>
      <div className="session-scope-wrap">
        <span>Alterações</span>
        <div className="session-scope-toggle" role="group" aria-label="Onde aplicar as alterações do treino">
          <button type="button" className={!applyToCycle?"active":""} aria-pressed={!applyToCycle} onClick={()=>setApplyToCycle(false)}>Somente hoje</button>
          <button type="button" className={applyToCycle?"active":""} aria-pressed={applyToCycle} disabled={!workout?.id} onClick={()=>setApplyToCycle(true)}>Aplicar ao ciclo</button>
        </div>

      </div>
    </div>
    <div className="session-list">{sessionGroups.map((group,groupIndex)=>{

      const groupType=group.grouped
        ? protocol==="BISET"
          ? "BI-SET"
          : protocol==="TRISET"
            ? "TRI-SET"
            : protocol==="CIRCUIT"
              ? "CIRCUITO"
              : protocol==="B7"
                ? "B7"
                : "COMBINADO"
        : "";

      return <section
        className={`planned-exercise-group ${group.grouped?"combined":"single"}`}
        key={`${group.key}-${groupIndex}`}
      >

        {group.grouped?
          <div className="planned-sequence-header">

            <div className="planned-sequence-heading">
              <span>{groupType}</span>
              <strong>{group.label||`Bloco ${group.letter}`}</strong>
            </div>

            <small>
              {group.items.length} exercícios juntos
            </small>

          </div>
        :null}

        <div className="planned-sequence-items">

          {group.items.map(({exercise:ex,index},position)=>

            <article
              className={`session-exercise planned-row ${completed[ex.id]?"is-done":""}`}
              key={ex.id}
            >

              <label className="exercise-check">
                <input
                  type="checkbox"
                  checked={completed[ex.id]??false}
                  onChange={e=>setCompleted(current=>({
                    ...current,
                    [ex.id]:e.target.checked
                  }))}
                />
                <span>Feito</span>
              </label>

              <div className="planned-exercise-main">

                <div className="planned-title-line">

                  {group.grouped?
                    <span className="planned-sequence-code">
                      {group.letter}{position+1}
                    </span>
                  :
                    <input
                      className="planned-block-input"
                      aria-label="Bloco"
                      title="Altere para mover o exercício entre blocos"
                      value={ex.block||""}
                      onChange={e=>updateExercise(
                        ex.id,
                        {block:e.target.value}
                      )}
                      placeholder="Bloco"
                    />
                  }

                  <input
                    className="planned-name"
                    value={ex.name}
                    onChange={e=>updateExercise(
                      ex.id,
                      {name:e.target.value}
                    )}
                  />

                </div>

                {(()=>{
                  const previous=findPreviousExercise(student,ex.name);
                  return previous?
                    <small className="last-load-inline">
                      Última carga: {previous.load||"não informada"}
                    </small>
                  :null;
                })()}

                <div className="planned-fields planned-fields-core">

                  <input
                    placeholder="Séries"
                    value={ex.sets}
                    onChange={e=>updateExercise(
                      ex.id,
                      {sets:e.target.value}
                    )}
                  />

                  <input
                    placeholder="Repetições"
                    value={ex.reps}
                    onChange={e=>updateExercise(
                      ex.id,
                      {reps:e.target.value}
                    )}
                  />

                  <input
                    placeholder="Carga"
                    value={ex.load}
                    onChange={e=>updateExercise(
                      ex.id,
                      {load:e.target.value}
                    )}
                  />

                </div>

                <label className="planned-exercise-observation">
                  <span>Observação do exercício</span>

                  <input
                    placeholder="Ex.: cadência, ajuste, dor, orientação..."
                    value={ex.notes||""}
                    onChange={e=>updateExercise(
                      ex.id,
                      {notes:e.target.value}
                    )}
                  />
                </label>

                <div className="planned-exercise-actions">

                  <button
                    type="button"
                    className="danger-link compact-button"
                    onClick={()=>removeSessionExercise(ex.id)}
                  >
                    Excluir exercício
                  </button>

                  {ex.block &&
                  exercises.findIndex(
                    item=>
                      (item.block||"").trim()===
                      (ex.block||"").trim()
                  )===index
                    ?
                    <button
                      type="button"
                      className="danger-link compact-button"
                      onClick={()=>removeSessionBlock(ex.block||"")}
                    >
                      Excluir {ex.block}
                    </button>
                    :
                    null
                  }

                </div>

              </div>

            </article>

          )}

        </div>

        {group.grouped?
          <div className="planned-sequence-footer">
            <strong>
              {group.letter}1 → {group.letter}{group.items.length}
            </strong>
            <span>
              executar em sequência · descanso após {group.letter}{group.items.length}
            </span>
          </div>
        :null}

      </section>;

    })}</div>
    {!exercises.length?<div className="empty-review"><strong>Sessão sem exercícios</strong><span>Use “+ Exercício” ou “+ Bloco” para montar o que será realizado hoje.</span></div>:null}
    <div className="panel form-stack"><label>Data<input type="date" value={sessionDate} onChange={e=>setSessionDate(e.target.value)}/></label><label>Alterações / observações<textarea rows={6} value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Ex.: exercício substituído, carga alterada, bloco não realizado..."/></label><button className="primary finish-button" disabled={!exercises.some(ex=>ex.name.trim())} onClick={()=>onSave({id:crypto.randomUUID(),date:sessionDate,workoutName:workout?.name||`Treino ${slot}`,workoutId:workout?.id,notes,completedExercises:exercises.filter(ex=>ex.name.trim()),source:"PLANNED",startedAt,finishedAt:new Date().toISOString()},applyToCycle)}>✓ Treino concluído — salvar no histórico</button></div>
  </section></main>;
}

function FreeSessionScreen({student,initialSession,onBack,onSave,initialDate}:{student:Student;initialSession?:Session|null;onBack:()=>void;onSave:(session:Session)=>void;initialDate?:string}) {
  const [transcript,setTranscript]=useState(()=>initialSession?.completedExercises.map(exercise=>{
    const block=exercise.block?.trim()?`${exercise.block}: `:"";
    const prescription=exercise.sets||exercise.reps?` · ${exercise.sets||""}x${exercise.reps||""}`:"";
    const load=exercise.load?` · ${exercise.load}`:"";
    const observation=exercise.notes?` · ${exercise.notes}`:"";
    return `${block}${exercise.name}${prescription}${load}${observation}`;
  }).join("\n")||"");
  const [focus,setFocus]=useState(initialSession?.focus?.trim()||initialSession?.workoutName||"Treino realizado");
  const [notes,setNotes]=useState(initialSession?.notes||"");
  const [sessionDate,setSessionDate]=useState(initialDate||today());
  const [exercises,setExercises]=useState<Exercise[]>(()=>initialSession?.completedExercises.map(exercise=>({...exercise,id:crypto.randomUUID()}))||[]);
  const [listening,setListening]=useState(false);
  const [transcriptFromVoice,setTranscriptFromVoice]=useState(false);
  function organize(){
    const extracted=extractSessionFocus(transcript);
    if(extracted.focus)setFocus(extracted.focus);
    const protocol=detectWorkoutProtocol(extracted.text);
    let organized=organizeQuickTranscript(extracted.text);

    if(protocol==="B7"){
      organized=organized.map((exercise,index)=>({
        ...exercise,
        block:exercise.block?.trim() || `Bloco ${Math.floor(index/2)+1}`
      }));
    }

    setExercises(organized);
  }
  function updateExercise(id:string,patch:Partial<Exercise>){setExercises(current=>current.map(item=>item.id===id?{...item,...patch}:item));}
  function listen(){
  const SpeechRecognition=(window as any).SpeechRecognition||(window as any).webkitSpeechRecognition;

  if(!SpeechRecognition){
    alert("O reconhecimento de voz não está disponível neste navegador. Use o campo de texto.");
    return;
  }

  const voiceWindow=window as any;

  // Segundo toque: para definitivamente.
  if(voiceWindow.__dmpShouldListen){
    voiceWindow.__dmpShouldListen=false;

    const activeRecognition=voiceWindow.__dmpRecognition;
    if(activeRecognition){
      activeRecognition.onend=null;
      try{activeRecognition.stop();}catch{}
    }

    voiceWindow.__dmpRecognition=null;
    voiceWindow.__dmpLastFinalText="";
    voiceWindow.__dmpLastFinalAt=0;
    setListening(false);
    return;
  }

  const normalizeVoiceText=(value:string)=>
    value
      .toLocaleLowerCase("pt-BR")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g,"")
      .replace(/[^\p{L}\p{N}\s]/gu," ")
      .replace(/\s+/g," ")
      .trim();

  const appendWithoutDuplicate=(current:string,incoming:string)=>{
    const cleanIncoming=incoming.replace(/\s+/g," ").trim();
    if(!cleanIncoming) return current;

    const now=Date.now();
    const normalizedIncoming=normalizeVoiceText(cleanIncoming);
    const lastFinal=String(voiceWindow.__dmpLastFinalText||"");
    const normalizedLast=normalizeVoiceText(lastFinal);
    const lastAt=Number(voiceWindow.__dmpLastFinalAt||0);

    // Chrome/Android pode devolver a mesma frase final mais de uma vez.
    if(normalizedLast && now-lastAt<3500){
      if(normalizedIncoming===normalizedLast){
        voiceWindow.__dmpLastFinalAt=now;
        return current;
      }

      // Se a nova hipótese apenas cresceu, acrescenta só a parte nova.
      if(normalizedIncoming.startsWith(normalizedLast+" ")){
        const lastWords=lastFinal.trim().split(/\s+/).filter(Boolean).length;
        const incomingWords=cleanIncoming.split(/\s+/).filter(Boolean);
        const delta=incomingWords.slice(lastWords).join(" ").trim();

        voiceWindow.__dmpLastFinalText=cleanIncoming;
        voiceWindow.__dmpLastFinalAt=now;

        if(!delta) return current;
        const base=current.trim();
        return base ? `${base} ${delta}` : delta;
      }

      // Se voltou uma hipótese menor já contida na anterior, ignora.
      if(normalizedLast.startsWith(normalizedIncoming+" ")){
        voiceWindow.__dmpLastFinalAt=now;
        return current;
      }
    }

    // Remove sobreposição entre o final já salvo e o começo do novo trecho.
    const currentWords=current.trim().split(/\s+/).filter(Boolean);
    const incomingWords=cleanIncoming.split(/\s+/).filter(Boolean);

    if(!currentWords.length){
      voiceWindow.__dmpLastFinalText=cleanIncoming;
      voiceWindow.__dmpLastFinalAt=now;
      return cleanIncoming;
    }

    const currentNormalized=currentWords.map(normalizeVoiceText);
    const incomingNormalized=incomingWords.map(normalizeVoiceText);

    let overlap=0;
    const maxOverlap=Math.min(currentNormalized.length,incomingNormalized.length,24);

    for(let size=maxOverlap;size>0;size--){
      if(
        currentNormalized.slice(-size).join(" ")===
        incomingNormalized.slice(0,size).join(" ")
      ){
        overlap=size;
        break;
      }
    }

    const remainder=incomingWords.slice(overlap).join(" ").trim();

    voiceWindow.__dmpLastFinalText=cleanIncoming;
    voiceWindow.__dmpLastFinalAt=now;

    if(!remainder) return current;

    const base=current.trim();
    return base ? `${base} ${remainder}` : remainder;
  };

  const startRecognition=()=>{
    if(!voiceWindow.__dmpShouldListen) return;

    const recognition=new SpeechRecognition();
    voiceWindow.__dmpRecognition=recognition;

    recognition.lang="pt-BR";
    recognition.continuous=true;
    recognition.interimResults=false;
    recognition.maxAlternatives=1;

    // Índices já processados nesta instância do Chrome.
    let processedResults=0;

    recognition.onstart=()=>setListening(true);

    recognition.onresult=(event:any)=>{
      let finalText="";
      const resultIndex=typeof event.resultIndex==="number" ? event.resultIndex : 0;
      const startIndex=Math.max(resultIndex,processedResults);

      for(let i=startIndex;i<event.results.length;i++){
        const result=event.results[i];

        if(result?.isFinal){
          const text=String(result[0]?.transcript||"").trim();

          if(text){
            finalText+=`${text} `;
          }

          processedResults=Math.max(processedResults,i+1);
        }
      }

      if(finalText.trim()){
        setTranscriptFromVoice(true);
        setTranscript(current=>appendWithoutDuplicate(current,finalText.trim()));
      }
    };

    recognition.onerror=(event:any)=>{
      if(
        event.error==="not-allowed" ||
        event.error==="service-not-allowed" ||
        event.error==="audio-capture"
      ){
        voiceWindow.__dmpShouldListen=false;
        voiceWindow.__dmpRecognition=null;
        voiceWindow.__dmpLastFinalText="";
        voiceWindow.__dmpLastFinalAt=0;
        setListening(false);
      }
    };

    recognition.onend=()=>{
      voiceWindow.__dmpRecognition=null;

      // Se o navegador parou sozinho, recomeça sem desligar o modo.
      if(voiceWindow.__dmpShouldListen){
        setListening(true);

        window.setTimeout(()=>{
          if(voiceWindow.__dmpShouldListen){
            startRecognition();
          }
        },350);
      }else{
        setListening(false);
      }
    };

    try{
      recognition.start();
    }catch{
      if(voiceWindow.__dmpShouldListen){
        window.setTimeout(startRecognition,350);
      }
    }
  };

  // Primeiro toque: inicia o modo contínuo.
  voiceWindow.__dmpShouldListen=true;
  voiceWindow.__dmpLastFinalText="";
  voiceWindow.__dmpLastFinalAt=0;
  startRecognition();
}
  return <main className="app-page"><Header title={`${student.name} — Registro rápido`} back={onBack}/><section className="content free-session-layout">
    <article className="panel form-stack quick-register-panel">{student.restrictions ? <div className="session-alert"><strong>⚠ Atenção com {student.name}</strong><span>{student.restrictions}</span></div> : null}<div className="session-mode-banner free"><span>{initialSession?"↻ Treino copiado do histórico":"⚡ Sem precisar de ficha"}</span><strong>{initialSession?"Pronto para usar hoje":"Registre depois da aula"}</strong><small>{initialSession?`Base de ${formatDate(initialSession.date)} · ajuste o que precisar antes de salvar.`:"Fale ou escreva exatamente como você costuma me contar o treino."}</small></div><label>Data<input type="date" value={sessionDate} onChange={e=>setSessionDate(e.target.value)}/></label><label>Nome / foco da sessão<input value={focus} onChange={e=>setFocus(e.target.value)} placeholder="Ex.: Peito + core, Full body, MMII..."/></label><label>O que foi feito<textarea rows={10} value={transcript} onChange={e=>{const next=e.target.value;if(!next.trim())setTranscriptFromVoice(false);setTranscript(next);}} placeholder={'Ex.: Bloco 1: supino reto 4x12 com 18 kg; agachamento goblet 4x15.\nBloco 2: remada baixa 4x12 45 kg; prancha até a falha.'}/></label><div className="hero-actions"><button className="secondary" onClick={listen}>{listening?"Ouvindo...":"🎤 Falar"}</button><button
  type="button"
  className="primary"
  onClick={()=>{
    if(listening){
      alert("Pare o microfone antes de organizar o treino.");
      return;
    }

    let organized:Exercise[]=[];

    if(transcriptFromVoice){
      const voiceResult=organizeQuickVoiceTranscript(transcript);
      if(voiceResult.focus)setFocus(voiceResult.focus);
      organized=voiceResult.exercises;
    }else{
      const extracted=extractSessionFocus(transcript);
      if(extracted.focus)setFocus(extracted.focus);
      organized=organizeQuickTranscript(extracted.text);
    }

    if(!organized.length){
      alert("Fale ou escreva o treino antes de organizar.");
      return;
    }

    setExercises(organized);
  }}
>
  Organizar para revisão
</button></div></article>
    <article className="panel"><div className="panel-head"><div><h2>Revise antes de salvar</h2><p className="muted">Você pode corrigir bloco, exercício, séries, repetições e carga.</p></div><button className="secondary" onClick={()=>setExercises(current=>[...current,{id:crypto.randomUUID(),block:"",name:"",sets:"",reps:"",load:""}])}>+ Exercício</button></div>{exercises.length? <div className="review-list">{exercises.map(ex=><div className="review-row enhanced" key={ex.id}><input placeholder="Bloco" value={ex.block||""} onChange={e=>updateExercise(ex.id,{block:e.target.value})}/><input className="review-name" placeholder="Exercício" value={ex.name} onChange={e=>updateExercise(ex.id,{name:e.target.value})}/><input placeholder="Séries" value={ex.sets} onChange={e=>updateExercise(ex.id,{sets:e.target.value})}/><input placeholder="Reps" value={ex.reps} onChange={e=>updateExercise(ex.id,{reps:e.target.value})}/><input placeholder="Carga" value={ex.load} onChange={e=>updateExercise(ex.id,{load:e.target.value})}/><button className="danger-link" onClick={()=>setExercises(current=>current.filter(item=>item.id!==ex.id))}>×</button></div>)}</div>:<div className="empty-review"><strong>Ainda não organizado</strong><span>Escreva ou fale o treino e toque em “Organizar para revisão”.</span></div>}<label className="form-stack">Observações / próximos ajustes<textarea rows={4} value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Ex.: não fizemos bloco 4; trocar exercício no próximo treino..."/></label><button className="primary finish-button" disabled={!exercises.some(ex=>ex.name.trim())} onClick={()=>onSave({id:crypto.randomUUID(),date:sessionDate,workoutName:"Treino realizado",focus:focus&&focus!=="Treino realizado"?focus:"",notes,completedExercises:exercises.filter(ex=>ex.name.trim()),source:"FREE"})}>✓ Salvar no histórico</button></article>
  </section></main>;
}

function AttendanceSessionScreen({student,slot,onBack,onSave}:{student:Student;slot?:CalendarEvent;onBack:()=>void;onSave:(session:Session)=>Promise<void>}) {
  const [sessionDate,setSessionDate]=useState(()=>slot?calendarEventDate(slot):today());
  const [notes,setNotes]=useState("");
  const [saving,setSaving]=useState(false);
  // A manual change of day must not associate a different date with this lesson.
  const lesson=slot&&sessionDate===calendarEventDate(slot)?slot:undefined;
  async function confirmAttendance(){
    if(saving)return;
    setSaving(true);
    try {
      const calendarEvent=lesson&&{id:lesson.id,summary:lesson.summary,start:lesson.start,end:lesson.end,allDay:lesson.allDay};
      await onSave({id:crypto.randomUUID(),date:sessionDate,workoutName:"Presença",notes,completedExercises:[],source:"ATTENDANCE",
        ...(calendarEvent?{calendarEvent}:{})});
    } finally { setSaving(false); }
  }
  return <main className="app-page"><Header title={`${student.name} — Presença`} back={onBack}/><section className="content narrow">
    {student.restrictions ? <div className="session-alert"><strong>⚠ Atenção com {student.name}</strong><span>{student.restrictions}</span></div> : null}
    <article className="panel attendance-panel">
      <div className="attendance-hero"><div className="attendance-check">✓</div><div><span data-attendance-time={lesson?formatCalendarTime(lesson):undefined}>Registro simples{lesson?" · "+formatCalendarTime(lesson):""}</span><h1>Marcar que treinou</h1><p>Use quando você quer registrar somente a presença, sem detalhar exercícios.</p></div></div>
      <div className="form-stack">
        <label>Data<input type="date" value={sessionDate} onChange={e=>setSessionDate(e.target.value)}/></label><label>Observação opcional<textarea rows={5} value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Ex.: sessão curta, chegou atrasado, jogou tênis depois..."/></label>
        <button type="button" className="primary finish-button" disabled={saving} onClick={confirmAttendance}>✓ Salvar presença</button>
      </div>
    </article>
  </section></main>;
}


function parseGalileuPdfText(raw:string):GalileuPdfImport{
  const text=raw.normalize("NFD").replace(/[\u0300-\u036f]/g,"");
  const pick=(regex:RegExp,index=1)=>ocrNumber(text.match(regex)?.[index]);
  const dateMatch=text.match(/(\d{2}\/\d{2}\/\d{4})\s+(?:as|às)/i);
  const date=dateMatch?dateMatch[1].split("/").reverse().join("-"):undefined;
  const weight=pick(/Peso:\s*(\d+[.,]\d+)\s*kg/i) ?? pick(/(\d+[.,]\d+)\s*kg\s*$/im);
  const height=pick(/Altura:\s*(\d+[.,]?\d*)\s*cm/i);
  const hydrationSequence=text.match(/Massa Gorda[\s\S]{0,500}?(\d+[.,]\d+)\s*Kg\s+(\d+[.,]\d+)\s*%\s+(\d+[.,]\d+)\s*litros\s*\/\s*(\d+[.,]\d+)[\s\S]{0,100}?(\d+[.,]\d+)\s*(?:litros|iitros)\s+(\d+[.,]\d+)\s*%\s+(\d+[.,]\d+)\s*litros/i);
  const fatMass=ocrNumber(hydrationSequence?.[1])??pick(/Massa Gorda[\s\S]{0,520}?(\d+[.,]\d+)\s*Kg/i);
  const bodyFatPercent=ocrNumber(hydrationSequence?.[2])??pick(/%\s*Gordura[\s\S]{0,520}?(\d+[.,]\d+)\s*%/i);
  const totalBodyWaterLiters=ocrNumber(hydrationSequence?.[3]);
  const hydrationIndex=ocrNumber(hydrationSequence?.[4]);
  const intracellularWaterLiters=ocrNumber(hydrationSequence?.[5]);
  const intracellularWaterPercent=ocrNumber(hydrationSequence?.[6]);
  const extracellularWaterLiters=ocrNumber(hydrationSequence?.[7]);
  const muscleSequence=text.match(/Massa Magra e Muscular[\s\S]{0,900}?(\d+[.,]\d+)\s*Kg[\s\S]{0,150}?(\d+[.,]\d+)\s*Kg\s*\/\s*(\d+[.,]\d+)/i);
  let leanMass=ocrNumber(muscleSequence?.[1]);
  let leanMassPercent=bodyFatPercent!==undefined?100-bodyFatPercent:undefined;
  if(leanMass===undefined&&weight!==undefined&&fatMass!==undefined)leanMass=weight-fatMass;
  const muscleMass=ocrNumber(muscleSequence?.[2]);
  const muscleMassPercent=ocrNumber(muscleSequence?.[3]);
  let waterPercent=totalBodyWaterLiters!==undefined&&weight?totalBodyWaterLiters/weight*100:undefined;
  let waterLeanPercent=totalBodyWaterLiters!==undefined&&leanMass?totalBodyWaterLiters/leanMass*100:undefined;
  const muscleFatRatio=pick(/Razao Musculo[\s\S]{0,620}?(\d+[.,]\d+)\s*kg\s*musculo/i);
  const bmi=pick(/IMC[\s\S]{0,520}?(\d+[.,]\d+)\s*Kg\/m/i);
  const basalMetabolicRate=pick(/Taxa Metabolica[\s\S]{0,900}?(\d{1,2}[.]?\d{3})\s*kca[il]/i);
  const phaseAngle=pick(/Angulo de Fase[\s\S]{0,620}?(\d+[.,]\d+)\s*graus/i);
  const cellularAge=pick(/Idade Celular[\s\S]{0,420}?(\d{1,3})\s*anos/i);
  return{date,weight,height,bmi,bodyFatPercent,fatMass,leanMass,leanMassPercent,waterPercent,totalBodyWaterLiters,hydrationIndex,waterLeanPercent,intracellularWaterLiters,extracellularWaterLiters,intracellularWaterPercent,muscleMass,muscleMassPercent,muscleFatRatio,basalMetabolicRate,phaseAngle,cellularAge};
}
async function readGalileuPdf(file:File):Promise<GalileuPdfImport>{
  const pdfjs=await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc=new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs",import.meta.url).toString();
  const document=await pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise;
  const page=await document.getPage(1);
  const content=await page.getTextContent();
  const pdfText=content.items.map((item:any)=>"str" in item?item.str:"").join(" ");
  const viewport=page.getViewport({scale:2});
  const canvas=document.createElement("canvas");
  canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
  const context=canvas.getContext("2d");if(!context)throw new Error("canvas_failed");
  await page.render({canvasContext:context,viewport}).promise;
  const {createWorker}=await import("tesseract.js");
  const worker=await createWorker("por");
  try{
    const result=await worker.recognize(canvas);
    return parseGalileuPdfText(`${pdfText}\n${result.data.text||""}`);
  }finally{await worker.terminate();}
}

function AssessmentForm({onClose,onSave}:{onClose:()=>void;onSave:(assessment:Assessment)=>void}) {
  const [values,setValues]=useState<any>({date:today(),weight:"",height:"",bodyFatPercent:"",fatMass:"",leanMass:"",leanMassPercent:"",bmi:"",waterPercent:"",muscleMass:"",muscleMassPercent:"",basalMetabolicRate:"",phaseAngle:"",visceralFat:"",bodyCellMass:"",hydrationIndex:"",totalBodyWaterLiters:"",waterLeanPercent:"",intracellularWaterLiters:"",extracellularWaterLiters:"",intracellularWaterPercent:"",muscleFatRatio:"",cellularAge:"",sourceUrl:"",sourceFileName:"",notes:"",measurements:{},photos:[]});
  const [pdfImporting,setPdfImporting]=useState(false);const [pdfImportMessage,setPdfImportMessage]=useState("");
  const [assessmentText,setAssessmentText]=useState("");const [assessmentTextMessage,setAssessmentTextMessage]=useState("");
  const measurementFields:[string,string][]=["neck","shoulders","chest","waist","abdomen","hips","rightArm","leftArm","rightForearm","leftForearm","rightThigh","leftThigh","rightCalf","leftCalf"].map(key=>[key,MEASUREMENT_LABELS[key]]);
  async function photos(files:FileList|null){if(!files)return;const selected=Array.from(files).slice(0,4);const urls=await Promise.all(selected.map(file=>fileToDataUrl(file)));setValues((current:any)=>({...current,photos:[...current.photos,...urls].slice(0,4)}));}
  async function importPdf(files:FileList|null){const file=files?.[0];if(!file)return;if(!file.name.toLowerCase().endsWith(".pdf")){setPdfImportMessage("Selecione um PDF do Galileu.");return;}setPdfImporting(true);setPdfImportMessage("Enviando o PDF para leitura…");try{const form=new FormData();form.append("file",file);const response=await fetch("/api/assessments/import-pdf",{method:"POST",body:form});const result=await response.json();if(!response.ok)throw new Error(result?.message||"pdf_import_failed");const data=result?.data||{};const entries=Object.entries(data).filter(([,value])=>value!==undefined&&value!==null);setValues((current:any)=>{const next={...current,sourceFileName:result?.fileName||file.name};for(const [key,value] of entries)next[key]=typeof value==="number"?String(Math.round(value*10)/10):value;return next;});setPdfImportMessage(`${result?.identified??entries.length} dados identificados no PDF. Revise os campos abaixo antes de salvar.`);}catch(error){console.error(error);setPdfImportMessage(error instanceof Error?error.message:"Não consegui ler este PDF automaticamente.");}finally{setPdfImporting(false);}}
  function organizeAssessmentText(){
    if(!assessmentText.trim()){setAssessmentTextMessage("Cole os dados da avaliação antes de organizar.");return;}
    const data=parseGalileuStructuredText(assessmentText);
    const entries=Object.entries(data).filter(([,value])=>value!==undefined&&value!==null);
    if(!entries.length){setAssessmentTextMessage("Não encontrei dados reconhecíveis nesse texto.");return;}
    setValues((current:any)=>{
      const next={...current};
      for(const [key,value] of entries)next[key]=typeof value==="number"?String(Math.round(value*10)/10):value;
      return next;
    });
    setAssessmentTextMessage(`${entries.length} dados organizados. Revise os campos abaixo antes de salvar.`);
  }
  const calculatedLeanPercent=values.leanMass&&values.weight?Number(values.leanMass)/Number(values.weight)*100:null;
  const calculatedBmi=values.weight&&values.height?Number(values.weight)/Math.pow(Number(values.height)>3?Number(values.height)/100:Number(values.height),2):null;
  return <div className="modal-backdrop"><section className="modal assessment-modal"><div className="modal-head"><div><h2>Nova avaliação</h2><p className="muted">Cole os dados da avaliação, organize automaticamente e revise antes de salvar.</p></div><button className="text-button" onClick={onClose}>Fechar</button></div><div className="assessment-pdf-box assessment-text-import"><div><strong>Importar avaliação por texto</strong><small>Cole abaixo os dados organizados da avaliação e o DMP preencherá os campos automaticamente para você revisar.</small></div><textarea rows={10} value={assessmentText} onChange={e=>setAssessmentText(e.target.value)} placeholder={"Cole aqui os dados da avaliação\n\nEx.: Peso: 60,5 kg\nMassa magra kg: 43,5\nMassa magra %: 71,8\nÂngulo de fase: 6,5"}></textarea><button type="button" className="primary" onClick={organizeAssessmentText}>Organizar dados</button>{assessmentTextMessage?<p>{assessmentTextMessage}</p>:null}</div><div className="assessment-form-section"><h3>Composição corporal</h3><div className="form-grid"><label>Data<input type="date" value={values.date} onChange={e=>setValues({...values,date:e.target.value})}/></label><label>Peso (kg)<input type="number" step="0.1" value={values.weight} onChange={e=>setValues({...values,weight:e.target.value})}/></label><label>Altura (cm)<input type="number" step="0.1" value={values.height} onChange={e=>setValues({...values,height:e.target.value})}/></label><label>IMC<input type="number" step="0.1" value={values.bmi} onChange={e=>setValues({...values,bmi:e.target.value})} placeholder={calculatedBmi?calculatedBmi.toFixed(1):"Calculado se vazio"}/></label><label>Gordura corporal (%)<input type="number" step="0.1" value={values.bodyFatPercent} onChange={e=>setValues({...values,bodyFatPercent:e.target.value})}/></label><label>Massa de gordura (kg)<input type="number" step="0.1" value={values.fatMass} onChange={e=>setValues({...values,fatMass:e.target.value})}/></label><label>Massa magra (kg)<input type="number" step="0.1" value={values.leanMass} onChange={e=>setValues({...values,leanMass:e.target.value})}/></label><label>Massa magra (%)<input type="number" step="0.1" value={values.leanMassPercent} onChange={e=>setValues({...values,leanMassPercent:e.target.value})} placeholder={calculatedLeanPercent?calculatedLeanPercent.toFixed(1):"Calculado se vazio"}/></label><label>Água corporal (%)<input type="number" step="0.1" value={values.waterPercent} onChange={e=>setValues({...values,waterPercent:e.target.value})}/></label><label>Água corporal total (L)<input type="number" step="0.1" value={values.totalBodyWaterLiters} onChange={e=>setValues({...values,totalBodyWaterLiters:e.target.value})}/></label><label>Índice de hidratação<input type="number" step="0.1" value={values.hydrationIndex} onChange={e=>setValues({...values,hydrationIndex:e.target.value})}/></label><label>Água na massa magra (%)<input type="number" step="0.1" value={values.waterLeanPercent} onChange={e=>setValues({...values,waterLeanPercent:e.target.value})}/></label><label>Água intracelular (L)<input type="number" step="0.1" value={values.intracellularWaterLiters} onChange={e=>setValues({...values,intracellularWaterLiters:e.target.value})}/></label><label>Água extracelular (L)<input type="number" step="0.1" value={values.extracellularWaterLiters} onChange={e=>setValues({...values,extracellularWaterLiters:e.target.value})}/></label><label>Água intracelular (%)<input type="number" step="0.1" value={values.intracellularWaterPercent} onChange={e=>setValues({...values,intracellularWaterPercent:e.target.value})}/></label><label>Massa muscular (kg)<input type="number" step="0.1" value={values.muscleMass} onChange={e=>setValues({...values,muscleMass:e.target.value})}/></label><label>Massa muscular (%)<input type="number" step="0.1" value={values.muscleMassPercent} onChange={e=>setValues({...values,muscleMassPercent:e.target.value})}/></label><label>Razão músculo/gordura<input type="number" step="0.1" value={values.muscleFatRatio} onChange={e=>setValues({...values,muscleFatRatio:e.target.value})}/></label><label>Metabolismo basal (kcal)<input type="number" step="1" value={values.basalMetabolicRate} onChange={e=>setValues({...values,basalMetabolicRate:e.target.value})}/></label><label>Ângulo de fase (°)<input type="number" step="0.1" value={values.phaseAngle} onChange={e=>setValues({...values,phaseAngle:e.target.value})}/></label><label>Idade celular<input type="number" step="1" value={values.cellularAge} onChange={e=>setValues({...values,cellularAge:e.target.value})}/></label><label>Gordura visceral<input type="number" step="0.1" value={values.visceralFat} onChange={e=>setValues({...values,visceralFat:e.target.value})}/></label><label>Massa celular (kg)<input type="number" step="0.1" value={values.bodyCellMass} onChange={e=>setValues({...values,bodyCellMass:e.target.value})}/></label></div></div><div className="assessment-form-section"><h3>Perimetria</h3><div className="form-grid">{measurementFields.map(([key,label])=><label key={key}>{label} (cm)<input type="number" step="0.1" value={values.measurements[key]||""} onChange={e=>setValues({...values,measurements:{...values.measurements,[key]:e.target.value}})}/></label>)}</div></div><div className="assessment-form-section"><h3>Registro complementar</h3><div className="form-grid"><label className="full">Link da avaliação / Galileu<input type="url" value={values.sourceUrl} onChange={e=>setValues({...values,sourceUrl:e.target.value})} placeholder="Opcional: cole aqui o endereço da página da avaliação"/></label>{values.sourceFileName?<div className="full assessment-source-file"><strong>PDF importado:</strong> {values.sourceFileName}</div>:null}<label className="full">Fotos / relatório<input type="file" accept="image/*" multiple onChange={e=>photos(e.target.files)}/><small>Até 4 imagens. Revise antes de salvar.</small></label><label className="full">Observações<textarea rows={4} value={values.notes} onChange={e=>setValues({...values,notes:e.target.value})}/></label><button className="primary full" disabled={pdfImporting} onClick={()=>onSave({id:crypto.randomUUID(),date:values.date,weight:num(values.weight),height:num(values.height),bodyFatPercent:num(values.bodyFatPercent),fatMass:num(values.fatMass),leanMass:num(values.leanMass),leanMassPercent:num(values.leanMassPercent),bmi:num(values.bmi),waterPercent:num(values.waterPercent),muscleMass:num(values.muscleMass),muscleMassPercent:num(values.muscleMassPercent),basalMetabolicRate:num(values.basalMetabolicRate),phaseAngle:num(values.phaseAngle),visceralFat:num(values.visceralFat),bodyCellMass:num(values.bodyCellMass),hydrationIndex:num(values.hydrationIndex),totalBodyWaterLiters:num(values.totalBodyWaterLiters),waterLeanPercent:num(values.waterLeanPercent),intracellularWaterLiters:num(values.intracellularWaterLiters),extracellularWaterLiters:num(values.extracellularWaterLiters),intracellularWaterPercent:num(values.intracellularWaterPercent),muscleFatRatio:num(values.muscleFatRatio),cellularAge:num(values.cellularAge),sourceUrl:values.sourceUrl.trim(),sourceFileName:values.sourceFileName,measurements:values.measurements,notes:values.notes,photos:values.photos})}>Salvar avaliação</button></div></div></section></div>;
}

function parseTranscript(text:string):Exercise[] {
  let currentBlock="";
  const parts=text.split(/;|\n|\|/).map(part=>part.trim()).filter(Boolean);
  const exercises:Exercise[]=[];
  for(const raw of parts){
    let part=raw;
    const blockMatch=part.match(/^(bloco\s*[a-z0-9]+|[a-e]\d?)\s*[:.-]?\s*/i);
    if(blockMatch){currentBlock=blockMatch[1].replace(/^bloco\s*/i,"Bloco ").trim();part=part.slice(blockMatch[0].length).trim();}
    if(!part) continue;
    const match=part.match(/(\d+)\s*[x×]\s*([\d–—-]+|falha|f)/i);
    const load=part.match(/(?:com|carga|-)?\s*([\d,.]+\s*(?:kg|quilos?|cada lado|kg\/lado))/i);
    let name=part.replace(/\d+\s*[x×]\s*([\d–—-]+|falha|f)/i,"").replace(/(?:com|carga|-)?\s*[\d,.]+\s*(?:kg|quilos?|cada lado|kg\/lado)/i,"").trim().replace(/^[,.-]+|[,.-]+$/g,"").trim();
    exercises.push({id:crypto.randomUUID(),block:currentBlock,name:name||`Exercício ${exercises.length+1}`,sets:match?.[1]||"",reps:match?.[2]||"",load:load?.[1]||""});
  }
  return exercises;
}


const WORKOUT_SLOTS:WorkoutSlot[]=["A","B","C","D"];
type WorkoutTemplate={id:string;label:string;description:string;protocol:WorkoutProtocol;sequenceSize:number;notes?:string;exercises:Array<Partial<Exercise>>};
const blankTemplateExercises=(count:number,size:number)=>Array.from({length:count},(_,index)=>({block:`Bloco ${Math.floor(index/size)+1}`,name:"",sets:"3",reps:"12"}));
const WORKOUT_TEMPLATES:WorkoutTemplate[]=[
  {id:"b7",label:"B7",description:"4 blocos com 2 exercícios",protocol:"B7",sequenceSize:2,exercises:blankTemplateExercises(8,2)},
  {id:"biset",label:"Bi-set",description:"3 blocos com 2 exercícios",protocol:"BISET",sequenceSize:2,exercises:blankTemplateExercises(6,2)},
  {id:"circuit",label:"Circuito",description:"6 exercícios em sequência",protocol:"CIRCUIT",sequenceSize:6,exercises:blankTemplateExercises(6,6)},
  {id:"travel",label:"Viagem / academia",description:"Ficha geral fácil de adaptar",protocol:"CONVENTIONAL",sequenceSize:1,notes:"Treino para realizar durante a viagem. Ajustar cargas conforme os equipamentos disponíveis.",exercises:["Agachamento livre com halteres","Puxada frontal","Supino com halteres","Cadeira extensora","Remada baixa","Mesa ou cadeira flexora"].map(name=>({name,sets:"3",reps:"12"}))},
  {id:"bodyweight",label:"Sem equipamentos",description:"Treino usando o peso corporal",protocol:"CIRCUIT",sequenceSize:6,notes:"Executar respeitando limitações e espaço disponível.",exercises:["Agachamento livre","Avanço alternado","Flexão de braço","Elevação de quadril","Prancha","Polichinelo"].map(name=>({name,sets:"3",reps:"12"}))}
];
const WORKOUT_PROTOCOL_OPTIONS:{value:WorkoutProtocol;label:string}[]=[
  {value:"CONVENTIONAL",label:"Convencional"},
  {value:"BISET",label:"Bi-set"},
  {value:"TRISET",label:"Tri-set"},
  {value:"B7",label:"B7"},
  {value:"CIRCUIT",label:"Circuito"},
  {value:"MIXED",label:"Misto / personalizado"}
];

function inferWorkoutSlot(workout:Workout|null|undefined,index:number):WorkoutSlot{
  if(workout?.slot&&WORKOUT_SLOTS.includes(workout.slot))return workout.slot;
  const match=(workout?.name||"").match(/(?:treino\s*)?([ABCD])\b/i);
  if(match)return match[1].toUpperCase() as WorkoutSlot;
  return WORKOUT_SLOTS[Math.min(index,WORKOUT_SLOTS.length-1)]||"A";
}

function getStudentWorkoutEntries(student:Student):{workout:Workout;slot:WorkoutSlot}[]{
  const used=new Set<WorkoutSlot>();
  const entries:{workout:Workout;slot:WorkoutSlot}[]=[];

  student.workouts.filter(workout=>workout.active!==false).forEach((workout,index)=>{
    let slot=inferWorkoutSlot(workout,index);
    if(used.has(slot))slot=WORKOUT_SLOTS.find(candidate=>!used.has(candidate))||slot;
    used.add(slot);
    entries.push({workout,slot});
  });

  return entries.sort((a,b)=>WORKOUT_SLOTS.indexOf(a.slot)-WORKOUT_SLOTS.indexOf(b.slot)).slice(0,4);
}

function studentWorkoutSequence(student:Student,entries:{workout:Workout;slot:WorkoutSlot}[]){
  if(!entries.length)return {last:null as {workout:Workout;slot:WorkoutSlot}|null,suggested:null as {workout:Workout;slot:WorkoutSlot}|null};
  const planned=student.sessions.filter(session=>session.source==="PLANNED").slice().sort((a,b)=>
    (b.finishedAt||b.startedAt||`${b.date}T12:00:00`).localeCompare(a.finishedAt||a.startedAt||`${a.date}T12:00:00`)
  );
  let last:{workout:Workout;slot:WorkoutSlot}|null=null;
  for(const session of planned){
    const match=entries.find(entry=>
      (session.workoutId&&session.workoutId===entry.workout.id)||
      (!session.workoutId&&(normalizeName(session.workoutName)===normalizeName(entry.workout.name)||normalizeName(session.workoutName)===normalizeName(`Treino ${entry.slot}`)))
    );
    if(match){last=match;break;}
  }
  if(!last)return {last:null,suggested:entries[0]};
  const index=entries.findIndex(entry=>entry.workout.id===last?.workout.id);
  return {last,suggested:entries[(index+1)%entries.length]||entries[0]};
}

type WorkoutValidityStatus="NONE"|"ACTIVE"|"RENEW"|"EXPIRED";

function workoutValidityInfo(student:Student,workout:Workout){
  const mode=workout.validityMode||"NONE";
  const start=workout.validityStartDate||"";

  if(mode==="NONE"){
    return {status:"NONE" as WorkoutValidityStatus,label:"Sem controle",remaining:null as number|null,endDate:"",completed:0};
  }

  if(mode==="PERIOD"){
    const weeks=Math.max(1,workout.validityWeeks||1);
    if(!start)return {status:"NONE" as WorkoutValidityStatus,label:"Sem data de início",remaining:null as number|null,endDate:"",completed:0};
    const end=new Date(start+"T12:00:00");
    end.setDate(end.getDate()+(weeks*7)-1);
    const current=new Date(today()+"T12:00:00");
    const daysLeft=Math.ceil((end.getTime()-current.getTime())/86400000);
    const endDate=end.toISOString().slice(0,10);
    if(daysLeft<0)return {status:"EXPIRED" as WorkoutValidityStatus,label:"Vencido",remaining:0,endDate,completed:0};
    if(daysLeft<=6)return {status:"RENEW" as WorkoutValidityStatus,label:"Última semana",remaining:daysLeft+1,endDate,completed:0};
    return {status:"ACTIVE" as WorkoutValidityStatus,label:"Em andamento",remaining:daysLeft+1,endDate,completed:0};
  }

  const target=Math.max(1,workout.validitySessionTarget||1);
  const completed=student.sessions.filter(session=>{
    if(session.source!=="PLANNED")return false;
    if(session.workoutId)return session.workoutId===workout.id;
    return session.workoutName===workout.name&&(!start||session.date>=start);
  }).length;
  const remaining=Math.max(0,target-completed);
  if(remaining===0)return {status:"EXPIRED" as WorkoutValidityStatus,label:"Vencido",remaining,endDate:"",completed};
  if(remaining<=2)return {status:"RENEW" as WorkoutValidityStatus,label:"Faltam "+remaining+" sessão"+(remaining===1?"":"ões"),remaining,endDate:"",completed};
  return {status:"ACTIVE" as WorkoutValidityStatus,label:"Em andamento",remaining,endDate:"",completed};
}

function getArchivedWorkouts(student:Student):Workout[]{
  return student.workouts
    .filter(workout=>workout.active===false)
    .slice()
    .sort((a,b)=>(b.archivedAt||"").localeCompare(a.archivedAt||""));
}

function workoutProtocolLabel(protocol?:WorkoutProtocol){
  return WORKOUT_PROTOCOL_OPTIONS.find(option=>option.value===(protocol||"CONVENTIONAL"))?.label||"Convencional";
}

function defaultSequenceSize(protocol:WorkoutProtocol){
  return protocol==="BISET"?2:protocol==="TRISET"?3:protocol==="B7"?7:protocol==="CIRCUIT"?4:protocol==="MIXED"?2:1;
}

function sequenceBlockLabel(protocol:WorkoutProtocol,index:number,size:number){
  if(protocol==="CONVENTIONAL"&&Math.max(1,size)===1)return "";
  return `Bloco ${Math.floor(index/Math.max(1,size))+1}`;
}

function protocolDescription(protocol:WorkoutProtocol,size:number){
  if(protocol==="CONVENTIONAL")return size===1?"Exercícios executados individualmente. Você ainda pode aumentar a sequência se quiser.":`Convencional organizado em grupos de ${size}.`;
  if(protocol==="BISET")return `Bi-set: o editor agrupa ${size} exercícios por sequência. O padrão é 2, mas você pode ajustar.`;
  if(protocol==="TRISET")return `Tri-set: o editor agrupa ${size} exercícios por sequência. O padrão é 3.`;
  if(protocol==="B7")return `B7: protocolo identificado na ficha e organizado em sequências de ${size} exercícios. Você pode ajustar esse número.`;
  if(protocol==="CIRCUIT")return `Circuito com ${size} exercícios por sequência. Ajuste a quantidade conforme a aula.`;
  return `Misto / personalizado com ${size} exercícios por sequência. Use a coluna Seq. para mudar blocos específicos.`;
}

function openWorkoutSharePreview(student:Student,workout:Workout){
  const popup=window.open("","_blank","width=900,height=760");
  if(!popup){alert("O navegador bloqueou a prévia. Permita pop-ups para o DMP e tente novamente.");return;}
  const esc=(value:string)=>value.replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[char]||char));
  const groups=new Map<string,Exercise[]>();
  workout.exercises.forEach((exercise,index)=>{const block=exercise.block?.trim()||sequenceBlockLabel(workout.protocol||"CONVENTIONAL",index,workout.sequenceSize||defaultSequenceSize(workout.protocol||"CONVENTIONAL"))||"Sequência";groups.set(block,[...(groups.get(block)||[]),exercise]);});
  const blocks=[...groups.entries()].map(([block,items])=>`<section><h3>${esc(block)}</h3>${items.map((ex,i)=>`<div class="exercise"><b>${i+1}. ${esc(ex.name)}</b><span>${esc(ex.sets||"—")} × ${esc(ex.reps||"—")}${ex.load?` · ${esc(ex.load)}`:""}</span>${ex.notes?`<small>${esc(ex.notes)}</small>`:""}</div>`).join("")}</section>`).join("");
  const workoutNotes=workout.notes?.trim()?`<aside class="workout-notes"><strong>Orientações do treino</strong><p>${esc(workout.notes.trim())}</p></aside>`:"";
  const date=new Date().toLocaleDateString("pt-BR");
  const whatsappUrl=whatsappLink(student.phone)||"";
  (window as any).__dmpShareWorkout={student,workout};
  (window as any).downloadWorkoutJpgFromShare=()=>downloadWorkoutJpg(student,workout);
  (window as any).generateWorkoutJpgFromShare=()=>downloadWorkoutJpg(student,workout,true);
  popup.document.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${esc(student.name)} - ${esc(workout.name)}</title><style>body{font-family:Arial,sans-serif;margin:0;background:#f4f7ee;color:#25272c}.sheet{max-width:760px;margin:24px auto;background:#fff;padding:34px;border-radius:18px}.head{display:flex;align-items:center;justify-content:space-between;gap:18px;border-bottom:3px solid #a8c93b;padding-bottom:18px}.head img{width:150px;height:82px;object-fit:contain;object-position:right center}.head h1{margin:0}.head p{margin:6px 0 0}.meta{display:flex;gap:12px;flex-wrap:wrap;margin:18px 0}.meta span{background:#eef4df;padding:8px 12px;border-radius:999px}.workout-notes{margin:18px 0;padding:15px 17px;border-radius:12px;background:#f5f8ed;border-left:5px solid #a8c93b}.workout-notes p{margin:6px 0 0;white-space:pre-wrap}section{margin:22px 0}h3{border-left:5px solid #a8c93b;padding-left:10px}.exercise{display:grid;grid-template-columns:1fr auto;gap:5px 16px;padding:11px 0;border-bottom:1px solid #e3e8d8}.exercise small{grid-column:1/-1;color:#707781}.actions{display:flex;gap:10px;margin:20px auto;max-width:760px}.actions button{padding:12px 16px;border:0;border-radius:10px;cursor:pointer}.primary{background:#a8c93b;font-weight:700}@media print{body{background:#fff}.actions{display:none}.sheet{margin:0;max-width:none;box-shadow:none}}</style></head><body><div class="actions"><button class="primary" onclick="window.print()">Salvar / imprimir PDF</button><button onclick="window.opener.downloadWorkoutJpgFromShare && window.opener.downloadWorkoutJpgFromShare()">Salvar como JPG</button><button onclick="sendWorkoutToWhatsappFromPreview()">Enviar pelo WhatsApp</button><button onclick="window.close()">Fechar prévia</button></div><main class="sheet"><div class="head"><div><h1>${esc(student.name)}</h1><p>${esc(workout.name||`Treino ${workout.slot||""}`)}</p></div><a href="${location.origin}/app?home=1" aria-label="Ir para a Home do DMP"><img src="${location.origin}/logo-danilo.jpg" alt="Danilo Modesto Personal"></a></div><div class="meta"><span>Treino ${esc(workout.slot||"—")}</span><span>${esc(workoutProtocolLabel(workout.protocol||"CONVENTIONAL"))}</span><span>${date}</span></div>${workoutNotes}${blocks}</main><script>async function sendWorkoutToWhatsappFromPreview(){  const whatsappUrl=${JSON.stringify(whatsappUrl)};  if(!whatsappUrl){alert("Cadastre um telefone valido para o aluno antes de enviar pelo WhatsApp.");return;}  try{    const blobs=await window.opener.generateWorkoutJpgFromShare();    if(!blobs||!blobs.length)throw new Error("image_generation_failed");    const files=blobs.map((blob,index)=>new File([blob],"treino_"+(index+1)+".jpg",{type:"image/jpeg"}));    if(navigator.maxTouchPoints>0&&navigator.share&&navigator.canShare&&navigator.canShare({files})){      await navigator.share({files,title:"Treino DMP"});      return;    }    if(!navigator.clipboard||typeof ClipboardItem==="undefined")throw new Error("clipboard_not_supported");    const images=await Promise.all(blobs.map(blob=>createImageBitmap(blob)));    const canvas=document.createElement("canvas");    canvas.width=Math.max(...images.map(image=>image.width));    canvas.height=images.reduce((total,image)=>total+image.height,0);    const ctx=canvas.getContext("2d");    if(!ctx)throw new Error("canvas_context_failed");    ctx.fillStyle="#ffffff";ctx.fillRect(0,0,canvas.width,canvas.height);    let y=0;for(const image of images){ctx.drawImage(image,0,y);y+=image.height;}    const pngBlob=await new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error("png_generation_failed")),"image/png"));    await navigator.clipboard.write([new ClipboardItem({"image/png":pngBlob})]);    alert("Treino copiado. O WhatsApp do aluno sera aberto agora. Na conversa, pressione Ctrl+V e envie.");    window.location.href=whatsappUrl;  }catch(error){    console.error(error);    alert("O navegador nao permitiu o compartilhamento automatico. O WhatsApp sera aberto; se necessario, use Salvar como JPG como alternativa.");    window.location.href=whatsappUrl;  }}</script></body></html>`);
  popup.document.close();
}

function cleanExerciseCatalogName(value:string){
  let clean=value.replace(/\s+/g," ").trim();
  // Remove prescrições/cargas no fim sem apagar números legítimos do nome (45°, Rosca 21 etc.).
  clean=clean
    .replace(/\s*[-–—|:,;]?\s*\d+\s*[x×]\s*(?:f|falha|\d+(?:\s*(?:a|[-–—])\s*\d+)?)(?:\s+\d+(?:[.,]\d+)?(?:\s*kg)?)?.*$/i,"")
    .replace(/\s*[-–—|:,;]?\s*\d+\s*(?:de|por|vezes)\s*(?:\d+|(?:até\s+)?(?:a\s+)?falha)(?:\s+\d+(?:[.,]\d+)?(?:\s*kg)?)?.*$/i,"")
    .replace(/\s*[-–—|:,;]?\s*\d+\s*séries?(?:\s*(?:de|por)?\s*\d+)?(?:\s+até\s+(?:a\s+)?falha)?.*$/i,"")
    .replace(/\s*[-–—|:,;]?\s*(?:carga\s*:?\s*)?\d+(?:[.,]\d+)?\s*(?:kg|quilos?|kilos?)(?:\s+de\s+cada\s+lado)?.*$/i,"")
    .replace(/\s*[-–—|:,;]?\s*(?:até\s+)?(?:a\s+)?falha.*$/i,"")
    .replace(/\s*[-–—|:,;]?\s*\d+\s*(?:segundos?|s)(?:\s|$).*$/i,"")
    .replace(/\s+/g," ").trim();
  return clean.replace(/[\s,;:|–—-]+$/g,"").trim();
}
function splitExerciseCatalogNames(value:string){
  const base=cleanExerciseCatalogName(value.replace(/\s+/g," ").trim());
  // Se um histórico antigo juntou dois exercícios, transforma em duas sugestões.
  return base.split(/\s+(?:\+|&|e)\s+(?=[A-ZÁÉÍÓÚÂÊÔÃÕÇ])/).map(cleanExerciseCatalogName).filter(Boolean);
}
function buildExerciseCatalog(students:Student[],templates:PersonalWorkoutTemplate[]=[]){
  const names=new Map<string,string>();
  const addName=(value:string)=>{
    for(const cleanName of splitExerciseCatalogNames(value)){
      const key=normalizeName(cleanName);
      if(key&&!names.has(key))names.set(key,cleanName);
    }
  };
  for(const student of students){
    // O catálogo deve refletir exercícios prescritos, não transcrições do histórico de aulas.
    // Isso evita sugestões duplicadas com séries, repetições ou cargas gravadas no nome.
    for(const workout of student.workouts)for(const exercise of workout.exercises)addName(exercise.name);
  }
  for(const template of templates)for(const exercise of template.exercises)addName(exercise.name);
  return [...names.values()].sort((a,b)=>a.localeCompare(b,"pt-BR"));
}

function detectWorkoutProtocol(text:string):WorkoutProtocol|null{const v=normalizeName(text);if(/\bb7\b/.test(v))return"B7";if(/\btri set\b|\btriset\b/.test(v))return"TRISET";if(/\bbi set\b|\bbiset\b/.test(v))return"BISET";if(/\bcircuito\b/.test(v))return"CIRCUIT";if(/\bpersonalizado\b|\bmisto\b/.test(v))return"MIXED";if(/\bconvencional\b/.test(v))return"CONVENTIONAL";return null;}
async function downloadWorkoutJpg(student:Student,workout:Workout,collectOnly=false){
  const W=1240,H=1754,margin=90; const groups=new Map<string,Exercise[]>();
  workout.exercises.forEach((ex,index)=>{const block=ex.block?.trim()||sequenceBlockLabel(workout.protocol||"CONVENTIONAL",index,workout.sequenceSize||defaultSequenceSize(workout.protocol||"CONVENTIONAL"))||"Sequência";groups.set(block,[...(groups.get(block)||[]),ex]);});
  const logo=await loadCanvasImage("/logo-danilo.jpg").catch(()=>null);
  const rows:[string,Exercise[]][]=[...groups.entries()]; let page=1, y=0; let canvas!:HTMLCanvasElement; let ctx!:CanvasRenderingContext2D; const generatedBlobs:Blob[]=[];
  const wrapped=(text:string,x:number,startY:number,maxWidth:number,lineHeight:number,maxLines=3)=>{const words=text.replace(/\s+/g," ").trim().split(" ");let current="",lineIndex=0;for(const word of words){const candidate=current?`${current} ${word}`:word;if(ctx.measureText(candidate).width<=maxWidth){current=candidate;continue;}if(current){ctx.fillText(current,x,startY+lineIndex*lineHeight);lineIndex++;if(lineIndex>=maxLines)return startY+lineIndex*lineHeight;}current=word;}if(current&&lineIndex<maxLines){ctx.fillText(current,x,startY+lineIndex*lineHeight);lineIndex++;}return startY+lineIndex*lineHeight;};
  const newPage=()=>{canvas=document.createElement("canvas");canvas.width=W;canvas.height=H;ctx=canvas.getContext("2d")!;ctx.fillStyle="#ffffff";ctx.fillRect(0,0,W,H);ctx.fillStyle="#25272c";ctx.font="700 42px Arial";ctx.fillText(student.name,margin,105);ctx.font="27px Arial";ctx.fillStyle="#555d63";ctx.fillText(workout.name||`Treino ${workout.slot||""}`,margin,145);if(logo){const maxW=250,maxH=105,scale=Math.min(maxW/logo.width,maxH/logo.height);ctx.drawImage(logo,W-margin-logo.width*scale,55,logo.width*scale,logo.height*scale);}ctx.fillStyle="#a8c93b";ctx.fillRect(margin,182,W-margin*2,6);ctx.fillStyle="#25272c";ctx.font="22px Arial";ctx.fillText(`Treino ${workout.slot||"—"} · ${workoutProtocolLabel(workout.protocol||"CONVENTIONAL")} · ${new Date().toLocaleDateString("pt-BR")} · página ${page}`,margin,224);y=275;if(page===1&&workout.notes?.trim()){ctx.fillStyle="#f4f7ec";ctx.fillRect(margin,y-15,W-margin*2,105);ctx.fillStyle="#60752c";ctx.font="700 20px Arial";ctx.fillText("ORIENTAÇÕES DO TREINO",margin+20,y+14);ctx.fillStyle="#444a50";ctx.font="20px Arial";y=wrapped(workout.notes.trim(),margin+20,y+45,W-margin*2-40,26,2)+35;}};
  const savePage=(last=false)=>new Promise<void>(resolve=>{const output=document.createElement("canvas");output.width=W;output.height=last?Math.min(H,Math.max(720,y+95)):H;const outputCtx=output.getContext("2d")!;outputCtx.fillStyle="#ffffff";outputCtx.fillRect(0,0,output.width,output.height);outputCtx.drawImage(canvas,0,0);outputCtx.fillStyle="#77806d";outputCtx.font="18px Arial";outputCtx.fillText("Danilo Modesto Personal · ficha de treino",margin,output.height-34);output.toBlob(blob=>{if(blob){if(collectOnly){generatedBlobs.push(blob);}else{const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=`${safeFileName(student.name)}_${safeFileName(workout.name||`Treino_${workout.slot||""}`)}_${page}.jpg`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}}resolve();},"image/jpeg",0.94);});
  newPage();
  for(const [block,items] of rows){const needed=75+items.reduce((total,ex)=>total+(ex.notes?106:78),0);if(y+needed>H-100){await savePage();page++;newPage();}ctx.fillStyle="#eef4df";ctx.fillRect(margin,y-32,W-margin*2,50);ctx.fillStyle="#a8c93b";ctx.fillRect(margin,y-32,8,50);ctx.fillStyle="#25272c";ctx.font="700 28px Arial";ctx.fillText(block,margin+24,y);y+=58;for(const ex of items){ctx.font="700 24px Arial";ctx.fillStyle="#25272c";wrapped(ex.name,margin,y,W-margin*2-310,29,2);ctx.font="22px Arial";const prescription=[ex.sets&&ex.reps?`${ex.sets} × ${ex.reps}`:"",ex.load].filter(Boolean).join(" · ");ctx.fillText(prescription,W-margin-ctx.measureText(prescription).width,y);if(ex.notes){ctx.font="19px Arial";ctx.fillStyle="#707781";wrapped(ex.notes,margin,y+32,W-margin*2,25,2);ctx.fillStyle="#25272c";y+=106;}else y+=78;ctx.strokeStyle="#e5e9df";ctx.beginPath();ctx.moveTo(margin,y-18);ctx.lineTo(W-margin,y-18);ctx.stroke();}}
  await savePage(true);
  return generatedBlobs;
}
function loadCanvasImage(src:string){return new Promise<HTMLImageElement>((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(new Error("image_load_failed"));image.src=src;});}
function safeFileName(value:string){return normalizeName(value).replace(/\s+/g,"_")||"treino";}

function isBirthdayToday(value:string){if(!value)return false;const [y,m,d]=value.split("-").map(Number);const now=new Date();return m===now.getMonth()+1&&d===now.getDate();}
function assessmentDue(student:Student){const last=student.assessments[0];if(!last)return true;const date=new Date(`${last.date}T12:00:00`);return Date.now()-date.getTime()>1000*60*60*24*90;}
function downloadText(filename:string,content:string,type:string){const blob=new Blob([content],{type});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=filename;a.click();URL.revokeObjectURL(url);}

function findPreviousExercise(student:Student,name:string){
  const target=normalizeName(name);
  const sessions=[...student.sessions].sort((a,b)=>b.date.localeCompare(a.date));
  for(const session of sessions){
    const found=session.completedExercises.find(ex=>normalizeName(ex.name)===target);
    if(found)return {...found,date:session.date};
  }
  return null;
}
function normalizeName(value:string){return value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9 ]/g," ").replace(/\s+/g," ").trim();}
const CALENDAR_STUDENT_ALIASES:Record<string,string>={bruna:"bruna sickler"};
function matchCalendarEvents(events:CalendarEvent[],students:Student[],maintenanceCandidates=false):CalendarEvent[]{
  const active=students.filter(student=>student.status==="ACTIVE");
  // Inactive students still reserve their identity: archiving must not make a
  // shared first name, surname or abbreviation identify a different student.
  const firstNameCount=new Map<string,number>();
  students.forEach(student=>{const first=normalizeName(student.name).split(" ").filter(Boolean)[0];if(first)firstNameCount.set(first,(firstNameCount.get(first)||0)+1);});
  return events.map(event=>{
    if(event.allDay)return {...event,matchedStudentId:null,matchedStudentIds:[]};
    const title=normalizeName(event.summary||"");
    // A identificação automática de alunos usa somente o título.
    // Descrição e local podem conter nomes de ruas ou outras pessoas e não devem
    // transformar compromissos pessoais em atendimentos de alunos.
    const searchable=title;
    const padded=` ${searchable} `;
    const tokens=new Set(searchable.split(" ").filter(Boolean));
    const matches=active.filter(student=>{
      const full=normalizeName(student.name);
      const parts=full.split(" ").filter(part=>part.length>1);
      if(!parts.length)return false;
      const first=parts[0];
      const firstLast=parts.length>=2?`${first} ${parts[parts.length-1]}`:"";
      if(full&&padded.includes(` ${full} `))return true;
      if(firstLast&&padded.includes(` ${firstLast} `))return true;
      if([...tokens].some(token=>CALENDAR_STUDENT_ALIASES[token]===full))return true;
      if(first.length>=3&&firstNameCount.get(first)===1&&tokens.has(first))return true;
      // Aceita qualquer parte única do nome, inclusive sobrenomes usados na agenda.
      if(parts.some(part=>{
        if(part.length<3||!tokens.has(part))return false;
        const candidates=students.filter(item=>normalizeName(item.name).split(" ").filter(Boolean).includes(part));
        return candidates.length===1&&candidates[0].id===student.id;
      }))return true;
      // Aceita abreviações como "Gra" somente quando apontam para um único aluno cadastrado, incluindo inativos.
      return [...tokens].some(token=>{
        if(token.length<3||!first.startsWith(token))return false;
        const candidates=students.filter(item=>normalizeName(item.name).split(" ").filter(Boolean)[0]?.startsWith(token));
        return candidates.length===1&&candidates[0].id===student.id;
      });
    });
    // Maintenance discovers candidates first and independently checks identity, ownership and conflicts.
    if(maintenanceCandidates)return projectRoster(event,matches.map(s=>s.id),students);
    const roster=event.calendarRoster;
    const edits=[...(roster?.rules||[]),...(roster?.single?.eventId===event.id?[roster.single]:[])];
    const knownTokens=new Set(students.flatMap(s=>normalizeName(s.name).split(" ")));
    const onlyRoster=Boolean(title)&&[...tokens].every(token=>["aula","personal","treino","e","de","do","da"].includes(token)||knownTokens.has(token)||token.length>=3&&[...knownTokens].some(n=>n.startsWith(token)));
    const lessonLabel=/^(aula|personal|treino)\b/.test(title);
    // Stored occurrence IDs tie historical rosters to the same Google series.
    // A similar name, weekday or time is never sufficient evidence.
    const seriesKey=(id:string)=>id.replace(/_R\d{8}T\d{6}(?:Z)?$/,"");
    const instanceSeries=(id:string)=>/_\d{8}T\d{6}Z$/.test(id)?id.replace(/_\d{8}T\d{6}Z$/,""):null;
    const lessonLinks=new Set(matches.filter(student=>{
      const explicit=edits.some(edit=>[...edit.ids,...edit.add,...edit.remove].includes(student.id));
      const historical=student.sessions?.some(session=>{
        const previous=session.calendarEvent;if(!previous)return false;
        return previous.id===event.id||Boolean((event.recurringEventId||event.recurrence?.length)&&instanceSeries(previous.id)===seriesKey(event.recurringEventId||event.id));
      });
      return explicit||historical;
    }).map(student=>student.id));
    const ids=onlyRoster&&(lessonLabel||lessonLinks.size)?matches.filter(student=>lessonLinks.has(student.id)||matches.filter(other=>normalizeName(other.name)===normalizeName(student.name)).length===1).map(student=>student.id):[];
    return projectRoster(event,ids,students);
  });
}
function getCalendarEventStudents(event:CalendarEvent,students:Student[]):Student[]{
  if(kidsCalendarRequest(event))return [];
  const ids=event.matchedStudentIds?.length
    ?event.matchedStudentIds
    :(event.matchedStudentId?[event.matchedStudentId]:[]);
  return ids
    .map(id=>students.find(student=>student.id===id))
    .filter((student):student is Student=>Boolean(student));
}
function formatCalendarTime(event:CalendarEvent){if(event.allDay)return"Dia todo";if(!event.start)return"—";const date=new Date(event.start);return date.toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"});}
function calendarEventDate(event:CalendarEvent){return event.allDay||!Number.isFinite(Date.parse(event.start))?event.start.slice(0,10):absenceLocalDate(event.start);}
function formatRailDate(event:CalendarEvent){const value=calendarEventDate(event);return new Date(`${value}T12:00:00`).toLocaleDateString("pt-BR",{weekday:"short",day:"2-digit",month:"2-digit"});}
function calendarStudentDisplayName(student:Student){const parts=student.name.trim().split(/\s+/);return parts.length>1?`${parts[0]} ${parts[parts.length-1]}`:parts[0];}
function agendaRangeLabel(value:AgendaRange){return value==="day"?"Dia":value==="week"?"Semana":value==="month"?"Mês":value==="year"?"Ano":"Lista";}
function agendaRangeIncludes(event:CalendarEvent,anchor:string,range:AgendaRange){
  const date=calendarEventDate(event);if(range==="list")return date>=anchor;
  if(range==="day")return date===anchor;if(range==="month")return date.slice(0,7)===anchor.slice(0,7);if(range==="year")return date.slice(0,4)===anchor.slice(0,4);
  const start=new Date(`${anchor}T12:00:00`);const weekday=start.getDay();start.setDate(start.getDate()-(weekday===0?6:weekday-1));const end=new Date(start);end.setDate(start.getDate()+6);const target=new Date(`${date}T12:00:00`);return target>=start&&target<=end;
}
function agendaWeekDays(anchor:string){const base=new Date(`${anchor}T12:00:00`);const weekday=base.getDay();base.setDate(base.getDate()-(weekday===0?6:weekday-1));return Array.from({length:6},(_,index)=>{const date=new Date(base);date.setDate(base.getDate()+index);return localDateKey(date);});}
function agendaRequestRange(anchor:string,range:AgendaRange,mobile=false){const base=new Date(`${anchor}T12:00:00`);if(range==="day")return{date:anchor,days:1};if(range==="week"){const weekday=base.getDay();base.setDate(base.getDate()-(weekday===0?6:weekday-1));return{date:localDateKey(base),days:mobile?7:6};}if(range==="month"){base.setDate(1);return{date:localDateKey(base),days:new Date(base.getFullYear(),base.getMonth()+1,0).getDate()};}if(range==="year")return{date:`${anchor.slice(0,4)}-01-01`,days:366};return{date:anchor,days:90};}
function shiftAgendaAnchor(anchor:string,range:AgendaRange,direction:-1|1){const date=new Date(`${anchor}T12:00:00`);if(range==="day"||range==="list")date.setDate(date.getDate()+direction);else if(range==="week")date.setDate(date.getDate()+direction*7);else if(range==="month")date.setMonth(date.getMonth()+direction);else date.setFullYear(date.getFullYear()+direction);return localDateKey(date);}
function agendaPeriodLabel(anchor:string,range:AgendaRange){const date=new Date(`${anchor}T12:00:00`);if(range==="day")return formatLongDate(anchor);if(range==="week"){const days=agendaWeekDays(anchor);return `${formatDate(days[0])} a ${formatDate(days[5])}`;}if(range==="month")return date.toLocaleDateString("pt-BR",{month:"long",year:"numeric"});if(range==="year")return String(date.getFullYear());return `A partir de ${formatDate(anchor)}`;}
function agendaRangeTitle(range:AgendaRange){return range==="day"?"Compromissos do dia":range==="week"?"Semana de trabalho":range==="month"?"Calendário mensal":range==="year"?"Calendário anual":"Próximos compromissos";}

function calendarEventStatus(event:CalendarEvent){
  if(event.allDay)return"Hoje";
  const start=new Date(event.start).getTime();
  const now=Date.now();
  if(Number.isNaN(start))return"Agendado";
  const diff=Math.round((start-now)/60000);
  if(diff < -60)return"Horário passou";
  if(diff < 0)return"Agora";
  if(diff <= 30)return`Em ${diff} min`;
  return"Agendado";
}

function sessionSourceLabel(session:Session){return session.source==="ATTENDANCE"?"Presença":session.source==="IMPORTED"?"Importado":session.source==="FREE"?"Treino registrado":"Ficha concluída";}
function formatLongDate(value:string){const d=new Date(`${value}T12:00:00`);return d.toLocaleDateString("pt-BR",{weekday:"long",day:"2-digit",month:"long",year:"numeric"});}
function formatWeekday(value:string){const text=new Date(`${value}T12:00:00`).toLocaleDateString("pt-BR",{weekday:"long"});return text.charAt(0).toUpperCase()+text.slice(1);}
function formatCalendarDate(value:string){return new Date(`${value}T12:00:00`).toLocaleDateString("pt-BR",{day:"2-digit",month:"long",year:"numeric"});}
function fileToDataUrl(file:File):Promise<string>{return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=reject;reader.readAsDataURL(file);});}
function num(value:string){return value===""?null:Number(value);}
const CALENDAR_AUTO_REFRESH_MS=5*60*1000;
function readLocalStorage(key:string){try{return localStorage.getItem(key)||"";}catch{return"";}}
function writeLocalStorage(key:string,value:string){try{localStorage.setItem(key,value);}catch{}}
function localDateKey(value:Date){return new Intl.DateTimeFormat("en-CA",{timeZone:"America/Sao_Paulo",year:"numeric",month:"2-digit",day:"2-digit"}).format(value);}
function today(){return localDateKey(new Date());}
function dateOffset(value:string,days:number){const date=new Date(`${value}T12:00:00`);date.setDate(date.getDate()+days);return localDateKey(date);}
function isoToLocalInput(value?:string){if(!value)return"";const date=new Date(value);if(Number.isNaN(date.getTime()))return"";const local=new Date(date.getTime()-date.getTimezoneOffset()*60000);return local.toISOString().slice(0,16);}
function localInputToIso(value:string){return value?new Date(value).toISOString():undefined;}
function saoPauloDateFromIso(value:string){return new Intl.DateTimeFormat("en-CA",{timeZone:"America/Sao_Paulo",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(value));}
function sameSaoPauloDate(a:string,b:string){try{return saoPauloDateFromIso(a)===saoPauloDateFromIso(b);}catch{return false;}}
function isSundayInSaoPaulo(){const label=new Intl.DateTimeFormat("en-US",{timeZone:"America/Sao_Paulo",weekday:"short"}).format(new Date());return label==="Sun";}
function formatSyncTime(value:string){try{return new Intl.DateTimeFormat("pt-BR",{timeZone:"America/Sao_Paulo",hour:"2-digit",minute:"2-digit"}).format(new Date(value));}catch{return"";}}
function formatSyncDateTime(value:string){try{return new Intl.DateTimeFormat("pt-BR",{timeZone:"America/Sao_Paulo",day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"}).format(new Date(value));}catch{return"";}}

function organizeQuickVoiceTranscript(rawText:string):{focus:string;protocol:WorkoutProtocol|null;exercises:Exercise[]}{
  const numberWords:Record<string,string>={
    "um":"1","uma":"1","dois":"2","duas":"2","tres":"3","três":"3",
    "quatro":"4","cinco":"5","seis":"6","sete":"7","oito":"8","nove":"9",
    "dez":"10","onze":"11","doze":"12","treze":"13","quatorze":"14",
    "catorze":"14","quinze":"15","dezesseis":"16","dezessete":"17",
    "dezoito":"18","dezenove":"19","vinte":"20"
  };

  const replaceNumberWords=(value:string)=>value.replace(
    /\b(um|uma|dois|duas|tres|três|quatro|cinco|seis|sete|oito|nove|dez|onze|doze|treze|quatorze|catorze|quinze|dezesseis|dezessete|dezoito|dezenove|vinte)\b/gi,
    word=>numberWords[word.toLocaleLowerCase("pt-BR")]||word
  );

  let text=rawText.replace(/\r?\n/g," ").replace(/\s+/g," ").trim();
  if(!text)return{focus:"",protocol:null,exercises:[]};

  let focus="";
  const focusMatch=text.match(/\bobjetivo\b\s*:?\s*(.+?)(?=\s+(?:m[eé]todo|sistema|protocolo)\b|\s+(?:(?:primeiro|segundo|terceiro|quarto|quinto|sexto|s[eé]timo|oitavo|nono|d[eé]cimo)\s+bloco|bloco\s+(?:\d+|um|uma|dois|duas|tr[eê]s|quatro|cinco|seis|sete|oito|nove|dez))\b|$)/i);
  if(focusMatch){
    focus=focusMatch[1].trim().replace(/^[\s,;:.\-–—]+|[\s,;:.\-–—]+$/g,"");
    const start=focusMatch.index||0;
    text=`${text.slice(0,start)} ${text.slice(start+focusMatch[0].length)}`.replace(/\s+/g," ").trim();
  }

  const protocol=/\bb\s*7\b/i.test(text)?"B7":detectWorkoutProtocol(text);
  text=text.replace(/\b(?:m[eé]todo|sistema|protocolo)\s*:?\s*(?:b\s*7|bi\s*-?\s*set|tri\s*-?\s*set|circuito|convencional|misto|personalizado)\b/gi," ");

  const ordinalBlocks:[RegExp,string][]=[
    [/\bprimeiro\s+bloco\b/gi,"1"],[/\bsegundo\s+bloco\b/gi,"2"],
    [/\bterceiro\s+bloco\b/gi,"3"],[/\bquarto\s+bloco\b/gi,"4"],
    [/\bquinto\s+bloco\b/gi,"5"],[/\bsexto\s+bloco\b/gi,"6"],
    [/\bs[eé]timo\s+bloco\b/gi,"7"],[/\boitavo\s+bloco\b/gi,"8"],
    [/\bnono\s+bloco\b/gi,"9"],[/\bd[eé]cimo\s+bloco\b/gi,"10"]
  ];
  ordinalBlocks.forEach(([pattern,block])=>{text=text.replace(pattern,`\nBloco ${block}: `);});
  text=replaceNumberWords(text);
  text=text.replace(/\bbloco\s+(\d+)\b\s*:?/gi,(_,block)=>`\nBloco ${block}: `);
  text=text.replace(/[ \t]+/g," ").replace(/\n\s*/g,"\n").trim();

  const sections:{block:string;text:string}[]=[];
  const marker=/\bBloco\s+(\d+)\s*:\s*/gi;
  const markers:RegExpExecArray[]=[];
  let markerMatch:RegExpExecArray|null;
  while((markerMatch=marker.exec(text))!==null)markers.push(markerMatch);

  if(markers.length){
    const firstIndex=markers[0].index||0;
    const before=text.slice(0,firstIndex).trim();
    if(before)sections.push({block:"",text:before});
    markers.forEach((match,index)=>{
      const start=(match.index||0)+match[0].length;
      const end=index+1<markers.length?(markers[index+1].index||text.length):text.length;
      sections.push({block:match[1],text:text.slice(start,end).trim()});
    });
  }else{
    sections.push({block:"",text});
  }

  const exercises:Exercise[]=[];
  const prescription=/\b(\d+)\s*(?:s[eé]ries?\s*(?:(?:de|com)\s*|(?:at[eé]\s+a\s*)?)?|[x×]\s*|(?:de|por)\s+)(\d+|falha)\b/gi;

  const cleanExerciseName=(value:string)=>value
    .replace(/^[\s,;:.\-–—•]+/,"")
    .replace(/^(?:(?:e|mais|junto\s+com|depois|seguido\s+de)\s+)+/i,"")
    .replace(/^[\s,;:.\-–—•]+|[\s,;:.\-–—•]+$/g,"")
    .trim();

  for(const section of sections){
    if(!section.text)continue;
    const matches:RegExpExecArray[]=[];
    prescription.lastIndex=0;
    let prescriptionMatch:RegExpExecArray|null;
    while((prescriptionMatch=prescription.exec(section.text))!==null)matches.push(prescriptionMatch);
    let cursor=0;

    matches.forEach((match,index)=>{
      const matchIndex=match.index||0;
      const name=cleanExerciseName(section.text.slice(cursor,matchIndex));
      let afterStart=matchIndex+match[0].length;
      const after=section.text.slice(afterStart);
      const loadMatch=after.match(/^\s*(?:com\s+|carga\s+(?:de\s+)?)?(\d+(?:[.,]\d+)?)\s*(?:kg|quilos?|kilos?)\b(?:\s*(?:de\s*cada\s*lado|cada\s*lado))?/i);
      let load="";

      if(loadMatch){
        load=`${loadMatch[1].replace(",",".")} kg${/cada\s*lado/i.test(loadMatch[0])?" de cada lado":""}`;
        afterStart+=loadMatch[0].length;
      }

      if(name){
        exercises.push({
          id:crypto.randomUUID(),
          block:section.block,
          name,
          sets:match[1]||"",
          reps:/falha/i.test(match[2]||"")?"F":match[2]||"",
          load,
          notes:""
        } as Exercise);
      }

      cursor=afterStart;

      if(index===matches.length-1){
        const remainder=section.text.slice(cursor).replace(/^[\s,;:.\-–—•]+/,"").trim();
        if(remainder&&exercises.length){
          const last=exercises[exercises.length-1];
          if(!/^(?:e|mais|junto\s+com)\b/i.test(remainder))last.notes=remainder;
        }
      }
    });
  }

  const groupSize=protocol==="B7"||protocol==="BISET"?2:protocol==="TRISET"?3:0;
  if(groupSize&&exercises.every(exercise=>!exercise.block?.trim())){
    exercises.forEach((exercise,index)=>{exercise.block=String(Math.floor(index/groupSize)+1);});
  }

  return{focus,protocol,exercises};
}

function extractSessionFocus(rawText:string){
  const match=rawText.match(/\bobjetivo\s*:\s*(.+?)(?=(?:\r?\n|[.;])|(?:\s*[,;\-–—]?\s*(?:sistema|protocolo|bloco)\b)|$)/i);
  if(!match)return{focus:"",text:rawText};
  const focus=match[1].trim().replace(/^[\s,;:.\-–—]+|[\s,;:.\-–—]+$/g,"");
  const text=(rawText.slice(0,match.index)+rawText.slice((match.index||0)+match[0].length)).replace(/^[\s,;:.\-–—]+/,"").trim();
  return{focus,text};
}

function organizeQuickTranscript(rawText:string): Exercise[] {
  const text=rawText.replace(/\r\n?/g,"\n").split("\n").filter(line=>!/^\s*(?:objetivo|protocolo|sistema)\s*:/i.test(line)).join("\n").trim();
  if(!text) return [];

  const numbers:Record<string,string>={
    "um":"1","uma":"1","dois":"2","duas":"2","tres":"3","três":"3",
    "quatro":"4","cinco":"5","seis":"6","sete":"7","oito":"8","nove":"9",
    "dez":"10","onze":"11","doze":"12","treze":"13","quatorze":"14",
    "catorze":"14","quinze":"15","dezesseis":"16","dezessete":"17",
    "dezoito":"18","dezenove":"19","vinte":"20"
  };

  let normalized=text.replace(
    /\b(um|uma|dois|duas|tres|três|quatro|cinco|seis|sete|oito|nove|dez|onze|doze|treze|quatorze|catorze|quinze|dezesseis|dezessete|dezoito|dezenove|vinte)\b/gi,
    value=>numbers[value.toLocaleLowerCase("pt-BR")]||value
  );

  normalized=normalized
    .replace(/\s*[;|]+\s*/g,"\n")
    .replace(/\s*[.!?]+\s+(?=\p{L})/gu,"\n")
    .replace(/\s+(?=bloco\s+\d+\b)/gi,"\n")
    .replace(/\b(?:próximo exercício|proximo exercicio|novo exercício|novo exercicio)\b/gi,"\n")
    .replace(/\n{2,}/g,"\n");

  const output:Exercise[]=[];
  let currentBlock="";

  for(const rawLine of normalized.split(/\n+/)){
    let line=rawLine.trim();
    if(!line) continue;

    const blockMatch=line.match(/^\s*bloco\s+(\d+)\s*[:\-–—]?\s*(.*)$/i);
    if(blockMatch){
      currentBlock=blockMatch[1];
      line=(blockMatch[2]||"").trim();
      if(!line) continue;
    }

    line=line
      .replace(/^\s*(?:\d+\s*[.)\-:]|[-•])\s*/,"")
      .trim();

    if(!line) continue;

    const prescription=line.match(
      /\b(\d+)\s*(?:s[eé]ries?\s*(?:de\s*)?|[x×]\s*|\s+de\s+)(\d+|falha|f)\b/i
    );

    if(!prescription){
      output.push({
        id:crypto.randomUUID(),
        block:currentBlock,
        name:line.replace(/^[\s,;:.\-–—•]+|[\s,;:.\-–—•]+$/g,"").trim(),
        sets:"",
        reps:"",
        load:"",
        notes:""
      } as Exercise);
      continue;
    }

    const prescriptionIndex=prescription.index||0;

    const name=line
      .slice(0,prescriptionIndex)
      .replace(/^[\s,;:.\-–—•]+|[\s,;:.\-–—•]+$/g,"")
      .trim();

    let tail=line
      .slice(prescriptionIndex+prescription[0].length)
      .replace(/^[\s,;:.\-–—•]+/,"")
      .trim();

    let load="";
    let notes="";

    const loadMatch=tail.match(
      /^(\d+(?:[.,]\d+)?)\s*(?:kg|quilos?|kilos?)\b(?:\s*(?:de\s*cada\s*lado|cada\s*lado))?/i
    );

    if(loadMatch){
      load=`${loadMatch[1].replace(",",".")} kg${/cada\s*lado/i.test(loadMatch[0])?" de cada lado":""}`;
      notes=tail
        .slice(loadMatch[0].length)
        .replace(/^[\s,;:.\-–—•]+/,"")
        .trim();
    }else{
      notes=tail;
    }

    output.push({
      id:crypto.randomUUID(),
      block:currentBlock,
      name:name||`Exercício ${output.length+1}`,
      sets:prescription[1]||"",
      reps:prescription[2]?.toLowerCase()==="f"?"F":prescription[2]||"",
      load,
      notes
    } as Exercise);
  }

  return output;
}

function formatDate(value:string){if(!value)return"—";const [year,month,day]=value.split("-");return `${day}/${month}/${year}`;}
function calculateAge(value:string){if(!value)return null;const birth=new Date(`${value}T12:00:00`);const now=new Date();let age=now.getFullYear()-birth.getFullYear();if(now.getMonth()<birth.getMonth()||(now.getMonth()===birth.getMonth()&&now.getDate()<birth.getDate()))age--;return age;}
function monthsSince(value:string){if(!value)return null;const start=new Date(`${value}T12:00:00`);const now=new Date();return Math.max(0,(now.getFullYear()-start.getFullYear())*12+now.getMonth()-start.getMonth());}

function performanceActivityEmoji(activity:any){
  if(!activity) return "\uD83D\uDCCC";
  const type=String(activity.type||"");
  if(type==="CYCLING") return "\uD83D\uDEB4";
  if(type==="STRENGTH") return "\uD83C\uDFCB\uFE0F";
  if(type==="PILATES") return "\uD83E\uDD38";
  if(type==="RUNNING") return "\uD83C\uDFC3";
  if(type==="TENNIS") return "\uD83C\uDFBE";
  return "\uD83D\uDCCC";
}

function formatMonths(months:number){const years=Math.floor(months/12);const rest=months%12;return [years?`${years} ano${years>1?"s":""}`:"",rest?`${rest} ${rest===1?"mês":"meses"}`:""].filter(Boolean).join(" e ")||"menos de 1 mês";}
function displayNumber(value:number|null|undefined,suffix:string){return value===null||value===undefined?"—":`${Number(value).toLocaleString("pt-BR",{maximumFractionDigits:1})} ${suffix}`;}

// DMP_HOME_COMPACT_SCROLL_20260917

export {FreeSessionScreen,PlannedSession};
