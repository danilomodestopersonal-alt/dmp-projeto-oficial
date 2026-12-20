import type {KidsData, KidsLesson} from '@/types/kids';
import {kidsClassAt,kidsLessonClass} from './class-history';
import {KIDS_HOLIDAYS} from './calendar';
import {recordCompletedReplacement} from './replacement-integrity';
import {reviewedAttendance70} from './reviewed-attendance70';

export type AutomaticAttendanceAudit = {
  id:string; lessonId:string; classId:string; date:string; dueAt:string;
  recordedAt:string; origin:'AUTOMATIC'; addedStudentIds:string[]; retainedAbsentIds:string[];
  replacementStudentIds?:string[]; reviewedRecovery70?:boolean;
};
type Observation = {signature:string; dueAt:string; observedAt:string};
export type AttendanceJobState = {
  schema:1; activatedAt:string; lastRunAt?:string;
  observations:Record<string,Observation>;
  diagnostics:Array<{lessonId:string;date:string;code:string}>;
};
const timePattern=/^([01]\d|2[0-3]):[0-5]\d$/;
const datePattern=/^\d{4}-\d{2}-\d{2}$/;
const day=(date:string)=>new Date(date+'T12:00:00Z');
function validDate(date:string){return datePattern.test(date)&&Number.isFinite(day(date).getTime())&&day(date).toISOString().slice(0,10)===date;}

function replacementConflict(data:KidsData,l:KidsLesson,start:string,guests:Set<string>) {
  if(!guests.size)return false;
  if(data.externalReplacements?.some(r=>r.status==='ACTIVE'&&r.date===l.date&&r.time===start&&guests.has(r.studentId)))return true;
  return data.lessons.some(other=>{
    if(other.id===l.id||other.date!==l.date||!['SCHEDULED','COMPLETED'].includes(other.status))return false;
    const group=other.kind==='REPLACEMENT'?undefined:kidsLessonClass(data,other);
    if((other.replacementStartTime||group?.startTime)!==start)return false;
    if(other.replacementStudentIds?.some(id=>guests.has(id)))return true;
    // In particular an existing fifth class already settles this pupil's credit.
    if(!group)return false;
    return group.students.some(s=>guests.has(s.id)&&s.active&&(!s.startDate||s.startDate<=other.date))||
      Object.keys(other.attendance||{}).some(id=>guests.has(id));
  });
}

// Only confirmed participants in an explicitly scheduled make-up may settle
// a linked credit. A regular fifth lesson remains owned by the existing ledger.
function finalizeReplacements(data:KidsData, finished:KidsLesson[]) {
  if(!finished.length)return data;
  const done=new Map(finished.map(l=>[l.id,l]));
  let next=data;
  for(const l of finished)next=recordCompletedReplacement(next,l);
  if(!next.replacements?.some(r=>r.destinationLessonId&&done.has(r.destinationLessonId)))return next;
  return {...next,replacements:next.replacements.map(r=>{
    const l=r.destinationLessonId&&done.get(r.destinationLessonId);
    if(!l||r.status!=='SCHEDULED'||!l.replacementStudentIds?.includes(r.studentId))return r;
    return {...r,status:'COMPLETED' as const,completedDate:l.date,attendance:l.attendance[r.studentId]};
  })};
}

// The locked server row is authoritative. No browser, finance or Google writes.
export function consolidateKidsAttendance(data:KidsData, previous:AttendanceJobState|undefined, now:string, persistedAt?:string){
  return consolidate(data,previous,now,{persistedAt});
}

// A new make-up may be entered after its end time. Settle just the new roster
// in the same version-checked transaction, never sweep unrelated past lessons on save.
export function settleAddedMakeups70(previous:KidsData, next:KidsData, now:string){
  const before=new Map(previous.lessons.map(l=>[l.id,l]));
  const submitted=new Set<string>();
  for(const l of next.lessons){
    if(l.status!=='SCHEDULED'||!l.replacementStudentIds?.length)continue;
    const old=before.get(l.id);
    if(!old){
      if(l.kind==='REPLACEMENT'&&l.id.startsWith('replacement-lesson-'))submitted.add(l.id);
      continue;
    }
    if(old.status==='SCHEDULED'&&old.date===l.date&&old.classId===l.classId&&
      l.replacementStudentIds.some(id=>!old.replacementStudentIds?.includes(id)))submitted.add(l.id);
  }
  return submitted.size?consolidate(next,undefined,now,{submitted}).data:next;
}

function consolidate(data:KidsData, previous:AttendanceJobState|undefined, now:string, {persistedAt,submitted}:{persistedAt?:string;submitted?:Set<string>}){
  const instant=Date.parse(now);
  if(!Number.isFinite(instant)||data.version!==1||!Array.isArray(data.classes)||!Array.isArray(data.lessons))throw Error('KIDS_AUTO_INVALID_DATA');
  const state:AttendanceJobState=previous?structuredClone(previous):{schema:1,activatedAt:now,observations:{},diagnostics:[]};
  if(state.schema!==1||!Number.isFinite(Date.parse(state.activatedAt))||!state.observations)throw Error('KIDS_AUTO_INVALID_STATE');
  state.lastRunAt=now;state.diagnostics=[];
  const audits=[...(data.automaticAttendanceAudit||[])];
  const idCounts=new Map<string,number>(), occurrenceCounts=new Map<string,number>();
  for(const lesson of data.lessons){idCounts.set(lesson.id,(idCounts.get(lesson.id)||0)+1);if(lesson.kind!=='REPLACEMENT'){const key=JSON.stringify([lesson.classId,lesson.date]);occurrenceCounts.set(key,(occurrenceCounts.get(key)||0)+1);}}
  const blocked=(lesson:KidsLesson,code:string)=>{state.diagnostics.push({lessonId:lesson.id,date:lesson.date,code});return lesson;};
  const finished:KidsLesson[]=[];
  let changed=false;
  const lessons=data.lessons.map(lesson=>{
    if(submitted&&!submitted.has(lesson.id))return lesson;
    if(lesson.status!=='SCHEDULED'||KIDS_HOLIDAYS.has(lesson.date)) {delete state.observations[lesson.id];return lesson;}
    const separate=lesson.kind==='REPLACEMENT';
    const group=separate?undefined:kidsLessonClass(data,lesson);
    const start=separate?lesson.replacementStartTime:group?.startTime;
    const end=separate?lesson.replacementEndTime:group?.endTime;
    const category=separate?lesson.replacementCategory:group?.category;
    if(!validDate(lesson.date)||!start||!end||!category||!timePattern.test(start)||!timePattern.test(end)||end<=start)return blocked(lesson,'INVALID_SCHEDULE');
    const dueAt=lesson.date+'T'+end+':00-03:00',due=Date.parse(dueAt);
    const members=(group?.students||[]).filter(s=>s.active&&(!s.startDate||s.startDate<=lesson.date));
    const regular=members.map(s=>s.id);
    const extras=lesson.replacementStudentIds||[];
    const guests=new Set(extras);
    const reviewed=due<=instant&&reviewedAttendance70(lesson,start,end,category,regular);
    if(!reviewed&&!submitted&&due<=Date.parse(state.activatedAt))return lesson;
    const occurrence=JSON.stringify([lesson.classId,lesson.date]);
    const links=(data.replacements||[]).filter(r=>r.destinationLessonId===lesson.id);
    let reason='';
    if(!lesson.id||!lesson.classId||idCounts.get(lesson.id)!==1||(!separate&&(occurrenceCounts.get(occurrence)!==1||data.classes.filter(g=>g.id===lesson.classId).length!==1)))reason='AMBIGUOUS_OCCURRENCE';
    else if(lesson.date<data.semesterStart||lesson.date>data.semesterEnd||
      (!separate&&(!group?.active||group.id!==lesson.classId||group.weekday!==day(lesson.date).getUTCDay())))reason='UNCONFIRMED_SCHEDULE';
    else if(lesson.replacementRosterLocked||lesson.replacementEligible||lesson.replacementStatus!=='NONE'||lesson.cancelReason||
      (!separate&&(lesson.replacementStartTime||lesson.replacementEndTime||lesson.replacementCategory)))reason='PROTECTED_OR_REPLACEMENT';
    else if(audits.some(a=>a.lessonId===lesson.id))reason='ALREADY_PROCESSED_MANUAL_STATE';
    else if(data.replacementUsages?.some(u=>u.lessonId===lesson.id)||
      links.some(r=>!guests.has(r.studentId)||r.status!=='SCHEDULED'||(r.scheduledDate&&r.scheduledDate!==lesson.date))||
      new Set(links.map(r=>r.studentId)).size!==links.length)reason='PROTECTED_OR_REPLACEMENT';
    else if(group&&(!members.length||new Set(group.students.map(s=>s.id)).size!==group.students.length||
      members.some(s=>!s.id||!s.name?.trim()||(s.startDate&&!validDate(s.startDate)))))reason='INVALID_ROSTER';
    else if((separate&&!extras.length)||guests.size!==extras.length||extras.some(id=>!id||regular.includes(id)))reason='INVALID_REPLACEMENT_ROSTER';
    if(!reason&&extras.length){
      const known=new Set(data.classes.map(g=>kidsClassAt(g,lesson.date)).filter(g=>g.active)
        .flatMap(g=>g.students.filter(s=>s.active&&(!s.startDate||(validDate(s.startDate)&&s.startDate<=lesson.date))).map(s=>s.id)));
      if(extras.some(id=>!known.has(id)))reason='UNKNOWN_REPLACEMENT_STUDENT';
      else if(replacementConflict(data,lesson,start,guests))reason='DUPLICATE_REPLACEMENT_SLOT';
    }
    if(!reason&&Object.entries(lesson.attendance||{}).some(([id,status])=>
      (!guests.has(id)&&!group?.students.some(s=>s.id===id))||!['PRESENT','ABSENT'].includes(status)))reason='UNKNOWN_ATTENDANCE';
    if(!reason&&Object.entries(lesson.absenceReplacementRights||{}).some(([id,right])=>right&&lesson.attendance?.[id]!=='ABSENT'))reason='INCONSISTENT_RIGHT';
    if(reason){delete state.observations[lesson.id];return blocked(lesson,reason);}
    const signature=JSON.stringify([lesson.id,lesson.classId,lesson.date,category,group?.weekday,start,end,
      members.map(s=>[s.id,s.startDate||'']).sort((a,b)=>a[0].localeCompare(b[0])),
      ...(extras.length?[separate?'REPLACEMENT':'MIXED',[...extras].sort()]:[])]);
    if(due>instant){state.observations[lesson.id]={signature,dueAt,observedAt:now};return lesson;}
    const observation=state.observations[lesson.id];
    // A last-minute make-up can be saved between two worker ticks. The database
    // timestamp (never the editable lesson timestamp) proves that roster existed.
    const persistedBeforeEnd=extras.length&&persistedAt&&Date.parse(persistedAt)<due;
    if(!reviewed&&!submitted&&!persistedBeforeEnd){
      if(!observation||!(Date.parse(observation.observedAt)<due))return blocked(lesson,'NO_PRE_END_EVIDENCE');
      if(observation.signature!==signature)return blocked(lesson,'SCHEDULE_CHANGED_AFTER_END');
    }
    const attendance={...lesson.attendance};const addedStudentIds:string[]=[];
    for(const id of [...regular,...extras])if(!Object.hasOwn(attendance,id)){attendance[id]='PRESENT';addedStudentIds.push(id);}
    audits.push({id:JSON.stringify(['kids-auto-v1',lesson.id,lesson.classId,lesson.date]),lessonId:lesson.id,classId:lesson.classId,date:lesson.date,dueAt,recordedAt:now,origin:'AUTOMATIC',addedStudentIds,
      retainedAbsentIds:Object.keys(attendance).filter(id=>attendance[id]==='ABSENT'),
      ...(extras.length?{replacementStudentIds:[...extras]}:{}),...(reviewed?{reviewedRecovery70:true}:{})});
    changed=true;delete state.observations[lesson.id];
    const completed:KidsLesson={...lesson,status:'COMPLETED',attendance,updatedAt:now};
    if(group&&!lesson.classSnapshot)completed.classSnapshot=structuredClone(group);
    if(extras.length)finished.push(completed);
    return completed;
  });
  for(const id of Object.keys(state.observations))if(!idCounts.has(id))delete state.observations[id];
  const updated=changed?{...data,lessons,automaticAttendanceAudit:audits,updatedAt:now}:data;
  return {data:finalizeReplacements(updated,finished),state,changed};
}
