import type { Plan68, KidsClass, KidsData, KidsLesson } from "@/types/kids";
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

function nextSchedule(classes:KidsClass[], existing:KidsLesson[], updatedAt:string,start:string=KIDS_RETURN,end:string=KIDS_GRID_THROUGH) {
  const lessons=structuredClone(existing);
  const regular=new Set(existing.filter(l=>l.kind!=="REPLACEMENT").map(l=>JSON.stringify([l.classId,l.date])));
  for(let t=Date.parse(start+"T12:00:00Z");t<=Date.parse(end+"T12:00:00Z");t+=86400000){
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

export function newPlan68(data:KidsData):Plan68{
 const start=new Date(Date.parse(data.semesterEnd+"T12:00:00Z")+86400000).toISOString().slice(0,10)
 const yr=start.slice(0,4),first=start.slice(5,7)<="06"
 const end=yr+(first?"-06-30":"-12-19")
 return {start,end,deadline:first?yr+"-07-31":String(+yr+1)+"-01-31",ready:false,classes:data.classes.map(g=>classDefinition(kidsClassAt(g,start)))}
}
export function checkPlan68(data:KidsData,p:Plan68){
 const fail=(msg:string)=>{throw new AbsenceError("PLAN68",msg,400)}
 for(const d of [p.start,p.end,p.deadline]){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||!Number.isFinite(Date.parse(d))||new Date(d).toISOString().slice(0,10)!==d)fail("Confira as datas.")
 }
 if(p.start<=data.semesterEnd||p.start>p.end||p.end>p.deadline||Date.parse(p.deadline)-Date.parse(data.semesterEnd)>366*86400000)fail("O novo período deve vir após o atual e durar até um ano.")
 if(data.semesterEnd===KIDS_LAST_BREAK_DAY&&p.start!==KIDS_RETURN)fail("O próximo semestre começa em 01/02/2027.")
 if(!Array.isArray(p.classes)||typeof p.ready!=="boolean"||new Set(p.classes.map(g=>g.id)).size!==p.classes.length||p.ready&&!p.classes.some(g=>g.active))fail("Confira as turmas.")
 const ids=new Set(data.classes.flatMap(g=>g.students.map(s=>s.id)))
 const amounts=new Map<string,number|undefined>()
 for(const g of p.classes){
  if(!g.id||!g.name?.trim()||!g.teacher?.trim()||g.history||!Number.isInteger(g.weekday)||g.weekday<0||g.weekday>6||!["WHITE","PURPLE","RED","ORANGE","GREEN","YELLOW"].includes(g.category)||![g.startTime,g.endTime].every(t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t))||g.startTime>=g.endTime)fail("Confira nome, categoria, professor e horários.")
  if(new Set(g.students.map(x=>x.id)).size!==g.students.length)fail("Matrícula duplicada.")
  for(const s of g.students){
   if(!ids.has(s.id)||s.monthlyAmount!==undefined&&(!Number.isFinite(s.monthlyAmount)||s.monthlyAmount<0))fail("Confira aluno e mensalidade.")
   if(g.active&&s.active){
    if(amounts.has(s.id)&&amounts.get(s.id)!==s.monthlyAmount)fail("Confira o valor mensal nas duas turmas de "+s.name)
    amounts.set(s.id,s.monthlyAmount)
   }
  }
 }
 if(p.ready){
  checkKidsReturnSchedule(data.classes,p.classes)
  for(const a of p.classes)for(const b of p.classes)if(a.active&&b.active&&a.id!==b.id&&a.weekday===b.weekday&&a.startTime<b.endTime&&b.startTime<a.endTime&&a.students.some(s=>s.active&&b.students.some(v=>v.active&&v.id===s.id)))fail("Aluno em duas turmas no mesmo horário.")
 }
}
function activate68(data:KidsData,p:Plan68):KidsData{
 const {archivedSemesters=[],plan68,...old}=data
 const people=new Map<string,KidsClass["students"][number]>()
 for(const g of data.classes)for(const x of g.students)if(!people.has(x.id)||x.active)people.set(x.id,x)
 const groups=p.classes.map(g=>({...classDefinition(g),students:g.students.map(x=>{
  const now=people.get(x.id)
  return {...x,...now,active:x.active,monthlyAmount:x.monthlyAmount,startDate:x.active?p.start:x.startDate}
 })}))
 const existing=data.lessons.filter(l=>l.date>=p.start)
 const closed={...old,classes:isTransition(data)?archiveRosters(data):data.classes,lessons:old.lessons.filter(l=>l.date<p.start),events:old.events?.filter(e=>e.startDate<p.start)}
 return {version:1,semesterStart:p.start,semesterEnd:p.deadline,regularEnd68:p.end,classes:groups,
  lessons:nextSchedule(groups,existing,data.updatedAt,p.start,p.end),updatedAt:data.updatedAt,
  events:data.events,deletedEventIds:data.deletedEventIds,replacements:[],replacementUsages:[],externalReplacements:[],
  archivedSemesters:[...archivedSemesters.filter(x=>x.semesterStart!==old.semesterStart),closed]}
}
export function activeKidsSemester(raw:KidsData,day=kidsSemesterDay()):KidsData {
  if(raw.plan68?.ready&&day>=raw.plan68.start)return activate68(raw,raw.plan68)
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
  if(current.plan68&&!next.plan68)next.plan68=current.plan68;
  if(next.plan68&&JSON.stringify(next.plan68)!==JSON.stringify(current.plan68))checkPlan68(current,next.plan68)
  if(current.regularEnd68)next.regularEnd68=current.regularEnd68;else delete next.regularEnd68;
  if(current.regularEnd68&&next.lessons.some(l=>l.date<current.semesterStart||l.date>current.semesterEnd||l.kind!=="REPLACEMENT"&&l.date>current.regularEnd68!))throw new AbsenceError("PERIOD68","Data fora do período da turma.",409)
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
