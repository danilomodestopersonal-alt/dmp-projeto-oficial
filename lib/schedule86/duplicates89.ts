import {maintenanceHash as hash,type MaintenanceApi} from '@/lib/calendar/personal-maintenance';

type Event89=Record<string,any>;
const zone='America/Sao_Paulo',half=1800000,week=604800000;
const start=Date.parse('2027-01-07T07:00:00-03:00');
const oldStart=Date.parse('2026-07-30T07:30:00-03:00');
const range={timeZone:zone,timeMin:'2027-01-07T00:00:00-03:00',timeMax:'2028-01-01T00:00:00-03:00'};
const ms=(v:any)=>Date.parse(v?.dateTime);
const original=(e:Event89)=>ms(e.originalStartTime);
function owned(e:Event89){
  return e?.id&&e.etag&&e.organizer?.self===true&&e.status==='confirmed'&&!e.locked&&
    !e.privateCopy&&!e.attendeesOmitted&&!e.attendees?.length&&!e.conferenceData&&!e.hangoutLink&&
    !e.attachments?.length&&!e.endTimeUnspecified&&(!e.eventType||e.eventType==='default')&&
    !e.start?.date&&!e.end?.date&&Number.isFinite(Date.parse(e.updated));
}
function weekly(m:Event89,id:string,t:number,length:number){
  if(!owned(m)||m.id!==id||m.recurringEventId||m.originalStartTime||
    ms(m.start)!==t||ms(m.end)!==t+length||m.start.timeZone!==zone||m.end.timeZone!==zone||
    !m.summary||!Number.isFinite(Date.parse(m.created))||m.recurrence?.length!==1)return false;
  const line=m.recurrence[0];
  if(typeof line!=='string'||!line.startsWith('RRULE:'))return false;
  const parts=line.slice(6).split(';');
  return parts.includes('FREQ=WEEKLY')&&parts.every(p=>/^(FREQ=WEEKLY|BYDAY=TH|INTERVAL=1|WKST=(MO|TU|WE|TH|FR|SA|SU))$/.test(p))&&
    new Set(parts.map(k=>k.split('=')[0])).size===parts.length;
}
// A change to one child can refresh every generated ETag in its series.
// Only ignore transport fields when comparing the *content* across reads.
function details(e:Event89){
  const {kind,id,etag,updated,sequence,htmlLink,iCalUID,created,creator,organizer,recurrence,recurringEventId,originalStartTime,start,end,...fields}=e;
  return hash(fields);
}
function generated(e:Event89,m:Event89,t:number,peer=false){
  return owned(e)&&e.id!==m.id&&e.recurringEventId===m.id&&!e.recurrence?.length&&
    original(e)===t&&ms(e.start)===t&&ms(e.end)===t+ms(m.end)-ms(m.start)&&
    Date.parse(e.updated)===Date.parse(m.updated)&&e.summary===m.summary&&
    (peer||details(e)===details(m));
}

// Both IDs come from the server's approved operation. This helper never
// truncates a recurrence, guesses a participant, or edits the new class.
export async function cleanDates89(api:MaintenanceApi,oldId:string,replacementId:string,
  expected:{summary:string;created:string},now:number,limit=3,
  approved:(a:Event89,b:Event89)=>boolean|Promise<boolean>=()=>true){
  const result={remaining:0,skipped:0,removed:0,checked:false};
  const began=Date.now();
  if(!Number.isFinite(now)||!oldId||!replacementId||oldId===replacementId||
    !Number.isSafeInteger(limit)||limit<0)return result;
  const parents=()=>Promise.all([api.read(oldId),api.read(replacementId)]);
  const instances=(id:string):Promise<Event89[]>=>api.list({...range,showDeleted:'false'},'/'+encodeURIComponent(id)+'/instances');
  function valid(a:Event89,b:Event89){
    return weekly(a,oldId,oldStart,half)&&a.summary===expected.summary&&
      Date.parse(a.created)===Date.parse(expected.created)&&weekly(b,replacementId,start,2*half);
  }
  try{
    const [source,destination]=await parents();
    if(!valid(source,destination)||!await approved(source,destination))return result;
    // A detached occurrence is protected even if it looks identical to
    // its parent. Only unexpanded lists distinguish these exceptions.
    const [oldRows,newRows,raw]=await Promise.all([instances(oldId),instances(replacementId),
      api.list({...range,singleEvents:'false',showDeleted:'true'})]);
    const exceptions=new Set(raw.filter(e=>e.recurringEventId===oldId||e.recurringEventId===replacementId).map(e=>e.id));
    const old=oldRows.filter(e=>e.status!=='cancelled'),current=newRows.filter(e=>e.status!=='cancelled');
    if([old,current].some(rows=>new Set(rows.map(e=>e.id)).size!==rows.length))return result;
    const pairs:{o:Event89;n:Event89;t:number}[]=[];
    for(const e of old){
      const t=original(e),i=(t-start-half)/week;
      if(t<=now||ms(e.start)<=now){result.skipped++;continue;}
      result.remaining++;
      const other=current.filter(r=>original(r)===t-half);
      if(!Number.isInteger(i)||i<0||i>=52||old.filter(r=>original(r)===t).length!==1||
        other.length!==1||exceptions.has(e.id)||exceptions.has(other[0].id)||e.id===replacementId||
        !generated(e,source,t)||!generated(other[0],destination,t-half,true)){
        result.skipped++;continue;
      }
      pairs.push({o:e,n:other[0],t});
    }
    for(const {o,n,t} of pairs.sort((a,b)=>a.t-b.t).slice(0,limit)){
      const [a,b]=await parents();
      if(!valid(a,b)||!await approved(a,b)||details(a)!==details(source)||details(b)!==details(destination)||
        hash(a.recurrence)!==hash(source.recurrence)||b.etag!==destination.etag)return result;
      const [fresh,peer]=await Promise.all([api.read(o.id),api.read(n.id)]);
      if(fresh?.id!==o.id||peer?.id!==n.id||!generated(fresh,a,t)||!generated(peer,b,t-half,true)||
        peer.etag!==n.etag||now+Math.max(0,Date.now()-began)>=t)return result;
      // If-Match guards this one occurrence only. A dropped response is
      // reconciled by the next scan, never by replaying a stale write.
      await api.patch(fresh.id,{status:'cancelled'},fresh.etag);
      const gone=await api.read(fresh.id);
      if(!gone||gone.id!==fresh.id||gone.status!=='cancelled'||gone.recurringEventId!==oldId||original(gone)!==t)return result;
      result.removed++;result.remaining--;
    }
    result.checked=true;
  }catch{/* Stop on uncertainty, including stale revisions and timeouts. */}
  return result;
}
