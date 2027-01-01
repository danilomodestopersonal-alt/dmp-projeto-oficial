import type {StudentActionTarget} from "./student-action";
export const widgetKinds=["home","agenda","new","student","event","kids","finance","kids-home","performance","commitment","programmed","attended","absent","remaining","student-action"] as const;
export type WidgetKind=typeof widgetKinds[number];
export function validWidgetDate(date:string){return /^\d{4}-\d{2}-\d{2}$/.test(date)&&!Number.isNaN(Date.parse(date+"T12:00:00Z"))&&new Date(date+"T12:00:00Z").toISOString().slice(0,10)===date;}
export type WidgetKidsEntry={date:string;time:string;category:"RED"|"ORANGE"|"GREEN"|"YELLOW"|"WHITE"|"PURPLE";lessonId?:string};
export type WidgetEntry={kind:WidgetKind;date:string;id:string;kids?:WidgetKidsEntry;range?:"week"|"preferred";studentId?:string;action?:StudentActionTarget["action"];time?:string};
export function widgetLink(kind:WidgetKind,date:string,id?:string,kids?:Pick<WidgetKidsEntry,"time"|"category"|"lessonId">){if(!validWidgetDate(date))throw new Error("Data inválida");const p=new URLSearchParams({widget:kind,date});if(id&&kind!=="finance"&&kind!=="kids-home")p.set("id",id);if(kind==="kids"&&kids){p.set("time",kids.time);p.set("category",kids.category);if(kids.lessonId)p.set("lessonId",kids.lessonId);}return (["programmed","attended","absent","remaining"].includes(kind)?"/app/widget?":"/app?")+p;}
export function widgetTarget(search:string):WidgetEntry|null{
 const p=new URLSearchParams(search),kind=p.get("widget") as WidgetKind,date=p.get("date")||"",id=p.get("id")||"";
 if(!widgetKinds.includes(kind)||!validWidgetDate(date)||id.length>256)return null;
 if(kind==="finance"||kind==="kids-home"){
  if(p.size!==2||p.getAll("widget").length!==1||p.getAll("date").length!==1)return null;
  return {kind,date,id:""};
 }
 if(kind==="student-action"){
  const studentId=p.get("studentId")||"",action=p.get("action")||"",time=p.get("time")||"";
  if(!id.trim()||!studentId.trim()||studentId.length>256||!["register","presence","absence"].includes(action)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))return null;
  return {kind,date,id,studentId,action:action as StudentActionTarget["action"],time};
 }
 const target:WidgetEntry={kind,date,id};
 if(p.has("range")){if(kind!=="agenda"||!["week","preferred"].includes(p.get("range")||""))return null;target.range=p.get("range") as "week"|"preferred";}
 if(kind==="kids"&&(p.has("time")||p.has("category"))){
  const time=p.get("time")||"",category=p.get("category")||"",lessonId=p.get("lessonId")||undefined;
  if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)||!["RED","ORANGE","GREEN","YELLOW","WHITE","PURPLE"].includes(category)||Boolean(lessonId&&lessonId.length>256))return null;
  target.kids={date,time,category:category as WidgetKidsEntry["category"],...(lessonId?{lessonId}:{})};
 }
 return target;
}
export function widgetReturn(value:string|null){
 if(value==="/app?seguranca=1" || value==="/app?seguranca=chaves")return value;
 if(value && /^\/app\?avisosFinanceiros=(1|financeSummary|feeDue|feeLate|received|billDue|billLate|weekly)$/.test(value))return value;
 if(value==="/app?lembretes=1")return value;
 if(value==="/app?avisos=1&teste=relogio")return value;
 if(value==="/app?avisos=1" || value==="/app/avisos" ||
    (value && /^\/app\/avisos\?tipo=(summary|renew|missingPlan|absences|birthday|dueAssessment|lateAssessment|missingAssessment)$/.test(value)))return value;
 if(!value||!(value.startsWith("/app?")||value.startsWith("/app/widget?")||value.startsWith("/app/widget-action?"))||value.length>1024)return "/app";try{const u=new URL(value,"https://dmp.invalid");return u.origin==="https://dmp.invalid"&&["/app","/app/widget","/app/widget-action"].includes(u.pathname)&&widgetTarget(u.search)?u.pathname+u.search:"/app";}catch{return "/app";}}
