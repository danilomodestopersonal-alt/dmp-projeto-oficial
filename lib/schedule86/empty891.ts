import type {Step86} from './plan';
import type {Journal86} from './execute';
import {maintenanceHash as hash} from '@/lib/calendar/personal-maintenance';

const zone='America/Sao_Paulo';
const day=['SU','MO','TU','WE','TH','FR','SA'];
const stamp=(t:number)=>new Date(t).toISOString().slice(0,19).replace(/[-:]/g,'');
type Event=Record<string,any>;

// With no previous class to retain, closeStep bounds the rule at its first
// instant and excludes that same instant. An existing class, a split with
// history, or any detached occurrence must follow the ordinary verifier.
export function emptySeries891(s:Step86) {
  const b=s.before,p=s.body,privateBefore=b?.extendedProperties?.private;
  if(s.kind!=='patch'||!s.id||!b||b.id!==s.id||!b.etag||privateBefore?.dmpFixed86!=='1'||
    !Array.isArray(s.exceptions)||s.exceptions.length||b.start?.timeZone!==zone||b.end?.timeZone!==zone||
    b.start.date||b.end.date||!Array.isArray(b.recurrence)||b.recurrence.length!==1||
    !Array.isArray(p.recurrence)||p.recurrence.length!==2||Object.keys(p).length!==2)return;
  const t=Date.parse(b.start.dateTime),end=Date.parse(b.end.dateTime);
  if(!Number.isFinite(t)||!Number.isFinite(end)||t<Date.UTC(2020,0,1)||end<=t||end-t>=86400000||
    t%60000||end%60000||hash(p.extendedProperties)!==hash({private:{...privateBefore,dmpRetired86:String(t)}}))return;
  const local=t-10800000,code=day[new Date(local).getUTCDay()];
  const rule='RRULE:FREQ=WEEKLY;BYDAY='+code;
  const utc=stamp(t)+'Z',until='UNTIL='+utc;
  if(b.recurrence[0]!==rule||p.recurrence[0]!==rule+';'+until||p.recurrence[1]!=='EXDATE:'+utc)return;
  return {t,end,local,code,until,utc};
}

// Google can return a cancelled *master* and localize EXDATE. Accept only
// an exact read-back of the intended empty rule. A 404, missing fields, an
// arbitrary cancellation or a live exception are never proof of success.
export function confirmedEmpty891(e:Event|null,s:Step86):boolean{
  if(!e||e.status!=='cancelled'||e.id!==s.id||!e.etag||e.etag===s.before?.etag||e.locked||
    e.privateCopy||e.recurringEventId||e.originalStartTime||e.organizer?.self!==true||
    e.attendeesOmitted||e.attendees?.length||e.attachments?.length||e.conferenceData||
    (e.eventType&&e.eventType!=='default')||e.start?.date||e.end?.date||
    !Array.isArray(e.recurrence)||e.recurrence.length!==2)return false;
  const a=emptySeries891(s);
  if(!a||Date.parse(e.start?.dateTime)!==a.t||Date.parse(e.end?.dateTime)!==a.end||
    (e.start.timeZone&&e.start.timeZone!==zone)||(e.end.timeZone&&e.end.timeZone!==zone)||
    (e.summary||'')!==(s.before!.summary||''))return false;
  const retired=e.extendedProperties?.private?.dmpRetired86;
  if(retired!==undefined&&retired!==String(a.t))return false;
  const rr=e.recurrence.find((r:unknown)=>typeof r==='string'&&r.startsWith('RRULE:'));
  const ex=e.recurrence.find((r:unknown)=>typeof r==='string'&&r.startsWith('EXDATE'));
  if(!rr||!ex||![`EXDATE:${a.utc}`,`EXDATE;TZID=${zone}:${stamp(a.local)}`].includes(ex))return false;
  const terms=rr.slice(6).split(';').sort();
  return terms.length===3&&terms.join(';')===['FREQ=WEEKLY','BYDAY='+a.code,a.until].sort().join(';');
}

// Automatic completion is limited to already-approved, single-student
// journals with no later operation left to run on Google Calendar.
export function finalCheck891(j:Journal86|undefined){
  if(!j||j.done||!j.plan||j.plan.gridVersion!==1||j.plan.command.kind!=='student'||
    j.plan.replaced||j.plan.series862||j.plan.updates.length!==1||!j.plan.links87||
    j.plan.updates[0].id!==j.plan.command.studentId||hash(j.plan)!==j.digest)return false;
  const last=j.plan.steps.length-1,s=j.plan.steps[last];
  if(!s||j.plan.links87.some(l=>l.id===s.id)||!emptySeries891(s))return false;
  return (j.attempted===last&&j.completed.length===last)||
    (j.attempted===undefined&&j.completed.length===last+1);
}
