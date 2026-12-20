"use client";

import { useMemo, useState } from "react";
import type { KidsData } from "@/types/kids";
import { kidsLessonClass } from "@/lib/kids/class-history";
import { kidsStudentHistory, matchesHistoryFilter, type StudentHistoryRow } from "@/lib/kids/student-history";

const filters = {
  all: "Todas as aulas",
  present: "Presenças",
  absent: "Faltas",
  cancelled: "Canceladas",
  replacement: "Reposições",
};
type Filter = keyof typeof filters;
const symbols = {
  present: "M5 12l5 5L20 7",
  absent: "M6 6l12 12M6 18L18 6",
  cancelled: "M8 3v4M16 3v4M3 10h18M4 5h16q1 0 1 1v14H3V6q0-1 1-1M9 15h6",
  frequency: "M5 20v-6M12 20V9M19 20V4",
  other: "M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0",
};
function Symbol69({kind}:{kind:keyof typeof symbols}) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round"><path d={symbols[kind]}/></svg>;
}

function status(row:StudentHistoryRow) {
  if (matchesHistoryFilter(row, "present")) return {kind:"present",label:"Presença"} as const;
  if (row.indicator==="absent") return {kind:"absent",label:"Falta"} as const;
  if (row.indicator==="cancelled") return {kind:"cancelled",label:"Cancelada"} as const;
  const label=row.title.startsWith("Feriado")?"Feriado":row.title.includes("agendada")?"Agendada":"Ver detalhes";
  return {kind:"other",label} as const;
}

export function Lessons69({data,id}:{data:KidsData;id:string}) {
  const [filter,setFilter]=useState<Filter>("all");
  const {metrics,rows}=useMemo(()=>{
    const history=kidsStudentHistory(data,id);
    const lessons=new Map(data.lessons.map(l=>["lesson:"+l.id,l]));
    const rows=history.rows.filter(row=>row.indicator!=="pending").map(row=>{
      const lesson=lessons.get(row.id);
      const hour=lesson?.replacementStartTime || (lesson && kidsLessonClass(data,lesson)?.startTime);
      const reason=lesson?.cancelReason==="RAIN"?"Chuva":lesson?.cancelReasonOther;
      const extra=row.detail.includes("5ª aula do mês")?"5ª aula do mês":row.indicator==="cancelled"?reason:"";
      return {row,hour,extra};
    });
    return {metrics:history.metrics,rows};
  },[data,id]);
  const {present,absent,cancelled}=metrics;
  const rate=present+absent ? Math.round(100*present/(present+absent))+"%" : "—";
  const stats=[
    ["present",present,"Presenças"],["absent",absent,"Faltas"],
    ["cancelled",cancelled,"Canceladas"],["frequency",rate,"Frequência"],
  ] as const;
  const visible=rows.filter(({row})=>{
    if (filter==="all") return true;
    if (filter==="replacement") return row.type.startsWith("Reposição");
    return matchesHistoryFilter(row,filter);
  });

  return <section className="lessons69" aria-label="Aulas do semestre">
    <style>{styles}</style>
    <div className="l69-stats">
      {stats.map(([kind,value,label])=><div key={kind} data-tone={kind}>
        <span><Symbol69 kind={kind}/></span>
        <strong>{value}</strong>
        <span>{label}</span>
      </div>)}
    </div>
    <div className="l69-head">
      <h3>Histórico de aulas</h3>
      <select aria-label="Filtrar aulas do semestre" value={filter} onChange={e=>setFilter(e.target.value as Filter)}>
        {Object.entries(filters).map(([k,label])=><option key={k} value={k}>{label}</option>)}
      </select>
    </div>
    {!visible.length && <p role="status">{rows.length?"Nenhuma aula com esse filtro.":"Sem aulas no semestre."}</p>}
    {visible.map(({row,hour,extra})=>{
      const {kind,label}=status(row);
      return <details key={row.id} data-tone={kind}>
        <summary>
          <time dateTime={row.date}>{row.date.split("-").reverse().join("/")}</time>
          <span className="l69-hour">{hour}</span>
          <span className="l69-type">{row.type}{extra && " · "+extra}</span>
          <span className="l69-tag"><Symbol69 kind={kind}/>{label}</span>
          <svg className="l69-arrow" aria-hidden="true" viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 7l6 6 6-6"/></svg>
        </summary>
        <div className="l69-content">
          {(kind==="other"||row.title.includes("direito à reposição")||!row.detail) && <div>{row.title}</div>}
          {row.detail}
        </div>
      </details>;
    })}
  </section>;
}

const styles=`
.lessons69{container-type:inline-size;min-width:0;color:#173f34;text-align:left;--text:#105b48;--bg:#e7f4ef;--line:#287b67}
.lessons69 [data-tone=present]{--text:#14663d;--line:#25a467;--bg:#e2f6ea}
.lessons69 [data-tone=absent]{--text:#a3322d;--line:#df5148;--bg:#ffe9e7}
.lessons69 [data-tone=cancelled]{--text:#8b4c08;--line:#e99c24;--bg:#fff0d1}
.lessons69 [data-tone=other]{--text:#455c64;--line:#819aa1;--bg:#eff4f5}
.lessons69 .l69-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
.lessons69 .l69-stats>div{border:1px solid #dce7e1;border-radius:13px;padding:14px;display:grid;grid-template-columns:auto 1fr;align-items:center;gap:3px 12px;min-width:0}
.lessons69 .l69-stats span:first-child{display:grid;place-items:center;width:38px;height:38px;border-radius:12px;background:var(--bg);color:var(--text);grid-row:1 / 3}
.lessons69 .l69-stats span:first-child svg{width:23px;height:23px}
.lessons69 .l69-stats strong{font-size:clamp(22px,2.6vw,30px);font-weight:800;line-height:1.15}
.lessons69 .l69-stats span:last-child{font-size:14px;color:#465e55;font-weight:600}
.lessons69 .l69-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin:20px 0 12px}
.lessons69 .l69-head h3{font-size:19px;margin:0}
.lessons69 .l69-head select{cursor:pointer;width:auto;min-height:42px}
.lessons69 details[data-tone]{margin:8px 0;padding:0;border:1px solid #dce7e1;border-inline-start:6px solid var(--line);border-radius:12px;overflow:hidden}
.lessons69 details summary{display:grid;grid-template-columns:108px 62px minmax(0,1fr) auto 18px;align-items:center;gap:14px;cursor:pointer;padding:12px 16px;list-style:none;min-height:52px;overflow-wrap:anywhere}
.lessons69 details summary::-webkit-details-marker{display:none}
.lessons69 details summary:hover{background:#f6faf8}
.lessons69 details summary:focus-visible,.lessons69 select:focus-visible{outline:3px solid #126955;outline-offset:-3px}
.lessons69 .l69-hour,.lessons69 time{font-variant-numeric:tabular-nums}
.lessons69 .l69-hour{font-weight:500;color:#52685f}
.lessons69 .l69-type{font-weight:600}
.lessons69 .l69-tag{display:inline-flex;justify-content:center;align-items:center;gap:5px;min-width:106px;justify-self:end;background:var(--bg);color:var(--text);padding:5px 10px;border-radius:9px;font-size:14px}
.lessons69 .l69-arrow{color:#45655a}
.lessons69 details[open] .l69-arrow{transform:rotate(180deg)}
.lessons69 .l69-content{padding:0 16px 14px;line-height:1.45;overflow-wrap:anywhere;color:#405d53}
@container(max-width:740px){
  .lessons69 .l69-stats{grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
  .lessons69 .l69-stats>div{padding:10px;gap:2px 8px}
  .lessons69 .l69-stats span:first-child{width:30px;height:30px;border-radius:9px}
  .lessons69 .l69-stats span:last-child{font-size:13px}
  .lessons69 details summary{grid-template-columns:auto 1fr auto 16px;gap:4px 8px;padding:11px 10px;font-size:14px}
  .lessons69 .l69-type{grid-column:1 / 3;grid-row:2;font-size:13px;font-weight:500}
  .lessons69 .l69-tag{grid-column:3;grid-row:1 / 3;font-size:13px;min-width:0;padding:5px 7px;gap:3px}
  .lessons69 .l69-arrow{grid-column:4;grid-row:1 / 3;width:16px}
  .lessons69 .l69-content{padding:0 10px 10px;font-size:14px}
}
@container(max-width:330px){
  .lessons69 .l69-stats>div{display:flex;flex-wrap:wrap;padding:8px}
  .lessons69 .l69-stats span:last-child{width:100%}
  .lessons69 details summary{grid-template-columns:1fr auto 16px}
  .lessons69 .l69-hour,.lessons69 .l69-type{grid-column:1;grid-row:auto}
  .lessons69 .l69-tag{grid-column:2;grid-row:1 / 4}
  .lessons69 .l69-arrow{grid-column:3;grid-row:1 / 4}
}`;
