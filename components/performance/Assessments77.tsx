"use client";
import {useEffect,useState} from "react";
import type {PerformanceAssessment} from "@/types/performance";
import type {Assessment} from "@/types/models";
import {
 assessmentInsightMetrics as metrics, assessmentInsightValue as value, assessmentInsightSeries,
 assessmentInsightDifference, assessmentReminderDate, type InsightMetric
} from "@/lib/assessments/insights";
import Icon from "./InsightIcon77";
import s from "./Assessments77.module.css";

type Props={
 assessments:PerformanceAssessment[];
 onEdit:(record:PerformanceAssessment)=>void;
 onDelete:(id:string)=>void;
 onCreate:()=>void;
};
type Panel="history"|"compare"|"bell";
type Frame=PerformanceAssessment & Assessment;
type Spec=typeof metrics[number];
const preference="dmp_assessment_reminder_v1:performance-owner";
const fmt=(v:number)=>v.toLocaleString("pt-BR",{maximumFractionDigits:2});
const measure=(n:number|null|undefined,unit="")=>n!=null&&Number.isFinite(n)?fmt(n)+(unit&&unit!=="%"?" ":"")+unit:"—";
const date=(iso:string)=>iso.split("-").reverse().join("/");
const quick=(iso:string)=>date(iso).slice(0,5);
function choice(item:Assessment,items:Assessment[]) {
 const sameDate=items.filter(row=>row.date===item.date);
 return date(item.date)+(sameDate.length>1?" · "+(sameDate.indexOf(item)+1):"");
}
function Difference({n,unit}:{n:number|null;unit:string}){
 if(n===null||!Number.isFinite(n))return <span aria-label="Sem comparação">—</span>;
 const rounded=Number(n.toFixed(2));
 return <span className={s.delta} data-direction={rounded>0?"up":rounded<0?"down":"same"}>
   {rounded>0?"+":""}{fmt(rounded)} {unit==="%"?"p.p.":unit}
 </span>;
}

// O intervalo civil entre as datas define a distância horizontal no gráfico.
function Trend({items,spec,open}:{items:Frame[];spec:Spec;open:(id:string)=>void}){
 const series=assessmentInsightSeries(items,spec.key);
 if(!series.length)return <p>Sem valores registrados para {spec.label.toLowerCase()} ({spec.unit}).</p>;
 const latest=series.at(-1)!,first=series[0],selected=items.find(item=>item.id===latest.id)!;
 const before=items[items.indexOf(selected)-1];
 const min=Math.min(...series.map(row=>row.value)),max=Math.max(...series.map(row=>row.value));
 const span=Date.parse(latest.date)-Date.parse(first.date);
 const points=series.map(row=>({...row,
   x:span?(Date.parse(row.date)-Date.parse(first.date))/span*100:50,
   y:max===min?48:82-72*(row.value-min)/(max-min)
 }));
 const path=points.map(p=>p.x+","+p.y).join(" ");
 // Suprimir apenas as legendas que colidiriam. Cada ponto continua acessível via teclado.
 const labels=new Set<string>();
 let nextX=Infinity;
 for(let i=points.length-1;i>=0;i--){
   const p=points[i];
   if(nextX-p.x>=15){labels.add(p.id);nextX=p.x;}
 }
 const change=assessmentInsightDifference(before,selected,spec.key);
 return <>
   <div className={s.result} aria-live="polite">
    <strong>{fmt(latest.value)}<span>{spec.unit}</span></strong>
    {change!==null&&before&&<div><Difference n={change} unit={spec.unit}/><small>desde {quick(before.date)}{before.date.slice(0,4)===latest.date.slice(0,4)?"":"/"+before.date.slice(0,4)}</small></div>}
   </div>
   <small>{selected===items.at(-1)?"Última avaliação em ":"Última medida em "}{date(latest.date)}</small>
   <div className={s.plot} role="group" aria-label={`${spec.label} em ${spec.unit}. A linha liga somente medidas registradas.`}>
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
     {points.length>1&&<>
       <defs><linearGradient id="trendFill77" gradientTransform="rotate(90)"><stop stopColor="#d4fa74" stopOpacity=".22"/><stop offset="1" stopColor="#d4fa74" stopOpacity=".02"/></linearGradient></defs>
       <polygon points={path+" "+points.at(-1)!.x+",100 "+points[0].x+",100"} fill="url(#trendFill77)"/>
       <polyline points={path} stroke="#d4fa74" strokeWidth="2.6" fill="none" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
     </>}
    </svg>
    {points.map((p,i)=>{
      const label=`${date(p.date)} · ${measure(p.value,spec.unit)}`;
      return <div key={p.id} style={{left:p.x+"%"}} className={s.guide} data-current={i===points.length-1}>
       <button type="button" style={{top:p.y+"%"}} title={label} aria-label={"Abrir avaliação de "+label} onClick={()=>open(p.id)}>
        <span data-hide={!labels.has(p.id)}>{fmt(p.value)}</span>
       </button>
       {labels.has(p.id)&&<small aria-hidden="true">{quick(p.date)}</small>}
      </div>;
    })}
   </div>
 </>;
}
function Composition({recent,before}:{recent?:Frame;before?:Frame}){
 return <section className={s.body}>
  <h3>Composição corporal</h3>
  {!recent?<p>Nenhuma avaliação registrada ainda.</p>:<>
    <p>{before?quick(recent.date)+(before.date.slice(0,4)===recent.date.slice(0,4)?"":"/"+recent.date.slice(0,4))+" em relação a "+date(before.date):date(recent.date)}</p>
    {metrics.slice(1,4).map(spec=><div key={spec.key} data-part={spec.key} className={s.part}>
      <Icon name={spec.key==="bodyFatPercent"?"bodyFatPercent":spec.key==="muscleMass"?"muscleMass":"leanMass"} size={32}/>
      <b>{spec.label}</b><strong>{measure(value(recent,spec.key),spec.unit)}</strong>
      <Difference n={assessmentInsightDifference(before,recent,spec.key)} unit={spec.unit}/>
    </div>)}
    <small>{recent.waistCm==null?"Cintura sem registro nesta avaliação.":"Cintura · "+measure(recent.waistCm,"cm")}</small>
  </>}
 </section>;
}
function Compare({items,a,b,setA,setB}:{items:Frame[];a:Frame|undefined;b:Frame|undefined;setA:(id:string)=>void;setB:(id:string)=>void}){
 if(!a||!b||items.length<2)return <p>Registre duas avaliações para comparar os indicadores.</p>;
 const swap=()=>{setA(b.id);setB(a.id)};
 const selector=(mark:string,record:Frame,apply:(id:string)=>void)=><label>{mark}
   <select aria-label={"Avaliação "+mark} value={record.id} onChange={e=>apply(e.target.value)}>{items.map(item=>
    <option key={item.id} value={item.id}>{choice(item,items)}</option>)}</select>
 </label>;
 const different=(a.sourceFileName||a.sourceUrl||"")!==(b.sourceFileName||b.sourceUrl||"");
 return <>
  <div className={s.choices}>
   {selector("A",a,setA)}<button type="button" aria-label="Inverter avaliações A e B" onClick={swap}><Icon name="compare"/></button>{selector("B",b,setB)}
  </div>
  {a.id===b.id?<p>Selecione duas avaliações diferentes.</p>:<>
   <table className={s.matrix} aria-label="Diferença B menos A, em valores originais">
    <thead><tr><th scope="col">Indicador</th><th scope="col">A</th><th scope="col">B</th><th scope="col">B − A</th></tr></thead>
    <tbody>{metrics.map(m=><tr key={m.key}>
     <th scope="row">{m.label} ({m.unit})</th>
     <td>{measure(value(a,m.key))}</td><td><b>{measure(value(b,m.key))}</b></td>
     <td><Difference n={assessmentInsightDifference(a,b,m.key)} unit={m.unit}/></td>
    </tr>)}</tbody>
   </table>
   {different&&<p>As fontes são diferentes. Confira o método de medição.</p>}
   <small>p.p. = pontos percentuais. As variações não indicam diagnóstico.</small>
  </>}
 </>;
}
function History({items,assessments,onEdit,onDelete,onCreate}:{items:Frame[]}&Props){
 const records=new Map(assessments.map(r=>[r.id,r]));
 if(!items.length)return <button type="button" onClick={onCreate}>Registrar avaliação</button>;
 return <>
   <div className={s.labels}><b>Data</b><b>Peso</b><b>Gordura</b></div>
   {[...items].reverse().map(item=><details key={item.id} id={`performance-assessment-${item.id}`} className={s.exam}>
    <summary><b>{choice(item,items)}</b><span>{measure(item.weight,"kg")}</span><span>{measure(item.bodyFatPercent,"%")}</span><Icon name="next" size={15}/></summary>
    <div>
     {metrics.slice(2).map(m=><p key={m.key}>{m.label} · {measure(value(item,m.key),m.unit)}</p>)}
     <p>Cintura · {measure(item.waistCm,"cm")}</p>
     {item.notes&&<p>{item.notes}</p>}
     <div className={s.actions}>
      <button type="button" onClick={()=>onEdit(records.get(item.id)!)}>Editar</button>
      <button type="button" onClick={()=>onDelete(item.id)}>Excluir</button>
     </div>
    </div>
   </details>)}
 </>;
}
export default function Assessments77(props:Props){
 const {assessments}=props;
 const items:Frame[]=assessments.map(r=>({...r,weight:r.weightKg,muscleMass:r.muscleMassKg,measurements:{},photos:[],notes:r.notes||""}))
   .sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id));
 const [metric,setMetric]=useState<InsightMetric>("weight");
 const spec=metrics.find(m=>m.key===metric)!;
 const [aId,setA]=useState(""),[bId,setB]=useState("");
 const a=items.find(r=>r.id===aId)||items.at(-2),b=items.find(r=>r.id===bId)||items.at(-1);
 const [active,setActive]=useState<Panel|null>(null);
 const [interval,setIntervalDays]=useState(0),[message,setMessage]=useState("");
 useEffect(()=>{
  try{
    const stored=Number(localStorage.getItem(preference));
    if(Number.isInteger(stored)&&stored>=0&&stored<=730)setIntervalDays(stored);
  }catch{setMessage("Preferência indisponível neste navegador.")}
 },[]);
 function change(days:number){
  setIntervalDays(days);
  try{localStorage.setItem(preference,String(days));setMessage("");}
  catch{setMessage("Não foi possível salvar. Este aviso vale apenas nesta tela.")}
 }
 const reminder=assessmentReminderDate(items,interval);
 const now=new Date(),today=[now.getFullYear(),String(now.getMonth()+1).padStart(2,"0"),String(now.getDate()).padStart(2,"0")].join("-");
 function open(id:string){
  setActive("history");
  requestAnimationFrame(()=>{
   const node=document.getElementById("performance-assessment-"+id);
   if(node instanceof HTMLDetailsElement){
    node.open=true;
    node.querySelector("summary")?.focus({preventScroll:true});
    node.scrollIntoView({block:"center"});
   }
  });
 }
 const toggle=(key:Panel,label:string,desc:string)=><button className={s.trigger} data-history77={key==="history"?"":undefined} type="button" aria-expanded={active===key} aria-controls={"panel77-"+key} onClick={()=>setActive(active===key?null:key)}>
   <Icon name={key} size={20}/><b>{label}</b><small>{desc}</small><Icon name="next" size={16}/>
 </button>;
 return <div className={s.grid} data-assessments77="">
  <section className={s.chart}>
   <div className={s.metric}><b>Evolução</b>
    <select aria-label="Indicador" value={metric} onChange={e=>setMetric(e.target.value as InsightMetric)}>{metrics.map(m=>
     <option key={m.key} value={m.key}>{m.label} ({m.unit})</option>)}</select>
   </div>
   <Trend items={items} spec={spec} open={open}/>
  </section>
  <Composition recent={items.at(-1)} before={items.at(-2)}/>
  <section className={s.compare}>
   {toggle("compare","Comparar avaliações",a&&b?quick(a.date)+" e "+quick(b.date):"")}
   <div className={s.inside} id="panel77-compare">
    <h3>Comparar avaliações</h3>
    <Compare items={items} a={a} b={b} setA={setA} setB={setB}/>
   </div>
  </section>
  <section className={s.history}>
   {toggle("history","Histórico",items.length+(items.length===1?" avaliação":" avaliações"))}
   <div className={s.inside} id="panel77-history">
    <h3>Histórico de avaliações <span>{items.length}</span></h3>
    <History {...props} items={items}/>
   </div>
  </section>
  <section className={s.notice}>
   {toggle("bell","Aviso de nova avaliação",interval?interval+" dias":"Desativado")}
   <div className={s.inside} id="panel77-bell">
    <label><Icon name="bell"/><b>Aviso de nova avaliação</b>
     <select value={interval} onChange={e=>change(Number(e.target.value))}>
      <option value={0}>Desativado</option>
      {Array.from(new Set([30,45,60,90,120,180,365,...(interval?[interval]:[])])).sort((a,b)=>a-b).map(days=><option value={days} key={days}>A cada {days} dias</option>)}
     </select>
    </label>
    {interval>0&&<p>{reminder?(reminder<today?"Período escolhido ultrapassado":"Próxima referência")+" · "+date(reminder):"Sem avaliação anterior para calcular a próxima data."}</p>}
    <small>Preferência deste navegador, sem envios externos.</small>
    {message&&<small role="status">{message}</small>}
   </div>
  </section>
 </div>;
}
