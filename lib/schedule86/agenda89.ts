import type {Student} from '@/types/models';
import {maintenanceHash as hash, MaintenanceError, type MaintenanceApi} from '@/lib/calendar/personal-maintenance';
import {retired89} from '@/lib/calendar/retired89';
import {links881,scope881,target881,type Receipt881} from './quinta881';
import {matches88,type Journal86} from './execute';
import type {State88} from './cadastros88';
import type {Plan86} from './plan';

type Links=NonNullable<Plan86['links87']>;
type Open={j:Journal86;state:State88};
export const jobKey89='dmp_schedule89_calendar';
export type Job89={
  operation:string; oldId:string; replacementId:string; owner:string;
  summary:string; created:string; before:Links; checksum:string;
  done?:boolean; remaining?:number; skipped?:number; removed?:number; attempts?:number;
  pauseUntil?:number; checkedAt?:number; blocked?:boolean;
};
const conflict=()=>new MaintenanceError('A grade dos cadastros mudou. O DMP preservou os horários atuais.');
const key=(x:{day:number;start:string})=>x.day+'@'+x.start;
const same=(a:string[],b:string[])=>hash([...a].sort())===hash([...b].sort());

// Rebuild membership from the saved registrations. Old event titles are never
// used to select a person, and old reservations cannot fill an empty time.
export function rebuild89(open:Open,people:Student[],prior:Links){
  const a=scope881(open.j,open.state),p=a.p;
  const byId=new Map(people.map(x=>[x.id,x])), slots=new Map<string,string[]>();
  if(byId.size!==people.length||new Set(p.updates.map(u=>u.id)).size!==24||
    !same(prior.map(l=>l.id),open.state.published))throw conflict();
  for(const u of p.updates){
    const person=byId.get(u.id);
    if(!person||person.status!=='ACTIVE'||!person.schedule86||hash(person.schedule86)!==hash(u.schedule86)||
      u.id===p.manual863?.studentId)throw conflict();
    for(const s of person.schedule86.slots){
      const ids=slots.get(key(s))||[];
      if(ids.includes(u.id))throw conflict();
      slots.set(key(s),[...ids,u.id]);
    }
  }
  const links=links881(a,people,prior);
  if(slots.size!==33||links.length!==33||links.flatMap(l=>l.ids).length!==51)throw conflict();
  for(const l of links){
    const ids=slots.get(key(l)),approved=p.links87!.find(x=>x.id===l.id);
    if(!ids||!approved||key(l)!==key(approved)||!same(l.ids,ids)||!same(approved.ids,ids))throw conflict();
  }
  return links;
}
export async function pinned89(open:Open,receipt?:Receipt881){
  if(!receipt||receipt.done||!target881(open.j,open.state))return false;
  const e=receipt.backup?.a?.parent;
  if(!await retired89(e))return false;
  const a=scope881(open.j,open.state);
  if(receipt.digest!==a.digest||receipt.backup.from!==a.digest||hash(receipt.backup)!==receipt.checksum||
    a.old7.id!==e.id||receipt.intent)throw conflict();
  return true;
}
export async function destinations89(open:Open,api:Pick<MaintenanceApi,'read'>){
  const a=scope881(open.j,open.state);
  for(const s of [a.new7,a.new10]){
    const e=await api.read(s.id);
    if(!e||!matches88(e,s)||e.status!=='confirmed')throw conflict();
  }
}

export function newJob89(open:Open,r:Receipt881,links:Links,before:Links):Job89{
  const a=scope881(open.j,open.state);
  const parent=r.backup.a.parent;
  const owner=links.find(l=>l.id===a.new7.id)!.ids[0];
  const data={operation:open.j.operationId,oldId:parent.id,replacementId:a.new7.id,owner,summary:parent.summary,
    created:parent.created,before};
  return {...data,checksum:hash(data)};
}
export function validJob89(job:Job89,links:Links,students:Student[]){
  const {operation,oldId,replacementId,owner,summary,created,before}=job;
  const student=students.find(x=>x.id===owner);
  return hash({operation,oldId,replacementId,owner,summary,created,before})===job.checksum&&
    student?.status==='ACTIVE'&&student.schedule86?.slots.some(x=>key(x)==='4@07:00')&&
    !links.some(l=>l.id===oldId)&&links.some(l=>l.id===replacementId&&key(l)==='4@07:00'&&same(l.ids,[owner]));
}
