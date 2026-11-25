import type {Session} from "@/types/models";
export type AbsenceMode = "KEEP_OCCURRENCE" | "ADVANCE_CANCELLATION";
const dateFormatter = new Intl.DateTimeFormat("sv-SE", {timeZone:"America/Sao_Paulo", year:"numeric", month:"2-digit", day:"2-digit"});
export function absenceLocalDate(value:string|Date):string {return dateFormatter.format(new Date(value));}
// The server decides once, when registering. Retries never reinterpret the
// original action using today's date. Past attendance corrections also keep Google.
export function absenceMode(start:string,now=new Date()):AbsenceMode {
 return absenceLocalDate(start)>absenceLocalDate(now)?"ADVANCE_CANCELLATION":"KEEP_OCCURRENCE";
}
// Only new, explicitly classified cancellations affect the operational projection.
// Legacy history is not migrated or inferred from incomplete timestamps.
export function operationalSession(session:Session):boolean {
 return session.source!=="ABSENCE"||session.absenceMode!=="ADVANCE_CANCELLATION";
}
