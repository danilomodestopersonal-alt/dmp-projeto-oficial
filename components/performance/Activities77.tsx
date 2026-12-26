import {useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode, type MouseEventHandler} from "react";
import type {PerformanceActivity as Activity, PerformanceGear} from "@/types/performance";
import {gearDisplay} from "@/lib/performance-cycling";
import {summarySport, type SummarySport} from "../desktop/modalities";
import {Sign74} from "./Rings74";
import css from "./Activities77.module.css";

const weekdays = ["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"];
const months = ["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];
const origin = (a:Activity) => a.source==="STRAVA" ? "Strava" : a.source==="MANUAL" ? "Manual" : "Origem não informada";
const format = (value:number, digits=0) => value.toLocaleString("pt-BR",{minimumFractionDigits:digits,maximumFractionDigits:digits});
const measured = (value:number|null|undefined): value is number => typeof value==="number" && Number.isFinite(value);
const fold = (s:string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("pt-BR").trim();

export function hours77(value:number){
  const minutes=Math.round(value), h=Math.floor(minutes/60), m=minutes%60;
  return h ? h+"h"+(m?" "+String(m).padStart(2,"0")+"min":"") : minutes+" min";
}

// Read a civil date as-is. UTC is only used to derive its weekday.
export function date77(value:string){
  const [year,month,day]=value.split("-");
  const week=weekdays[new Date(value+"T12:00:00Z").getUTCDay()];
  return {week,day,short:day+"/"+month,long:day+"/"+month+"/"+year};
}

export function ActivityDate77({value}:{value:string}){
  const {week,long}=date77(value);
  return <time className={css.localDate} dateTime={value}><b>{week},</b> {long}</time>;
}

const shapes={
  search:"M17 10a7 7 0 1 1-14 0a7 7 0 1 1 14 0M15 15l6 6",
  x:"M6 6l12 12M6 18L18 6", down:"M5 9l7 7 7-7", up:"M5 15l7-7 7 7",
  more:"M4 12h.1M12 12h.1M20 12h.1", edit:"M15 5l4 4M4 16L17 3q1.4-1.4 2.8 0L21 4.2q1.3 1.3 0 2.6L8 20l-5 1Z",
  next:"M9 5l7 7-7 7", arrow:"M3 12h17m-7-7 7 7-7 7", clock:"M21.5 12a9.5 9.5 0 1 1-19 0a9.5 9.5 0 1 1 19 0M12 6.5v6l4 2.3",
  bolt:"M14 1L3 14h8l-1 9L21 10h-8Z", hill:"M1.5 19L9 5.5l4.2 7 3.5-5 6 11.5ZM6.4 10.5l2.6 1.4 2.6-1.6",
  speed:"M2.7 17.5A10 10 0 1 1 21.3 17.5ZM12 15l5-7M5.5 12l1 .3M9 7l.4 1.1M14 6l-.2 1",
  kcal:"M12 22c-5 0-8-3.7-8-8.2 0-2.9 1.2-5.1 3.9-7.9-.2 2.5.9 3.7 2.1 4.4C12.7 7.7 13 4.2 11.6 2 16.8 4.6 20 10 20 14c0 4.8-3.5 8-8 8ZM12 22c-1.9-.8-3.6-2-3.4-4.3.2-1.5 1.5-3.2 3.3-4.7 1.3 2 3.1 3.3 3.1 5 0 1.6-1.3 3.3-3 4",
  heart:"M12 20C4 14 0 9 4 5.4Q8 2 12 7q4-5 8-1.6C24 9 20 14 12 20ZM4 12h5l1.7-2.9L13 15l2-3h5",
  notes:"M6 3h12q2 0 2 2v14q0 2-2 2H6q-2 0-2-2V5q0-2 2-2ZM8 8h8M8 12h8M8 16h4",
  bike:"M9 16a4 4 0 1 1-8 0a4 4 0 0 1 8 0M23 16a4 4 0 1 1-8 0a4 4 0 1 1 8 0M5 16l4-8h7l-5 8H5M8 6l3 10M6 6h4M19 16L15 4h4"
};
type IconKey=keyof typeof shapes;
function Icon({name}:{name:IconKey}){
  return <svg aria-hidden="true" data-mark={name} width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth={name==="more"?3.2:1.9} strokeLinecap="round" strokeLinejoin="round"><path d={shapes[name]}/></svg>;
}

function Sport({type,bright=false}:{type:SummarySport;bright?:boolean}){
  if(type==="CYCLING" || type==="UNRESOLVED")return <span className={css.cyclist} data-pending={type==="UNRESOLVED"} data-bright={bright}>
    <svg width="30" height="25" viewBox="65 80 1400 1115" fill="currentColor" aria-hidden="true">
      <path d="M860 104C878 94 932 90 964 91C1058 90 1150 119 1203 161C1253 201 1244 245 1190 269C1148 288 1086 292 1030 285C1071 261 1109 235 1107 209C1103 170 1004 143 887 122C866 118 847 112 860 104Z"/>
      <path d="M510 232C563 161 714 131 807 140C936 151 1011 219 1015 363C984 370 953 371 927 364C919 328 887 302 849 305C773 310 706 343 650 329C590 314 532 276 510 237Q508 235 510 232Z"/>
      <path d="M927 389C952 396 989 397 1013 389C1018 467 1035 484 1109 475C1218 459 1287 469 1349 546Q1363 565 1340 561C1241 535 1190 530 1096 541C998 551 944 516 927 389Z"/>
      <path d="M490 250C538 316 608 339 673 355C766 379 862 431 895 503C918 552 903 602 864 647C769 755 681 890 660 908Q650 916 654 895C664 816 708 716 756 635C789 575 741 553 702 541C602 511 483 468 442 415C396 355 430 296 490 250Z"/>
      <path d="M479 469C529 504 610 537 667 555C745 705 565 882 441 986Q422 1000 433 978C470 895 552 790 568 738C585 692 559 645 538 596Z"/>
      <path d="M483 617Q495 625 474 624C306 605 182 711 181 866C181 1006 288 1113 429 1110C515 1108 586 1060 635 1007Q645 996 637 1014C556 1156 410 1212 266 1160C127 1111 48 969 84 819C123 649 307 544 483 617Z"/>
      <path d="M873 841C895 703 1025 588 1172 594C1327 600 1456 732 1457 886C1457 1048 1316 1188 1141 1185Q1120 1183 1147 1174C1278 1135 1361 1045 1363 925C1366 794 1258 683 1123 682C1019 681 936 743 885 849Q870 869 873 841Z"/>
    </svg>
  </span>;
  return <Sign74 type={type} legend={bright}/>;
}

type Metric={title:string;value:string;icon:IconKey};
function metric(title:string,n:number|null|undefined,unit:string,icon:IconKey,digits=0):Metric|null{
  return measured(n) ? {title,value:format(n,digits)+(unit?" "+unit:""),icon} : null;
}
function time(title:string,n?:number|null):Metric|null{
  return measured(n)?{title,value:hours77(n),icon:"clock"}:null;
}
const available=(items:(Metric|null)[])=>items.filter((v):v is Metric=>v!==null);
function rideCore(a:Activity){
  return available([time("Em movimento",a.durationMinutes),metric("Vel. média",a.averageSpeedKmh,"km/h","speed",1),metric("Elevação",a.elevationMeters,"m","hill")]);
}
function rideExtra(a:Activity){
  return available([time("Tempo decorrido",a.elapsedMinutes),metric("Vel. máxima",a.maxSpeedKmh,"km/h","speed",1),
    metric("FC média",a.heartRateAverage,"bpm","heart"),metric("FC máxima",a.heartRateMax,"bpm","heart"),
    metric("Potência média",a.powerAverage,"W","bolt"),metric("Potência ponderada",a.powerWeighted,"W","bolt"),
    metric("Potência máxima",a.powerMax,"W","bolt"),metric("Calorias",a.calories,"kcal","kcal"),
    metric("Esforço relativo",a.relativeEffort,"","heart")]);
}
function Tiles({items}:{items:Metric[]}){
  return items.length?<dl className={css.tiles}>{items.map(m=><div key={m.title}>
    <dt><Icon name={m.icon}/>{m.title}</dt><dd>{m.value}</dd></div>)}</dl>:null;
}
function Topo(){
  return <svg className={css.topo} aria-hidden="true" viewBox="0 0 220 180" fill="none" stroke="currentColor">
    {Array.from({length:22},(_,i)=><path key={i} transform={"translate("+(i*5)+" 0)"} d="M-10-20C-3 21 133 18 109 86S90 142 231 193"/>)}
  </svg>
}

type Actions={
  a:Activity;
  gears?:PerformanceGear[];
  label:string;
  onEdit:()=>void;
};
function classification(a:Activity){
  switch (a.cyclingKindSource) {
    case "MANUAL": return "Classificação manual · preservada na sincronização";
    case "GEAR": return "Classificação pela bicicleta";
    case "SPORT": return "Classificação pelo Strava";
    case "UNKNOWN": return "Tipo de bicicleta a confirmar";
    default: return "Classificação anterior preservada";
  }
}

export function Bike77({a,gears,label,onEdit,onClose,children}:Actions&{onClose:()=>void;children?:ReactNode}){
  const ref=useRef<HTMLDialogElement>(null);
  const core=rideCore(a);
  useEffect(()=>{
    const element=ref.current!;
    element.showModal();
    return ()=>element.close();
  },[]);
  return <dialog ref={ref} className={css.dialog} aria-label={a.title} aria-modal="true" role="dialog" data-bike77=""
    onCancel={e=>{e.preventDefault();onClose();}}>
    <div className={css.hero}>
      <Topo/>
      <div className={css.kicker}><Sport type={summarySport(a,gears)} bright/>{label}
        <button type="button" aria-label="Fechar" className={css.circle} onClick={onClose}><span className={css.sr}>Fechar</span><Icon name="x"/></button></div>
      <h2>{a.title}</h2>
      <div className={css.sub}><ActivityDate77 value={a.date}/> · {origin(a)}</div>
      {measured(a.distanceKm)&&<div className={css.big} aria-label="Distância">{format(a.distanceKm,1)}<small> km</small></div>}
      {!!core.length&&<dl className={css.primary}>{core.map(m=><div key={m.title}><dt>{m.title}</dt><dd>{m.value}</dd></div>)}</dl>}
    </div>
    <div className={css.body}>
      <Tiles items={rideExtra(a)}/>
      <details className={css.gear}>
        <summary><Icon name="bike"/><span><small>Bicicleta</small><strong>{gearDisplay(a,gears)}</strong></span><Icon name="next"/></summary>
        <div><strong>Tipo de ciclismo</strong> · {label}<p>{classification(a)}</p>{children}</div>
      </details>
      {(a.notes||a.description)&&<details className={css.notes}>
        <summary><Icon name="notes"/>Observações<Icon name="down"/></summary>
        {a.description&&<p><strong>Descrição</strong><br/>{a.description}</p>}
        {a.notes&&<p>{a.notes}</p>}
      </details>}
    </div>
    <div className={css.footer}><button type="button" data-edit77="" onClick={onEdit}><Icon name="edit"/>Editar atividade</button></div>
  </dialog>;
}

function More({onDelete}:{onDelete:()=>void}){
  const [open,setOpen]=useState(false);
  const el=useRef<HTMLDivElement>(null);
  const button=useRef<HTMLButtonElement>(null);
  useEffect(()=>{
    if(!open)return;
    function closeOutside(e:PointerEvent){if(!el.current?.contains(e.target as Node))setOpen(false)}
    document.addEventListener("pointerdown",closeOutside);
    return ()=>document.removeEventListener("pointerdown",closeOutside);
  },[open]);
  return <div ref={el} className={css.more} onBlur={e=>{if(e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget as Node))setOpen(false);}}
    onKeyDown={e=>{if(e.key==="Escape"){setOpen(false);button.current?.focus({preventScroll:true})}}}>
    <button type="button" data-more77="" aria-expanded={open} aria-label="Mais opções da atividade" ref={button} onClick={()=>setOpen(!open)}><Icon name="more"/></button>
    {open&&<div><button type="button" data-remove77="" onClick={()=>{setOpen(false);button.current?.focus({preventScroll:true});onDelete()}}>Excluir atividade</button></div>}
  </div>;
}

type PreviewProps=Actions & {onOpen:()=>void;onDelete:()=>void;onCollapse:MouseEventHandler<HTMLButtonElement>;small:boolean};
function Preview({a,gears,label,onEdit,onOpen,onDelete,onCollapse,small}:PreviewProps){
  const sport=summarySport(a,gears), day=date77(a.date);
  const distance=measured(a.distanceKm);
  const duration=measured(a.durationMinutes);
  const main=distance ? format(a.distanceKm!,2) : duration ? hours77(a.durationMinutes!) : "";
  const durationMetric=!distance?null:time(a.type==="CYCLING"||a.type==="RUNNING"?"Em movimento":"Duração",a.durationMinutes);
  const exercises=a.type==="STRENGTH"&&a.strengthExercises?.length ? metric("Exercícios",a.strengthExercises.length,"","notes"):null;
  const tennis:Metric|null=a.type==="TENNIS"?{title:a.tennisKind==="MATCH"?"Partida":"Treino de tênis",value:a.tennisScore||a.tennisOpponent||"Tênis",icon:"notes"}:null;
  const stats=available([exercises,tennis,metric(small?"Média":"Velocidade média",a.averageSpeedKmh,"km/h","speed",1),
    metric("Elevação",a.elevationMeters,"m","hill"),metric("Energia",a.calories,"kcal","kcal")]);
  const side=durationMetric||stats[0];
  const others=stats.filter(s=>s!==side);
  return <aside className={css.preview} id="detail74" data-selected77={a.id} aria-label="Treino em foco">
    <div className={css.hero}>
      <Topo/>
      {small?<button type="button" className={css.collapse} aria-pressed="true" aria-expanded="true" onClick={onCollapse}>
        <Sport type={sport} bright/><span><strong>{a.title}</strong><small>{day.week}, {day.short} · {label} · {origin(a)}</small></span><Icon name="up"/>
      </button>:<>
        <div className={css.kicker}><Sport type={sport} bright/>{label}<More onDelete={onDelete}/></div>
        <h2>{a.title}</h2>
        <div className={css.sub}><ActivityDate77 value={a.date}/> · {origin(a)}</div>
      </>}
      <div className={css.main}>
        {!!main&&<div className={css.big}>{main}{distance&&<small> km</small>}</div>}
        {small&&side&&<div className={css.side}><span>{side.title}</span><strong>{side.value}</strong></div>}
      </div>
      {small&&!!others.length&&<dl className={css.mobileStats}>{others.map(m=><div key={m.title}><dt>{m.title}</dt><dd>{m.value}</dd></div>)}</dl>}
    </div>
    {!small&&<>
      <Tiles items={available([durationMetric,...stats])}/>
      {a.type==="CYCLING"&&<div className={css.equipment}><Icon name="bike"/>Bicicleta<strong>{gearDisplay(a,gears)}</strong></div>}
    </>}
    <div className={css.actions}>
      <button type="button" className={css.edit} data-edit77="" onClick={onEdit}><Icon name="edit"/>Editar</button>
      {small&&<More onDelete={onDelete}/>}
      <button type="button" className={css.view} data-open77="" onClick={onOpen}>Ver detalhes<Icon name="arrow"/></button>
    </div>
  </aside>
}

const query="(max-width: 960px)";
const subscribe=(notify:()=>void)=>{
  const mq=window.matchMedia(query);
  mq.addEventListener("change",notify);
  return ()=>mq.removeEventListener("change",notify);
};
const getSnapshot=()=>window.matchMedia(query).matches;

type ListProps={
  rows:Activity[];gears?:PerformanceGear[];filters:ReactNode;empty:ReactNode;
  selected:string|null;onSelect:(id:string|null)=>void;label:(a:Activity)=>string;
  onEdit:(a:Activity)=>void;onOpen:(a:Activity)=>void;onDelete:(id:string)=>void;
  search:string;onSearch:(q:string)=>void;
};

function Row({a,small,gears,label,current,onClick}:{a:Activity;small:boolean;gears?:PerformanceGear[];label:string;current:boolean;onClick:MouseEventHandler<HTMLButtonElement>}){
  const date=date77(a.date);
  const km=measured(a.distanceKm)?format(a.distanceKm,2)+" km":null;
  const duration=measured(a.durationMinutes)?hours77(a.durationMinutes):null;
  const ex=a.type==="STRENGTH"&&a.strengthExercises?.length ? a.strengthExercises.length+(a.strengthExercises.length===1?" exercício":" exercícios"):null;
  return <button type="button" className={css.row} data-row77={a.id} aria-pressed={current} aria-expanded={small?current:undefined} onClick={onClick}>
    <time dateTime={a.date} aria-label={date.week+", "+date.long}><b>{date.week}</b>{small?date.day:date.short}</time>
    <Sport type={summarySport(a,gears)}/>
    <span className={css.name}><strong>{a.title}</strong><small>{label} · {origin(a)}{!small&&ex?" · "+ex:""}</small></span>
    {small?<span className={css.result}><strong>{km||duration||"—"}</strong><small>{km?duration:ex}</small></span>:<>
      <strong>{duration||"—"}</strong><strong>{km||"—"}</strong>{current&&<Icon name="next"/>}
    </>}
  </button>
}

// Keep the tapped row at the same visual position when another row above it closes.
function scrollParent(el:HTMLElement){
  let parent=el.parentElement;
  while(parent && parent!==document.body){
    if(/^(auto|scroll)$/.test(getComputedStyle(parent).overflowY)&&parent.scrollHeight>parent.clientHeight)return parent;
    parent=parent.parentElement;
  }
  return document.scrollingElement||document.documentElement;
}

export function Activities77(props:ListProps){
  const {rows,gears,selected,onSelect,search,onSearch,label}=props;
  const small=useSyncExternalStore(subscribe,getSnapshot,()=>false);
  const [searching,setSearching]=useState(!!search);
  const [closed,setClosed]=useState<string[]>([]);
  const input=useRef<HTMLInputElement>(null);
  const anchor=useRef<{el:HTMLElement;top:number;parent:Element}|null>(null);
  const items=useMemo(()=>{
    const q=fold(search);
    return q?rows.filter(a=>fold(a.title).includes(q)):rows;
  },[rows,search]);
  const groups=useMemo(()=>{
    const result=new Map<string,Activity[]>();
    for(const item of items){
      const key=item.date.slice(0,7);
      if(!result.has(key))result.set(key,[]);
      result.get(key)!.push(item);
    }
    return Array.from(result.entries());
  },[items]);
  const focused=selected===""&&small?undefined:items.find(a=>a.id===selected)??items[0];
  useLayoutEffect(()=>{
    const a=anchor.current;
    anchor.current=null;
    if(a&&a.el.isConnected){
      const delta=a.el.getBoundingClientRect().top-a.top;
      if(Math.abs(delta)>0.5)a.parent.scrollTop+=delta;
      a.el.querySelector("button")?.focus({preventScroll:true});
    }
  },[selected]);
  useEffect(()=>{if(searching&&small)input.current?.focus({preventScroll:true})},[searching,small]);
  useEffect(()=>setClosed([]),[rows,search]);
  function choose(element:HTMLElement,id:string){
    if(small)anchor.current={el:element,top:element.getBoundingClientRect().top,parent:scrollParent(element)};
    onSelect(id);
  }
  function show(a:Activity,onCollapse:MouseEventHandler<HTMLButtonElement>){
    return <Preview key={a.id} a={a} gears={gears} label={label(a)} small={small}
      onEdit={()=>props.onEdit(a)} onOpen={()=>props.onOpen(a)} onDelete={()=>props.onDelete(a.id)} onCollapse={onCollapse}/>;
  }
  return <div className={css.workspace} data-activities77="">
    <div className={css.toolbar}>
      <h2>Atividades <span aria-live="polite" data-count77="">{items.length}</span></h2>
      {small&&<button type="button" aria-label={searching?"Fechar busca":"Buscar atividade"} aria-expanded={searching} data-toggle77=""
        onClick={()=>{if(searching)onSearch("");setSearching(!searching)}}><Icon name={searching?"x":"search"}/></button>}
      {(!small||searching)&&<label className={css.search}><Icon name="search"/>
        <input type="search" ref={input} value={search} placeholder="Buscar atividade" aria-label="Buscar atividade" onChange={e=>{onSearch(e.target.value);onSelect(null)}}/>
      </label>}
      <div className={css.filters} onChange={()=>onSelect(null)}>{props.filters}</div>
    </div>
    {!items.length?props.empty:<div className={css.split}>
      <div className={css.list}>
        {groups.map(([month,group])=>{
          const [yr,mo]=month.split("-");
          const expanded=!closed.includes(month);
          return <div key={month} className={css.month}>
            <button type="button" aria-expanded={expanded} className={css.monthTitle} onClick={()=>setClosed(expanded?[...closed,month]:closed.filter(m=>m!==month))}>
              {months[Number(mo)-1]} {yr}<Icon name={expanded?"down":"next"}/>
            </button>
            {expanded&&<>
              {!small&&<div className={css.columns}><span>Data</span><span>Atividade</span><span>Duração</span><span>Distância</span></div>}
              {group.map(a=>{
                const active=focused?.id===a.id;
                return <div key={a.id} data-entry77={a.id} className={css.entry}>
                  {small&&active ? show(a,e=>choose(e.currentTarget.closest<HTMLElement>("[data-entry77]")!,"")) :
                    <Row a={a} gears={gears} current={active} small={small} label={label(a)}
                      onClick={e=>choose(e.currentTarget.parentElement!,a.id)}/>}
                </div>;
              })}
            </>}
          </div>
        })}
      </div>
      {!small&&focused&&show(focused,()=>{})}
    </div>}
  </div>;
}
