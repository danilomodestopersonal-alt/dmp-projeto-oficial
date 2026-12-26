import {useMemo,useState,type ReactNode} from "react";
import type {PerformanceActivity as Activity, PerformanceGear} from "@/types/performance";
import {summarySport,type SummarySport} from "../desktop/modalities";
import {Drawing} from "./Monthly71";
import {Sign74} from "./Rings74";
import {day77,mark77,records77,titles,type Field} from "./marks77";
import css from "./Records77.module.css";

type Props={
  rows:Activity[];gears?:PerformanceGear[];filter:SummarySport|"ALL"; today:string;
  labels:Record<SummarySport,string>;children:ReactNode;
  onFilter:(sport:SummarySport|"ALL")=>void;onEdit:(a:Activity)=>void;onOpen:(a:Activity)=>void;
};
function Symbol77({field}:{field:Field}){
  const shapes={
    distanceKm:"M6 3h12v5c0 5-2.8 8-6 8s-6-3-6-8ZM6 5H2v2q0 5 5 5M18 5h4v2q0 5-5 5M12 16v5M8 21h8",
    durationMinutes:"M21.5 12a9.5 9.5 0 1 1-19 0a9.5 9.5 0 1 1 19 0M12 6.5v6l4 2.3",
    elevationMeters:"M2 19 9 5l4 7 3-5 6 12ZM6.4 10.5l2.6 1.4 2.6-1.6"
  };
  return <svg viewBox="0 0 24 24" aria-hidden="true" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" strokeLinecap="round"><path d={shapes[field]}/></svg>;
}
function SportArt({sport}:{sport:SummarySport}){
  if(sport==="CYCLING"||sport==="UNRESOLVED")return <svg aria-hidden="true" viewBox="65 80 1400 1115" className={css.art} fill="currentColor"><path d="M860 104C878 94 932 90 964 91C1058 90 1150 119 1203 161C1253 201 1244 245 1190 269C1148 288 1086 292 1030 285C1071 261 1109 235 1107 209C1103 170 1004 143 887 122C866 118 847 112 860 104Z"/><path d="M510 232C563 161 714 131 807 140C936 151 1011 219 1015 363C984 370 953 371 927 364C919 328 887 302 849 305C773 310 706 343 650 329C590 314 532 276 510 237Q508 235 510 232Z"/><path d="M927 389C952 396 989 397 1013 389C1018 467 1035 484 1109 475C1218 459 1287 469 1349 546Q1363 565 1340 561C1241 535 1190 530 1096 541C998 551 944 516 927 389Z"/><path d="M490 250C538 316 608 339 673 355C766 379 862 431 895 503C918 552 903 602 864 647C769 755 681 890 660 908Q650 916 654 895C664 816 708 716 756 635C789 575 741 553 702 541C602 511 483 468 442 415C396 355 430 296 490 250Z"/><path d="M479 469C529 504 610 537 667 555C745 705 565 882 441 986Q422 1000 433 978C470 895 552 790 568 738C585 692 559 645 538 596Z"/><path d="M483 617Q495 625 474 624C306 605 182 711 181 866C181 1006 288 1113 429 1110C515 1108 586 1060 635 1007Q645 996 637 1014C556 1156 410 1212 266 1160C127 1111 48 969 84 819C123 649 307 544 483 617Z"/><path d="M873 841C895 703 1025 588 1172 594C1327 600 1456 732 1457 886C1457 1048 1316 1188 1141 1185Q1120 1183 1147 1174C1278 1135 1361 1045 1363 925C1366 794 1258 683 1123 682C1019 681 936 743 885 849Q870 869 873 841Z"/></svg>;
  return <svg aria-hidden="true" viewBox="0 0 32 32" stroke="currentColor" strokeWidth="2" fill="none" className={css.art} strokeLinecap="round"><Drawing type={sport}/></svg>;
}
function Value({field,a}:{field:Field;a:Activity}){
  const {value,unit}=mark77(a[field]!,field);
  return <strong>{value}{unit&&<small> {unit}</small>}</strong>;
}
const name=(k:SummarySport,labels:Props["labels"])=>k==="CYCLING"?"Ciclismo confirmado":labels[k];
export default function Records77({rows,gears,filter,labels,children,today,onOpen,onFilter,onEdit}:Props){
  const [all,setAll]=useState(false);
  const {metrics,pending,sports}=useMemo(()=>records77(rows,gears),[rows,gears]);
  const lead=metrics.find(m=>m.hits.length)?.field||"distanceKm";
  const sorted=[...metrics.filter(m=>m.field===lead),...metrics.filter(m=>m.field!==lead)];
  const pendingText=pending.length===1?"Revisar 1 pedalada":"Revisar "+pending.length+" pedaladas";
  function ties(hits:Activity[],label:string){
    if(hits.length<=1)return null;
    return <details className={css.ties}>
      <summary aria-label={"Ver "+hits.length+" registros empatados em "+label}>+{hits.length-1} {hits.length===2?"outro registro":"outros registros"}</summary>
      {hits.slice(1).map(a=><button key={a.id} type="button" onClick={()=>onOpen(a)}><b>{day77(a.date)}</b> {a.title} ›</button>)}
    </details>;
  }
  return <div className={css.records} data-records77="">
    <header className={css.top}><h2>Recordes pessoais</h2>
      <select aria-label="Modalidade dos recordes" value={filter} onChange={e=>onFilter(e.currentTarget.value as Props["filter"])}>
        <option value="ALL">Todas as modalidades</option>
        {(Object.keys(labels) as SummarySport[]).map(k=><option key={k} value={k}>{name(k,labels)}</option>)}
      </select>
    </header>
    <div className={css.layout}>
      <div className={css.left}>
        <section className={css.hero} aria-label="Melhores marcas">
          {sorted.map(({field,hits},index)=>{
            const a=hits[0];
            return <div key={field} className={css.cell} data-metric77={field}>
              <button type="button" disabled={!a} onClick={()=>onOpen(a)}>
                <span className={css.label}><Symbol77 field={field}/>{titles[field]}</span>
                {a?<><Value field={field} a={a}/><b>{a.title||labels[summarySport(a,gears)]}</b>
                  <time dateTime={a.date}>{day77(a.date,index===0)}</time>
                  {index===0&&<SportArt sport={summarySport(a,gears)}/>}<span className={css.chev} aria-hidden="true">›</span>
                </>:<span className={css.empty}>Sem registro</span>}
              </button>
              {ties(hits,titles[field])}
            </div>
          })}
        </section>
        {pending.length>0&&<details className={css.review} data-review77="">
          <summary><Sign74 type="CYCLING"/><span><b>{pendingText}</b><small>Falta confirmar o tipo de bicicleta.</small></span><span aria-hidden="true">›</span></summary>
          <p>Abra o treino e escolha o tipo de ciclismo. A mudança vale só para a atividade que você salvar.</p>
          {pending.map(a=><button type="button" key={a.id} onClick={()=>onEdit(a)}><span>{a.title}<small>{day77(a.date)}</small></span><b>Editar ›</b></button>)}
        </details>}
        {children}
      </div>
      <section className={css.sports} aria-label="Por modalidade">
        <header><h3>Por modalidade</h3><span>{sports.length} {sports.length===1?"grupo":"grupos"}</span></header>
        <div aria-hidden="true" className={css.head}><span>Modalidade</span><span>Dia da atividade</span><span>Marca</span></div>
        <div className={css.groups} data-all={all}>
          {sports.map(({sport,field,hits})=>{
            const a=hits[0],pendingSport=sport==="UNRESOLVED";
            return <div key={sport} data-group77={sport}>
              <button type="button" className={css.line} disabled={!a} onClick={()=>onOpen(a)}>
                <span className={css.icon} data-pending={pendingSport}><Sign74 type={pendingSport?"CYCLING":sport}/></span>
                <span className={css.kind}>{name(sport,labels)}</span>
                <span className={css.measure}>{titles[field]}</span>
                {a?<><time dateTime={a.date}>{day77(a.date)}</time><Value field={field} a={a}/><span aria-hidden="true" className={css.chev}>›</span></>:<span className={css.noData}>Sem medida</span>}
              </button>
              {ties(hits,name(sport,labels))}
            </div>;
          })}
        </div>
        {!sports.length&&<p>Sem atividades registradas para esta seleção.</p>}
        {sports.length>3&&<button type="button" className={css.more} aria-expanded={all} onClick={()=>setAll(v=>!v)}>{all?"Mostrar menos":"Ver todas as modalidades"} {all?"⌃":"⌄"}</button>}
        {sports.some(s=>s.sport==="UNRESOLVED"||s.sport==="CYCLING")&&<p>O recorde geral inclui pedaladas a confirmar. Ciclismo considera apenas as de estrada e MTB já identificadas.</p>}
      </section>
    </div>
    <footer>Todo o histórico até {day77(today)}. Selecione uma marca para abrir o treino.</footer>
  </div>;
}
