import {AppointmentError,appointmentId} from './appointment-edit';

type Event=Record<string,any>;

// Only a server response read from /calendars/primary can be evidence.
// Google defines organizer.self as the calendar holding this copy of the
// event. An attendee's email or the calendar's editable title is not proof.
export function selfCalendar(event:Event|null):string|null{
  const owner=event?.organizer;
  return owner?.self===true && typeof owner.email==='string' && owner.email.trim()
    ? owner.email : null;
}

export function appointmentIdentity(token:string,read:(id:string)=>Promise<Event|null>,request:typeof fetch=fetch){
  const primary='https://www.googleapis.com/calendar/v3/calendars/primary';
  const get=async(url:string)=>{
    const response=await request(url,{headers:{authorization:'Bearer '+token},cache:'no-store',signal:AbortSignal.timeout(15000)});
    if(response.status===401)throw new AppointmentError('Reconecte sua agenda Google para conferir o compromisso.',401);
    if(!response.ok)throw new AppointmentError('Não foi possível verificar a agenda Google. Tente novamente.',503);
    return response.json();
  };
  // Compatibility with older journals and accounts where Google did not
  // supply a self organizer address. Never replace an unverified ID with "primary".
  const legacy=async()=>{
    const data=await get(primary);
    if(typeof data?.id!=='string'||!data.id.trim())throw new AppointmentError('Calendário de origem indisponível.',503);
    return data.id as string;
  };
  // Scoped to a single POST and its immutable bearer token. A subsequent
  // reconciliation must prove identity again, never from the saved event.
  let verifiedHere:string|undefined;
  const confirm=async(before:Event)=>{
    if(!selfCalendar(before))return legacy();
    const series=before.recurringEventId;
    const fresh=await read(appointmentId(series||before.id));
    if(fresh && fresh.status!=='cancelled'){
      const owner=selfCalendar(fresh);
      if(!owner)throw new AppointmentError('Não foi possível confirmar o proprietário do compromisso.',409);
      verifiedHere=owner;
      return owner;
    }
    if(series)throw new AppointmentError('A série não está disponível. Confira o compromisso no Google Agenda.',409);
    if(verifiedHere)return verifiedHere;
    // An earlier request may have removed a standalone appointment. Read only
    // organizer fields to confirm the account before accepting its absence.
    const data=await get(primary+'/events?maxResults=25&fields=items(organizer(self,email))');
    const owners=new Set<string>();
    for(const item of Array.isArray(data?.items)?data.items:[]){
      const owner=selfCalendar(item);
      if(owner)owners.add(owner);
    }
    if(owners.size===1)return Array.from(owners)[0];
    return legacy();
  };
  return {initial:(event:Event)=>selfCalendar(event)??legacy(),confirm};
}
