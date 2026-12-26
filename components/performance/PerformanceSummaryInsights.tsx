"use client";
import {useState} from "react";
import type {PerformanceActivity,PerformanceGoal} from "@/types/performance";
import {performanceInsights,activityTotals,changePercent,dayOffset} from "@/lib/performance-insights";
import styles from "./PerformanceSummaryInsights.module.css";
import s from "./Compare77.module.css";
import Icon from "./InsightIcon77";
const labels:Record<string,string>={CYCLING:"Ciclismo",STRENGTH:"Musculação",PILATES:"Pilates",RUNNING:"Corrida",TENNIS:"Tênis",OTHER:"Outros"};
const metrics=[['distance','Distância','km'],['minutes','Tempo','min'],['elevation','Altimetria','m'],['count','Treinos','']] as const;
const fmt=(n:number)=>n.toLocaleString("pt-BR",{maximumFractionDigits:1});
const date=(d:string)=>d?d.split('-').reverse().join('/'):'Sem registros';
const days=(n:number)=>n===1?"1 dia":`${n} dias`;
const months="Jan Fev Mar Abr Mai Jun Jul Ago Set Out Nov Dez".split(" ");
const monthName=(m:string)=>months[Number(m.slice(5,7))-1];
const spanLabel=(a:string,b:string)=>monthName(a)+(a.slice(0,4)===b.slice(0,4)?"":" "+a.slice(0,4))+"–"+monthName(b)+" "+b.slice(0,4);
const show=(n:number,key:typeof metrics[number][0])=>{
 if(key==="minutes"){
   const value=Math.round(n);
   return value>=60?Math.floor(value/60)+"h"+String(value%60).padStart(2,"0"):value+" min";
 }
 return fmt(n)+(key==="distance"?" km":key==="elevation"?" m":"");
};
type Open=(a:PerformanceActivity)=>void;
function Origin({items,onOpen}:{items:PerformanceActivity[];onOpen:Open}){
 return <details className={styles.origin}><summary>Ver {items.length} registros de origem</summary>{items.length?items.map(a=><button key={a.id} type="button" onClick={()=>onOpen(a)}><span>{a.title||labels[a.type]}<small>{date(a.date)} · {labels[a.type]}</small></span><span>→</span></button>):<p>Nenhuma atividade registrada nesse intervalo.</p>}</details>;
}
function Sources({items,onOpen}:{items:PerformanceActivity[];onOpen:Open}){
 const [open,setOpen]=useState(false);
 return <details className={s.sources} onToggle={e=>setOpen(e.currentTarget.open)}>
   <summary><Icon name="list"/>Ver {items.length} {items.length===1?"registro":"registros"} de origem<Icon name="next" size={16}/></summary>
   {open&&<div>{items.length?items.map(a=><button key={a.id} type="button" onClick={()=>onOpen(a)}>
     <span>{a.title||labels[a.type]}<small>{date(a.date)} · {labels[a.type]}</small></span><Icon name="next" size={16}/>
   </button>):<p>Nenhuma atividade registrada nesse intervalo.</p>}</div>}
 </details>;
}
function Delta({value}:{value:number|null}){
 const dir=value===null?"none":value>0?"up":value<0?"down":"equal";
 return <span className={s.delta} data-direction={dir} title={value===null?"Sem base percentual":undefined}>{value===null?"Sem base":(value>0?"+":"")+fmt(value)+"%"}</span>;
}
type Pair={items:PerformanceActivity[];previous:PerformanceActivity[]};
function MonthNumbers({items,previous,prior}:Pair&{prior:string}){
 const a=activityTotals(items),b=activityTotals(previous);
 return <div>
   <div className={s.lead}><strong>{fmt(a.distance)}<span> km</span></strong><Delta value={changePercent(a.distance,b.distance)}/></div>
   <div className={s.last}>{prior} <b>{show(b.distance,"distance")}</b></div>
   <div className={s.bits}>{metrics.slice(1).map(([key,label])=>
      <div key={key}><span>{label}</span><div><strong>{show(a[key],key)}</strong><Delta value={changePercent(a[key],b[key])}/></div><small>{prior} · {show(b[key],key)}</small></div>
   )}</div>
 </div>;
}
function TwoPeriods({items,previous}:Pair){
 const a=activityTotals(items),b=activityTotals(previous);
 return <div className={s.periods}>{metrics.map(([key,label])=>{
   const max=Math.max(0,a[key],b[key]);
   const length=(n:number)=>max>0?Math.max(0,n/max*100)+"%":"0%";
   return <div key={key} className={s.pair}>
     <b data-kind={key}><Icon name={key}/>{label}</b>
     <div aria-hidden="true" className={s.bars}><i style={{width:length(a[key])}}/><i style={{width:length(b[key])}}/></div>
     <div className={s.quantities}><strong><span className={s.sr}>Último período </span>{show(a[key],key)}</strong><span><span className={s.sr}>Período anterior </span>{show(b[key],key)}</span></div>
     <Delta value={changePercent(a[key],b[key])}/>
   </div>;
 })}</div>;
}
function Recent({week,activeDays,daysWithoutRecord}:Pick<ReturnType<typeof performanceInsights>,"week"|"activeDays"|"daysWithoutRecord">){
 const totals=activityTotals(week);
 return <>
  <div className={s.week}>
   <div className={s.ring} aria-hidden="true">
    <svg viewBox="0 0 100 100">{Array.from({length:7},(_,i)=>
     <circle key={i} r={42} cx={50} cy={50} transform={`rotate(${-88+i*360/7} 50 50)`} stroke={i<activeDays?"#148367":"#dfece6"} fill="none" strokeWidth={10} pathLength={700} strokeDasharray="88 612"/>)}</svg>
    <b>{activeDays}/7</b>
   </div>
   <div><strong>{days(activeDays)} {activeDays===1?"ativo":"ativos"}</strong>
     <span>{week.length} {week.length===1?"treino":"treinos"} · {days(daysWithoutRecord)} sem registro</span>
   </div>
  </div>
  <div className={s.three}>{metrics.slice(0,3).map(([key,label])=>
    <div key={key}><span data-kind={key}><Icon name={key} size={16}/>{label}</span><strong>{show(totals[key],key)}</strong></div>
  )}</div>
 </>;
}
export function PerformanceStreak({activities,today,onOpen}:{activities:PerformanceActivity[];today:string;onOpen:Open}){
 const {streak,items}=performanceInsights(activities,today);
 const end=items.some(a=>a.date===today)?today:dayOffset(today,-1);
 const range=(start:string,last:string)=>start===last?date(start):date(start)+" a "+date(last);
 return <section className={s.card} data-streak77="">
   <div className={s.streakTitle}><Icon name="flame" size={38}/><h2>Sequência de atividades</h2></div>
   <div className={s.sides}>
    <div><span>Sequência atual</span><strong>{days(streak.current)}</strong>
     <small>{streak.current?range(dayOffset(end,1-streak.current),end):"Sem sequência atual"}</small>
    </div>
    <div><span><Icon name="trophy"/>Recorde</span><strong>{days(streak.longest)}</strong>
     <small>{streak.start?range(streak.start,streak.end):"Sem registros"}</small>
    </div>
   </div>
   <div className={s.explain}><b><Icon name="info"/>Como a sequência é calculada</b>
    <span>Vários treinos no mesmo dia contam uma vez. Dias sem registro não confirmam descanso.</span>
   </div>
   <Sources items={items.filter(a=>a.date>=streak.start&&a.date<=streak.end)} onOpen={onOpen}/>
 </section>;
}
export default function PerformanceSummaryInsights({activities,today,selectedMonth,goals,onConfigureGoal,onEditGoal,onOpen}:{activities:PerformanceActivity[];today:string;selectedMonth?:string;goals:PerformanceGoal[];onConfigureGoal:()=>void;onEditGoal:(g:PerformanceGoal)=>void;onOpen:Open}){
 const [length,setLength]=useState<3|6|12>(3),info=performanceInsights(activities,today,length);
 const monthKey=selectedMonth||today.slice(0,7);
 const [year,month]=monthKey.split("-").map(Number);
 const partial=monthKey===today.slice(0,7);
 const monthReference=partial?today:`${monthKey}-${String(new Date(year,month,0).getDate()).padStart(2,"0")}`;
 const monthly=monthReference===today?info:performanceInsights(activities,monthReference,length);
 const prior=monthName(monthly.lastMonth);
 const startWeek=date(info.start7).slice(0,info.start7.slice(0,4)===today.slice(0,4)?5:10);
 return <div className={styles.stack}>
  <div className={s.layout} data-comparisons77="">
   <section className={`${s.card} ${s.month}`}>
    <div className={s.head}><h2>Comparação mensal</h2><span className={s.tag}>{partial?"Mês parcial":"Mês selecionado"}</span></div>
    <span className={s.sr}>{partial?"MÊS ATUAL PARCIAL":"MÊS SELECIONADO"}</span>
    <p>01 a {date(monthReference)} × {prior.toLowerCase()} {monthly.lastMonth.slice(0,4)} completo</p>
    <MonthNumbers items={monthly.current} previous={monthly.previous} prior={prior}/>
    <Sources items={[...monthly.current,...monthly.previous]} onOpen={onOpen}/>
   </section>
   <section className={s.card}>
    <div className={s.head}><h2>Atividade recente</h2><small>{startWeek} a {date(today)}</small></div>
    <Recent {...info}/>
    <Sources items={info.week} onOpen={onOpen}/>
   </section>
   <section className={s.card}>
    <div className={s.head}><h2>Comparação entre períodos</h2>
     <label><span>Meses encerrados</span><select aria-label="Janela de meses encerrados" value={length} onChange={e=>setLength(Number(e.target.value) as 3|6|12)}>
      {([3,6,12] as const).map(n=><option key={n} value={n}>{n} meses × {n} anteriores</option>)}
     </select></label>
    </div>
    <div className={s.legend}><b>{spanLabel(monthly.startA,monthly.endA)}</b><b>{spanLabel(monthly.startB,monthly.endB)}</b><span>Meses encerrados</span></div>
    <TwoPeriods items={monthly.periodA} previous={monthly.periodB}/>
    <Sources items={[...monthly.periodA,...monthly.periodB]} onOpen={onOpen}/>
   </section>
   <PerformanceStreak activities={activities} today={today} onOpen={onOpen}/>
  </div>
  <div><section className={styles.panel}><header><div><small>REGISTROS ATÉ HOJE</small><h2>Distribuição por modalidade</h2></div></header>{info.distribution.length?info.distribution.map(item=><div key={item.type} className={styles.sport}><strong>{labels[item.type]||item.type}</strong><span>{item.count} atividades</span><Origin items={item.records} onOpen={onOpen}/></div>):<p>Nenhuma atividade registrada.</p>}</section></div>
  <section className={styles.panel}><header><div><small>OPCIONAIS · CONFIGURAÇÃO EXISTENTE</small><h2>Metas de Performance</h2></div><button type="button" onClick={onConfigureGoal}>+ Configurar meta</button></header><p>Metas mensais ou anuais, gerais ou por modalidade. Nenhuma meta é ativada automaticamente.</p>{goals.length?goals.map(goal=>{const items=info.items.filter(a=>a.date.startsWith(goal.period==='MONTHLY'?`${goal.year}-${String(goal.month||1).padStart(2,'0')}`:String(goal.year))&&(!goal.activityType||a.type===goal.activityType)),sum=activityTotals(items),metric=goal.metric==='DISTANCE_KM'?'distance':goal.metric==='DURATION_MINUTES'?'minutes':goal.metric==='ELEVATION_METERS'?'elevation':'count',spec=metrics.find(m=>m[0]===metric)!;return <button type="button" className={styles.goal} key={goal.id} onClick={()=>onEditGoal(goal)}><strong>{goal.activityType?labels[goal.activityType]:'Todas as modalidades'} · {spec[1]}</strong><span>{fmt(sum[metric])} / {fmt(goal.target)} {spec[2]} · {goal.period==='MONTHLY'?`${String(goal.month).padStart(2,'0')}/`:''}{goal.year}</span><small>Editar configuração →</small></button>;}):<p>Sem metas configuradas. Ative somente se desejar.</p>}</section>
 </div>;
}
