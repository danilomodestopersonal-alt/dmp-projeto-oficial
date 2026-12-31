// This deployment retires exactly one legacy parent. Its opaque identity binds the
// account-specific ID, title and original creation time. A new 07:30 booking,
// even for the same person, and manually edited exceptions remain independent.
type Event=Record<string,any>;
const identity='22aa81fd8ff9efa2e52be7eba3b78a50506637d7d6ba620b77b49c83c9ce15f0';
const first=Date.parse('2026-07-30T07:30:00-03:00');
const cutoff=Date.parse('2027-01-04T00:00:00-03:00');
const time=(v:any)=>Date.parse(v?.dateTime);
function basic(e:Event){
  return e.status==='confirmed'&&e.organizer?.self===true&&!e.locked&&!e.attendees?.length&&!e.attendeesOmitted&&
    (!e.eventType||e.eventType==='default')&&!e.privateCopy&&!e.attachments?.length&&!e.conferenceData;
}
export async function retired89(e?:Event){
  if(!e||!e.id||e.recurringEventId||!basic(e)||time(e.start)!==first||time(e.end)!==first+1800000||
    e.recurrence?.length!==1||e.recurrence[0]!=='RRULE:FREQ=WEEKLY;BYDAY=TH'||e.description||e.location||
    Object.keys(e.extendedProperties?.private||{}).length)return false;
  const bytes=new TextEncoder().encode(JSON.stringify([e.id,e.summary,Date.parse(e.created)]));
  const digest=new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',bytes));
  return Array.from(digest,x=>x.toString(16).padStart(2,'0')).join('')===identity;
}
export function obsolete89(e:Event,retired:Map<string,Event>){
  const parent=retired.get(e.recurringEventId);
  const t=time(e.originalStartTime);
  return !!parent&&basic(e)&&e.id&&e.id!==parent.id&&!e.recurrence?.length&&t>=cutoff&&(t-first)%604800000===0&&
    time(e.start)===t&&time(e.end)===t+1800000&&e.summary===parent.summary&&
    !e.description&&!e.location&&!Object.keys(e.extendedProperties?.private||{}).length&&
    Date.parse(e.updated)===Date.parse(parent.updated);
}
