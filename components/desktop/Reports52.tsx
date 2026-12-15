"use client";
import {useState,type ReactNode} from "react";
import {cutoffs,dateBR,emptyQuery,matches,num,rankPage,receiptInfo,type Query,type RankingRow} from "./desk52";
import {Metric52,Name52} from "./Overview52";

type Stats={done:number;studentsWithSessions:number;absences:number;evaluations:number;received:number;expected:number};
const columns={done:"Sessões",studentsWithSessions:"Alunos atendidos",absences:"Faltas",evaluations:"Avaliações",received:"Recebido",expected:"Previsto no mês"} as const;
const keys=Object.keys(columns) as (keyof Stats)[];
const money=(n:number)=>n.toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
const range=(end:string)=>"1 a "+Number(end.slice(-2))+" "+new Date(end+"T12:00:00").toLocaleString("pt-BR",{month:"short",year:"2-digit"}).replace(" de "," ");
export function Reports52({today,month,previous,choose,make,ready,canSlice,open,print,evolution,query,set}:{
 today:string;month:string;previous:string;choose:(v:string)=>void;make:(key:string,until?:string)=>Stats&{rows:RankingRow[]};
 ready:boolean;canSlice:boolean;open:(id:string)=>void;print:()=>void;evolution:ReactNode;query:Query;set:(v:Query)=>void;
}){
 const dates=cutoffs(month,previous,today);
 const current=make(month,canSlice?dates.end:undefined);
 const [slice,setSlice]=useState(false);
 const equal=slice&&canSlice;
 const left=equal?make(month,dates.pair[0]):current;
 const right=make(previous,equal?dates.pair[1]:dates.previousEnd);
 const {difference,excess,percent}=receiptInfo(current.expected,current.received);
 const rank=current.rows.filter(r=>r.total>0).sort((a,b)=>b.presence-a.presence||b.done-a.done||a.student.name.localeCompare(b.student.name,"pt-BR"));
 const only=query.filter==="missing";
 const {index,pages,count,rows}=rankPage(rank,query.q,query.sort,only,query.page);
 const update=(patch:Partial<Query>)=>set({...query,page:0,...patch});
 const until=dates.partial&&canSlice?"até "+dateBR(today).slice(0,5):"no mês";
 return <section className="panel52">
 <header className="top52"><h1>Relatórios Personal</h1>{dates.partial&&canSlice&&<span className="chip52">Parcial {until}</span>}<div className="row52">
 <input aria-label="Mês do relatório" type="month" value={month} onChange={e=>{if(/^\d{4}-\d\d$/.test(e.target.value)){choose(e.target.value);update({});}}}/>
 {evolution}<button className="go52" onClick={print}>Gerar relatório</button></div></header>
 <div className="meters52">{keys.slice(0,4).map(k=><Metric52 key={k} title={k==="done"?"Sessões realizadas":columns[k]} value={current[k]}/>)}</div>
 <div className="reports52"><div>
 <article className="sheet52"><h2>Recebimentos do Personal</h2>
 {ready?<><div className="receipts52"><strong>{money(current.received)}</strong>{percent!==null&&<b>{num(percent)}% do previsto</b>}</div>
 {percent!==null&&<progress value={Math.min(100,percent)} max="100" aria-label="Percentual recebido"/>}
 <div className="receipts52"><span>Previsto no mês<b>{money(current.expected)}</b></span><span>{excess?"Excedente":"Diferença"} {until}<b>{money(difference)}</b></span></div></>:<p>Recebimentos indisponíveis.</p>}</article>
 <section className="sheet52"><div className="row52"><h2>Comparação mensal</h2>
 <select aria-label="Intervalo de comparação" value={equal?"pair":"full"} onChange={e=>setSlice(e.target.value==="pair")}><option value="full">Mês anterior completo</option><option value="pair" disabled={!canSlice}>Mesmo intervalo</option></select></div>
 {!canSlice&&<p>Mesmo intervalo indisponível. Faltam registros datados.</p>}
 <table><thead><tr><th>Indicador</th><th>{range(equal?dates.pair[0]:canSlice?dates.end:cutoffs(month,previous,"").end)}</th><th>{range(equal?dates.pair[1]:dates.previousEnd)}</th><th>Diferença</th></tr></thead>
 <tbody>{keys.map(k=>{
 const cash=k==="expected"||k==="received",fmt=(n:number)=>cash?ready?money(n):"—":String(n);
 const diff=Math.round((left[k]-right[k])*100)/100;
 return <tr key={k}><td>{columns[k]}</td><td>{fmt(left[k])}</td><td>{fmt(right[k])}</td><td>{diff>0&&(!cash||ready)?"+":""}{fmt(diff)}</td></tr>})}</tbody></table>
 <small>A previsão considera o mês inteiro.</small></section></div>
 <section className="sheet52"><div className="row52"><h2>Ranking de assiduidade</h2><span className="chip52">Uso interno</span></div>
 <div className="row52"><input aria-label="Buscar aluno" type="search" placeholder="Buscar aluno" value={query.q} onChange={e=>update({q:e.target.value})}/>
 <button aria-pressed={!only} onClick={()=>update({filter:""})}>Todos</button><button aria-pressed={only} onClick={()=>update({filter:"missing"})}>Com faltas</button>
 <select aria-label="Ordenar ranking" value={query.sort} onChange={e=>update({sort:e.target.value})}><option value="">Frequência</option><option value="absences">Mais faltas</option><option value="done">Sessões</option></select></div>
 <table><thead><tr>{["Pos.","Aluno","Sessões","Faltas","Frequência"].map(s=><th key={s}>{s}</th>)}</tr></thead>
 <tbody>{rows.map(r=><tr key={r.student.id}><td>{r.position}</td><td><Name52 name={r.student.name} onClick={()=>open(r.student.id)}/></td><td>{r.done}</td><td>{r.absences}</td><td>{r.presence}%</td></tr>)}</tbody></table>
 <footer className="row52"><span role="status">{count?index*10+1+" a "+(index*10+rows.length)+" de "+count+" alunos":"Nenhum registro"}</span>
 {(only||query.q||query.sort)&&<button onClick={()=>set(emptyQuery)}>Limpar filtros</button>}
 {pages>1&&<><button aria-label="Página anterior" disabled={!index} onClick={()=>update({page:index-1})}>‹</button>{index+1} / {pages}<button aria-label="Próxima página" disabled={index+1>=pages} onClick={()=>update({page:index+1})}>›</button></>}</footer>
 </section></div></section>;
}
