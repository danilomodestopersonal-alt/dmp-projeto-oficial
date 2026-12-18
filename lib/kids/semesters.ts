import type { KidsClass, KidsData, KidsLesson } from "@/types/kids";
import { checkKidsReturnSchedule, classDefinition, kidsClassAt } from "./class-history";
import {
  KIDS_FIRST_BREAK_DAY, KIDS_LAST_BREAK_DAY, KIDS_LAST_REGULAR,
  KIDS_RETURN, KIDS_GRID_THROUGH, kidsInRecess,
} from "./calendar";
import { AbsenceError } from "./errors";
export { kidsInRecess } from "./calendar";

const zone = new Intl.DateTimeFormat("sv-SE",{timeZone:"America/Sao_Paulo",year:"numeric",month:"2-digit",day:"2-digit"});
export function kidsSemesterDay(now=new Date()) {return zone.format(now);}

export function semesterLabel(data:KidsData) {
  const [year,month] = data.semesterStart.split("-");
  return (Number(month)<=6?"1º":"2º")+" semestre de "+year;
}

function isTransition(data:KidsData) {
  return data.semesterStart?.startsWith("2026-08-") &&
    [KIDS_LAST_REGULAR,KIDS_LAST_BREAK_DAY].includes(data.semesterEnd);
}

// Existing attendance and credits depend on dated class membership. Split the
// roster before the first holiday edit, even for classes with no prior history.
function sealRoster(group:KidsClass):KidsClass {
  if(group.history?.some(entry=>entry.from===KIDS_FIRST_BREAK_DAY))return group;
  const history=group.history?.length?[...group.history]:[{from:"0001-01-01",value:classDefinition(group)}];
  history.push({from:KIDS_FIRST_BREAK_DAY,value:classDefinition(kidsClassAt(group,KIDS_FIRST_BREAK_DAY))});
  history.sort((a,b)=>a.from.localeCompare(b.from));
  return {...group,history};
}

function archiveRosters(data:KidsData):KidsClass[] {
  const frozen=data.classes.map(group=>({
    ...classDefinition(kidsClassAt(group,KIDS_LAST_REGULAR)),
    history:structuredClone(group.history?.filter(entry=>entry.from<=KIDS_LAST_REGULAR)),
  }));
  // Do not associate a transferred child with the NEW class on old reports.
  // Keep an inactive profile only for January-only participants with records.
  const known=new Set(frozen.flatMap(g=>g.students.map(s=>s.id)));
  const withRecords=new Set([
    ...data.lessons.filter(l=>l.date<KIDS_RETURN).flatMap(l=>[...(l.replacementStudentIds||[]),...Object.keys(l.attendance||{})]),
    ...(data.replacementUsages||[]).map(u=>u.studentId),
    ...(data.externalReplacements||[]).map(e=>e.studentId),
  ]);
  data.classes.forEach((group,i)=>{
    for(const student of group.students)if(!known.has(student.id)&&withRecords.has(student.id)){
      frozen[i].students.push({...student,active:false});
      known.add(student.id);
    }
  });
  return frozen;
}

// During recess the editable enrollment already prepares the return. Reports
// continue to show the classes the children actually attended before the break.
export function kidsPeriodReport(data:KidsData):KidsData {
  if(!isTransition(data)||!data.classes.some(g=>g.history?.some(v=>v.from===KIDS_FIRST_BREAK_DAY)))return data;
  return {...data,classes:archiveRosters(data)};
}

function continuingRoster(group:KidsClass):KidsClass {
  const start=classDefinition(kidsClassAt(group,KIDS_RETURN));
  const future=structuredClone(group.history?.filter(entry=>entry.from>KIDS_RETURN)||[]);
  if(!future.length)return start;
  return {...classDefinition(group),history:[{from:KIDS_RETURN,value:start},...future]};
}

function nextSchedule(classes:KidsClass[], existing:KidsLesson[], updatedAt:string) {
  const lessons=structuredClone(existing);
  const regular=new Set(existing.filter(l=>l.kind!=="REPLACEMENT").map(l=>JSON.stringify([l.classId,l.date])));
  for(let t=Date.parse(KIDS_RETURN+"T12:00:00Z");t<=Date.parse(KIDS_GRID_THROUGH+"T12:00:00Z");t+=86400000){
    const date=new Date(t).toISOString().slice(0,10);
    const weekday=new Date(t).getUTCDay();
    for(const group of classes){
      const current=kidsClassAt(group,date);
      const key=JSON.stringify([current.id,date]);
      if(!current.active||current.weekday!==weekday||regular.has(key))continue;
      regular.add(key);
      lessons.push({
        id:"lesson-"+current.id+"-"+date,classId:current.id,date,kind:"REGULAR",
        status:"SCHEDULED",attendance:{},objective:"",plannedPlan:"",actualPlan:"",notes:"",
        replacementEligible:false,replacementStatus:"NONE",updatedAt,
      });
    }
  }
  return lessons.sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id));
}

/** Projection only. The first successful locked write persists exactly this view.
 * The switch is keyed by the actual semester, never by the last job run. */
export function activeKidsSemester(raw:KidsData,day=kidsSemesterDay()):KidsData {
  if(!isTransition(raw))return raw;
  const suspended=raw.lessons.filter(l=>kidsInRecess(l.date)&&l.kind!=="REPLACEMENT");
  const split=day>=KIDS_FIRST_BREAK_DAY&&raw.classes.some(g=>!g.history?.some(v=>v.from===KIDS_FIRST_BREAK_DAY));
  if(day<KIDS_RETURN&&!split&&!suspended.length&&raw.semesterEnd===KIDS_LAST_BREAK_DAY)return raw;
  const data:KidsData={
    ...raw,semesterEnd:KIDS_LAST_BREAK_DAY,
    classes:split?raw.classes.map(sealRoster):raw.classes,
    ...(suspended.length?{
      lessons:raw.lessons.filter(l=>!kidsInRecess(l.date)||l.kind==="REPLACEMENT"),
      suspendedRegularLessons:[...(raw.suspendedRegularLessons||[]),...suspended],
    }:{}),
  };
  if(day<KIDS_RETURN)return data;

  const {archivedSemesters=[],...snapshot}=data;
  const closed:KidsData={
    ...snapshot,classes:archiveRosters(data),lessons:data.lessons.filter(l=>l.date<KIDS_RETURN),
    events:data.events?.filter(event=>event.startDate<KIDS_RETURN),
  };
  const classes=data.classes.map(continuingRoster);
  return {
    version:1,semesterStart:KIDS_RETURN,semesterEnd:KIDS_GRID_THROUGH,
    classes,lessons:nextSchedule(classes,data.lessons.filter(l=>l.date>=KIDS_RETURN),data.updatedAt),
    // The calendar and profiles are continuous. Nothing in this rollover posts
    // financial movements or migrates credits, debits, pending calls or audits.
    events:data.events,deletedEventIds:data.deletedEventIds,updatedAt:data.updatedAt,
    replacements:[],replacementUsages:[],externalReplacements:[],externalReplacementAudit:[],
    automaticAttendanceAudit:[],homeAttendanceAudit:[],absenceAudit:[],replacementRosterAudit:[],
    archivedSemesters:[...archivedSemesters.filter(p=>p.semesterStart!==closed.semesterStart),closed],
  };
}

export function currentKidsOnly(data:KidsData):KidsData {
  const {archivedSemesters:_,suspendedRegularLessons:__,...current}=data;
  return current;
}

// Rebuild server-owned fields after every generic PUT. Neither a legacy tab nor
// a modified request may replace the archive or change semester boundaries.
export function protectKidsSemester(current:KidsData|null,input:KidsData,day=kidsSemesterDay()):KidsData {
  const clean=currentKidsOnly(input);
  if(!current)return activeKidsSemester(clean,day);
  if(current.semesterStart!==input.semesterStart||
     (current.semesterEnd!==input.semesterEnd&&!(isTransition(current)&&isTransition(input)))) {
    throw new AbsenceError("SEMESTER_CHANGED","O semestre mudou. Reabra Aulas Kids antes de salvar.",409);
  }
  const next:KidsData={...clean,semesterEnd:current.semesterEnd};
  if(current.archivedSemesters)next.archivedSemesters=current.archivedSemesters;
  if(current.suspendedRegularLessons)next.suspendedRegularLessons=current.suspendedRegularLessons;
  if(current.semesterStart===KIDS_RETURN){
    if(next.lessons.some(l=>l.date<KIDS_RETURN)||
       next.replacements?.some(r=>r.sourceDate<KIDS_RETURN)||
       next.replacementUsages?.some(u=>u.date<KIDS_RETURN)){
      throw new AbsenceError("CLOSED_PERIOD","O semestre anterior está disponível somente para consulta.",409);
    }
  }
  if(!isTransition(current))return next;
  const ids=new Set(current.lessons.map(l=>l.id));
  if(next.lessons.some(l=>(kidsInRecess(l.date)&&l.kind!=="REPLACEMENT")||(l.date>=KIDS_RETURN&&!ids.has(l.id)))){
    throw new AbsenceError("RECESS_DATE","Durante o recesso, registre somente reposições até 31/01. As aulas regulares voltam em 01/02.",409);
  }
  if(!kidsInRecess(day)){
    checkKidsReturnSchedule(current.classes,next.classes);
    return next;
  }
  const before=new Map(current.classes.map(group=>[group.id,group]));
  if(current.classes.some(group=>!next.classes.some(edited=>edited.id===group.id))){
    throw new AbsenceError("CLOSED_CLASS","A turma tem histórico. Inative o cadastro em vez de apagá-lo.",409);
  }
  next.classes=next.classes.map(group=>{
    const old=before.get(group.id);
    if(!old)return sealRoster(group);
    const history=sealRoster(old).history!.filter(entry=>entry.from<KIDS_FIRST_BREAK_DAY);
    const revisions=group.history?.filter(entry=>entry.from>=KIDS_FIRST_BREAK_DAY)||[];
    if(!revisions.some(entry=>entry.from===KIDS_FIRST_BREAK_DAY)){
      revisions.unshift({from:KIDS_FIRST_BREAK_DAY,value:classDefinition(group)});
    }
    return {...group,history:[...history,...revisions]};
  });
  checkKidsReturnSchedule(current.classes,next.classes);
  return next;
}
