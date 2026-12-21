import type { KidsClass, KidsData } from "@/types/kids";
import type { KidsReplacementBalance, KidsReplacementBalanceEvent } from "./replacement-balance";
import { kidsBalanceSigned, kidsReplacementExplanation } from "./replacement-balance";
import { kidsLessonClass } from "./class-history";
import { KIDS_LAST_REGULAR, kidsInRecess } from "./calendar";
import { semesterLabel } from "./semesters";

// Presentation only: all counts and events come from the existing Kids engines.
type Metrics = { present:number; absent:number; cancelled:number; rate:number; replaced:number; pending:number };
const escape = (value:string) => value.replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"})[char]!);
const date = (value:string) => /^\d{4}-\d{2}-\d{2}$/.test(value) ? value.split("-").reverse().join("/") : value;
const category = {RED:"Vermelha",ORANGE:"Laranja",GREEN:"Verde",WHITE:"Branca",PURPLE:"Roxa",YELLOW:"Amarela"};
const weekdays = ["Domingo","Segunda-feira","Terça-feira","Quarta-feira","Quinta-feira","Sexta-feira","Sábado"];
const timeRange = (start?:string,end?:string) => start ? (end && end !== start ? `${start}–${end}` : start) : "—";

// Only the family-facing heading uses the regular calendar. Keep semesterEnd
// intact for attendance, credits and makeups held during the break.
export function kidsStudentReportPeriod(data: KidsData) {
  const { semesterStart, semesterEnd, regularEnd68 } = data;
  const coversBreak = semesterStart <= KIDS_LAST_REGULAR && kidsInRecess(semesterEnd);
  const regularEnd = regularEnd68 && semesterStart <= regularEnd68 && regularEnd68 <= semesterEnd
    ? regularEnd68
    : coversBreak ? KIDS_LAST_REGULAR : semesterEnd;
  return `${semesterLabel(data)} · Aulas regulares de ${date(semesterStart)} a ${date(regularEnd)}`;
}

export const kidsStudentReportCss = `
.kids-student-report{color:#173d37;font:10.5pt/1.35 Arial,sans-serif;overflow-wrap:anywhere}
.kids-student-report *{box-sizing:border-box}
.kids-student-report section{margin:3mm 0 0}
.kids-student-report h2{font:700 10.5pt/1.25 Arial,sans-serif;letter-spacing:.4px;text-transform:uppercase;margin:0 0 2mm;padding-left:2.5mm;border-left:3px solid #ef7d00;color:#173d37;break-after:avoid}
.kids-student-report .report-metrics{display:grid;gap:2.5mm}
.kids-student-report .report-balance{grid-template-columns:repeat(3,minmax(0,1fr))}
.kids-student-report .report-attendance{grid-template-columns:repeat(4,minmax(0,1fr))}
.kids-student-report .report-metric{border:1px solid #d8e3df;border-radius:2mm;background:#f5f8f6;padding:3mm;text-align:center;break-inside:avoid}
.kids-student-report .report-metric strong{display:block;font-size:21pt;line-height:1.1;font-variant-numeric:tabular-nums}
.kids-student-report .report-metric span{display:block;margin-top:1.5mm;font-size:9pt;line-height:1.25;color:#405b53}
.kids-student-report .report-balance .report-metric:last-child{background:#eaf2ec;border-color:#9bb4a6}
.kids-student-report .report-attendance .report-metric{padding:2.5mm 1mm;background:#fff}
.kids-student-report .report-attendance strong{font-size:18pt}
.kids-student-report table{width:100%;border-collapse:collapse;table-layout:fixed;font:inherit}
.kids-student-report th{font-size:9pt;color:#405b53;background:#f2f6f3;text-align:left;font-weight:700}
.kids-student-report th,.kids-student-report td{padding:1.5mm 2mm;border:0;border-bottom:1px solid #dce5e0;vertical-align:top;overflow-wrap:anywhere}
.kids-student-report tr{break-inside:avoid}
.kids-student-report thead{display:table-header-group}
.kids-student-report .report-date{width:18%}
.kids-student-report .report-class{width:27%}
.kids-student-report .report-time{width:17%}
.kids-student-report .report-state{width:38%}
.kids-student-report .report-time-cell{font-variant-numeric:tabular-nums;font-size:9.5pt}
.kids-student-report .report-empty{color:#61736c;font-style:italic;margin:0;padding:3mm 2mm;border-bottom:1px solid #dce5e0}
.kids-student-report .report-explanation{font-size:9pt;line-height:1.3;margin:2mm 0 0;color:#405b53}
.kids-student-report .report-groups{list-style:none;padding:0;margin:0}
.kids-student-report .report-groups li{display:grid;grid-template-columns:1fr 1fr;gap:2mm;padding:1.5mm 2mm;border-bottom:1px solid #dce5e0;break-inside:avoid}
.kids-student-report .report-groups small{display:block;font-size:9pt;color:#405b53;margin-top:1mm}
.kids-student-report .report-balance .report-metric:last-child{background:#104c3f;color:#dcfa98}
.kids-student-report .report-balance .report-metric:last-child span{color:white}
.kids-student-report .report-attendance .report-metric:nth-child(2) strong,.kids-student-report .miss68{color:#ad3731}
.kids-student-report .fifth68{display:block;color:#98500f;font-weight:bold;font-size:9pt}
.kids-student-report .ok68{color:#08664c}
@media screen and (max-width:650px){.kids-student-report .report-attendance{grid-template-columns:repeat(2,minmax(0,1fr))}.kids-student-report .report-groups li{grid-template-columns:1fr}}
`;

function eventDetails(data:KidsData,event:KidsReplacementBalanceEvent){
  const lesson=data.lessons.find(item=>item.id===event.lessonId);
  const group=lesson?kidsLessonClass(data,lesson):undefined;
  const external=(data.externalReplacements||[]).find(item=>item.status==="ACTIVE"&&`external-replacement:${item.id}`===event.lessonId);
  const time=external?.time||timeRange(lesson?.replacementStartTime||group?.startTime,lesson?.replacementEndTime||group?.endTime);
  const reason=event.type==="DUE"&&lesson?.status==="CANCELLED"
    ? lesson.cancelReason==="RAIN"?"Chuva":lesson.cancelReason==="OTHER"?lesson.cancelReasonOther?.trim()||"Outros":"" : "";
  const level=external?.category||lesson?.replacementCategory||group?.category;
  const label=event.type==="DUE"?(event.source==="INDIVIDUAL_ABSENCE"?"Falta":"Aula cancelada"+(reason?" – "+reason:"")):event.stage==="CONSUMED_ABSENCE"?"Falta registrada":event.stage==="REALIZED"?"Presença confirmada":"Conferir chamada";
  return {time:time||"—",label,level};
}

export function kidsStudentReportBody(data:KidsData,balance:KidsReplacementBalance,metrics:Metrics,groups:KidsClass[]){
  const cards=(items:Array<[string,number|string]>)=>items.map(([label,value])=>`<div class="report-metric"><strong>${escape(String(value))}</strong><span>${escape(label)}</span></div>`).join("");
  const list=(type:"DUE"|"REPLACED",title:string)=>{
    const events=balance.events.filter(item=>item.type===type&&item.stage!=="ANTICIPATED"&&item.stage!=="UNCONFIRMED").sort((a,b)=>b.date.localeCompare(a.date));
    const rows=events.map(event=>{
      const detail=eventDetails(data,event);
      return `<tr data-event-id="${escape(event.id)}"><td>${escape(date(event.date))}</td><td>${detail.level?'<b style="color:'+({RED:"#cd4535",GREEN:"#4a963c",ORANGE:"#e58222",YELLOW:"#cc9900",WHITE:"#a1a1a1",PURPLE:"#8e54ae"})[detail.level]+'">●</b> Bola '+escape(category[detail.level]):escape(event.className)}${event.source==="FIFTH_CLASS"?'<small class="fifth68">5ª aula do mês</small>':""}</td><td class="report-time-cell">${escape(detail.time)}</td><td class="${event.stage==="CONSUMED_ABSENCE"?"miss68":"ok68"}">${escape(detail.label)}</td></tr>`;
    }).join("");
    return `<section aria-label="${title}"><h2>${title}</h2>${events.length?`<table><colgroup><col class="report-date"><col class="report-class"><col class="report-time"><col class="report-state"></colgroup><thead><tr><th>Data</th><th>Turma</th><th>Horário</th><th>${type==="DUE"?"Motivo":"Situação"}</th></tr></thead><tbody>${rows}</tbody></table>`:'<p class="report-empty">Nenhum registro.</p>'}</section>`;
  };
  const groupRows=groups.map(group=>`<li><div><strong>${escape(group.name)}</strong><small>Tênis Kids · Bola ${escape(category[group.category])}</small></div><div>${escape(weekdays[group.weekday]||"Dia não informado")}<small>${escape(timeRange(group.startTime,group.endTime))}</small></div></li>`).join("");
  const done=(balance.realized??balance.replaced)+(balance.consumedAbsences??0);
  return `<style>${kidsStudentReportCss}</style><div class="kids-student-report"><section aria-label="Indicadores das aulas"><h2>Indicadores das aulas</h2><div class="report-metrics report-attendance">${cards([["Presenças",metrics.present],["Faltas",metrics.absent],["Aulas canceladas",metrics.cancelled],["Frequência",metrics.rate+"%"]])}</div></section><section aria-label="Reposições do semestre"><h2>Reposições do semestre</h2><div class="report-metrics report-balance">${cards([["Aulas a repor",balance.due],["Reposições feitas",done],["Saldo de aulas a repor",balance.due-done]])}</div>${balance.unconfirmed?"<p>Chamadas a conferir: "+balance.unconfirmed+"</p>":""}</section>${list("DUE","Aulas a repor")}${list("REPLACED","Reposições feitas")}<section aria-label="Turmas"><h2>Turmas</h2>${groupRows?`<ul class="report-groups">${groupRows}</ul>`:'<p class="report-empty">Nenhuma turma cadastrada.</p>'}</section></div>`;
}

export function kidsStudentReportDocument(report:{title:string;subtitle:string;body:string},origin:string){
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(report.title)}</title><style>
@page{size:A4 portrait;margin:10mm}
*{box-sizing:border-box}body{font-family:Arial,sans-serif;color:#173d37;margin:0;background:#edf1ef}.report-sheet{width:190mm;max-width:100%;margin:8mm auto;padding:0;background:white}
.report-header{display:flex;align-items:center;justify-content:space-between;gap:6mm;padding-bottom:4mm;border-bottom:3px solid #ef7d00;break-inside:avoid}
.report-heading{min-width:0}.report-kicker{font-size:8.5pt;font-weight:700;letter-spacing:1px;color:#526c61;text-transform:uppercase;margin:0 0 2mm}
h1{font-size:19pt;line-height:1.2;margin:0;overflow-wrap:anywhere}.report-period{font-size:10pt;margin:2.5mm 0 1.5mm}.report-teacher{font-size:10pt;font-weight:700;color:#b95800;margin:0}
.report-logo{width:34mm;max-height:25mm;object-fit:contain;flex-shrink:0}.report-limit{width:190mm;max-width:100%;margin:4mm auto;padding:3mm;border:1px solid #b16a17;color:#653c0c;background:#fff7e6;font-size:10pt;line-height:1.4}
@media screen{body{padding:6mm}.report-sheet{padding:6mm;width:202mm;box-shadow:0 2px 14px #173d3714}}
@media print{body{background:white;padding:0}.report-sheet{width:auto;max-width:none;margin:0;padding:0;box-shadow:none}.report-limit{width:auto;margin:0 0 4mm}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
</style></head><body><p class="report-limit" id="report-limit" role="status" hidden>Este relatório excede uma página A4 legível. Todos os registros foram preservados e a impressão continuará nas páginas seguintes.</p><article class="report-sheet"><header class="report-header"><div class="report-heading"><p class="report-kicker">Relatório individual · Kids</p><h1>${escape(report.title)}</h1><p class="report-period">${escape(report.subtitle)}</p><p class="report-teacher">Professor Danilo Modesto</p></div><img class="report-logo" src="${escape(origin)}/logo-ctds.png" alt="CT DS Tennis"></header><main>${report.body}</main></article><script>
// Measure at the actual printable width; never shrink text, clip rows or change records.
window.dmpPrepareStudentPrint=function(){
 var sheet=document.querySelector('.report-sheet'),copy=sheet.cloneNode(true);
 copy.style.cssText='position:absolute;left:-10000px;top:0;width:190mm;max-width:none;padding:0;margin:0;visibility:hidden';
 copy.querySelectorAll('.report-attendance').forEach(function(el){el.style.gridTemplateColumns='repeat(4,minmax(0,1fr))'});
 copy.querySelectorAll('.report-groups li').forEach(function(el){el.style.gridTemplateColumns='1fr 1fr'});
 document.body.appendChild(copy);var height=copy.getBoundingClientRect().height;copy.remove();
 var exceeds=height>277*96/25.4;document.getElementById('report-limit').hidden=!exceeds;
 document.documentElement.dataset.reportOverflow=String(exceeds);return !exceeds;
};window.addEventListener('load',window.dmpPrepareStudentPrint);window.addEventListener('beforeprint',window.dmpPrepareStudentPrint);
</script></body></html>`;
}
