"use client";
import { SemesterPanel, ArchivedClasses } from "./SemesterPanel";
import { semesterLabel,activeKidsSemester, kidsSemesterDay, currentKidsOnly, kidsPeriodReport } from "@/lib/kids/semesters";
import { KIDS_FIRST_BREAK_DAY, KIDS_LAST_BREAK_DAY, KIDS_RETURN, kidsInRecess } from "@/lib/kids/calendar";
import KidsImage59 from "./KidsImage59";
import png59 from "./KidsImage59.module.css";
import {Design68,Levels68,PlanView68,Students68,Agenda68} from "./Views68";
import {All68} from "./All68";
import Kids52,{KidsPreview52} from "../desktop/Kids52";
import {useWideWorkspace} from "../desktop/Workspace";
import {BackButton} from "../navigation/PageNavigation";
import { kidsStudentReportBody, kidsStudentReportDocument } from "@/lib/kids/student-report";
import {KidsTeacherSubstitution} from '@/components/calendar/AgendaOperations';
import { mergeKidsStudentRegistryGroup } from "@/lib/kids/class-history";
import { addChamadaReplacement, removeChamadaReplacement, chamadaSaveMatches } from "@/lib/kids/chamada-replacement";
import { kidsClassAt, kidsLessonClass, kidsClassChangeConfirmed, classDefinition, type KidsClassChange } from "@/lib/kids/class-history";
import { kidsLessonBalance } from "@/lib/kids/lesson-balance";
import { kidsStudentHistory, matchesHistoryFilter } from "../../lib/kids/student-history";

import { useEffect, useMemo, useRef, useState } from "react";
import styles from "./KidsPage.module.css";
import ExternalReplacementManager from "./ExternalReplacementManager";
import PermanentClassForm from "./PermanentClassForm";
import { KidsReplacementOperationSummary, KidsStudentReplacementBalance } from "./KidsReplacementBalance";
import { computeKidsClassReplacementBalance, computeKidsStudentReplacementBalance, isKidsFifthMonthlyLesson, kidsBalanceSigned, type KidsReplacementBalance } from "@/lib/kids/replacement-balance";
import {
  kidsClassName,
  normalizeKidsData,
} from "@/lib/kids/seed-core";
import type {
  KidsAttendanceStatus,
  KidsCategory,
  KidsClass,
  KidsData,
  KidsEvent,
  KidsLesson,
  KidsReplacement,
  KidsStudent,
} from "@/types/kids";
import type { FinanceData } from "@/types/financeiro";
import { reconcileKidsFinance } from "@/lib/financeiro/kids-sync-core";
import {
  KIDS_REPLACEMENT_INTEGRITY_VERSION,
  activeStudentIdsForCategory,
  recordCompletedReplacement,
  replacementRosterIsValid,
} from "@/lib/kids/replacement-integrity";

type KidsTab = "dashboard" | "agenda" | "classes" | "students" | "replacements" | "events" | "reports";
type AgendaFilter = "ALL" | "COMPLETED" | "CANCELLED";
export type KidsLessonOpenRequest={date:string;time:string;category:KidsCategory;lessonId?:string;widgetEventId?:string};

// Widget event IDs may be Google occurrence IDs. Only a local lesson ID is authoritative.
function matchWidgetLesson(data:KidsData,request:KidsLessonOpenRequest):KidsLesson|null{
  const eventId=request.widgetEventId?.trim();
  if(!eventId)return null;
  const local=eventId.startsWith("dmp-kids:")?eventId.slice("dmp-kids:".length):undefined;
  if(local!==undefined&&(!local||request.lessonId&&local!==request.lessonId))return null;
  const expected=request.lessonId||local;
  const matches=data.lessons.filter(lesson=>{
    if(lesson.date!==request.date||!lesson.id||expected&&lesson.id!==expected)return false;
    if(lesson.status==="CANCELLED"||lesson.status==="HOLIDAY"||lesson.teacherSubstitution?.date===lesson.date)return false;
    const group=kidsLessonClass(data,lesson);
    if(!group&&!(lesson.kind==="REPLACEMENT"&&lesson.replacementCategory))return false;
    const category=lesson.replacementCategory||group?.category;
    const time=lesson.replacementStartTime||group?.startTime;
    return time===request.time&&category===request.category;
  });
  if(matches.length!==1||data.lessons.filter(item=>item.id===matches[0].id).length!==1)return null;
  return matches[0];
}
const categoryLabel: Record<KidsCategory, string> = {
  WHITE:"Branca",PURPLE:"Roxa",RED: "Vermelha",
  ORANGE: "Laranja",
  GREEN: "Verde",
  YELLOW: "Amarela",
};
const weekdayLabel = [
  "domingo",
  "segunda",
  "terça",
  "quarta",
  "quinta",
  "sexta",
  "sábado",
];
const statusLabel = {
  SCHEDULED: "Agendada",
  COMPLETED: "Realizada",
  CANCELLED: "Cancelada",
  HOLIDAY: "Feriado",
};
const localeCompare = (a: string, b: string) => a.localeCompare(b, "pt-BR");
const formatDate = (value: string) =>
  new Date(`${value}T12:00:00`).toLocaleDateString("pt-BR");
const currentMonth = () => new Date().toISOString().slice(0, 7);
function cancelReasonText(lesson:KidsLesson){
  if(lesson.cancelReason==="RAIN")return "Chuva";
  if(lesson.cancelReason==="OTHER")return lesson.cancelReasonOther?.trim()||"Outros";
  return "";
}
function calendarLocalSlot(value:string){
  const date=new Date(value);
  const parts=new Intl.DateTimeFormat("sv-SE",{timeZone:"America/Sao_Paulo",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hour12:false}).formatToParts(date);
  const read=(type:string)=>parts.find(part=>part.type===type)?.value||"";
  return {date:`${read("year")}-${read("month")}-${read("day")}`,time:`${read("hour")}:${read("minute")}`};
}
const groupName=(classes:KidsClass[],id:string)=>classes.find(group=>group.id===id)?.name||"Turma";
const normalizeName=(value:string)=>value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");
function whatsappNumber(phone?:string){
  const digits=(phone||"").replace(/\D/g,"");
  if(!digits)return {href:"",missingDdd:false};
  if(digits.length===8||digits.length===9)return {href:"",missingDdd:true};
  if((digits.length===12||digits.length===13)&&digits.startsWith("55"))return {href:`https://wa.me/${digits}`,missingDdd:false};
  if(digits.length===10||digits.length===11)return {href:`https://wa.me/55${digits}`,missingDdd:false};
  return {href:"",missingDdd:false};
}

// This request is intentionally separate from shared Home reads.
function fetchKidsWithHistory(){
  return fetch("/api/kids",{cache:"no-store",headers:{"x-dmp-kids-history":"1"}});
}

export default function KidsPage({ goAgenda,onBack, openRequest, openStudentId }: { goAgenda?:(day:string)=>void;onBack: () => void; openRequest?:KidsLessonOpenRequest|null; openStudentId?:string|null }) {
  const [data, setData] = useState<KidsData | null>(null);
  const [preparing,prepare]=useState(false)
  const [level68,levelSet68]=useState("")
  const [child68,focus68]=useState("")
  const wide52=useWideWorkspace();
  const [selectedPeriod,selectPeriod]=useState("");
  const [historicalKind,setHistoricalKind]=useState<"student"|"class">("student");
  const [historicalId,setHistoricalId]=useState("");
  const latestAttendance=useRef<KidsData|null>(null);
  const [tab, setTab] = useState<KidsTab>(openRequest?.widgetEventId!==undefined?"agenda":"dashboard");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [month, setMonth] = useState(currentMonth());
  const [lessonId, setLessonId] = useState<string | null>(null);
  const [classId, setClassId] = useState<string | null>(null);
  const [studentId, setStudentId] = useState<string | null>(null);
  const [reportKind, setReportKind] = useState<"student" | "class" | "financial">("student");
  const [reportId, setReportId] = useState("");
  const [financeData,setFinanceData]=useState<FinanceData|null>(null);
  const [agendaFilter, setAgendaFilter] = useState<AgendaFilter>("ALL");
  const [vacanciesOnly, setVacanciesOnly] = useState(false);
  const [showReplacementForm,setShowReplacementForm]=useState(false);
  const [showInactiveStudents,setShowInactiveStudents]=useState(false);
  const [showNewStudentForm,setShowNewStudentForm]=useState(false);
  const [studentSearch,setStudentSearch]=useState("");
  const [dashboardStudentSearch,setDashboardStudentSearch]=useState("");
  const [replacementSearch,setReplacementSearch]=useState("");
  const widgetEntry=openRequest?.widgetEventId!==undefined;
  const openedWidget=useRef<KidsLessonOpenRequest|null>(null);
  const kidsHistoryReady=useRef(false);
  const kidsBackRestoring=useRef(false);

  useEffect(()=>{
    const snapshot={...window.history.state,dmpKids:true,dmpKidsMonth:month,dmpKidsAgendaFilter:agendaFilter,dmpKidsTab:tab,dmpKidsLessonId:lessonId,dmpKidsClassId:classId,dmpKidsStudentId:studentId};
    if(!kidsHistoryReady.current){
      const saved=window.history.state;
      if(!widgetEntry&&saved?.view==="kids"&&saved?.dmpKids&&["dashboard","agenda","classes","students","replacements","events","reports"].includes(saved.dmpKidsTab)){
        setTab(saved.dmpKidsTab);setLessonId(saved.dmpKidsLessonId||null);setClassId(saved.dmpKidsClassId||null);setStudentId(saved.dmpKidsStudentId||null);
        if(/^\d{4}-\d{2}$/.test(saved.dmpKidsMonth||""))setMonth(saved.dmpKidsMonth);
        if(["ALL","COMPLETED","CANCELLED"].includes(saved.dmpKidsAgendaFilter))setAgendaFilter(saved.dmpKidsAgendaFilter);
        kidsBackRestoring.current=true;
      }else window.history.replaceState(snapshot,"",window.location.href);
      kidsHistoryReady.current=true;
      return;
    }
    if(kidsBackRestoring.current){kidsBackRestoring.current=false;return;}
    const state=window.history.state;
    const same=state?.dmpKids&&state.dmpKidsTab===tab&&(state.dmpKidsLessonId||null)===(lessonId||null)&&(state.dmpKidsClassId||null)===(classId||null)&&(state.dmpKidsStudentId||null)===(studentId||null);
    if(!same)window.history.pushState(snapshot,"",window.location.href);
    else window.history.replaceState(snapshot,"",window.location.href);
  },[tab,lessonId,classId,studentId,month,agendaFilter]);

  useEffect(()=>{
    const onPopState=(event:PopStateEvent)=>{
      const state=event.state;
      if(!state?.dmpKids)return;
      kidsBackRestoring.current=true;
      setTab((state.dmpKidsTab||"dashboard") as KidsTab);
      setLessonId(state.dmpKidsLessonId||null);
      setClassId(state.dmpKidsClassId||null);
      setStudentId(state.dmpKidsStudentId||null);
      if(/^\d{4}-\d{2}$/.test(state.dmpKidsMonth||""))setMonth(state.dmpKidsMonth);
      if(["ALL","COMPLETED","CANCELLED"].includes(state.dmpKidsAgendaFilter))setAgendaFilter(state.dmpKidsAgendaFilter);
    };
    window.addEventListener("popstate",onPopState);
    return()=>window.removeEventListener("popstate",onPopState);
  },[]);

  useEffect(() => {
    void load();
  }, []);
  // Also turn the semester on a long-lived tab, without discarding an open edit.
  useEffect(()=>{
    if(!data||preparing||(!data.plan68?.ready&&data.semesterEnd!==KIDS_LAST_BREAK_DAY)||saving||loading||lessonId||studentId||classId||showReplacementForm||showNewStudentForm||tab==="events")return;
    const refresh=()=>{
      const day=kidsSemesterDay();
      const requiresSeal=kidsInRecess(day)&&data.classes.some(group=>!group.history?.some(entry=>entry.from===KIDS_FIRST_BREAK_DAY));
      if(document.visibilityState==="visible"&&(day>=(data.plan68?.ready?data.plan68.start:KIDS_RETURN)||requiresSeal)){
        setMonth(day.slice(0,7));void load();
      }
    };
    const timer=window.setInterval(refresh,60000);
    document.addEventListener("visibilitychange",refresh);
    return ()=>{window.clearInterval(timer);document.removeEventListener("visibilitychange",refresh);};
  },[data,preparing,saving,loading,lessonId,studentId,classId,showReplacementForm,showNewStudentForm,tab]);
  useEffect(()=>{
    if(!data||!openRequest)return;
    if(widgetEntry){
      if(loading||openedWidget.current===openRequest)return;
      openedWidget.current=openRequest;
      const target=matchWidgetLesson(data,openRequest);
      setTab("agenda");setMonth(openRequest.date.slice(0,7));setAgendaFilter("ALL");
      setStudentId(null);setClassId(null);setLessonId(target?.id||null);
      if(!target)setNotice("Não foi possível confirmar uma única aula Kids em "+formatDate(openRequest.date)+" às "+openRequest.time+". Confira a turma na agenda.");
      return;
    }
    const target=data.lessons.find(lesson=>{
      if(openRequest.lessonId)return lesson.id===openRequest.lessonId;
      const lessonClass=kidsLessonClass(data,lesson);
      const category=lesson.replacementCategory||lessonClass?.category;
      const time=lesson.replacementStartTime||lessonClass?.startTime;
      return lesson.date===openRequest.date&&category===openRequest.category&&time===openRequest.time;
    });
    if(target){setTab("agenda");setLessonId(target.id);}
  },[data,openRequest,widgetEntry,loading]);
  useEffect(()=>{
    if(!data||!openStudentId)return;
    const exists=data.classes.some(group=>group.students.some(student=>student.id===openStudentId));
    if(exists){setTab("students");setStudentId(openStudentId);setClassId(null);setLessonId(null);}
  },[data,openStudentId]);
  async function createFinanceSafetyBackup(){
    const response=await fetch("/api/backup",{method:"POST"});
    const payload=await response.json().catch(()=>({}));
    if(!response.ok||!payload?.ok)throw new Error("Backup financeiro não foi criado.");
    return payload.backup;
  }
  useEffect(()=>{
    if(!data)return;
    if(lessonId&&!data.lessons.some(item=>item.id===lessonId))setLessonId(null);
    if(classId&&!data.classes.some(item=>item.id===classId))setClassId(null);
    if(studentId&&!data.classes.some(group=>group.students.some(item=>item.id===studentId)))setStudentId(null);
  },[data,lessonId,classId,studentId]);
  async function load() {
    setLoading(true);
    try {
      const response = await fetchKidsWithHistory();
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error);

      if(payload.updatedAt){
        window.sessionStorage.setItem(
          "dmp_kids_cloud_updated_at",
          String(payload.updatedAt)
        );
      }else{
        window.sessionStorage.removeItem(
          "dmp_kids_cloud_updated_at"
        );
      }
      // Opening a widget is read-only. Absences still go through the normal editor and version check.
      if(widgetEntry&&!payload.data)throw new Error("A agenda Kids ainda não está disponível.");
      if(!payload.data&&!payload.initialData)throw new Error("Dados Kids indisponíveis.");
      let next = normalizeKidsData(payload.data || activeKidsSemester(payload.initialData));
      try {
        const financeResponse = await fetch("/api/finance", {
          cache: "no-store",
        });
        if (financeResponse.ok) {
          const financePayload = await financeResponse.json();
          if (financePayload.data){
            const reconciled=reconcileKidsFinance(financePayload.data as FinanceData,next,{},financePayload.reconciliation?.kids||[]);
            setFinanceData(reconciled.data);
            next=mergeFinanceProfiles(next,reconciled.data);
            if(reconciled.changed&&!widgetEntry){
              await createFinanceSafetyBackup();
              const financeHeaders:Record<string,string>={
                "Content-Type":"application/json"
              };

              if(financePayload.updatedAt){
                financeHeaders["X-DMP-Expected-Updated-At"]=
                  String(financePayload.updatedAt);
              }

              const save=await fetch("/api/finance",{
                method:"PUT",
                headers:financeHeaders,
                body:JSON.stringify(reconciled.data)
              });
              if(!save.ok)throw new Error("Falha ao salvar reconciliação Kids.");
            }
          }
        }
      } catch (error) {
        console.error(
          "Kids: falha na reconciliação financeira.",
          error
        );

        setNotice(
          "Os dados Kids foram carregados, mas a sincronização com o Financeiro não pôde ser concluída. Atualize a página antes de fazer alterações financeiras."
        );
      }

      setData(next);
      if (!widgetEntry&&(
        !payload.data ||
        JSON.stringify(next) !== JSON.stringify(payload.data)
      ))
        await persist(next, "Dados das aulas atualizados.");
    } catch {
      setNotice("Não foi possível carregar o Tênis Kids.");
    } finally {
      setLoading(false);
    }
  }
  async function persist(next: KidsData, message = "Alterações salvas.", confirmation?:KidsLesson, classChange?:KidsClassChange) {
    const stamped = { ...next, updatedAt: new Date().toISOString() };
    setData(stamped);
    setSaving(true);
    try {
      const expected =
        window.sessionStorage.getItem(
          "dmp_kids_cloud_updated_at"
        ) || "";

      const headers: Record<string,string> = {
        "Content-Type": "application/json",
      };

      if(expected){
        headers["X-DMP-Expected-Updated-At"] = expected;
      }

      const active=currentKidsOnly(stamped);
      const response = await fetch("/api/kids", {
        method: "PUT",
        headers,
        body: JSON.stringify(classChange?{...active,_classChange:classChange}:active),
      });

      const saved = await response.json().catch(() => ({}));

      if(response.status === 409){
        setData(data);
        setNotice(saved.code?saved.error:"As Aulas Kids foram alteradas em outra aba ou dispositivo. Atualize a página antes de continuar.");
        return false;
      }

      if (!response.ok) { setData(data); setNotice(saved.error || "Erro ao salvar. Tente novamente."); return false; }

      if(saved.updatedAt){
        window.sessionStorage.setItem(
          "dmp_kids_cloud_updated_at",
          String(saved.updatedAt)
        );
      }
      if(saved.data) setData(saved.data);
      setNotice(message);
      return true;
    } catch {
      if(confirmation||classChange){
        try{
          const check=await fetchKidsWithHistory();
          const confirmed=await check.json();
          if(check.ok&&confirmed.data&&confirmed.updatedAt&&(!confirmation||chamadaSaveMatches(confirmation,confirmed.data.lessons?.find((item:KidsLesson)=>item.id===confirmation.id)))&&(!classChange||kidsClassChangeConfirmed(confirmed.data,classChange))){
            window.sessionStorage.setItem("dmp_kids_cloud_updated_at",String(confirmed.updatedAt));setData(confirmed.data);setNotice(message);return true;
          }
        }catch{}
      }
      setData(data);
      setNotice(confirmation||classChange?"A confirmação da gravação não foi obtida. Atualize a página e confira a chamada antes de repetir.":"Erro ao salvar. Tente novamente.");
      return false;
    } finally {
      setSaving(false);
    }
  }
  async function syncStudentFinance(student:KidsStudent,studentClasses:KidsClass[]){
    try{
      const response=await fetch("/api/finance",{cache:"no-store"});
      if(!response.ok)throw new Error();
      const payload=await response.json();
      const finance=payload.data as FinanceData|undefined;
      if(!finance||!data)throw new Error();
      const reconciled=reconcileKidsFinance(
         finance,
         {...data,classes:studentClasses},
         {createMissing:true,updateFromProfile:true,onlyStudentId:student.id},
         payload.reconciliation?.kids||[],
       );
      setFinanceData(reconciled.data);
      if(reconciled.changed){
        await createFinanceSafetyBackup();
        const financeHeaders:Record<string,string>={
          "Content-Type":"application/json"
        };

        if(payload.updatedAt){
          financeHeaders["X-DMP-Expected-Updated-At"]=
            String(payload.updatedAt);
        }

        const save=await fetch("/api/finance",{
          method:"PUT",
          headers:financeHeaders,
          body:JSON.stringify(reconciled.data)
        });
        if(!save.ok)throw new Error();
      }
      void student;
    }catch{
      setNotice("Cadastro salvo na DS, mas o Financeiro não atualizou. Tente salvar a criança novamente.");
    }
  }
  function saveEvent(event:KidsEvent){
    if(!data)return;
    const exists=(data.events||[]).some(item=>item.id===event.id);
    const events=exists
      ?(data.events||[]).map(item=>item.id===event.id?event:item)
      :[...(data.events||[]),event];
    void persist({...data,events},"Evento salvo.");
  }
  function deleteEvent(eventId:string){
    if(!data)return;
    const deletedEventIds=[...new Set([...(data.deletedEventIds||[]),eventId])];
    void persist({...data,events:(data.events||[]).filter(item=>item.id!==eventId),deletedEventIds},"Evento excluído.");
  }
  const classes = (data?.classes || []).map(group=>kidsClassAt(group,localDate()));
  const lessons = data?.lessons || [];
  const monthLessons = useMemo(
    () =>
      lessons
        .filter((item) => item.date.startsWith(month))
        .sort(
          (a, b) =>
            a.date.localeCompare(b.date) ||
            lessonTime(a).localeCompare(lessonTime(b)),
        ),
    [lessons, month, classes],
  );
  const allKids = useMemo(() => {
    const map = new Map<
      string,
      {
        id: string;
        name: string;
        categories: KidsCategory[];
        classIds: string[];
      }
    >();
    classes.forEach((group) =>
      group.students
        .filter((student) => student.active)
        .forEach((student) => {
          const current = map.get(student.id);
          if (current) {
            if (!current.categories.includes(group.category))
              current.categories.push(group.category);
            current.classIds.push(group.id);
          } else
            map.set(student.id, {
              id: student.id,
              name: student.name,
              categories: [group.category],
              classIds: [group.id],
            });
        }),
    );
    return [...map.values()].sort((a, b) => localeCompare(a.name, b.name));
  }, [classes]);
  const allStudentProfiles = useMemo(() => {
    const map = new Map<string, KidsStudent>();
    for (const group of classes) {
      for (const student of group.students) {
        const current = map.get(student.id);
        if (!current || (student.active && !current.active)) map.set(student.id, student);
      }
    }
    return [...map.values()].sort((a, b) => localeCompare(a.name, b.name));
  }, [classes]);
  const inactiveKids = useMemo(()=>{
    const map=new Map<string,{id:string;name:string;categories:KidsCategory[];classIds:string[]}>();
    classes.forEach(group=>group.students.filter(student=>!student.active).forEach(student=>{
      const current=map.get(student.id);
      if(current){if(!current.categories.includes(group.category))current.categories.push(group.category);current.classIds.push(group.id);}
      else map.set(student.id,{id:student.id,name:student.name,categories:[group.category],classIds:[group.id]});
    }));
    return [...map.values()].filter(student=>!allKids.some(active=>active.id===student.id)).sort((a,b)=>localeCompare(a.name,b.name));
  },[classes,allKids]);
  const filteredActiveKids=useMemo(()=>studentSearch.trim()?allKids.filter(student=>student.name.toLocaleLowerCase("pt-BR").includes(studentSearch.trim().toLocaleLowerCase("pt-BR"))):allKids,[allKids,studentSearch]);
  const filteredInactiveKids=useMemo(()=>studentSearch.trim()?inactiveKids.filter(student=>student.name.toLocaleLowerCase("pt-BR").includes(studentSearch.trim().toLocaleLowerCase("pt-BR"))):inactiveKids,[inactiveKids,studentSearch]);
  const dashboardSearchResults=useMemo(()=>dashboardStudentSearch.trim()?allKids.filter(student=>student.name.toLocaleLowerCase("pt-BR").includes(dashboardStudentSearch.trim().toLocaleLowerCase("pt-BR"))).slice(0,6):[],[allKids,dashboardStudentSearch]);
  const replacementStudentRows=useMemo(()=>allKids.map(student=>{
    const balance=computeKidsStudentReplacementBalance(data!,student.id);
    return {...student,balance,saldoARepor:balance.due-balance.replaced};
  }).sort((a,b)=>localeCompare(a.name,b.name)),[allKids,data]);
  const replacementLessons=useMemo(()=>lessons.filter(lesson=>lesson.kind==="REPLACEMENT"),[lessons]);
  const upcomingReplacementLessons=useMemo(()=>replacementLessons
    .filter(lesson=>lesson.status==="SCHEDULED"&&!replacementLessonHasPassed(lesson,classes))
    .sort((a,b)=>a.date.localeCompare(b.date)||(a.replacementStartTime||"").localeCompare(b.replacementStartTime||"")),[replacementLessons,classes]);
  const replacementHistoryLessons=useMemo(()=>lessons
    .filter(lesson=>lesson.status!=="CANCELLED"&&lesson.status!=="HOLIDAY")
    .filter(lesson=>lesson.kind==="REPLACEMENT"?replacementLessonHasPassed(lesson,classes):isKidsFifthMonthlyLesson(data!,lesson)&&lessonHasPassed(lesson,classes))
    .sort((a,b)=>b.date.localeCompare(a.date)||(b.replacementStartTime||classTime(b.classId)).localeCompare(a.replacementStartTime||classTime(a.classId))),[lessons,classes,data]);
  function classTime(id: string) {
    return classes.find((item) => item.id === id)?.startTime || "";
  }
  function lessonTime(lesson:KidsLesson){
    return lesson.replacementStartTime || lessonGroup(lesson)?.startTime || classTime(lesson.classId);
  }
  function studentProfile(id:string){
    return allStudentProfiles.find((student) => student.id === id);
  }
  function group(id: string) {
    return classes.find((item) => item.id === id);
  }
  function lessonGroup(lesson:KidsLesson):KidsClass|undefined{
    const regular=data?kidsLessonClass(data,lesson):group(lesson.classId);
    if(regular)return regular;
    if(lesson.kind!=="REPLACEMENT"||!lesson.replacementCategory)return undefined;
    return {
      id:lesson.classId,
      name:lesson.replacementName||"Aula avulsa de reposição",
      weekday:new Date(`${lesson.date}T12:00:00`).getDay(),
      startTime:lesson.replacementStartTime||"",
      endTime:lesson.replacementEndTime||"",
      category:lesson.replacementCategory,
      teacher:"Danilo Modesto",
      students:(lesson.replacementStudentIds||[]).map(studentProfile).filter(Boolean) as KidsStudent[],
      active:true,
      updatedAt:lesson.updatedAt,
    };
  }
  function replacementRosterIds(lesson:KidsLesson){
    if(lesson.kind==="REPLACEMENT")return [...new Set(lesson.replacementStudentIds||[])];
    const related=lessonGroup(lesson);
    return related?.students
      .filter(student=>student.active&&(!student.startDate||student.startDate<=lesson.date))
      .map(student=>student.id)||[];
  }
  function replacementLessonSearchText(lesson:KidsLesson){
    const related=lessonGroup(lesson);
    const names=replacementRosterIds(lesson).map(id=>studentProfile(id)?.name||"").join(" ");
    return normalizeName(`${lesson.date} ${lesson.replacementName||related?.name||""} ${names}`);
  }
  function openLesson(id: string) {
    setLessonId(id);
    setClassId(null);
  }
  function openClass(id: string) {
    setClassId(id);
    setLessonId(null);
    setStudentId(null);
  }
  function openStudent(id: string) {
    setStudentId(id);
    setClassId(null);
    setLessonId(null);
  }
  function openAgenda(filter: AgendaFilter) {
    setAgendaFilter(filter);
    setTab("agenda");
  }
  async function removeLessonFromGoogleCalendar(lesson:KidsLesson,relatedGroup:KidsClass){
    const response=await fetch(`/api/google/calendar?date=${encodeURIComponent(lesson.date)}&days=1`,{cache:"no-store"});
    const payload=await response.json().catch(()=>({}));
    if(!response.ok){
      if(response.status===401&&payload?.error==="not_connected")throw new Error("google_not_connected");
      if(response.status===401&&payload?.message==="Sessão inválida. Entre novamente no DMP.")throw new Error("session_invalid");
      throw new Error("google_read_failed");
    }
    const terms:Record<KidsCategory,string[]>={
      RED:["vermelho","vermelha"],
      ORANGE:["laranja"],
      GREEN:["verde"],
      WHITE:["branca"],PURPLE:["roxa"],YELLOW:["amarelo","amarela"],
    };
    const events=Array.isArray(payload.events)?payload.events:[];
    const candidates=events.filter((event:any)=>{
      if(event?.allDay||!event?.start)return false;
      const slot=calendarLocalSlot(String(event.start));
      if(slot.date!==lesson.date||slot.time!==lessonTime(lesson))return false;
      const summary=normalizeName(String(event.summary||""));
      return terms[relatedGroup.category].some(term=>summary.includes(normalizeName(term)));
    });
    if(!candidates.length)return "missing" as const;
    if(candidates.length>1)throw new Error("google_ambiguous");
    const target=candidates[0];
    const deleted=await fetch(`/api/google/events?id=${encodeURIComponent(String(target.id))}`,{method:"DELETE"});
    if(!deleted.ok)throw new Error("google_delete_failed");
    return "removed" as const;
  }
  async function updateLesson(next: KidsLesson, classChange?:KidsClassChange) {
    if (!data) return;
    const current=data.lessons.find(item=>item.id===next.id);
    const hasReplacementRoster=Boolean(next.replacementStudentIds?.length);
    if(hasReplacementRoster&&next.status==="COMPLETED"&&!replacementRosterIsValid(next)){
      setNotice("Confira a lista da reposição: todo participante precisa estar marcado como presente ou falta.");
      return;
    }
const relatedGroup = lessonGroup(next);
    const cancellationStarted=current?.status!=="CANCELLED"&&next.status==="CANCELLED";
    if(next.status==="CANCELLED"&&!cancelReasonText(next)){
      setNotice("Informe o motivo do cancelamento antes de salvar.");
      return;
    }
    let nextData:KidsData={
      ...data,
      lessons:data.lessons.map((item)=>item.id===next.id?next:item),
    };
    if(hasReplacementRoster&&next.status==="COMPLETED"){
      nextData=recordCompletedReplacement(nextData,next);
    }
    const saved=await persist(
      nextData,
      cancellationStarted?"Aula cancelada no DMP.":"Aula salva com sucesso.",
      next.kind!=="REPLACEMENT"&&JSON.stringify(current?.replacementStudentIds||[])!==JSON.stringify(next.replacementStudentIds||[])?next:undefined,
      classChange,
    );
    if(!saved)return;
    if(next.status==="CANCELLED"&&relatedGroup){
      try{
        const googleResult=await removeLessonFromGoogleCalendar(next,relatedGroup);
        setNotice(googleResult==="removed"
          ?"Aula cancelada. O compromisso foi removido da Agenda Google."
          :"Aula cancelada. Nenhum compromisso correspondente estava na Agenda Google.");
      }catch(error){
        const code=error instanceof Error?error.message:"";
        if(code==="session_invalid")return;
        if(code==="google_ambiguous")
          setNotice("Aula cancelada no DMP, mas há mais de um compromisso Google nesse horário. Nenhum evento foi excluído para evitar remover o compromisso errado.");
        else if(code==="google_not_connected")
          setNotice("Aula cancelada no DMP, mas a Agenda Google não está conectada. O compromisso não pôde ser removido.");
        else
          setNotice("Aula cancelada no DMP, mas não foi possível remover o compromisso da Agenda Google.");
      }
    }
    setLessonId(null);
  }
  function createReplacementLesson(input:{date:string;startTime:string;endTime:string;category:KidsCategory;studentIds:string[];classId?:string;rosterMode:"LEVEL_ALL"|"CUSTOM"}) {
    if(!data)return;
    if((data.semesterEnd===KIDS_LAST_BREAK_DAY&&input.date>=KIDS_RETURN)||(data.semesterStart===KIDS_RETURN&&input.date<KIDS_RETURN)){
      setNotice("Escolha uma data do semestre atual. Reposições do recesso pertencem ao segundo semestre de 2026.");
      return;
    }
    const destination=input.classId?data.classes.find(item=>item.id===input.classId):undefined;
    const destinationClass=destination?kidsClassAt(destination,input.date):undefined;
    const id=`replacement-lesson-${crypto.randomUUID()}`;
    const category=destinationClass?.category||input.category;
    const startTime=destinationClass?.startTime||input.startTime;
    const endTime=destinationClass?.endTime||input.endTime;
    const nextLesson:KidsLesson={
      id,
      classId:destinationClass?.id||"replacement",
      date:input.date,
      status:"SCHEDULED",
      kind:"REPLACEMENT",
      replacementName:destinationClass?`Reposição individual · ${destinationClass.name}`:`Aula avulsa de reposição · Bola ${categoryLabel[category]}`,
      replacementCategory:category,
      replacementStartTime:startTime,
      replacementEndTime:endTime,
      replacementCapacity:input.studentIds.length,
      replacementStudentIds:[...new Set(input.studentIds)],
      replacementOriginalStudentIds:[...new Set(input.studentIds)],
      replacementRosterMode:input.rosterMode,
      replacementRosterLocked:false,
      replacementIntegrityVersion:KIDS_REPLACEMENT_INTEGRITY_VERSION,
      attendance:Object.fromEntries(input.studentIds.map(studentId=>[studentId,"PRESENT"])),
      objective:"",
      plannedPlan:"",
      actualPlan:"",
      notes:"",
      replacementEligible:false,
      replacementStatus:"NONE",
      updatedAt:new Date().toISOString(),
    };
    void persist({...data,lessons:[...data.lessons,nextLesson]},"Reposição individual criada.");
    setShowReplacementForm(false);
    setTab("replacements");
    setLessonId(id);
  }
  function updateClass(next: KidsClass) {
    if (!data) return;
    const raw=data.classes.find(group=>group.id===next.id);
    if(raw?.history?.length&&kidsInRecess(kidsSemesterDay())&&data.semesterEnd===KIDS_LAST_BREAK_DAY){
      const day=kidsSemesterDay();
      if(raw.history.some(entry=>entry.from>day)){setNotice("Há uma alteração futura. Faça o ajuste de alunos pelo cadastro da criança.");return;}
      const history=[...raw.history.filter(entry=>entry.from<day),{from:day,value:classDefinition(next)}];
      next={...next,history};
    }else if(raw?.history?.length){setNotice("Esta turma possui alterações com vigência. Use a aba Turma dentro de uma aula para preservar o histórico.");return;}
    void persist(
      {
        ...data,
        classes: data.classes.map((item) =>
          item.id === next.id ? next : item,
        ),
      },
      "Turma atualizada.",
    );
    setClassId(null);
  }
  async function updateStudentClasses(nextClasses: KidsClass[]) {
    if (!data) return;
    nextClasses=nextClasses.map(edited=>{const raw=data.classes.find(group=>group.id===edited.id);return raw?mergeKidsStudentRegistryGroup(raw,edited,localDate()):edited;});
    const saved=await persist(
      { ...data, classes: nextClasses },
      "Cadastro da criança atualizado.",
    );
    if(saved&&studentId){
      const student=nextClasses.flatMap(group=>group.students).find(item=>item.id===studentId);
      if(student)await syncStudentFinance(student,nextClasses);
    }
    setTab("students");
    setStudentId(null);
  }
  function createStudent(input:{name:string;classId:string;startDate:string}) {
    if (!data) return;
    const clean=input.name.trim();
    if(!clean)return;
    const id=`kid-${crypto.randomUUID()}`;
    const nextClasses=data.classes.map(group=>group.id===input.classId?mergeKidsStudentRegistryGroup(group,{
      ...group,
      students:[...kidsClassAt(group,localDate()).students,{id,name:clean,active:true,startDate:input.startDate}].sort((a,b)=>localeCompare(a.name,b.name)),
      updatedAt:new Date().toISOString(),
    },localDate()):group);
    void persist({...data,classes:nextClasses},"Aluno cadastrado na DS.");
    setShowNewStudentForm(false);
    setTab("students");
    setStudentId(id);
  }

  const today = kidsSemesterDay();
  const todayLessons = lessons
    .filter((item) => item.date === today)
    .sort((a, b) => lessonTime(a).localeCompare(lessonTime(b)));
  const completed = lessons.filter(
    (item) =>
      item.status === "COMPLETED" ||
      (item.status === "SCHEDULED" &&
        lessonHasPassed(item, classes)),
  ).length;
  const cancelled = lessons.filter(
    (item) => item.status === "CANCELLED",
  ).length;
  const capacity = classes
    .filter((item) => item.active)
    .reduce(
      (total, item) =>
        total + (item.category === "RED" || item.category === "ORANGE" ? 6 : 4),
      0,
    );
  const occupied = classes
    .filter((item) => item.active)
    .reduce(
      (total, item) =>
        total + item.students.filter((student) => student.active).length,
      0,
    );
  const displayedLessons = (
    agendaFilter === "ALL"
      ? monthLessons
      : lessons.filter((item) =>
          agendaFilter === "COMPLETED"
            ? item.status === "COMPLETED" ||
              (item.status === "SCHEDULED" && lessonHasPassed(item, classes))
            : agendaFilter === "CANCELLED"
              ? item.status === "CANCELLED"
              : item.replacementStatus === "PENDING" ||
                item.replacementStatus === "SCHEDULED",
        )
  )
    .slice()
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) ||
        lessonTime(a).localeCompare(lessonTime(b)),
    );

  if (loading)
    return (
      <section className={styles.loading}>
        <img src="/logo-ctds.png" alt="CT DS Tennis" />
        <strong>Carregando Aulas Kids...</strong>
      </section>
    );
  if (!data)
    return (
      <section className={styles.loading}>
        <strong>Não foi possível abrir o módulo.</strong>
        <button onClick={() => void load()}>Tentar novamente</button>
      </section>
    );

  const archived=data.archivedSemesters?.find(period=>period.semesterStart===selectedPeriod);
  const selector=<SemesterPanel data={data} selected={archived} disabled={saving} onChange={value=>{
    selectPeriod(value);setHistoricalKind("student");setHistoricalId("");
  }}/>;
  if(archived)return <div className={styles.page} data-kids52={wide52||undefined}>
    <header className={styles.hero}>
      <div><BackButton onClick={onBack}>Voltar ao DMP</BackButton><h1>Histórico Kids</h1></div>
      <img src="/logo-ctds.png" alt="CT DS Tennis" />
    </header>
    {selector}
    <ArchivedClasses key={archived.semesterStart} data={archived} openReport={(kind,id)=>{
      setHistoricalKind(kind);setHistoricalId(id);
      window.requestAnimationFrame(()=>document.getElementById("kids-historical-report")?.scrollIntoView({block:"start"}));
    }}/>
    <div id="kids-historical-report" style={{scrollMarginTop:100}}>
      <Reports historical desktop={wide52} data={archived} kind={historicalKind} setKind={kind=>{if(kind!=="financial")setHistoricalKind(kind);}}
        reportId={historicalId} setReportId={setHistoricalId} financeData={null}/>
    </div>
    <KidsReplacementOperationSummary historical data={archived}/>
  </div>;
  const semesterLessons=lessons.filter(item=>item.date>=data.semesterStart&&item.date<=data.semesterEnd&&item.status!=="HOLIDAY");
  const semesterCompleted=semesterLessons.filter(item=>item.status==="COMPLETED"||(item.status==="SCHEDULED"&&lessonHasPassed(item,classes))).length;
  const semesterCancelled=semesterLessons.filter(item=>item.status==="CANCELLED").length;
  const semesterScheduled=semesterLessons.length;
  const totalVacancies=Math.max(0,capacity-occupied);
  const occupancy=capacity?Math.round((occupied/capacity)*100):0;
  const activeClassesByCapacity=classes.filter(item=>item.active).map(item=>{
    const classCapacity=item.category==="RED"||item.category==="ORANGE"?6:4;
    const enrolled=item.students.filter(student=>student.active).length;
    const rate=classCapacity?Math.round((enrolled/classCapacity)*100):0;
    const status=enrolled>classCapacity?"Acima da capacidade":enrolled===classCapacity?"No limite da capacidade":"Vagas disponíveis";
    return {...item,classCapacity,enrolled,rate,status,vacancies:Math.max(0,classCapacity-enrolled)};
  }).sort((a,b)=>b.rate-a.rate||a.weekday-b.weekday||a.startTime.localeCompare(b.startTime));
  const replacementQuery=normalizeName(replacementSearch);
  const waitingReplacementStudents=replacementStudentRows.filter(item=>item.saldoARepor>0&&(!replacementQuery||normalizeName(item.name).includes(replacementQuery)));
  const advanceReplacementStudents=replacementStudentRows.filter(item=>item.saldoARepor<0&&(!replacementQuery||normalizeName(item.name).includes(replacementQuery)));
  const visibleUpcomingReplacements=upcomingReplacementLessons.filter(lesson=>!replacementQuery||replacementLessonSearchText(lesson).includes(replacementQuery));
  const visibleReplacementHistory=replacementHistoryLessons.filter(lesson=>!replacementQuery||replacementLessonSearchText(lesson).includes(replacementQuery));

  return (
    <div className={styles.page} data-kids52={wide52||undefined}>
      <header className={styles.hero}>
        <div>
          <BackButton onClick={onBack}>Voltar ao DMP</BackButton>
          <p>CT DS TENNIS · GESTÃO PEDAGÓGICA</p>
          <h1>Aulas Kids</h1>
          <span>
            Semestre de {formatDate(data.semesterStart)} a{" "}
            {formatDate(data.semesterEnd)}
          </span>
        </div>
        <img src="/logo-ctds.png" alt="CT DS Tennis" />
      </header>
      <Design68/>{selector}
      <nav className={styles.tabs}>
        {(
          [
            ["dashboard", "Visão geral"],
            ["agenda", "Agenda"],
            ["classes", "Turmas"],
            ["students", "Alunos"],
            ["replacements", "Reposições"],
            ["events", "Eventos"],
            ["reports", "Relatórios"],
          ] as [KidsTab, string][]
        ).map(([value, label]) => (
          <button
            key={value}
            className={!preparing&&tab === value ? styles.active : ""}
            onClick={() => {prepare(false);levelSet68("");focus68("");setTab(value)}}
          >
            {label}
          </button>
        ))}
        <button className={preparing?styles.active:""} onClick={()=>prepare(true)}>Preparar próximo semestre</button>
      </nav>
      {notice ? (
        <div className={styles.notice}>
          {notice}
          <button onClick={() => setNotice("")}>×</button>
        </div>
      ) : null}
      {saving ? <div className={styles.saving}>Salvando...</div> : null}

      {preparing?<PlanView68 data={data} save={persist} back={()=>prepare(false)}/>:String(tab)==="students"?<>
      <div className="bar68"><button onClick={()=>setShowNewStudentForm(true)}>＋ Novo aluno</button></div>
      <Students68 data={data} finance={financeData} level={level68} initial={child68} edit={openStudent} save={persist} report={id=>{setReportKind("student");setReportId(id);setTab("reports")}}/></>:String(tab)==="agenda"?<Agenda68 data={data} open={openLesson} create={()=>setShowReplacementForm(true)} initial={agendaFilter==="ALL"?"":agendaFilter==="CANCELLED"?"Cancelada":"Realizada"}/>:wide52?<Kids52 onProfile={id=>{focus68(id);setTab("students")}} levels68={<Levels68 data={data} open={l=>{levelSet68(l);setTab("students")}}/>} data={data} tab={tab} setTab={setTab} groups={activeClassesByCapacity} classes={classes}
        active={allKids} inactive={inactiveKids} today={localDate()} label={categoryLabel} days={weekdayLabel}
        semesterCompleted={semesterCompleted} semesterCancelled={semesterCancelled} semesterScheduled={semesterScheduled}
        getGroup={lessonGroup} passed={lesson=>lesson.kind==="REPLACEMENT"?replacementLessonHasPassed(lesson,classes):lessonHasPassed(lesson,classes)} time={lessonTime}
        onClass={openClass} onStudent={openStudent} onLesson={openLesson} onNew={()=>setShowNewStudentForm(true)} onNewLesson={()=>setShowReplacementForm(true)}
        onReport={id=>{setReportKind("student");setReportId(id);setTab("reports")}}
        onData={updated=>{
          setData(updated);
          // A quick mark has its own write protocol. Only adopt a cloud token
          // alongside the exact fresh snapshot it describes.
          void fetchKidsWithHistory().then(async res=>{
            const body=await res.json();
            if(!res.ok||!body.updatedAt||body.data?.version!==1)throw Error();
            if(latestAttendance.current!==updated)return;
            window.sessionStorage.setItem("dmp_kids_cloud_updated_at",String(body.updatedAt));
            setData(body.data);
          }).catch(()=>setNotice("Confira a chamada antes da próxima edição. Não foi possível atualizar a versão."));
          latestAttendance.current=updated;
        }}
        external={<ExternalReplacementManager data={data} disabled={saving} onSaved={(updated,version,message)=>{window.sessionStorage.setItem("dmp_kids_cloud_updated_at",version);setData(updated);setNotice(message);}}/>}
        events={<KidsEvents goAgenda={goAgenda} desktop events={data.events||[]} onSave={saveEvent} onDelete={deleteEvent}/>}
        reports={<Reports desktop data={data} kind={reportKind} setKind={setReportKind} reportId={reportId} setReportId={setReportId} financeData={financeData}/>}
        upcoming={upcomingReplacementLessons} past={replacementHistoryLessons} searchText={replacementLessonSearchText} roster={replacementRosterIds}
      />:<>
      {tab === "dashboard" ? (
        <>
          <section className={styles.semesterPanel}>
            <div className={styles.semesterHead}>
              <div>
                <span>COORDENAÇÃO KIDS</span>
                <h2>Painel do semestre</h2>
                <p>{formatDate(data.semesterStart)} a {formatDate(data.semesterEnd)} · visão rápida da operação Kids</p>
              </div>
              <button onClick={() => openAgenda("ALL")}>Abrir agenda do semestre</button>
            </div>
            <div className={styles.semesterStats}>
              <button onClick={() => setTab("students")}><small>Alunos ativos</small><strong>{allKids.length}</strong><span>cadastros ativos</span></button>
              <button onClick={() => {setVacanciesOnly(false);setTab("classes");}}><small>Turmas ativas</small><strong>{classes.filter(item=>item.active).length}</strong><span>{occupied}/{capacity} vagas ocupadas</span></button>
              <button onClick={() => openAgenda("COMPLETED")}><small>Aulas realizadas</small><strong>{semesterCompleted}</strong><span>de {semesterScheduled} previstas</span></button>
              <button onClick={() => openAgenda("CANCELLED")}><small>Aulas canceladas</small><strong>{semesterCancelled}</strong><span>feriados não entram</span></button>
              <button onClick={() => {setVacanciesOnly(true);setTab("classes");}}><small>Vagas disponíveis</small><strong>{totalVacancies}</strong><span>{occupancy}% de ocupação média</span></button>
            </div>
          </section>
          <Levels68 data={data} open={l=>{levelSet68(l);setTab("students")}}/>
          <KidsReplacementOperationSummary data={data} onOpenStudent={openStudent} />
          <section className={styles.capacityPanel}>
            <div className={styles.panelHead}>
              <div>
                <h2>Vagas e capacidade</h2>
                <p>Veja rapidamente quais turmas estão lotadas e onde ainda há espaço.</p>
              </div>
              <button onClick={() => {setVacanciesOnly(false);setTab("classes");}}>Abrir todas as turmas</button>
            </div>
            <div className={styles.capacitySummary}>
              <span><b>{activeClassesByCapacity.filter(item=>item.rate>=100).length}</b> lotadas</span>
              <span><b>{activeClassesByCapacity.filter(item=>item.rate>=80&&item.rate<100).length}</b> quase lotadas</span>
              <span><b>{activeClassesByCapacity.filter(item=>item.rate>=50&&item.rate<80).length}</b> equilibradas</span>
              <span><b>{activeClassesByCapacity.filter(item=>item.rate<50).length}</b> baixa ocupação</span>
            </div>
            <div className={styles.capacityList}>
              {activeClassesByCapacity.map(item=><button key={item.id} onClick={()=>openClass(item.id)}>
                <span className={styles.categoryDots}><CategoryDot category={item.category}/></span>
                <span className={styles.capacityMain}><strong>{item.name}</strong><small>{weekdayLabel[item.weekday]} · {item.startTime} · {item.teacher}</small></span>
                <span className={styles.capacityNumbers}><b>{item.enrolled}/{item.classCapacity}</b><small>{item.vacancies} vaga{item.vacancies===1?"":"s"}</small></span>
                <span className={`${styles.capacityStatus} ${item.enrolled>item.classCapacity?styles.capacityFull:item.enrolled===item.classCapacity?styles.capacityNear:styles.capacityOk}`}>{item.status}</span>
                <span className={`${styles.capacityBar} ${item.enrolled>item.classCapacity?styles.capacityOver:item.enrolled===item.classCapacity?styles.capacityLimit:styles.capacityAvailable}`}><i style={{width:`${Math.min(100,item.rate)}%`}}/></span>
              </button>)}
            </div>
          </section>
          <section className="kids-mobile-quick-search">
            <label htmlFor="kids-dashboard-search">Buscar aluno Kids</label>
            <div className="kids-search-input-wrap"><span>⌕</span><input id="kids-dashboard-search" value={dashboardStudentSearch} onChange={event=>setDashboardStudentSearch(event.target.value)} placeholder="Digite o nome da criança..." autoComplete="off"/></div>
            {dashboardSearchResults.length?<div className="kids-search-results">{dashboardSearchResults.map(student=><button key={student.id} onClick={()=>{setDashboardStudentSearch("");openStudent(student.id);}}><strong>{student.name}</strong><small>{student.classIds.length} turma{student.classIds.length===1?"":"s"}</small><span>›</span></button>)}</div>:dashboardStudentSearch.trim()?<div className="kids-search-empty">Nenhuma criança encontrada.</div>:null}
          </section>
          <section className={styles.panel}>
            <div className={styles.panelHead}>
              <div>
                <h2>Aulas de hoje</h2>
                <p>
                  Abra uma aula para registrar presença, objetivo e plano
                  realizado.
                </p>
              </div>
              <button onClick={() => setTab("agenda")}>Abrir agenda</button>
            </div>
            {todayLessons.length ? (
              <div className={styles.lessonList}>
                {todayLessons.map((lesson) => (
                  <LessonRow
                    key={lesson.id}
                    lesson={lesson}
                    group={lessonGroup(lesson)}
                    fifthReplacement={isKidsFifthMonthlyLesson(data,lesson)}
                    onClick={() => openLesson(lesson.id)}
                  />
                ))}
              </div>
            ) : (
              <Empty
                title="Nenhuma aula Kids hoje"
                text="Consulte as próximas aulas na agenda do semestre."
              />
            )}
          </section>
          <section className={styles.grid2}>
            <article className={styles.panel}>
              <h2>Próximas aulas</h2>
              <div className={styles.lessonList}>
                {lessons
                  .filter(
                    (item) => item.date >= today && item.status === "SCHEDULED",
                  )
                  .sort(
                    (a, b) =>
                      a.date.localeCompare(b.date) ||
                      lessonTime(a).localeCompare(lessonTime(b)),
                  )
                  .slice(0, 6)
                  .map((lesson) => (
                    <LessonRow
                      key={lesson.id}
                      lesson={lesson}
                      group={lessonGroup(lesson)}
                      fifthReplacement={isKidsFifthMonthlyLesson(data,lesson)}
                      onClick={() => openLesson(lesson.id)}
                    />
                  ))}
              </div>
            </article>
            <article className={styles.panel}>
              <h2>Todos os alunos</h2>
              <p>Clique na criança para consultar suas turmas e seus dados.</p>
              <div className={styles.kidsRoster}>
                {allKids.map((student) => (
                  <button
                    key={student.id}
                    onClick={() => openStudent(student.id)}
                  >
                    <span className={styles.categoryDots}>
                      {student.categories.map((category) => (
                        <CategoryDot key={category} category={category} />
                      ))}
                    </span>
                    <strong>{student.name}</strong>
                    <small>
                      {student.classIds.length} turma
                      {student.classIds.length === 1 ? "" : "s"}
                    </small>
                    <span>›</span>
                  </button>
                ))}
              </div>
            </article>
          </section>
        </>
      ) : null}

      {tab === "agenda" ? (
        <section className={styles.panel}>
          <div className={styles.panelHead}>
            <div>
              <h2>
                {agendaFilter === "ALL"
                  ? "Agenda do semestre"
                  : agendaFilter === "COMPLETED"
                    ? "Aulas realizadas"
                    : agendaFilter === "CANCELLED"
                      ? "Aulas canceladas"
                      : "Reposições pendentes"}
              </h2>
              <p>
                Aulas, feriados, cancelamentos e reposições em uma única lista.
              </p>
            </div>
            {agendaFilter === "ALL" ? (
              <input
                type="month"
                value={month}
                min="2026-08"
                max="2026-12"
                onChange={(event) => setMonth(event.target.value)}
              />
            ) : (
              <button onClick={() => setAgendaFilter("ALL")}>
                Ver agenda completa
              </button>
            )}
          </div>
          <div className={styles.lessonList}>
            {displayedLessons.length ? (
              displayedLessons.map((lesson) => (
                <LessonRow
                  key={lesson.id}
                  lesson={lesson}
                  group={lessonGroup(lesson)}
                  fifthReplacement={isKidsFifthMonthlyLesson(data,lesson)}
                  onClick={() => openLesson(lesson.id)}
                />
              ))
            ) : (
              <Empty
                title="Nenhuma aula encontrada"
                text={
                  agendaFilter === "ALL"
                    ? "Escolha outro mês do semestre."
                    : "Não há registros nesta categoria."
                }
              />
            )}
          </div>
        </section>
      ) : null}

      {tab === "classes" ? (
        <section className={styles.panel}>
          <div className={styles.panelHead}>
            <div>
              <h2>{vacanciesOnly ? "Turmas com vagas" : "Turmas"}</h2>
              <p>
                {vacanciesOnly
                  ? "Veja rapidamente onde ainda é possível matricular crianças."
                  : "Relação inicial importada da agenda. Confira e edite quando necessário."}
              </p>
            </div>
            {vacanciesOnly ? (
              <button onClick={() => setVacanciesOnly(false)}>Ver todas</button>
            ) : null}
          </div>
          <div className={styles.classGrid}>
            {classes
              .filter(
                (item) =>
                  !vacanciesOnly ||
                  item.students.filter((student) => student.active).length <
                    (item.category === "RED" || item.category === "ORANGE"
                      ? 6
                      : 4),
              )
              .slice()
              .sort(
                (a, b) =>
                  a.weekday - b.weekday ||
                  a.startTime.localeCompare(b.startTime),
              )
              .map((item) => {
                const activeStudents=item.students.filter(student=>student.active).sort((a,b)=>localeCompare(a.name,b.name));
                const enrolled = activeStudents.length;
                const slots =
                  item.category === "RED" || item.category === "ORANGE" ? 6 : 4;
                return (
                  <div className="m53-group" key={item.id}>
                  <button
                    className={styles.classCard}
                    onClick={() => openClass(item.id)}
                  >
                    <CategoryDot category={item.category} />
                    <span className={styles.classCardMain}>
                      <strong>{item.name}</strong>
                      <small>
                        {enrolled}/{slots} alunos ·{" "}
                        {Math.max(0, slots - enrolled)} vagas disponíveis
                      </small>
                    </span>
                    <b>Abrir</b>
                  </button>
                  <details><summary>Alunos da turma ({enrolled})</summary>
                      <small className={styles.classCardStudents}>
                        {activeStudents.length
                          ? <>{activeStudents.map(student=>student.name).join(", ")}</>
                          : "Nenhum aluno ativo"}
                      </small>
                  </details></div>
                );
              })}
          </div>
        </section>
      ) : null}

      {tab === "students" ? (
        <section className={styles.panel}>
          <div className={styles.panelHead}>
            <div>
              <h2>{showInactiveStudents?"Alunos inativos":"Alunos"}</h2>
              <p>{showInactiveStudents?"Cadastros preservados fora das chamadas atuais.":"Cadastro único das crianças e todas as suas turmas."}</p>
            </div>
            <div style={{display:"flex",gap:8,flexWrap:"wrap",justifyContent:"flex-end"}}>
              {!showInactiveStudents?<button className={styles.primary} onClick={()=>setShowNewStudentForm(true)}>+ Novo aluno</button>:null}
              <button onClick={()=>setShowInactiveStudents(current=>!current)}>{showInactiveStudents?"Ver alunos ativos":`Ver alunos inativos (${inactiveKids.length})`}</button>
            </div>
          </div>
          <div className="kids-students-search">
            <div className="kids-search-input-wrap"><span>⌕</span><input value={studentSearch} onChange={event=>setStudentSearch(event.target.value)} placeholder={showInactiveStudents?"Buscar aluno inativo...":"Buscar criança pelo nome..."} autoComplete="off"/></div>
          </div>
          <div className={styles.kidsRoster}>
            {(showInactiveStudents?filteredInactiveKids:filteredActiveKids).map((student) => (
              <button key={student.id} onClick={() => openStudent(student.id)}>
                <span className={styles.categoryDots}>
                  {student.categories.map((category) => (
                    <CategoryDot key={category} category={category} />
                  ))}
                </span>
                <span className={styles.kidsRosterMain}>
                  <strong>{student.name}</strong>
                  <small>
                    {student.classIds.map(id=>classes.find(group=>group.id===id)?.name).filter(Boolean).join(" · ")}
                  </small>
                </span>
                <small>{student.classIds.length} turma{student.classIds.length === 1 ? "" : "s"}</small>
                <span>›</span>
              </button>
            ))}
          </div>
        </section>
      ) : null}

      {tab === "replacements" ? (
        <section className={styles.panel}>
          <div className={styles.panelHead}>
            <div><h2>Gestão de reposições</h2><p>Crie aulas, administre participantes, faça chamadas e consulte o histórico.</p></div>
            <button className={styles.primary} onClick={()=>setShowReplacementForm(true)}>+ Aula avulsa de reposição</button>
          </div>
          <ExternalReplacementManager data={data} disabled={saving} onSaved={(updated,version,message)=>{window.sessionStorage.setItem("dmp_kids_cloud_updated_at",version);setData(updated);setNotice(message);}}/>
          <div className={styles.replacementWorkspace}>
            <label className={styles.replacementSearch}>
              <span>⌕</span>
              <input value={replacementSearch} onChange={event=>setReplacementSearch(event.target.value)} placeholder="Buscar criança, aula ou data..." autoComplete="off"/>
            </label>

            <All68 data={data} query={replacementSearch}/>
            <div className={styles.replacementWorkspaceGrid}>
              <article className={styles.replacementWorkspaceCard}>
                <header><div><small>PRÓXIMAS AULAS</small><h3>Reposições agendadas</h3></div><b>{visibleUpcomingReplacements.length}</b></header>
                <div className={styles.replacementSessionList}>
                  {visibleUpcomingReplacements.length?visibleUpcomingReplacements.map(lesson=>{
                    const roster=replacementRosterIds(lesson);
                    return <button type="button" key={lesson.id} onClick={()=>openLesson(lesson.id)}>
                      <time><strong>{formatDate(lesson.date)}</strong><small>{lesson.replacementStartTime||lessonTime(lesson)}</small></time>
                      <span><strong>{lesson.replacementName||lessonGroup(lesson)?.name||"Aula de reposição"}</strong><small>{roster.length} criança{roster.length===1?"":"s"} inscrita{roster.length===1?"":"s"}</small></span>
                      <b>Abrir turma e chamada</b>
                    </button>;
                  }):<Empty title="Nenhuma reposição agendada" text={replacementSearch?"Nenhuma aula corresponde à busca.":"Crie uma aula avulsa quando precisar."}/>}
                </div>
              </article>

              <article className={styles.replacementWorkspaceCard}>
                <header><div><small>CONTROLE INDIVIDUAL</small><h3>Alunos aguardando reposição</h3></div><b>{waitingReplacementStudents.length}</b></header>
                <div className={styles.replacementStudentList}>
                  {waitingReplacementStudents.length?waitingReplacementStudents.map(student=><button type="button" key={student.id} onClick={()=>openStudent(student.id)}>
                    <span><strong>{student.name}</strong><small>{student.balance.due} cancelada{student.balance.due===1?"":"s"} · {student.balance.realized??student.balance.replaced} reposta{(student.balance.realized??student.balance.replaced)===1?"":"s"}{student.balance.consumedAbsences?` · ${student.balance.consumedAbsences} crédito(s) consumido(s) por falta`:""}{student.balance.anticipated?` · ${student.balance.anticipated} antecipado(s)`:""}</small></span>
                    <b>{student.saldoARepor}</b><em>a repor</em>
                  </button>):<Empty title="Nenhuma criança aguardando" text={replacementSearch?"Nenhum aluno corresponde à busca.":"Todos os créditos estão compensados."}/>}
                </div>
              </article>

              <article className={styles.replacementWorkspaceCard}>
                <header><div><small>AULAS CONCLUÍDAS</small><h3>Histórico de reposições</h3></div><b>{visibleReplacementHistory.length}</b></header>
                <div className={styles.replacementSessionList}>
                  {visibleReplacementHistory.length?visibleReplacementHistory.map(lesson=>{
                    const roster=replacementRosterIds(lesson);
                    const absent=roster.filter(id=>lesson.attendance?.[id]==="ABSENT").length;
                    const present=Math.max(0,roster.length-absent);
                    const fifth=lesson.kind!=="REPLACEMENT";
                    return <button type="button" key={lesson.id} onClick={()=>openLesson(lesson.id)}>
                      <time><strong>{formatDate(lesson.date)}</strong><small>{lesson.replacementStartTime||lessonTime(lesson)}</small></time>
                      <span><strong>{fifth?`5ª aula do mês · ${lessonGroup(lesson)?.name||"Turma"}`:lesson.replacementName||lessonGroup(lesson)?.name||"Aula de reposição"}</strong><small>{present} presença{present===1?"":"s"} · {absent} falta{absent===1?"":"s"}</small></span>
                      <b>Ver chamada</b>
                    </button>;
                  }):<Empty title="Nenhuma reposição realizada" text={replacementSearch?"Nenhum histórico corresponde à busca.":"As aulas concluídas aparecerão aqui."}/>}
                </div>
              </article>

              <article className={styles.replacementWorkspaceCard}>
                <header><div><small>SALDO ANTECIPADO</small><h3>Créditos antecipados</h3></div><b>{advanceReplacementStudents.length}</b></header>
                <div className={styles.replacementStudentList}>
                  {advanceReplacementStudents.length?advanceReplacementStudents.map(student=><button type="button" key={student.id} onClick={()=>openStudent(student.id)}>
                    <span><strong>{student.name}</strong><small>Reposições feitas além das aulas canceladas</small></span>
                    <b>{student.saldoARepor}</b><em>saldo</em>
                  </button>):<Empty title="Nenhum crédito antecipado" text={replacementSearch?"Nenhum aluno corresponde à busca.":"Não há saldos negativos no momento."}/>}
                </div>
              </article>
            </div>
          </div>
        </section>
      ) : null}

      {tab === "events" ? <KidsEvents goAgenda={goAgenda} events={data.events||[]} onSave={saveEvent} onDelete={deleteEvent}/> : null}

      {tab === "reports" ? (
        <Reports
          data={data}
          kind={reportKind}
          setKind={setReportKind}
          reportId={reportId}
          setReportId={setReportId}
          financeData={financeData}
        />
      ) : null}
      </>}
      {lessonId ? (
        <LessonEditor
          lesson={lessons.find((item) => item.id === lessonId)!}
          group={lessonGroup(lessons.find((item) => item.id === lessonId)!)!}
          replacements={data.replacements||[]}
          data={data}
          notice={notice}
          permanentGroup={data.classes.find(group=>group.id===lessons.find(item=>item.id===lessonId)?.classId)}
          onSaveClass={async change=>{if(!window.confirm(`Salvar alteração PERMANENTE da turma a partir de ${formatDate(change.effectiveFrom)}? Chamadas antigas e a aula aberta serão preservadas.`))return false;return persist(data,"Turma salva para as aulas futuras.",undefined,change);}}
          allStudents={allStudentProfiles}
          onClose={() => setLessonId(null)}
          onSubstituted={()=>{setLessonId(null);void load();}}
          onSave={updateLesson}
        />
      ) : null}
      {showReplacementForm ? <ReplacementLessonForm replacements={data.replacements||[]} students={allStudentProfiles} classes={classes} lessons={lessons} onClose={()=>setShowReplacementForm(false)} onSave={createReplacementLesson}/> : null}
      {showNewStudentForm?<NewStudentForm classes={classes.filter(item=>item.active)} semesterStart={data.semesterStart} onClose={()=>setShowNewStudentForm(false)} onSave={createStudent}/>:null}
      {classId ? (
        <ClassEditor
          group={group(classId)!}
          lessons={lessons}
          semesterStart={data.semesterStart}
          semesterEnd={data.semesterEnd}
          onClose={() => setClassId(null)}
          onSave={updateClass}
          onOpenLesson={(id)=>{setClassId(null);openLesson(id);}}
        />
      ) : null}
      {studentId ? (
        <StudentEditor
          phone={!wide52}
          studentId={studentId}
          data={data}
          classes={classes}
          lessons={lessons}
          replacements={data.replacements || []}
          semesterStart={data.semesterStart}
          onClose={() => setStudentId(null)}
          onOpenClass={openClass}
          onSave={updateStudentClasses}
        />
      ) : null}
    </div>
  );
}

function NewStudentForm({classes,semesterStart,onClose,onSave}:{classes:KidsClass[];semesterStart:string;onClose:()=>void;onSave:(input:{name:string;classId:string;startDate:string})=>void}){
  const [name,setName]=useState("");
  const [classId,setClassId]=useState(classes[0]?.id||"");
  const [startDate,setStartDate]=useState(kidsInRecess(kidsSemesterDay())?KIDS_RETURN:semesterStart);
  return <div className={styles.modalBackdrop}><section className={styles.modal}>
    <div className={styles.modalHead}><div><h2>Novo aluno</h2><p>Cadastre a criança na DS e escolha a turma inicial.</p></div><button onClick={onClose}>×</button></div>
    <div className={styles.formGrid}>
      <label>Nome da criança<input value={name} onChange={event=>setName(event.target.value)} autoFocus placeholder="Nome completo"/></label>
      <label>Turma<select value={classId} onChange={event=>setClassId(event.target.value)}>{classes.map(group=><option key={group.id} value={group.id}>{group.name}</option>)}</select></label>
      <label>Início na turma<input type="date" min={semesterStart} value={startDate} onChange={event=>setStartDate(event.target.value)}/></label>
    </div>
    {!classes.length?<p>Nenhuma turma ativa disponível.</p>:null}
    <div className={styles.modalActions}><button onClick={onClose}>Cancelar</button><button className={styles.primary} disabled={!name.trim()||!classId} onClick={()=>onSave({name,classId,startDate})}>Cadastrar e completar dados</button></div>
  </section></div>;
}

function KidsEvents({events,onSave,onDelete,desktop,goAgenda}:{goAgenda?:(day:string)=>void;desktop?:boolean;events:KidsEvent[];onSave:(event:KidsEvent)=>void;onDelete:(eventId:string)=>void}){
  const [query,setQuery]=useState("");
  const currentYear=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Sao_Paulo",year:"numeric"}).format(new Date());
  const [year,setYear]=useState(currentYear);
  const [month,setMonth]=useState("ALL");
  const [editingEvent,setEditingEvent]=useState<KidsEvent|null>(null);
  const [showExport,setShowExport]=useState(false);
  const years=[...new Set([Number(currentYear),...events.map(item=>item.year)])].sort();
  const normalized=query.trim().toLocaleLowerCase("pt-BR");
  const filtered=events.filter(event=>(year==="ALL"||String(event.year)===year)&&(month==="ALL"||event.startDate.slice(5,7)===month)&&(!normalized||`${event.name} ${event.description||""} ${event.notes||""}`.toLocaleLowerCase("pt-BR").includes(normalized))).sort((a,b)=>{
    const todayKey=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Sao_Paulo",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
    const aPast=(a.endDate||a.startDate)<todayKey;const bPast=(b.endDate||b.startDate)<todayKey;
    if(aPast!==bPast)return aPast?1:-1;
    return aPast?b.startDate.localeCompare(a.startDate):a.startDate.localeCompare(b.startDate);
  });
  const [type68,typeSet]=useState(""),[state68,stateSet]=useState("")
  const types68={CLINIC:"Clínica",TMC_ADULT:"TMC Adulto",TMC_KIDS:"TMC Kids",RANKING:"Ranking",INTERNAL:"Evento interno",OTHER:"Outro"};
  const stateOf=(e:KidsEvent)=>e.status==="CANCELLED"?"Cancelado":e.status==="COMPLETED"||(e.endDate||e.startDate)<kidsSemesterDay()?"Realizado":e.startDate<=kidsSemesterDay()?"Em andamento":"Programado"
  const found=filtered.filter(e=>(!type68||(e.type||"OTHER")===type68)&&(!state68||stateOf(e)===state68)).sort((a,b)=>a.startDate.localeCompare(b.startDate))
  const visibleYears=year==="ALL"?years:[Number(year)]
  const createEvent=()=>{
    const today=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Sao_Paulo",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
    setEditingEvent({id:`event-${crypto.randomUUID()}`,name:"",startDate:today,endDate:today,year:Number(today.slice(0,4)),status:"PROGRAMMED",type:"OTHER",description:"",notes:"",driveUrl:""});
  };
  const duplicateEvent=(event:KidsEvent)=>setEditingEvent({...event,id:`event-${crypto.randomUUID()}`,name:`${event.name} — cópia`});
  return <section className={styles.panel}>
    <div className={styles.panelHead}>
      <div><h2>Eventos DS Tennis</h2><p>Calendário anual, informações e pastas de trabalho no Google Drive.</p></div>
      <div className={styles.eventHeaderActions}><button onClick={()=>setShowExport(true)}>Exportar</button><button className={styles.primary} onClick={createEvent}>+ Novo evento</button></div>
    </div>
    <div className={styles.eventFilters}><input value={query} onChange={event=>setQuery(event.target.value)} placeholder="Buscar evento..."/><select value={year} onChange={event=>setYear(event.target.value)}><option value="ALL">Todos os anos</option>{years.map(value=><option key={value} value={value}>{value}</option>)}</select><select value={month} onChange={event=>setMonth(event.target.value)}><option value="ALL">Todos os meses</option>{Array.from({length:12},(_,index)=>{const value=String(index+1).padStart(2,"0");return <option key={value} value={value}>{new Date(2026,index,1).toLocaleDateString("pt-BR",{month:"long"})}</option>;})}</select></div>
    <div className="d68"><div className="bar68"><b>{found.length} eventos</b>
    <select aria-label="Tipo" value={type68} onChange={e=>typeSet(e.target.value)}><option value="">Todos os tipos</option>{Object.entries(types68).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>
    <select aria-label="Situação" value={state68} onChange={e=>stateSet(e.target.value)}><option value="">Todas as situações</option>{["Programado","Em andamento","Realizado","Cancelado"].map(v=><option key={v}>{v}</option>)}</select></div>
    <div className="bar68"><button aria-pressed={month==="ALL"} onClick={()=>setMonth("ALL")}>Todos</button>{Array.from({length:12},(_,i)=>{const key=String(i+1).padStart(2,"0");return <button key={key} aria-pressed={key===month} onClick={()=>setMonth(key)}>{["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"][i]}{events.some(e=>(year==="ALL"||String(e.year)===year)&&e.startDate.slice(5,7)===key)?" •":""}</button>})}</div>
    {visibleYears.map(y=>Array.from({length:12},(_,i)=>{const m=String(i+1).padStart(2,"0"),key=y+"-"+m,items=found.filter(e=>e.startDate.startsWith(key))
     if(month!=="ALL"&&month!==m||!items.length&&(normalized||type68||state68))return null
     return <div key={key}><h3 style={{textTransform:"capitalize",fontSize:items.length?18:14,color:items.length?"#134e3d":"#617970"}}>{new Date(key+"-01T12:00").toLocaleDateString("pt-BR",{month:"long",year:"numeric"})}{!items.length&&" · Sem eventos"}</h3>
     {items.map(event=><details key={event.id}><summary>{formatDate(event.startDate)} · {event.name} · {types68[event.type||"OTHER"]} · {stateOf(event)}</summary>
      <KidsEventCard event={event} onEdit={()=>setEditingEvent(event)} onDuplicate={()=>duplicateEvent(event)} onDelete={()=>{if(confirm("Excluir este evento da agenda?"))onDelete(event.id)}}/>
      {goAgenda&&<button onClick={()=>goAgenda(event.startDate)}>Ver na agenda do DMP</button>}</details>)}</div>}))}
    {!found.length&&<p>Nenhum evento encontrado.</p>}</div>
    {editingEvent?<KidsEventEditor event={editingEvent} onClose={()=>setEditingEvent(null)} onSave={event=>{onSave(event);setEditingEvent(null);}}/>:null}
    {showExport?<EventExportModal events={events} defaultYear={year==="ALL"?currentYear:year} onClose={()=>setShowExport(false)}/>:null}
  </section>;
}

function eventStatusLabel(event:KidsEvent){
  const todayKey=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Sao_Paulo",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
  const past=(event.endDate||event.startDate)<todayKey;
  const status=event.status||(past?"COMPLETED":"PROGRAMMED");
  return ({PROGRAMMED:"Programado",CONFIRMED:"Confirmado",COMPLETED:"Concluído",CANCELLED:"Cancelado"} as const)[status];
}
function eventExportTitle(period:string,year:string){return period==="MONTH"?"Calendário de eventos · mês":period==="SEMESTER"?"Calendário de eventos · semestre":period==="YEAR"?`Calendário de Eventos ${year}`:period==="CUSTOM"?"Calendário de eventos":"Próximos Eventos DS Tennis";}
function escapeXml(value:string){const map:Record<string,string>={"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"};return value.replace(/[&<>"']/g,char=>map[char]||char);}
async function logoDataUrl(){
  try{const response=await fetch("/logo-ctds.png");if(!response.ok)return "";const blob=await response.blob();return await new Promise<string>(resolve=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result||""));reader.onerror=()=>resolve("");reader.readAsDataURL(blob);});}catch{return "";}
}
function EventExportModal({events,defaultYear,onClose}:{events:KidsEvent[];defaultYear:string;onClose:()=>void}){
  const todayKey=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Sao_Paulo",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
  const [period,setPeriod]=useState<"UPCOMING"|"MONTH"|"SEMESTER"|"YEAR"|"CUSTOM">("UPCOMING");
  const [format,setFormat]=useState<"IMAGE"|"PDF"|"LIST">("IMAGE");
  const [confirmedOnly,setConfirmedOnly]=useState(false);
  const [includeDescription,setIncludeDescription]=useState(true);
  const [customStart,setCustomStart]=useState(todayKey);
  const [customEnd,setCustomEnd]=useState(`${defaultYear}-12-31`);
  const monthKey=todayKey.slice(0,7);
  const currentMonth=Number(todayKey.slice(5,7));
  const semesterStart=`${defaultYear}-${currentMonth<=6?"01":"07"}-01`;
  const semesterEnd=`${defaultYear}-${currentMonth<=6?"06-30":"12-31"}`;
  const selected=events.filter(event=>{
    if(confirmedOnly&&event.status!=="CONFIRMED")return false;
    if(event.status==="CANCELLED")return false;
    const end=event.endDate||event.startDate;
    if(period==="UPCOMING")return end>=todayKey;
    if(period==="MONTH")return event.startDate.slice(0,7)===monthKey;
    if(period==="SEMESTER")return end>=semesterStart&&event.startDate<=semesterEnd;
    if(period==="YEAR")return String(event.year)===defaultYear;
    return end>=customStart&&event.startDate<=customEnd;
  }).sort((a,b)=>a.startDate.localeCompare(b.startDate));
  const title=eventExportTitle(period,defaultYear);
  const shortDate=(event:KidsEvent)=>event.endDate&&event.endDate!==event.startDate?`${formatDate(event.startDate)} a ${formatDate(event.endDate)}`:formatDate(event.startDate);
  async function downloadImage(){
    if(!selected.length)return;
    const logo=await logoDataUrl();
    const width=1080,rowH=154,headerH=245,height=Math.max(650,headerH+selected.length*rowH+80);
    const rows=selected.map((event,index)=>{const y=headerH+index*rowH;const month=new Date(`${event.startDate}T12:00:00`).toLocaleDateString("pt-BR",{month:"short"}).replace(".","").toUpperCase();const day=String(new Date(`${event.startDate}T12:00:00`).getDate()).padStart(2,"0");const desc=includeDescription&&event.description?event.description.slice(0,90):"";return `<g><line x1="64" y1="${y+rowH-10}" x2="1016" y2="${y+rowH-10}" stroke="#d8e2dc"/><rect x="64" y="${y+12}" width="178" height="112" rx="18" fill="${index%2?"#f47b20":"#0c503f"}"/><text x="153" y="${y+48}" text-anchor="middle" font-family="Arial" font-size="23" font-weight="700" fill="#fff">${escapeXml(month)}</text><text x="153" y="${y+99}" text-anchor="middle" font-family="Arial" font-size="52" font-weight="900" fill="#fff">${day}</text><text x="286" y="${y+48}" font-family="Arial" font-size="29" font-weight="900" fill="#123f35">${escapeXml(event.name.slice(0,46))}</text><text x="286" y="${y+82}" font-family="Arial" font-size="20" fill="#5d6d67">${escapeXml(shortDate(event))} · ${escapeXml(eventStatusLabel(event))}</text>${desc?`<text x="286" y="${y+112}" font-family="Arial" font-size="18" fill="#66746f">${escapeXml(desc)}</text>`:""}</g>`;}).join("");
    const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#fbfcfa"/><rect x="0" y="0" width="100%" height="18" fill="#f47b20"/><text x="64" y="82" font-family="Arial" font-size="28" font-weight="800" fill="#789b31">CALENDÁRIO INTERNO</text><text x="64" y="138" font-family="Arial" font-size="48" font-weight="900" fill="#123f35">${escapeXml(title)}</text><text x="64" y="178" font-family="Arial" font-size="20" fill="#66746f">DS Tennis · agenda gerada pelo DMP</text>${logo?`<image href="${logo}" x="790" y="42" width="220" height="130" preserveAspectRatio="xMidYMid meet"/>`:""}${rows}<text x="64" y="${height-34}" font-family="Arial" font-size="16" fill="#8a9691">Atualizado em ${escapeXml(new Date().toLocaleDateString("pt-BR"))}</text></svg>`;
    const blob=new Blob([svg],{type:"image/svg+xml;charset=utf-8"});const url=URL.createObjectURL(blob);const img=new Image();img.onload=()=>{const canvas=document.createElement("canvas");canvas.width=width;canvas.height=height;const ctx=canvas.getContext("2d");if(!ctx){URL.revokeObjectURL(url);return;}ctx.drawImage(img,0,0);URL.revokeObjectURL(url);canvas.toBlob(out=>{if(!out)return;const href=URL.createObjectURL(out);const a=document.createElement("a");a.href=href;a.download=`agenda-ds-tennis-${todayKey}.png`;a.click();setTimeout(()=>URL.revokeObjectURL(href),1000);},"image/png");};img.src=url;
  }
  function openPdf(){
    if(!selected.length)return;const popup=window.open("","_blank");if(!popup)return;const rows=selected.map(event=>`<article><div class="date"><b>${escapeHtml(new Date(`${event.startDate}T12:00:00`).toLocaleDateString("pt-BR",{day:"2-digit"}))}</b><span>${escapeHtml(new Date(`${event.startDate}T12:00:00`).toLocaleDateString("pt-BR",{month:"short"}).replace(".",""))}</span></div><div><h2>${escapeHtml(event.name)}</h2><small>${escapeHtml(shortDate(event))} · ${escapeHtml(eventStatusLabel(event))}</small>${includeDescription&&event.description?`<p>${escapeHtml(event.description)}</p>`:""}</div></article>`).join("");popup.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>@page{size:A4;margin:14mm}body{font-family:Arial;color:#123f35;margin:0}header{display:flex;justify-content:space-between;align-items:center;border-bottom:5px solid #f47b20;padding-bottom:14px}header img{width:150px}h1{margin:0;font-size:26px}.sub{color:#789b31;font-weight:800}article{display:grid;grid-template-columns:74px 1fr;gap:16px;padding:16px 0;border-bottom:1px solid #d9e2de}.date{width:68px;height:68px;border-radius:14px;background:#0c503f;color:white;display:grid;place-content:center;text-align:center}.date b{font-size:26px}.date span{text-transform:uppercase;font-size:11px}article h2{margin:0 0 5px;font-size:18px}article small,article p{color:#66746f}article p{margin:7px 0 0}@media print{button{display:none}}</style></head><body><button onclick="print()">Imprimir / salvar PDF</button><header><div><div class="sub">CALENDÁRIO INTERNO</div><h1>${escapeHtml(title)}</h1></div><img src="${location.origin}/logo-ctds.png"></header>${rows}<script>window.onload=()=>setTimeout(()=>window.print(),350)<\/script></body></html>`);popup.document.close();
  }
  function downloadList(){
    if(!selected.length)return;const lines=[title,"DS Tennis","",...selected.flatMap(event=>[`${shortDate(event)} — ${event.name}${confirmedOnly?"":" · "+eventStatusLabel(event)}`,includeDescription&&event.description?event.description:"",""]).filter(Boolean)];const blob=new Blob([lines.join("\n")],{type:"text/plain;charset=utf-8"});const href=URL.createObjectURL(blob);const a=document.createElement("a");a.href=href;a.download=`agenda-ds-tennis-${todayKey}.txt`;a.click();setTimeout(()=>URL.revokeObjectURL(href),1000);
  }
  const generate=()=>format==="IMAGE"?void downloadImage():format==="PDF"?openPdf():downloadList();
  return <div className={styles.modalBackdrop}><section className={`${styles.modal} ${styles.eventExportModal}`}>
    <div className={styles.modalHead}><div><h2>Exportar agenda</h2><p>Gere uma arte pronta para WhatsApp, PDF ou lista simples.</p></div><button onClick={onClose}>×</button></div>
    <div className={styles.exportControls}>
      <label>Período<select value={period} onChange={e=>setPeriod(e.target.value as typeof period)}><option value="UPCOMING">Próximos eventos</option><option value="MONTH">Este mês</option><option value="SEMESTER">Semestre atual</option><option value="YEAR">Ano {defaultYear}</option><option value="CUSTOM">Escolher período</option></select></label>
      <label>Formato<select value={format} onChange={e=>setFormat(e.target.value as typeof format)}><option value="IMAGE">Imagem para WhatsApp</option><option value="PDF">PDF</option><option value="LIST">Lista simples</option></select></label>
      {period==="CUSTOM"?<><label>De<input type="date" value={customStart} onChange={e=>setCustomStart(e.target.value)}/></label><label>Até<input type="date" value={customEnd} onChange={e=>setCustomEnd(e.target.value)}/></label></>:null}
    </div>
    <div className={styles.exportChecks}><label><input type="checkbox" checked={confirmedOnly} onChange={e=>setConfirmedOnly(e.target.checked)}/> Somente eventos confirmados</label><label><input type="checkbox" checked={includeDescription} onChange={e=>setIncludeDescription(e.target.checked)}/> Incluir descrição curta</label></div>
    <div className={styles.exportPreview}><div className={styles.exportPreviewHead}><div><small>PRÉ-VISUALIZAÇÃO</small><h3>{title}</h3></div><img src="/logo-ctds.png" alt="CT DS Tennis"/></div>{selected.length?selected.map(event=><article key={event.id}><time>{new Date(`${event.startDate}T12:00:00`).toLocaleDateString("pt-BR",{day:"2-digit",month:"short"})}</time><div><strong>{event.name}</strong><small>{shortDate(event)} · {eventStatusLabel(event)}</small>{includeDescription&&event.description?<p>{event.description}</p>:null}</div></article>):<p>Nenhum evento encontrado com estes filtros.</p>}</div>
    <div className={styles.modalActions}><button onClick={onClose}>Cancelar</button><button className={styles.primary} disabled={!selected.length} onClick={generate}>Gerar {format==="IMAGE"?"imagem":format==="PDF"?"PDF":"lista"}</button></div>
  </section></div>;
}

function KidsEventCard({event,onEdit,onDuplicate,onDelete}:{event:KidsEvent;onEdit:()=>void;onDuplicate:()=>void;onDelete:()=>void}){
  const date=event.endDate&&event.endDate!==event.startDate?`${formatDate(event.startDate)} a ${formatDate(event.endDate)}`:formatDate(event.startDate);
  const todayKey=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Sao_Paulo",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
  const past=(event.endDate||event.startDate)<todayKey;
  const status=event.status||(past?"COMPLETED":"PROGRAMMED");
  const statusLabels:Record<NonNullable<KidsEvent["status"]>,string>={PROGRAMMED:"Programado",CONFIRMED:"Confirmado",COMPLETED:"Concluído",CANCELLED:"Cancelado"};
  const typeLabels:Record<NonNullable<KidsEvent["type"]>,string>={CLINIC:"Clínica",TMC_ADULT:"TMC Adulto",TMC_KIDS:"TMC Kids",RANKING:"Ranking",INTERNAL:"Evento interno",OTHER:"Outro"};
  return <article className={`${styles.eventCard} ${status==="COMPLETED"||status==="CANCELLED"?styles.eventPast:""}`}>
    <div className={styles.eventDate}><span>{new Date(`${event.startDate}T12:00:00`).toLocaleDateString("pt-BR",{month:"short"}).replace(".","")}</span><strong>{new Date(`${event.startDate}T12:00:00`).getDate()}</strong></div>
    <div className={styles.eventInfo}>
      <small>{date}</small>
      <h3>{event.name}</h3>
      <div className={styles.eventMeta}><span>{typeLabels[event.type||"OTHER"]}</span><span>{statusLabels[status]}</span></div>
      {event.description?<p>{event.description}</p>:null}
      {event.notes?<small className={styles.eventNotes}>Obs.: {event.notes}</small>:null}
    </div>
    <div className={styles.eventActions}>
      {event.driveUrl?<a href={event.driveUrl} target="_blank" rel="noreferrer">📁 Abrir pasta</a>:null}
      <button onClick={onEdit}>Editar</button>
      <button onClick={onDuplicate}>Duplicar</button>
      <button className={styles.dangerButton} onClick={onDelete}>Excluir</button>
    </div>
  </article>;
}

function KidsEventEditor({event,onClose,onSave}:{event:KidsEvent;onClose:()=>void;onSave:(event:KidsEvent)=>void}){
  const [draft,setDraft]=useState<KidsEvent>({...event});
  const statusOptions:[NonNullable<KidsEvent["status"]>,string][]=[["PROGRAMMED","Programado"],["CONFIRMED","Confirmado"],["COMPLETED","Concluído"],["CANCELLED","Cancelado"]];
  const typeOptions:[NonNullable<KidsEvent["type"]>,string][]=[["CLINIC","Clínica"],["TMC_ADULT","TMC Adulto"],["TMC_KIDS","TMC Kids"],["RANKING","Ranking"],["INTERNAL","Evento interno"],["OTHER","Outro"]];
  const valid=Boolean(draft.name.trim()&&draft.startDate&&(!draft.endDate||draft.endDate>=draft.startDate));
  return <div className={styles.modalBackdrop}><section className={styles.modal}>
    <div className={styles.modalHead}><div><h2>{event.name?"Editar evento":"Novo evento"}</h2><p>Cadastre ou atualize as informações do evento.</p></div><button onClick={onClose}>×</button></div>
    <div className={styles.formGrid}>
      <label className={styles.eventFormFull}>Título do evento<input autoFocus value={draft.name} onChange={e=>setDraft(current=>({...current,name:e.target.value}))} placeholder="Nome do evento"/></label>
      <label>Data inicial<input type="date" value={draft.startDate} onChange={e=>setDraft(current=>({...current,startDate:e.target.value,year:Number(e.target.value.slice(0,4))||current.year}))}/></label>
      <label>Data final<input type="date" min={draft.startDate} value={draft.endDate||draft.startDate} onChange={e=>setDraft(current=>({...current,endDate:e.target.value}))}/></label>
      <label>Tipo<select value={draft.type||"OTHER"} onChange={e=>setDraft(current=>({...current,type:e.target.value as NonNullable<KidsEvent["type"]>}))}>{typeOptions.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
      <label>Status<select value={draft.status||"PROGRAMMED"} onChange={e=>setDraft(current=>({...current,status:e.target.value as NonNullable<KidsEvent["status"]>}))}>{statusOptions.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
      <label className={styles.eventFormFull}>Descrição<textarea rows={3} value={draft.description||""} onChange={e=>setDraft(current=>({...current,description:e.target.value}))} placeholder="Descrição do evento"/></label>
      <label className={styles.eventFormFull}>Observações internas<textarea rows={2} value={draft.notes||""} onChange={e=>setDraft(current=>({...current,notes:e.target.value}))} placeholder="Observações internas"/></label>
      <label className={styles.eventFormFull}>Pasta do Google Drive<input value={draft.driveUrl||""} onChange={e=>setDraft(current=>({...current,driveUrl:e.target.value}))} placeholder="Cole o link da pasta (opcional)"/></label>
    </div>
    <div className={styles.modalActions}><button onClick={onClose}>Cancelar</button><button className={styles.primary} disabled={!valid} onClick={()=>onSave({...draft,name:draft.name.trim(),description:draft.description?.trim(),notes:draft.notes?.trim(),driveUrl:draft.driveUrl?.trim(),endDate:draft.endDate||draft.startDate,year:Number(draft.startDate.slice(0,4))})}>Salvar evento</button></div>
  </section></div>;
}

function ReplacementBoard({replacements,students}:{replacements:KidsReplacement[];students:{id:string;name:string}[]}){
  const studentName=(id:string)=>students.find(item=>item.id===id)?.name||"Aluno";
  const sections:[KidsReplacement["status"],string][]=[["PENDING","Pendentes"],["SCHEDULED","Agendadas"],["COMPLETED","Utilizadas"]];
  return <div className={styles.grid2}>{sections.map(([status,label])=><article key={status} className={styles.cancelBox}><h3>{label} · {replacements.filter(item=>item.status===status).length}</h3>{replacements.filter(item=>item.status===status).sort((a,b)=>localeCompare(studentName(a.studentId),studentName(b.studentId))).map(item=><div key={item.id} className={styles.replacementLine}><strong>{studentName(item.studentId)}</strong><small>{status==="PENDING"?`Aula perdida em ${formatDate(item.sourceDate)}`:status==="SCHEDULED"?`Marcada para ${formatDate(item.scheduledDate||item.sourceDate)}`:`Reposta em ${formatDate(item.completedDate||item.scheduledDate||item.sourceDate)}${item.attendance==="ABSENT"?" · faltou, crédito consumido":""}`}</small></div>)}</article>)}</div>;
}



function ReplacementLessonForm({
  replacements,
  students,
  classes,
  lessons,
  onClose,
  onSave,
}: {
  replacements: KidsReplacement[];
  students: KidsStudent[];
  classes: KidsClass[];
  lessons: KidsLesson[];
  onClose: () => void;
  onSave: (input: {date:string;startTime:string;endTime:string;category:KidsCategory;studentIds:string[];classId?:string;rosterMode:"LEVEL_ALL"|"CUSTOM"}) => void;
}) {
  void replacements;
  void lessons;
  void students;
  const [date,setDate]=useState(localDate());
  const [startTime,setStartTime]=useState("16:00");
  const [endTime,setEndTime]=useState("17:00");
  const [category,setCategory]=useState<KidsCategory>("RED");
  const [classId,setClassId]=useState("");
  const [selected,setSelected]=useState<string[]>([]);
  const [showOtherStudents,setShowOtherStudents]=useState(false);
  const [otherStudentSearch,setOtherStudentSearch]=useState("");

  const datedClasses=classes.map(group=>kidsClassAt(group,date));
  const activeClasses=datedClasses.filter(item=>item.active).sort((a,b)=>localeCompare(a.name,b.name));
  const activeStudents=Array.from(new Map(
    datedClasses.flatMap(group=>group.students).filter(item=>item.active).map(item=>[item.id,item] as const)
  ).values()).sort((a,b)=>localeCompare(a.name,b.name));
  const destinationClass=activeClasses.find(item=>item.id===classId);
  const selectedCategory=destinationClass?.category||category;
  // A February enrollment must not be invited automatically to a January lesson.
  // Explicit individual selections (including transfers) remain available.
  const levelStudentIds=activeStudentIdsForCategory({classes},selectedCategory,date);
  const levelStudentIdSet=new Set(levelStudentIds);
  const levelStudents=activeStudents.filter(student=>levelStudentIdSet.has(student.id));
  const selectedOtherStudents=activeStudents.filter(student=>selected.includes(student.id)&&!levelStudentIdSet.has(student.id));
  const normalizedOtherSearch=normalizeName(otherStudentSearch.trim());
  const otherStudents=activeStudents.filter(student=>
    !levelStudentIdSet.has(student.id)
    &&(!normalizedOtherSearch||normalizeName(student.name).includes(normalizedOtherSearch))
  );
  const selectedLevelCount=levelStudentIds.filter(id=>selected.includes(id)).length;

  function studentLevels(id:string){
    return Array.from(new Set(datedClasses.filter(group=>group.active&&group.students.some(student=>student.id===id&&student.active)).map(group=>categoryLabel[group.category]))).join(" / ")||"Outro nível";
  }

  function toggleStudent(id:string) {
    setSelected(current=>current.includes(id)?current.filter(item=>item!==id):[...current,id]);
  }

  function selectAllLevel() {
    setSelected(current=>Array.from(new Set([...current.filter(id=>!levelStudentIdSet.has(id)),...levelStudentIds])));
  }

  function save() {
    if(!date||!selected.length)return;
    const selectedLevelIds=selected.filter(id=>levelStudentIdSet.has(id));
    const selectedOtherIds=selected.filter(id=>!levelStudentIdSet.has(id));
    const rosterMode =
      selectedOtherIds.length===0 &&
      selectedLevelIds.length===levelStudentIds.length &&
      levelStudentIds.every(id=>selectedLevelIds.includes(id))
        ? "LEVEL_ALL" as const
        : "CUSTOM" as const;
    onSave({
      date,
      startTime:destinationClass?.startTime||startTime,
      endTime:destinationClass?.endTime||endTime,
      category:selectedCategory,
      studentIds:selected,
      classId:destinationClass?.id,
      rosterMode,
    });
  }

  return <div className={styles.modalBackdrop}>
    <section className={styles.modal}>
      <div className={styles.modalHead}>
        <div>
          <h2>Reposição individual</h2>
          <p>Escolha a criança e onde ela fará a aula. Não é necessário vincular uma aula cancelada.</p>
        </div>
        <button onClick={onClose}>Fechar</button>
      </div>

      <div style={{display:"grid",gridTemplateColumns:"repeat(2,minmax(0,1fr))",gap:12}}>
        <label style={{gridColumn:"1 / -1"}}>
          Turma onde fará a reposição
          <select value={classId} onChange={event=>{setClassId(event.target.value);setSelected([]);setShowOtherStudents(false);setOtherStudentSearch("");}}>
            <option value="">Aula avulsa / sem turma específica</option>
            {activeClasses.map(group=><option key={group.id} value={group.id}>{group.name}</option>)}
          </select>
        </label>
        <label>
          Data
          <input type="date" value={date} onChange={event=>{setDate(event.target.value);setSelected([]);}}/>
        </label>
        {!destinationClass?<label>
          Bola
          <select value={category} onChange={event=>{setCategory(event.target.value as KidsCategory);setSelected([]);setShowOtherStudents(false);setOtherStudentSearch("");}}>
            <option value="RED">Vermelha</option>
            <option value="ORANGE">Laranja</option>
            <option value="GREEN">Verde</option>
            <option value="WHITE">Branca</option><option value="PURPLE">Roxa</option><option value="YELLOW">Amarela</option>
          </select>
        </label>:<label>
          Aula escolhida
          <input value={destinationClass.name} readOnly/>
        </label>}
        {!destinationClass?<><label>
          Início
          <input type="time" value={startTime} onChange={event=>setStartTime(event.target.value)}/>
        </label>
        <label>
          Fim
          <input type="time" value={endTime} onChange={event=>setEndTime(event.target.value)}/>
        </label></>:null}
      </div>

      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12,flexWrap:"wrap",marginTop:16}}>
        <div>
          <h3 style={{margin:0}}>Crianças convidadas ({selected.length})</h3>
          <p className="muted" style={{margin:"4px 0 0"}}>Pode lançar reposição mesmo com saldo zero ou positivo. Depois de selecionar todos do nível, desmarque individualmente quem não participará.</p>
        </div>
        <button type="button" onClick={selectAllLevel} disabled={!levelStudentIds.length}>
          Selecionar todos da Bola {categoryLabel[selectedCategory]} ({levelStudentIds.length})
        </button>
      </div>

      <div style={{margin:"8px 0 10px",fontSize:13}}>
        {selectedLevelCount} de {levelStudentIds.length} alunos da Bola {categoryLabel[selectedCategory]} selecionados.
      </div>

      <div className={styles.lessonList} style={{maxHeight:320,overflowY:"auto"}}>
        {levelStudents.map(student=><label key={student.id} className={styles.lessonRow}>
          <span><strong>{student.name}</strong><small>{selected.includes(student.id)?"Selecionada para esta reposição":"Toque para selecionar"}</small></span>
          <input type="checkbox" checked={selected.includes(student.id)} onChange={()=>toggleStudent(student.id)}/>
        </label>)}
        {!levelStudents.length?<div className={styles.empty}><strong>Nenhum aluno ativo nesta bola</strong><span>Você ainda pode adicionar manualmente uma criança de outro nível.</span></div>:null}
      </div>

      <div className={styles.otherStudentsBlock}>
        {selectedOtherStudents.length?<div className={styles.selectedOtherStudents}>
          <strong>Alunos adicionados de outro nível</strong>
          {selectedOtherStudents.map(student=><div key={student.id}><span><b>{student.name}</b><small>Bola {studentLevels(student.id)}</small></span><button type="button" onClick={()=>toggleStudent(student.id)}>Remover</button></div>)}
        </div>:null}
        <button type="button" className={styles.addOtherStudentButton} onClick={()=>setShowOtherStudents(current=>!current)}>
          {showOtherStudents?"Fechar seleção adicional":"+ Adicionar aluno de outro nível"}
        </button>
        {showOtherStudents?<div className={styles.otherStudentsPicker}>
          <input value={otherStudentSearch} onChange={event=>setOtherStudentSearch(event.target.value)} placeholder="Buscar aluno de outro nível..." autoFocus/>
          <div className={styles.lessonList}>
            {otherStudents.map(student=><label key={student.id} className={styles.lessonRow}>
              <span><strong>{student.name}</strong><small>Bola {studentLevels(student.id)}</small></span>
              <input type="checkbox" checked={selected.includes(student.id)} onChange={()=>toggleStudent(student.id)}/>
            </label>)}
            {!otherStudents.length?<small className={styles.otherStudentsEmpty}>Nenhum outro aluno encontrado.</small>:null}
          </div>
        </div>:null}
      </div>

      <div className={styles.modalActions}>
        <button onClick={onClose}>Cancelar</button>
        <button className={styles.primary} disabled={!selected.length||!date} onClick={save}>
          Salvar reposição
        </button>
      </div>
    </section>
  </div>;
}
function Stat({
  label,
  value,
  suffix = "",
  icon,
  onClick,
}: {
  label: string;
  value: number;
  suffix?: string;
  icon: string;
  onClick: () => void;
}) {
  return (
    <button className={styles.stat} onClick={onClick}>
      <span>{icon}</span>
      <div>
        <small>{label}</small>
        <strong>
          {value}
          {suffix}
        </strong>
      </div>
      <b>›</b>
    </button>
  );
}
function Empty({ title, text }: { title: string; text: string }) {
  return (
    <div className={styles.empty}>
      <strong>{title}</strong>
      <span>{text}</span>
    </div>
  );
}
function CategoryDot({ category }: { category: KidsCategory }) {
  return (
    <i
      className={`${styles.ball} ${styles[category.toLowerCase()]}`}
      title={`Bola ${categoryLabel[category]}`}
    />
  );
}
function LessonRow({
  lesson,
  group,
  fifthReplacement=false,
  onClick,
}: {
  lesson: KidsLesson;
  group?: KidsClass;
  fifthReplacement?: boolean;
  onClick: () => void;
}) {
  if (!group) return null;
  const participantIds=lesson.kind==="REPLACEMENT"
    ? [...new Set(lesson.replacementStudentIds||[])]
    : group.students.filter(item=>item.active&&(!item.startDate||item.startDate<=lesson.date)).map(item=>item.id);
  const present = participantIds.filter(
    (studentId) => lesson.attendance[studentId] !== "ABSENT",
  ).length;
  return (
    <button className={styles.lessonRow} onClick={onClick}>
      <CategoryDot category={group.category} />
      <span>
        <strong>
          {formatDate(lesson.date)} · {group.startTime} · {group.name}
        </strong>
        <small>
          {fifthReplacement ? "5ª aula do mês — reposição · Já contabilizada · " : ""}
          {lesson.status === "SCHEDULED" && lessonHasPassed(lesson, [group])
            ? "Realizada"
            : statusLabel[lesson.status]}
          {lesson.status === "CANCELLED" && cancelReasonText(lesson)
            ? ` · ${cancelReasonText(lesson)}`
            : ""}
          {lesson.theme ? ` — ${lesson.theme}` : ""}
          {lesson.status === "COMPLETED"
            ? ` · ${present}/${participantIds.length} presentes`
            : ""}
          {lesson.replacementStatus !== "NONE"
            ? ` · Reposição ${lesson.replacementStatus.toLowerCase()}`
            : ""}
        </small>
      </span>
      <b>Abrir</b>
    </button>
  );
}

function LessonEditor({
  onSubstituted,
  lesson,
  group,
  replacements,
  allStudents,
  onClose,
  onSave,
  data,
  notice,
  permanentGroup,
  onSaveClass,
}: {
  onSubstituted:()=>void;
  lesson: KidsLesson;
  group: KidsClass;
  replacements:KidsReplacement[];
  allStudents:KidsStudent[];
  onClose: () => void;
  onSave: (next: KidsLesson,change?:KidsClassChange) => void | Promise<void>;
  data?:KidsData;
  notice?:string;
  permanentGroup?:KidsClass;
  onSaveClass?:(change:KidsClassChange)=>Promise<boolean>;
}) {
  const dialogRef=useRef<HTMLElement|null>(null);
  const [visibleViewport,setVisibleViewport]=useState<{height:number;top:number}|null>(null);
  useEffect(()=>{
    const viewport=window.visualViewport;
    const resize=()=>setVisibleViewport(window.innerWidth<=640?{height:viewport?.height||window.innerHeight,top:viewport?.offsetTop||0}:null);
    resize();window.addEventListener("resize",resize);viewport?.addEventListener("resize",resize);viewport?.addEventListener("scroll",resize);
    dialogRef.current?.querySelector<HTMLButtonElement>('[aria-label="Fechar aula"]')?.focus();
    return()=>{window.removeEventListener("resize",resize);viewport?.removeEventListener("resize",resize);viewport?.removeEventListener("scroll",resize);};
  },[]);
  const [activeTab,setActiveTab]=useState("CHAMADA");
  const [balanceStudent,setBalanceStudent]=useState<string|null>(null);
  const balanceTrigger=useRef<HTMLButtonElement|null>(null);
  const skipBalancePop=useRef(false);
  function closeBalance(){skipBalancePop.current=Boolean(window.history.state?.dmpReplacementModal);setBalanceStudent(null);setTimeout(()=>balanceTrigger.current?.focus(),0);}
  const [exitPrompt,setExitPrompt]=useState(false);
  const [classChange,setClassChange]=useState<KidsClassChange|null>(null);
  const initialLesson=useRef(JSON.stringify({...lesson,attendance:{...lesson.attendance}}));
  const [draft, setDraft] = useState({
    ...lesson,
    attendance: { ...lesson.attendance },
  });
  const [replacementStudent,setReplacementStudent]=useState("");
  const [showChamadaSearch,setShowChamadaSearch]=useState(false);
  const [chamadaSearch,setChamadaSearch]=useState("");
  const [editorSaving,setEditorSaving]=useState(false);
  const saveInFlight=useRef(false);
  const [rosterCorrectionMode,setRosterCorrectionMode]=useState(false);
  const replacementLesson=draft.kind==="REPLACEMENT";
  const hasReplacementRoster=replacementLesson||Boolean(draft.replacementStudentIds?.length);
  const rosterLocked=hasReplacementRoster&&(draft.status==="COMPLETED"||Boolean(draft.replacementRosterLocked));
  const regularChamadaEditable=!replacementLesson&&["SCHEDULED","COMPLETED"].includes(draft.status);
  const rosterEditable=(hasReplacementRoster||regularChamadaEditable)&&(!rosterLocked||rosterCorrectionMode);
  const regularStudents = (replacementLesson ? [] : group.students)
    .filter(
      (item) =>
        item.active && (!item.startDate || item.startDate <= lesson.date),
    )
  const extraStudents=(draft.replacementStudentIds||[]).map(id=>allStudents.find(item=>item.id===id)).filter(Boolean) as KidsStudent[];
  const students=[...regularStudents,...extraStudents.filter(item=>!regularStudents.some(regular=>regular.id===item.id))].sort((a,b)=>localeCompare(a.name,b.name));
  const pendingStudents=replacements.filter(item=>item.status==="PENDING").map(item=>allStudents.find(student=>student.id===item.studentId)).filter((item,index,array):item is KidsStudent=>Boolean(item)&&array.findIndex(candidate=>candidate?.id===item?.id)===index).filter(item=>!students.some(current=>current.id===item.id)).sort((a,b)=>localeCompare(a.name,b.name));
  const rosterIds=[...new Set(draft.replacementStudentIds||[])];
  const presentCount=rosterIds.filter(id=>draft.attendance[id]!=="ABSENT").length;
  const absentCount=rosterIds.filter(id=>draft.attendance[id]==="ABSENT").length;
  useEffect(() => {
    if (
      draft.status !== "HOLIDAY" &&
      Object.keys(draft.attendance).length === 0
    )
      setDraft(current=>{const next={...current,attendance:Object.fromEntries(students.map(item=>[item.id,"PRESENT" as const]))};initialLesson.current=JSON.stringify(next);return next;});
  }, []);
  function requestClose(){if(editorSaving)return;if(JSON.stringify(draft)!==initialLesson.current||classChange)setExitPrompt(true);else onClose();}
  async function saveDraft(includeClass=false){
    if(saveInFlight.current)return;
    if(classChange&&!includeClass){setExitPrompt(true);return;}
    if(includeClass&&classChange&&!window.confirm(`Salvar também a alteração PERMANENTE da turma a partir de ${formatDate(classChange.effectiveFrom)}?`))return;
    saveInFlight.current=true;setEditorSaving(true);
    try{await onSave({...draft,cancelReasonOther:draft.cancelReason==="OTHER"?draft.cancelReasonOther?.trim():undefined,updatedAt:new Date().toISOString()},includeClass?classChange||undefined:undefined);}
    finally{saveInFlight.current=false;setEditorSaving(false);}
  }
  function toggle(id: string) {
    setDraft((current) => ({
      ...current,
      absenceReplacementRights: {...current.absenceReplacementRights,[id]: false},
      attendance: {
        ...current.attendance,
        [id]: current.attendance[id] === "ABSENT" ? "PRESENT" : "ABSENT",
      },
    }));
  }
  function allPresent() {
    setDraft((current) => ({
      ...current,
      absenceReplacementRights: {},
      attendance: Object.fromEntries(
        students.map((item) => [item.id, "PRESENT"]),
      ),
    }));
  }
  function removeReplacementStudent(studentId:string){
    if(!rosterEditable)return;
    const student=allStudents.find(item=>item.id===studentId);
    const message=rosterLocked
      ? `Remover ${student?.name||"esta criança"} desta reposição já realizada?\n\nUse esta correção somente se a criança foi incluída por engano. Uma falta deve continuar marcada como falta e não devolve o crédito.`
      : `Remover ${student?.name||"esta criança"} da lista desta reposição?`;
    if(!window.confirm(message))return;
    if(!replacementLesson){try{setDraft(removeChamadaReplacement(draft,studentId));}catch(error){window.alert(error instanceof Error?error.message:"Correção não permitida.");}return;}
    setDraft(current=>{
      const attendance={...current.attendance};
      delete attendance[studentId];
      const replacementStudentIds=(current.replacementStudentIds||[]).filter(id=>id!==studentId);
      return {...current,replacementStudentIds,replacementCapacity:replacementStudentIds.length,attendance};
    });
  }
  async function imageFile(file?: File) {
    if (!file) return;
    const dataUrl =
      file.type === "application/pdf"
        ? await readFile(file)
        : await compressImage(file);
    setDraft((current) => ({
      ...current,
      image: { name: file.name, dataUrl, mimeType: file.type },
    }));
  }
  function status(value: KidsLesson["status"]) {
    setDraft((current) => ({
      ...current,
      status: value,
      cancelReason:value === "CANCELLED" ? current.cancelReason : undefined,
      cancelReasonOther:value === "CANCELLED" ? current.cancelReasonOther : undefined,
      replacementEligible:
        value === "CANCELLED" ? current.replacementEligible : false,
      replacementStatus:
        value === "CANCELLED" ? current.replacementStatus : "NONE",
    }));
  }
  const unsaved=JSON.stringify(draft)!==initialLesson.current||Boolean(classChange);
  const modalHistory=useRef(typeof window!=="undefined"?window.history?.state:null);
  useEffect(()=>{
    const unload=(event:BeforeUnloadEvent)=>{if(unsaved){event.preventDefault();event.returnValue="";}};
    const back=(event:PopStateEvent)=>{if(skipBalancePop.current){skipBalancePop.current=false;event.stopImmediatePropagation();return;}if(balanceStudent)return;if(unsaved){event.stopImmediatePropagation();window.history.pushState(modalHistory.current,"",window.location.href);setExitPrompt(true);}};
    const key=(event:KeyboardEvent)=>{if(balanceStudent)return;if(event.key==="Escape"){event.preventDefault();requestClose();}if(event.key==="Tab"&&dialogRef.current){const controls=[...dialogRef.current.querySelectorAll<HTMLElement>('button:not([disabled]),input:not([disabled]),textarea:not([disabled]),select:not([disabled]),a[href]')].filter(element=>element.getClientRects().length>0&&element.tabIndex!==-1);const first=controls[0],last=controls.at(-1);if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}}};
    window.addEventListener("beforeunload",unload);window.addEventListener("popstate",back,true);window.addEventListener("keydown",key);
    return ()=>{window.removeEventListener("beforeunload",unload);window.removeEventListener("popstate",back,true);window.removeEventListener("keydown",key);};
  },[unsaved,editorSaving,balanceStudent]);
  const cancellationReasonValid =
    draft.status !== "CANCELLED" ||
    draft.cancelReason === "RAIN" ||
    (draft.cancelReason === "OTHER" && Boolean(draft.cancelReasonOther?.trim()));
  return (
    <div className={styles.modalBackdrop} style={visibleViewport?{height:visibleViewport.height,top:visibleViewport.top,bottom:"auto"}:undefined}>
      <section inert={Boolean(balanceStudent)} ref={dialogRef} style={visibleViewport?{height:visibleViewport.height,maxHeight:visibleViewport.height}:undefined} className={`${styles.modal} ${styles.lessonModal}`} role="dialog" aria-modal="true" aria-label="Editar aula Kids">
        <div className={styles.modalHead}>
          <div>
            <CategoryDot category={group.category} />
            <h2>{group.name}</h2>
            <p>
              {formatDate(draft.date)} · {group.startTime} · Bola{" "}
              {categoryLabel[group.category]}
            </p>
          </div>
          <button type="button" aria-label="Fechar aula" disabled={editorSaving} onClick={requestClose}>×</button>
        </div>
        <KidsTeacherSubstitution lesson={lesson} disabled={Boolean(unsaved)||editorSaving} onBusy={setEditorSaving} onDone={onSubstituted}/>
        <nav className={styles.lessonTabs} aria-label="Seções da aula" role="tablist">{["CHAMADA","PLANEJAMENTO","REGISTROS","TURMA"].map(tab=><button type="button" role="tab" aria-selected={activeTab===tab} aria-controls={`kids-panel-${tab}`} id={`kids-tab-${tab}`} key={tab} tabIndex={activeTab===tab?0:-1} onKeyDown={event=>{const tabs=["CHAMADA","PLANEJAMENTO","REGISTROS","TURMA"];const current=tabs.indexOf(tab);const next=event.key==="ArrowRight"?tabs[(current+1)%4]:event.key==="ArrowLeft"?tabs[(current+3)%4]:event.key==="Home"?tabs[0]:event.key==="End"?tabs[3]:null;if(next){event.preventDefault();setActiveTab(next);document.getElementById(`kids-tab-${next}`)?.focus();}}} onClick={()=>setActiveTab(tab)}>{tab==="TURMA"&&classChange?"Turma •":tab.charAt(0)+tab.slice(1).toLowerCase()}</button>)}</nav>
        <div className={styles.lessonBody}><fieldset disabled={editorSaving} className={styles.lessonFields}>
        {draft.status === "HOLIDAY" ? (
          <div className={styles.holiday}>
            Feriado — aula cancelada sem direito à reposição.
          </div>
        ) : (
          <>
            <section id="kids-panel-CHAMADA" role="tabpanel" aria-labelledby="kids-tab-CHAMADA" hidden={activeTab!=="CHAMADA"}>
            <div className={styles.attendance}>
              {students.map((student) => {
                const value = (draft.attendance[student.id] ||
                  "PRESENT") as KidsAttendanceStatus;
                const replacementParticipant=rosterIds.includes(student.id);
                return (
                  <div key={student.id} className={styles.lessonAttendanceRow}><button
                    type="button"
                    className={
                      `${styles.lessonAttendanceToggle} ${value === "PRESENT" ? styles.present : styles.absent}`
                    }
                    onClick={() => toggle(student.id)}
                  >
                    <span>{value === "PRESENT" ? "✓" : "×"}</span>
                    <strong className={styles.lessonStudentName}><span>{student.name}</span></strong>
                    <small>{replacementParticipant?`Reposição · ${value === "PRESENT" ? "Presente" : "Falta"}`:value === "PRESENT" ? "Presente" : "Falta"}</small>
                  </button>
                  {(()=>{const balance=data?kidsLessonBalance(data,student.id):undefined;return <button type="button" disabled={!data||editorSaving} className={`${styles.lessonBalance} ${styles.lessonBalanceLink} ${balance?styles["balance"+balance.tone]:""}`} title={`Abrir reposições de ${student.name}`} aria-label={balance?`Saldo ${balance.label}: ${balance.description}. Abrir reposições de ${student.name}`:`Abrir reposições de ${student.name}`} onClick={event=>{event.stopPropagation();balanceTrigger.current=event.currentTarget;setBalanceStudent(student.id);}}>{balance?.label??"—"}</button>;})()}
                  </div>
                );
              })}
            </div>
            {students.filter(student => draft.attendance[student.id] === "ABSENT").map(student => (
              <label key={`right:${student.id}`} className={styles.cancelBox}>
                <input type="checkbox" checked={Boolean(draft.absenceReplacementRights?.[student.id])}
                  onChange={event => setDraft(current => ({...current, absenceReplacementRights:{...current.absenceReplacementRights,[student.id]:event.target.checked}}))}/>
                {student.name} — Esta falta dá direito à reposição
              </label>
            ))}
            <label>
              Situação
              <select
                value={draft.status}
                onChange={(event) =>
                  status(event.target.value as KidsLesson["status"])
                }
              >
                <option value="SCHEDULED">Agendada</option>
                <option value="COMPLETED">Realizada</option>
                <option value="CANCELLED">Aula cancelada</option>
              </select>
            </label>
            {draft.status === "CANCELLED" ? (
              <div className={styles.cancelBox}>
                <label>
                  Motivo do cancelamento
                  <select
                    value={draft.cancelReason || ""}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        cancelReason: event.target.value
                          ? (event.target.value as "RAIN" | "OTHER")
                          : undefined,
                        cancelReasonOther:
                          event.target.value === "OTHER"
                            ? current.cancelReasonOther
                            : undefined,
                      }))
                    }
                  >
                    <option value="">Selecione o motivo</option>
                    <option value="RAIN">Chuva</option>
                    <option value="OTHER">Outros</option>
                  </select>
                </label>
                {draft.cancelReason === "OTHER" ? (
                  <label>
                    Qual motivo?
                    <input
                      value={draft.cancelReasonOther || ""}
                      onChange={(event) =>
                        setDraft((current) => ({
                          ...current,
                          cancelReasonOther: event.target.value,
                        }))
                      }
                      placeholder="Escreva o motivo do cancelamento"
                    />
                  </label>
                ) : null}
                <label className={styles.cancelCheck}>
                  <input
                    type="checkbox"
                    checked={draft.replacementEligible}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        replacementEligible: event.target.checked,
                        replacementStatus:
                          event.target.checked &&
                          current.replacementStatus === "NONE"
                            ? "PENDING"
                            : event.target.checked
                              ? current.replacementStatus
                              : "NONE",
                      }))
                    }
                  />{" "}
                  Aula com direito à reposição
                </label>
                {draft.replacementEligible ? (
                  <>
                    <label>
                      Situação da reposição
                      <select
                        value={draft.replacementStatus}
                        onChange={(event) =>
                          setDraft((current) => ({
                            ...current,
                            replacementStatus: event.target
                              .value as KidsLesson["replacementStatus"],
                          }))
                        }
                      >
                        <option value="PENDING">Pendente</option>
                        <option value="SCHEDULED">Agendada</option>
                        <option value="COMPLETED">Realizada</option>
                      </select>
                    </label>
                    <label>
                      Data da reposição
                      <input
                        type="date"
                        value={draft.replacementDate || ""}
                        onChange={(event) =>
                          setDraft((current) => ({
                            ...current,
                            replacementDate: event.target.value,
                          }))
                        }
                      />
                    </label>
                  </>
                ) : null}
              </div>
            ) : null}
            <div className={styles.attendanceHead}>
              <div>
                <h3>Chamada</h3>
                {hasReplacementRoster?<small>{rosterIds.length} participantes em reposição · {presentCount} presentes · {absentCount} faltas</small>:null}
              </div>
              {regularChamadaEditable?<button type="button" disabled={editorSaving} onClick={()=>setShowChamadaSearch(value=>!value)}>+ Adicionar reposição</button>:null}
              <button onClick={allPresent}>Todos presentes</button>
            </div>
            {regularChamadaEditable&&showChamadaSearch?<div className={styles.cancelBox}>
              <strong>Adicionar reposição nesta aula</strong>
              <p>{group.name} · {formatDate(draft.date)} · {group.startTime}. A turma fixa não será alterada. Confirme a inclusão em Salvar aula.</p>
              <p>O DMP permite reposição antecipada. O consumo segue a realização da aula; uma falta na reposição também consome.</p>
              <input aria-label="Buscar aluno para reposição" placeholder="Digite o nome do aluno" value={chamadaSearch} disabled={editorSaving} onChange={event=>setChamadaSearch(event.target.value)}/>
              {chamadaSearch.trim().length>=2?<div className={styles.inlineActions}>
                {allStudents.filter(student=>student.active&&(!student.startDate||student.startDate<=draft.date)&&!students.some(item=>item.id===student.id)&&normalizeName(student.name).includes(normalizeName(chamadaSearch))).map(student=><button type="button" key={student.id} disabled={editorSaving} onClick={()=>{
                  if(!window.confirm(`Adicionar ${student.name} como REPOSIÇÃO em ${group.name}, ${formatDate(draft.date)} às ${group.startTime}?\n\n${draft.status==="COMPLETED"?"A aula continuará realizada e a reposição será contabilizada ao salvar.":"A inclusão vale somente para esta aula."}`))return;
                  setDraft(current=>current.replacementStudentIds?.includes(student.id)?current:addChamadaReplacement(current,student,regularStudents.map(item=>item.id)));setChamadaSearch("");setShowChamadaSearch(false);
                }}>{student.name} · Adicionar</button>)}
                {!allStudents.some(student=>student.active&&(!student.startDate||student.startDate<=draft.date)&&!students.some(item=>item.id===student.id)&&normalizeName(student.name).includes(normalizeName(chamadaSearch)))?<p>Nenhum aluno disponível com esse nome.</p>:null}
              </div>:null}
            </div>:null}
            {hasReplacementRoster?<div className={styles.rosterIntegrityNotice}>
              <strong>{rosterLocked?"🔒 Lista protegida":"Lista de participantes"}</strong>
              <span>{rosterLocked?"A reposição já foi realizada. Uma falta continua consumindo o crédito. Se alguém foi incluído por engano, use Corrigir participantes.":"A chamada altera somente presença ou falta. Participantes podem ser corrigidos na edição abaixo."}</span>
              {rosterLocked&&!rosterCorrectionMode?<button type="button" onClick={()=>setRosterCorrectionMode(true)}>Corrigir participantes</button>:null}
              {rosterLocked&&rosterCorrectionMode?<button type="button" onClick={()=>setRosterCorrectionMode(false)}>Fechar correção</button>:null}
            </div>:null}
            {rosterEditable?<details className={styles.participantEditor} open={rosterCorrectionMode}>
              <summary>Editar participantes ({rosterIds.length})</summary>
              <div>{rosterIds.map(studentId=>{
                const student=allStudents.find(item=>item.id===studentId);
                return <p key={studentId}><span>{student?.name||"Aluno"}</span><button type="button" onClick={()=>removeReplacementStudent(studentId)}>Remover</button></p>;
              })}</div>
            </details>:null}
            {pendingStudents.length&&rosterEditable ? <div className={styles.cancelBox}>
              <strong>Adicionar criança em reposição</strong>
              <div className={styles.inlineActions}>
                <select value={replacementStudent} onChange={event=>setReplacementStudent(event.target.value)}><option value="">Selecione a criança</option>{pendingStudents.map(student=><option key={student.id} value={student.id}>{student.name}</option>)}</select>
                <button disabled={!replacementStudent} onClick={()=>{if(!replacementStudent)return;setDraft(current=>{const replacementStudentIds=[...new Set([...(current.replacementStudentIds||[]),replacementStudent])];return {...current,replacementStudentIds,replacementCapacity:replacementStudentIds.length,attendance:{...current.attendance,[replacementStudent]:"PRESENT"}}});setReplacementStudent("");}}>Adicionar</button>
              </div>
            </div>:null}
            </section>
            <section id="kids-panel-PLANEJAMENTO" role="tabpanel" aria-labelledby="kids-tab-PLANEJAMENTO" hidden={activeTab!=="PLANEJAMENTO"}>
            <div className={styles.formGrid}>
              <label>
                Tema da aula
                <textarea
                  rows={2}
                  value={draft.theme || ""}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      theme: event.target.value,
                    }))
                  }
                />
              </label>
              <label>
                Foco pedagógico
                <textarea
                  rows={2}
                  value={draft.pedagogicalFocus || ""}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      pedagogicalFocus: event.target.value,
                    }))
                  }
                />
              </label>
              <label>
                Objetivo da aula
                <textarea
                  rows={2}
                  value={draft.objective}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      objective: event.target.value,
                    }))
                  }
                />
              </label>
              <label>
                Estações / exercícios
                <textarea
                  rows={5}
                  value={(draft.stations || []).join("\n\n")}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      stations: event.target.value
                        .split(/\n\s*\n/)
                        .filter(Boolean),
                    }))
                  }
                />
              </label>
              <label>
                Dica ao professor
                <textarea
                  rows={2}
                  value={draft.teacherTip || ""}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      teacherTip: event.target.value,
                    }))
                  }
                />
              </label>
              <label>
                Plano previsto
                <textarea
                  rows={5}
                  value={draft.plannedPlan}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      plannedPlan: event.target.value,
                    }))
                  }
                />
              </label>
            </div></section>
            <section id="kids-panel-REGISTROS" role="tabpanel" aria-labelledby="kids-tab-REGISTROS" hidden={activeTab!=="REGISTROS"}>
            <div className={styles.formGrid}>
              <label>
                Plano realizado
                <textarea
                  rows={3}
                  value={draft.actualPlan}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      actualPlan: event.target.value,
                    }))
                  }
                />
              </label>
              <label>
                Observações
                <textarea
                  rows={3}
                  value={draft.notes}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      notes: event.target.value,
                    }))
                  }
                />
              </label>
            </div>
            <div className={styles.imageBox}>
              <strong>Anexo do plano de aula</strong>
              {draft.image ? (
                <>
                  {draft.image.mimeType === "application/pdf" ? (
                    <a
                      href={draft.image.dataUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      📄 Abrir {draft.image.name}
                    </a>
                  ) : (
                    <img src={draft.image.dataUrl} alt={draft.image.name} />
                  )}
                  <div>
                    <label className={styles.fileButton}>
                      Substituir
                      <input
                        type="file"
                        accept="image/*,.pdf,application/pdf"
                        onChange={(event) =>
                          void imageFile(event.target.files?.[0])
                        }
                      />
                    </label>
                    <button
                      onClick={() =>
                        setDraft((current) => ({
                          ...current,
                          image: undefined,
                        }))
                      }
                    >
                      Excluir anexo
                    </button>
                  </div>
                </>
              ) : (
                <label className={styles.fileButton}>
                  Anexar imagem ou PDF
                  <input
                    type="file"
                    accept="image/*,.pdf,application/pdf"
                    onChange={(event) =>
                      void imageFile(event.target.files?.[0])
                    }
                  />
                </label>
              )}
            </div>
            </section>
          </>
        )}
        <section id="kids-panel-TURMA" role="tabpanel" aria-labelledby="kids-tab-TURMA" hidden={activeTab!=="TURMA"}>
          {permanentGroup&&onSaveClass?<PermanentClassForm key={permanentGroup.id} group={permanentGroup} students={allStudents} semesterEnd={data?.semesterEnd===KIDS_LAST_BREAK_DAY?KIDS_RETURN:data?.semesterEnd||""} disabled={editorSaving} onChange={setClassChange} onSave={async change=>{if(saveInFlight.current)return false;saveInFlight.current=true;setEditorSaving(true);try{return await onSaveClass(change);}finally{saveInFlight.current=false;setEditorSaving(false);}}}/>:<p>A administração permanente está disponível nas aulas de uma turma cadastrada.</p>}
        </section>
        </fieldset></div>
        {exitPrompt?<div className={styles.lessonExitPrompt} role="alertdialog" aria-label="Edições não salvas"><strong>Há alterações não salvas.</strong><p>{classChange?"Salvar inclui a alteração permanente da turma, após confirmação.":"Escolha como deseja sair da aula."}</p><div><button disabled={editorSaving} onClick={()=>void saveDraft(true)}>Salvar e sair</button><button disabled={editorSaving} onClick={onClose}>Descartar e sair</button><button disabled={editorSaving} onClick={()=>setExitPrompt(false)}>Continuar editando</button></div></div>:null}
        {notice?<p className={styles.lessonNotice} role="status">{notice}</p>:null}
        <div className={styles.modalActions}>
          <button disabled={editorSaving} onClick={requestClose}>Cancelar</button>
          <button
            className={styles.primary}
            disabled={editorSaving||!cancellationReasonValid||(hasReplacementRoster&&draft.status==="COMPLETED"&&!replacementRosterIsValid(draft))}
            onClick={()=>void saveDraft()}
          >
            Salvar aula
          </button>
        </div>
      </section>
      {balanceStudent&&data?<KidsReplacementOperationSummary key={balanceStudent} data={data} studentTarget={balanceStudent} onCloseDetail={closeBalance}/>:null}
    </div>
  );
}

function ClassEditor({
  group,
  lessons,
  semesterStart,
  semesterEnd,
  onClose,
  onSave,
  onOpenLesson,
}: {
  group: KidsClass;
  lessons: KidsLesson[];
  semesterStart: string;
  semesterEnd: string;
  onClose: () => void;
  onSave: (next: KidsClass) => void;
  onOpenLesson: (id:string) => void;
}) {
  const [draft, setDraft] = useState({
    ...group,
    students: group.students.map((item) => ({
      ...item,
      startDate: item.startDate || semesterStart,
    })),
  });
  const [name, setName] = useState("");
  const [startDate, setStartDate] = useState(kidsInRecess(kidsSemesterDay())?KIDS_RETURN:semesterStart);
  const [lessonSummary,setLessonSummary]=useState<"COMPLETED"|"CANCELLED"|null>(null);
  const classLessons=lessons
    .filter(lesson=>lesson.classId===group.id&&lesson.kind!=="REPLACEMENT"&&lesson.date>=semesterStart&&lesson.date<=semesterEnd)
    .sort((a,b)=>a.date.localeCompare(b.date));
  const plannedLessons=classLessons.filter(lesson=>lesson.status!=="HOLIDAY");
  const completedLessons=plannedLessons.filter(lesson=>lesson.status==="COMPLETED");
  const cancelledLessons=plannedLessons.filter(lesson=>lesson.status==="CANCELLED");
  const summaryLessons=lessonSummary==="COMPLETED"?completedLessons:lessonSummary==="CANCELLED"?cancelledLessons:[];
  function add() {
    const clean = name.trim();
    if (!clean) return;
    setDraft((current) => ({
      ...current,
      students: [
        ...current.students,
        {
          id: `kid-${crypto.randomUUID()}`,
          name: clean,
          active: true,
          startDate,
        },
      ].sort((a, b) => localeCompare(a.name, b.name)),
    }));
    setName("");
  }
  return (
    <div className={styles.modalBackdrop}>
      <section className={styles.modal}>
        <div className={styles.modalHead}>
          <div>
            <CategoryDot category={draft.category} />
            <h2>Editar turma</h2>
            <p>{draft.name}</p>
          </div>
          <button onClick={onClose}>×</button>
        </div>
        <div className={styles.classSemesterSummary}>
          <button type="button" onClick={()=>setLessonSummary(current=>current==="COMPLETED"?null:"COMPLETED")} className={lessonSummary==="COMPLETED"?styles.classSemesterActive:""}>
            <strong>{completedLessons.length}</strong>
            <span>Aulas realizadas</span>
          </button>
          <button type="button" onClick={()=>setLessonSummary(current=>current==="CANCELLED"?null:"CANCELLED")} className={lessonSummary==="CANCELLED"?styles.classSemesterActive:""}>
            <strong>{cancelledLessons.length}</strong>
            <span>Aulas canceladas</span>
          </button>
          <div>
            <strong>{plannedLessons.length}</strong>
            <span>Aulas previstas</span>
          </div>
        </div>
        {lessonSummary?<div className={styles.classLessonHistory}>
          <div className={styles.classLessonHistoryHead}><strong>{lessonSummary==="COMPLETED"?"Aulas realizadas":"Aulas canceladas"} no semestre</strong><button type="button" onClick={()=>setLessonSummary(null)}>Fechar lista</button></div>
          {summaryLessons.length?summaryLessons.map(lesson=><button type="button" key={lesson.id} onClick={()=>onOpenLesson(lesson.id)}>
            <span>{formatDate(lesson.date)}</span>
            <small>{statusLabel[lesson.status]}{lesson.status==="CANCELLED"&&cancelReasonText(lesson)?` · ${cancelReasonText(lesson)}`:""}{lesson.theme?` · ${lesson.theme}`:""}</small>
            <b>Abrir</b>
          </button>):<p>Nenhuma aula nesta situação.</p>}
        </div>:null}
        <div className={styles.formGrid}>
          <label>
            Nome da turma
            <input
              value={draft.name}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  name: event.target.value,
                }))
              }
            />
          </label>
          <label>
            Professor
            <input
              value={draft.teacher}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  teacher: event.target.value,
                }))
              }
            />
          </label>
          <label>
            Dia
            <select
              value={draft.weekday}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  weekday: Number(event.target.value),
                }))
              }
            >
              {weekdayLabel.map((label, index) => (
                <option value={index} key={label}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Horário
            <input
              type="time"
              value={draft.startTime}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  startTime: event.target.value,
                }))
              }
            />
          </label>
          <label>
            Categoria
            <select
              value={draft.category}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  category: event.target.value as KidsCategory,
                }))
              }
            >
              {Object.entries(categoryLabel).map(([value, label]) => (
                <option value={value} key={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <h3>Crianças</h3>
        <div className={styles.studentEdit}>
          {draft.students.filter((student) => student.active).map((student) => (
            <div key={student.id}>
              <input
                value={student.name}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    students: current.students.map((item) =>
                      item.id === student.id
                        ? { ...item, name: event.target.value }
                        : item,
                    ),
                  }))
                }
              />
              <input
                aria-label={`Início de ${student.name}`}
                title="Início na turma"
                type="date"
                min={semesterStart}
                value={student.startDate || semesterStart}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    students: current.students.map((item) =>
                      item.id === student.id
                        ? { ...item, startDate: event.target.value }
                        : item,
                    ),
                  }))
                }
              />
              <label>
                <input
                  type="checkbox"
                  checked={student.active}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      students: current.students.map((item) =>
                        item.id === student.id
                          ? { ...item, active: event.target.checked }
                          : item,
                      ),
                    }))
                  }
                />{" "}
                Ativo
              </label>
            </div>
          ))}
        </div>
        <div className={styles.addStudent}>
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Nome da criança"
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                add();
              }
            }}
          />
          <label>
            Início na turma
            <input
              type="date"
              min={semesterStart}
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
            />
          </label>
          <button onClick={add}>+ Adicionar</button>
        </div>
        <div className={styles.modalActions}>
          <button onClick={onClose}>Cancelar</button>
          <button
            className={styles.primary}
            onClick={() =>
              onSave({
                ...draft,
                name: kidsClassName(
                  draft.category,
                  draft.weekday,
                  draft.startTime,
                ),
                updatedAt: new Date().toISOString(),
              })
            }
          >
            Salvar turma
          </button>
        </div>
      </section>
    </div>
  );
}

function StudentEditor({
  phone,
  studentId,
  data,
  classes,
  lessons,
  replacements,
  semesterStart,
  onClose,
  onOpenClass,
  onSave,
}: {
  phone?: boolean;
  studentId: string;
  data: KidsData;
  classes: KidsClass[];
  lessons: KidsLesson[];
  replacements: KidsReplacement[];
  semesterStart: string;
  onClose: () => void;
  onOpenClass: (id: string) => void;
  onSave: (classes: KidsClass[]) => void;
}) {
  const [draft, setDraft] = useState(
    classes.map((group) => ({
      ...group,
      students: group.students.map((student) => ({ ...student })),
    })),
  );
  const source = classes
    .flatMap((group) => group.students)
    .sort((a,b)=>Number(b.active)-Number(a.active))
    .find((student) => student.id === studentId);
  const [profile, setProfile] = useState<KidsStudent>({
    ...source!,
    name: source?.name || "",
  });
  const [historyFilter,setHistoryFilter]=useState<"present"|"absent"|"pending"|"replaced"|"cancelled"|null>(null);
  useEffect(()=>{
    const saved=window.history.state?.dmpKidsHistoryFilter;
    if(saved?.studentId===studentId&&saved?.start===data.semesterStart&&saved?.end===data.semesterEnd&&["present","absent","pending","replaced","cancelled"].includes(saved?.filter))setHistoryFilter(saved.filter);
    else setHistoryFilter(null);
  },[studentId,data.semesterStart,data.semesterEnd]);
  useEffect(()=>{
    window.history.replaceState({...window.history.state,dmpKidsHistoryFilter:{studentId,start:data.semesterStart,end:data.semesterEnd,filter:historyFilter}},"",window.location.href);
  },[historyFilter,studentId,data.semesterStart,data.semesterEnd]);
  const [newClassId, setNewClassId] = useState("");
  const [newStartDate, setNewStartDate] = useState(kidsInRecess(kidsSemesterDay())?KIDS_RETURN:semesterStart);
  const memberships = draft.filter((group) =>
    group.students.some(
      (student) => student.id === studentId && student.active,
    ),
  );
  const available = draft.filter(
    (group) =>
      !group.students.some(
        (student) => student.id === studentId && student.active,
      ),
  );
  function patchMembership(
    groupId: string,
    patch: { startDate?: string; active?: boolean },
  ) {
    setDraft((current) =>
      current.map((group) =>
        group.id === groupId
          ? {
              ...group,
              students: group.students.map((student) =>
                student.id === studentId ? { ...student, ...patch } : student,
              ),
            }
          : group,
      ),
    );
  }
  function addMembership() {
    if (!newClassId || !source) return;
    setDraft((current) =>
      current.map((group) => {
        if (group.id !== newClassId) return group;
        const existing = group.students.find(
          (student) => student.id === studentId,
        );
        return {
          ...group,
          students: existing
            ? group.students.map((student) =>
                student.id === studentId
                  ? {
                      ...student,
                      ...profile,
                      startDate: newStartDate,
                      active: true,
                    }
                  : student,
              )
            : [
                ...group.students,
                {
                  ...source,
                  ...profile,
                  startDate: newStartDate,
                  active: true,
                },
              ].sort((a, b) => localeCompare(a.name, b.name)),
        };
      }),
    );
    setNewClassId("");
  }
  function save() {
    const updated = draft.map((group) => ({
      ...group,
      students: group.students.map((student) =>
        student.id === studentId
          ? {
              ...student,
              ...profile,
              name: profile.name.trim() || student.name,
              startDate:student.startDate,
              active:profile.active ? student.active : false,
            }
          : student,
      ),
      updatedAt: new Date().toISOString(),
    }));
    onSave(updated);
  }
  async function pickContact(target: "father" | "mother") {
    const nav = navigator as Navigator & {
      contacts?: {
        select: (
          fields: string[],
          options: { multiple: boolean },
        ) => Promise<Array<{ name?: string[]; tel?: string[] }>>;
      };
    };
    if (!nav.contacts?.select) {
      alert(
        "Neste aparelho, use o preenchimento manual ou importe pelo arquivo de contatos.",
      );
      return;
    }
    try {
      const selected = await nav.contacts.select(["name", "tel"], {
        multiple: false,
      });
      const contact = selected[0];
      if (!contact) return;
      setProfile((current) => ({
        ...current,
        [`${target}Name`]:
          contact.name?.[0] || current[`${target}Name` as keyof KidsStudent],
        [`${target}Phone`]:
          contact.tel?.[0] || current[`${target}Phone` as keyof KidsStudent],
      }));
    } catch {}
  }
  const studentHistory=kidsStudentHistory({...data,classes:draft},studentId);
  const {present,absent}=studentHistory.metrics;
  const historyItems=[
    ...draft.filter(group=>group.students.some(student=>student.id===studentId)).map(group=>{
      const member=group.students.find(student=>student.id===studentId)!;
      return {indicator:undefined,date:member.startDate||semesterStart,type:"Turma",title:`Entrada em ${group.name}`,detail:`Bola ${categoryLabel[group.category]} · ${weekdayLabel[group.weekday]}, ${group.startTime}${member.active?"":" · turma anterior/inativa"}`};
    }),
    ...studentHistory.rows,
  ].filter(item=>matchesHistoryFilter(item,historyFilter)&&item.date>=data.semesterStart&&item.date<=data.semesterEnd).sort((a,b)=>b.date.localeCompare(a.date));
  function printStudentReport() {
    printReport(buildReport({ ...data, classes: draft }, "student", studentId));
  }
  const fields=(<>
        <div className={styles.formGrid}>
          {phone&&<h3>Identificação</h3>}
          <label>
            Nome da criança
            <input
              value={profile.name}
              onChange={(event) =>
                setProfile((current) => ({
                  ...current,
                  name: event.target.value,
                }))
              }
            />
          </label>
          <label>
            Data de nascimento
            {profile.birthDate ? (
              <small>Idade atual: {ageFromBirth(profile.birthDate)} anos</small>
            ) : null}
            <input
              type="date"
              value={profile.birthDate || ""}
              onChange={(event) =>
                setProfile((current) => ({
                  ...current,
                  birthDate: event.target.value,
                }))
              }
            />
          </label>
          <label>
            Situação do cadastro
            <select value={profile.active?"ACTIVE":"INACTIVE"} onChange={event=>setProfile(current=>({...current,active:event.target.value==="ACTIVE"}))}>
              <option value="ACTIVE">Aluno ativo</option>
              <option value="INACTIVE">Aluno inativo</option>
            </select>
            <small>Ao inativar, a criança sai de todas as turmas e chamadas futuras, sem apagar o histórico.</small>
          </label>
          {phone&&<h3>Responsáveis</h3>}
          <label>
            Nome do pai
            <input
              value={profile.fatherName || ""}
              onChange={(event) =>
                setProfile((current) => ({
                  ...current,
                  fatherName: event.target.value,
                }))
              }
            />
            <button onClick={() => void pickContact("father")}>
              Buscar nos contatos
            </button>
          </label>
          <label>
            Telefone do pai
            <input
              type="tel"
              value={profile.fatherPhone || ""}
              onChange={(event) =>
                setProfile((current) => ({
                  ...current,
                  fatherPhone: event.target.value,
                }))
              }
            />
            {profile.fatherPhone ? (()=>{const wa=whatsappNumber(profile.fatherPhone);return (
              <span>
                <a href={`tel:${profile.fatherPhone}`}>Ligar</a>
                {wa.href?<> · <a href={wa.href} target="_blank" rel="noreferrer">WhatsApp</a></>:null}
                {wa.missingDdd?<> · Falta o DDD para usar o WhatsApp.</>:null}
              </span>
            );})() : null}
          </label>
          <label>
            Nome da mãe
            <input
              value={profile.motherName || ""}
              onChange={(event) =>
                setProfile((current) => ({
                  ...current,
                  motherName: event.target.value,
                }))
              }
            />
            <button onClick={() => void pickContact("mother")}>
              Buscar nos contatos
            </button>
          </label>
          <label>
            Telefone da mãe
            <input
              type="tel"
              value={profile.motherPhone || ""}
              onChange={(event) =>
                setProfile((current) => ({
                  ...current,
                  motherPhone: event.target.value,
                }))
              }
            />
            {profile.motherPhone ? (()=>{const wa=whatsappNumber(profile.motherPhone);return (
              <span>
                <a href={`tel:${profile.motherPhone}`}>Ligar</a>
                {wa.href?<> · <a href={wa.href} target="_blank" rel="noreferrer">WhatsApp</a></>:null}
                {wa.missingDdd?<> · Falta o DDD para usar o WhatsApp.</>:null}
              </span>
            );})() : null}
          </label>
          {phone&&<h3>Mensalidade</h3>}
          <label>
            Valor mensal
            <input
              type="number"
              min="0"
              step="0.01"
              value={profile.monthlyAmount || ""}
              onChange={(event) =>
                setProfile((current) => ({
                  ...current,
                  monthlyAmount: Number(event.target.value) || undefined,
                }))
              }
            />
            <small>{new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"}).format(profile.monthlyAmount||0)}</small>
          </label>
          <label>
            Dia do vencimento
            <input
              type="number"
              min="1"
              max="31"
              value={profile.dueDay || ""}
              onChange={(event) =>
                setProfile((current) => ({
                  ...current,
                  dueDay: Number(event.target.value) || undefined,
                }))
              }
            />
          </label>
          <label>
            Forma de cobrança
            <select
              value={profile.billingMode || "RECURRING"}
              onChange={(event) =>
                setProfile((current) => ({
                  ...current,
                  billingMode: event.target.value as KidsStudent["billingMode"],
                }))
              }
            >
              <option value="ONE_TIME">Uma parcela</option>
              <option value="RECURRING">Recorrente</option>
              <option value="INSTALLMENTS">Parcelado</option>
            </select>
          </label>
          {profile.billingMode === "ONE_TIME" ? (
            <label>
              Mês em que a parcela única foi paga
              <input
                type="month"
                value={profile.oneTimePaymentCompetence || ""}
                onChange={(event) =>
                  setProfile((current) => ({
                    ...current,
                    oneTimePaymentCompetence: event.target.value || undefined,
                  }))
                }
              />
              <small>Somente informativo. Não cria nem renova cobrança.</small>
            </label>
          ) : null}
          {profile.billingMode === "INSTALLMENTS" ? (
            <label>
              Quantidade de parcelas
              <input
                type="number"
                min="1"
                value={profile.installmentCount || ""}
                onChange={(event) =>
                  setProfile((current) => ({
                    ...current,
                    installmentCount: Number(event.target.value) || undefined,
                  }))
                }
              />
            </label>
          ) : null}
          <label>
            Observações
            <textarea
              rows={3}
              value={profile.notes || ""}
              onChange={(event) =>
                setProfile((current) => ({
                  ...current,
                  notes: event.target.value,
                }))
              }
            />
          </label>
        </div>
        <section className={styles.studentHistory}>
          <div className={styles.studentHistoryHead}>
            <div>
              <h3>Histórico da criança</h3>
              <p>Linha do tempo do semestre com turmas, aulas, faltas e reposições.</p>
            </div>
            <span>{historyItems.length} registros</span>
          </div>
          <div className={styles.studentHistoryMetrics}>
            {([ ["present","Presenças",present], ["absent","Faltas",absent], ["pending","Reposições pendentes",studentHistory.metrics.pending], ["replaced","Reposições com presença",studentHistory.metrics.replaced], ["cancelled","Cancelamentos",studentHistory.metrics.cancelled] ] as const).map(([key,label,value])=><button type="button" key={key} aria-pressed={historyFilter===key} onClick={()=>setHistoryFilter(current=>current===key?null:key)}><small>{label}</small><strong>{value}</strong></button>)}
          </div>
          <button type="button" aria-pressed={!historyFilter} onClick={()=>setHistoryFilter(null)}>Todos / Histórico completo</button>
          {profile.notes?.trim()?<div className={styles.studentHistoryNote}><strong>Observação atual</strong><p>{profile.notes}</p></div>:null}
          <div className={styles.timeline}>
            {historyItems.length?historyItems.map((item,index)=><article key={`${item.type}-${item.date}-${index}`}>
              <time>{formatDate(item.date)}</time>
              <span className={styles.timelineDot}/>
              <div><small>{item.type}</small><strong>{item.title}</strong><p>{item.detail}</p></div>
            </article>):<p>Nenhum registro disponível neste filtro e semestre.</p>}
          </div>
        </section>
        <KidsStudentReplacementBalance data={{ ...data, classes: draft }} studentId={studentId} />
        <h3>Turmas da criança</h3>
        <div className={styles.enrollmentList}>
          {memberships.map((group) => {
            const student = group.students.find(
              (item) => item.id === studentId,
            )!;
            return (
              <article key={group.id}>
                <CategoryDot category={group.category} />
                <span>
                  <strong>{group.name}</strong>
                  <small>
                    {weekdayLabel[group.weekday]}, {group.startTime} · Bola{" "}
                    {categoryLabel[group.category]}
                  </small>
                </span>
                <label>
                  Início
                  <input
                    type="date"
                    min={semesterStart}
                    value={student.startDate || semesterStart}
                    onChange={(event) =>
                      patchMembership(group.id, {
                        startDate: event.target.value,
                      })
                    }
                  />
                </label>
                <button onClick={() => onOpenClass(group.id)}>
                  Abrir turma
                </button>
                <button
                  className={styles.removeEnrollment}
                  onClick={() => {
                    if (confirm(`Retirar ${profile.name} de ${group.name}?`))
                      patchMembership(group.id, { active: false });
                  }}
                >
                  Retirar
                </button>
              </article>
            );
          })}
        </div>
        {available.length ? (
          <div className={styles.addEnrollment}>
            <h3>Adicionar em outra turma</h3>
            <select
              value={newClassId}
              onChange={(event) => setNewClassId(event.target.value)}
            >
              <option value="">Selecione a turma</option>
              {available.map((group) => (
                <option key={group.id} value={group.id}>
                  {group.name}
                </option>
              ))}
            </select>
            <label>
              Início na turma
              <input
                type="date"
                min={semesterStart}
                value={newStartDate}
                onChange={(event) => setNewStartDate(event.target.value)}
              />
            </label>
            <button onClick={addMembership} disabled={!newClassId}>
              + Adicionar turma
            </button>
          </div>
        ) : null}
  </>);
  return (
    <div className={styles.modalBackdrop}>
      <section className={styles.modal}>
        <div className={styles.modalHead}>
          <div>
            <span className={styles.categoryDots}>
              {memberships.map((group) => (
                <CategoryDot key={group.id} category={group.category} />
              ))}
            </span>
            <h2>Dados da criança</h2>
            <p>
              {memberships.length} turma{memberships.length === 1 ? "" : "s"} ·{" "}
              {present} presenças · {absent} faltas
            </p>
            <button onClick={printStudentReport}>
              🖨️ Baixar relatório PDF
            </button>
          </div>
          <button onClick={onClose}>×</button>
        </div>
        {phone?<div className="m53-childbody">{fields}</div>:fields}
        <div className={styles.modalActions}>
          <button onClick={onClose}>Cancelar</button>
          <button className={styles.primary} onClick={save}>
            Salvar criança
          </button>
        </div>
      </section>
    </div>
  );
}

function Reports({
  desktop, data, historical=false,
  kind,
  setKind,
  reportId,
  setReportId,
  financeData,
}: {
  desktop?:boolean; data: KidsData; historical?:boolean;
  kind: "student" | "class" | "financial";
  setKind: (value: "student" | "class" | "financial") => void;
  reportId: string;
  setReportId: (value: string) => void;
  financeData: FinanceData | null;
}) {
  const students = useMemo(() => {
    const map = new Map<string, string>();
    data.classes.forEach((group) => {
      if(historical)group.history?.forEach(h=>h.value.students.forEach(s=>map.set(s.id,s.name)));
      group.students.filter(item=>historical||item.active).forEach(item=>map.set(item.id,item.name));
    });
    if(historical)for(const row of data.externalReplacements||[])if(!map.has(row.studentId))map.set(row.studentId,row.studentName);
    return [...map].sort((a, b) => localeCompare(a[1], b[1]));
  }, [data.classes,data.externalReplacements,historical]);
  const options =
    kind === "student"
      ? students
      : kind === "class"
        ? data.classes
            .map((item) => [item.id, item.name] as [string, string])
            .sort((a, b) => localeCompare(a[1], b[1]))
        : [];
  const selected = reportId || options[0]?.[0] || "";
  const report = kind==="financial"
    ? buildKidsFinancialReport(data,financeData)
    : buildReport(data,kind,selected);
  const individual=kind==="student"&&report.layout==="kids-student"&&options.some(([id])=>id===selected);
  const contacts=individual&&!historical?data.classes.flatMap(g=>g.students.filter(s=>s.id===selected&&s.active).flatMap(s=>[
    {label:s.motherName||"Mãe",phone:s.motherPhone},{label:s.fatherName||"Pai",phone:s.fatherPhone}
  ].filter((c,i)=>c.phone||(i?s.fatherName:s.motherName)))).filter((c,i,a)=>i===a.findIndex(x=>x.label===c.label&&x.phone===c.phone)):[];
  function print() {
    printReport(report);
  }
  async function share() {
    if (navigator.share) {
      await navigator.share({ title: report.title, text: report.text });
    } else print();
  }
  return (
    <section className={styles.panel}>
      <div className={styles.panelHead}>
        <div>
          <h2>Relatórios</h2>
          <p>Relatórios profissionais com a identidade CT DS Tennis.</p>
        </div>
      </div>
      <div className={individual?styles.reportToolbar+" "+png59.actions:styles.reportToolbar}>
        <select
          value={kind}
          onChange={(event) => {
            setKind(event.target.value as "student" | "class" | "financial");
            setReportId("");
          }}
        >
          <option value="student">Relatório individual</option>
          <option value="class">Relatório da turma</option>
          {historical?null:<option value="financial">Conferência financeira Kids</option>}
        </select>
        {kind!=="financial"?<select
          value={selected}
          onChange={(event) => setReportId(event.target.value)}
        >
          {options.map(([id, name]) => (
            <option value={id} key={id}>
              {name}
            </option>
          ))}
        </select>:null}
        <button onClick={print}>Imprimir / PDF</button>
        <button className={styles.primary} onClick={() => void share()}>
          Compartilhar
        </button>
        {individual?<KidsImage59 semester={semesterLabel(data)} key={JSON.stringify([selected,report.subtitle,report.title,report.body,contacts])} title={report.title} period={report.subtitle} contacts={contacts} html={kidsStudentReportDocument(report,typeof window==="undefined"?"":location.origin)}/>:null}
      </div>
      {desktop?<div className="ksplit52 print"><article className={styles.report}><h2>{report.title}</h2><p>{report.subtitle}</p><div dangerouslySetInnerHTML={{__html:report.body}}/></article><KidsPreview52 html={reportHtml(report)}/></div>:<article className={styles.report}>
        <img src="/logo-ctds.png" alt="CT DS Tennis" />
        <h2>{report.title}</h2>
        <p>{report.subtitle}</p>
        <div dangerouslySetInnerHTML={{ __html: report.body }} />
      </article>}
    </section>
  );
}

type Report = { title: string; subtitle: string; body: string; text: string; layout?: "kids-student" };
function buildKidsFinancialReport(data:KidsData,finance:FinanceData|null):Report{
  const competence=finance?.currentCompetence||currentMonth();
  const monthEntries=(finance?.dsKids||[]).filter(item=>item.competence===competence);
  const entries=monthEntries.filter(item=>!item.excludedFromTotals&&!!item.studentId);
  const pendingEntries=monthEntries.filter(item=>item.excludedFromTotals||!item.studentId);
  const profiles=new Map<string,{student:KidsStudent;groups:KidsClass[]}>();

  for(const group of data.classes){
    for(const student of group.students){
      if(!student.active)continue;
      const current=profiles.get(student.id);
      if(current)current.groups.push(group);
      else profiles.set(student.id,{student,groups:[group]});
    }
  }

  const used=new Set<string>();
  const money=new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"});

  const rows=[...profiles.values()]
    .sort((a,b)=>localeCompare(a.student.name,b.student.name))
    .map(({student,groups})=>{
      const entry=
        entries.find(item=>item.studentId===student.id) ||
        entries.find(item=>normalizeName(item.studentName)===normalizeName(student.name));

      if(entry)used.add(entry.id);

      const classNames=groups
        .map(group=>group.name)
        .filter((value,index,array)=>array.indexOf(value)===index);

      return {
        name:student.name,
        classes:classNames,
        amount:entry?.amount??0,
        hasEntry:Boolean(entry),
      };
    });

  const orphan=pendingEntries.filter(item=>!used.has(item.id));

  // Exatamente a mesma fonte do Kids bruto:
  // apenas registros vinculados e válidos.
  const total=entries.reduce((sum,item)=>sum+item.amount,0);

  const htmlRows=rows.map(row=>
    `<tr><td>${escapeHtml(row.name)}</td><td>${escapeHtml(row.classes.join(" · ")||"—")}${row.hasEntry?"":" · ⚠ Sem lançamento financeiro"}</td><td>${row.classes.length}</td><td>${money.format(row.amount)}</td></tr>`
  ).join("");

  const orphanRows=orphan.map(item=>
    `<tr><td>⚠ ${escapeHtml(item.studentName)}</td><td>Fora do total · registro preservado para auditoria</td><td>0</td><td>${money.format(item.amount)}</td></tr>`
  ).join("");

  const label=new Date(`${competence}-01T12:00:00`).toLocaleDateString("pt-BR",{month:"long",year:"numeric"});

  const body=`<div class="metrics"><b>${rows.length}<small>Crianças ativas</small></b><b>${money.format(total)}<small>Total do mês</small></b><b>${orphan.length}<small>Registros fora do total</small></b></div><table><thead><tr><th>Aluno</th><th>Turma(s)</th><th>Qtd. turmas</th><th>Valor no mês</th></tr></thead><tbody>${htmlRows}${orphanRows}</tbody><tfoot><tr><th colspan="3">TOTAL — igual ao Kids bruto</th><th>${money.format(total)}</th></tr></tfoot></table>`;

  const text=[
    `Conferência Kids — ${label}`,
    ...rows.map(row=>`${row.name} · ${row.classes.length} turma(s) · ${money.format(row.amount)}${row.hasEntry?"":" · SEM LANÇAMENTO FINANCEIRO"}`),
    ...orphan.map(item=>`FORA DO TOTAL / AUDITORIA: ${item.studentName} · ${money.format(item.amount)}`),
    `TOTAL / KIDS BRUTO: ${money.format(total)}`,
  ].join("\n");

  return {title:"Conferência financeira Kids",subtitle:`Competência: ${label}`,body,text};
}
function kidsReplacementBalanceReportHtml(balance: KidsReplacementBalance) {
  const due = balance.events.filter((item) => item.type === "DUE");
  const replaced = balance.events.filter((item) => item.type === "REPLACED");
  const renderRows = (items: typeof balance.events) => items.length
    ? items.map((item) => `<li><b>${formatDate(item.date)}</b> — ${escapeHtml(item.className)} · ${escapeHtml(item.label)}</li>`).join("")
    : "<li>Nenhum registro.</li>";
  return `<h3>Saldo de reposições</h3><div class="metrics"><b>${balance.due}<small>Aulas a repor</small></b><b>${balance.replaced}<small>Aulas repostas</small></b><b>${kidsBalanceSigned(balance.balance)}<small>Saldo</small></b></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:18px"><div><h4>A repor</h4><ul>${renderRows(due)}</ul></div><div><h4>Repostas</h4><ul>${renderRows(replaced)}</ul></div></div>`;
}

// DMP_KIDS_SALDO_REPOSICOES_20260917
// DMP_KIDS_VISUAL_REPOSICOES_V2_20260917
// DMP_KIDS_CORRECAO_PAINEL_ORDEM_V4_20260917
// DMP_KIDS_REPOSICAO_INDIVIDUAL_SALDO_V6_20260917
// DMP_KIDS_SELECAO_NIVEL_CORES_V7_20260917
// DMP_KIDS_VISAO_REAL_REPOSICOES_V8_20260917
function buildReport(
  data: KidsData,
  kind: "student" | "class",
  id: string,
): Report {
  data=kidsPeriodReport(data);
  if (kind === "class") {
    const group = data.classes.find((item) => item.id === id);
    if (!group) return { title: "Relatório", subtitle: "", body: "", text: "" };
    const lessons = data.lessons.filter((item) => item.classId === id);
    const completed = lessons.filter(
      (item) =>
        item.status === "COMPLETED" ||
        (item.status === "SCHEDULED" && lessonHasPassed(item, [group])),
    );
    const cancelled = lessons.filter((item) => item.status === "CANCELLED");
    const holiday = lessons.filter((item) => item.status === "HOLIDAY");
    const rows = group.students
      .filter((item) => item.active)
      .sort((a, b) => localeCompare(a.name, b.name))
      .map((student) => {
        const eligibleLessons = completed.filter(
          item=>{
            if(item.kind==="REPLACEMENT")return item.replacementStudentIds?.includes(student.id);
            const member=kidsLessonClass(data,item)?.students.find(s=>s.id===student.id);
            return Boolean(item.attendance[student.id]||(member?.active&&(!member.startDate||member.startDate<=item.date)));
          },
        );
        const present = eligibleLessons.filter(
          (item) => item.attendance[student.id] !== "ABSENT",
        ).length;
        const absent = eligibleLessons.filter(
          (item) => item.attendance[student.id] === "ABSENT",
        ).length;
        const rate =
          present + absent
            ? Math.round((present / (present + absent)) * 100)
            : 0;
        return `<tr><td>${escapeHtml(student.name)}</td><td>${present}</td><td>${absent}</td><td>${rate}%</td></tr>`;
      })
      .join("");
    const history = lessons
      .filter((item) => item.date <= localDate())
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((item) => `<li><b>${formatDate(item.date)}</b> — ${item.status === "SCHEDULED" && lessonHasPassed(item, [group]) ? "Realizada" : statusLabel[item.status]}${item.theme ? ` — ${escapeHtml(item.theme)}` : ""}</li>`)
      .join("");
    const classReplacementBalance = computeKidsClassReplacementBalance(data, id);
    const baseBody = `<div class="metrics"><b>${completed.length}<small>Aulas realizadas</small></b><b>${cancelled.length}<small>Canceladas</small></b><b>${holiday.length}<small>Feriados</small></b><b>${lessons.filter((item) => item.replacementStatus === "COMPLETED").length}<small>Reposições</small></b></div><table><thead><tr><th>Aluno</th><th>Presenças</th><th>Faltas</th><th>Frequência</th></tr></thead><tbody>${rows}</tbody></table><h3>Histórico das aulas</h3><ul>${history || "<li>Nenhuma aula no período.</li>"}</ul>`;
    const body = `${kidsReplacementBalanceReportHtml(classReplacementBalance)}${baseBody}`;
    return {
      title: group.name,
      subtitle: `Bola ${categoryLabel[group.category]} · ${weekdayLabel[group.weekday]}, ${group.startTime} · ${formatDate(data.semesterStart)} a ${formatDate(data.semesterEnd)}`,
      body,
      text: `${group.name}: ${completed.length} aulas dadas, ${cancelled.length} canceladas e ${holiday.length} feriados.`,
    };
  }
  const occurrences = data.classes.flatMap((group) =>
    group.students
      .filter((student) => student.id === id)
      .map((student) => ({ group, student })),
  );
  const name = occurrences[0]?.student.name ||
    data.classes.flatMap(group=>group.history?.flatMap(entry=>entry.value.students)||[]).find(student=>student.id===id)?.name ||
    data.externalReplacements?.find(entry=>entry.studentId===id)?.studentName || "Aluno";
  const history=kidsStudentHistory(data,id);
  const {present,absent,cancelled,pending,replaced}=history.metrics;
  const rate=present+absent?Math.round(present/(present+absent)*100):0;
  const studentReplacementBalance = computeKidsStudentReplacementBalance(data, id);
  const body = kidsStudentReportBody(data,studentReplacementBalance,{present,absent,cancelled,rate,replaced,pending},occurrences.map(item=>item.group));
  return {
    layout: "kids-student",
    title: `Relatório de ${name}`,
    subtitle: `Período: ${formatDate(data.semesterStart)} a ${formatDate(data.semesterEnd)}`,
    body,
    text: `${name}: ${present} presenças, ${absent} faltas, ${cancelled} aulas canceladas e ${rate}% de frequência.`,
  };
}
function reportHtml(report: Report) {
  if(report.layout==="kids-student")return kidsStudentReportDocument(report,location.origin);
  return `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(report.title)}</title><style>body{font-family:Arial,sans-serif;color:#173d37;max-width:850px;margin:30px auto;padding:24px}header{display:flex;justify-content:space-between;border-bottom:4px solid #ef7d00;padding-bottom:18px}img{width:160px;object-fit:contain;background:#fff}h1{margin:0}.teacher{font-weight:700;color:#ef7d00}.metrics{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:28px 0}.metrics b{border:1px solid #ddd;border-radius:14px;padding:18px;font-size:24px}.metrics small{display:block;font-size:12px;color:#666;margin-top:5px}table{border-collapse:collapse;width:100%}th,td{text-align:left;padding:10px;border-bottom:1px solid #ddd}@media print{body{margin:0}}</style></head><body><header><div><h1>${escapeHtml(report.title)}</h1><p>${escapeHtml(report.subtitle)}</p><p class="teacher">Professor Danilo Modesto</p></div><img src="${location.origin}/logo-ctds.png"></header><main>${report.body || "<p>Nenhum dado disponível para este relatório.</p>"}</main></body></html>`;
}
function printReport(report: Report) {
  const win = window.open("", "_blank", "width=900,height=900");
  if (!win) return;
  win.document.open();
  win.document.write(reportHtml(report));
  win.document.close();
  const run = () => {
    if(report.layout==="kids-student")(win as Window & {dmpPrepareStudentPrint?:()=>boolean}).dmpPrepareStudentPrint?.();
    win.focus();
    win.print();
  };
  if (win.document.readyState === "complete") setTimeout(run, 350);
  else win.addEventListener("load", () => setTimeout(run, 200), { once: true });
}
function escapeHtml(value: string) {
  return value.replace(
    /[&<>"']/g,
    (char) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;",
      })[char]!,
  );
}
function localDate() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}
function lessonHasPassed(lesson: KidsLesson, classes: KidsClass[]) {
  const group = kidsLessonClass({classes},lesson);
  if (!group) return lesson.date < localDate();
  return new Date(`${lesson.date}T${group.endTime || group.startTime}:00`).getTime() <= Date.now();
}
function replacementLessonHasPassed(lesson:KidsLesson,classes:KidsClass[]){
  if(lesson.status==="COMPLETED")return true;
  if(lesson.status!=="SCHEDULED")return false;
  const group=classes.find(item=>item.id===lesson.classId);
  const end=lesson.replacementEndTime||lesson.replacementStartTime||group?.endTime||group?.startTime||"23:59";
  return new Date(`${lesson.date}T${end}:00`).getTime()<=Date.now();
}
function mergeFinanceProfiles(kids: KidsData, finance: FinanceData): KidsData {
  const normalize = (value: string) =>
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");
  const entries = finance.dsKids.filter(
    (item) => item.competence === finance.currentCompetence && !item.excludedFromTotals,
  );
  return {
    ...kids,
    classes: kids.classes.map((group) => ({
      ...group,
      students: group.students.map((student) => {
        if (student.monthlyAmount !== undefined) return student;
        const entry = entries.find(
          (item) => item.studentId===student.id || normalize(item.studentName) === normalize(student.name),
        );
        if (!entry) return student;
        return {
          ...student,
          monthlyAmount: entry.amount,
          dueDay: entry.dueDay || undefined,
          billingMode:
            entry.billingMode === "SINGLE"
              ? "ONE_TIME"
              : entry.billingMode === "INSTALLMENT"
                ? "INSTALLMENTS"
                : "RECURRING",
          installmentCount: entry.installmentTotal || undefined,
        };
      }),
    })),
  };
}
function compressImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const image = new Image();
      image.onerror = reject;
      image.onload = () => {
        const max = 1600;
        const ratio = Math.min(1, max / Math.max(image.width, image.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(image.width * ratio);
        canvas.height = Math.round(image.height * ratio);
        canvas
          .getContext("2d")
          ?.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(file);
  });
}
function ageFromBirth(value: string) {
  const birth = new Date(`${value}T12:00:00`);
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const month = now.getMonth() - birth.getMonth();
  if (month < 0 || (month === 0 && now.getDate() < birth.getDate())) age--;
  return Math.max(0, age);
}
