"use client";
import type {Student, Session} from "@/types/models";
import type {ReactNode} from "react";
import {dateBR, emptyQuery, initials, matches, num, trainingAlert, type Query} from "./desk52";

type Row={student:Student; date?:string|null;days:number|null;status:string;count:number;last?:Session|null};
const states:Record<string,string>={OK:"Em dia",SOON:"Próxima do prazo",EXPIRED:"Vencida",NONE:"Sem avaliação"};
const order=["EXPIRED","SOON","NONE","OK"];
export function Name52({name,onClick}:{name:string;onClick:()=>void}){
 return <button type="button" className="n52" onClick={onClick}><i aria-hidden>{initials(name)}</i>{name}</button>;
}
export function Metric52({title,value,hint,selected,click,kind="plain"}:{title:string;value:ReactNode;hint?:string;selected?:boolean;click?:()=>void;kind?:string}){
 const display=<><span>{title}</span><strong>{value}</strong>{hint&&<small>{hint}</small>}</>;
 return click?<button type="button" data-kind={kind} onClick={click} aria-pressed={selected}>{display}</button>:<article>{display}</article>;
}
export function Overview52({rows,today,query,set,assess=false,open,history,create}:{rows:Row[];today:string;query:Query;set:(v:Query)=>void;assess?:boolean;open:(id:string)=>void;history:(id:string)=>void;create:(id:string)=>void}){
 const update=(change:Partial<Query>)=>set({...query,...change});
 const title=assess?"Avaliações":"Treinos",month=new Date(today+"T12:00:00").toLocaleString("pt-BR",{month:"long"});
 const total=rows.reduce((n,r)=>n+r.count,0),trained=rows.filter(r=>r.count>0).length;
 const active=(key:string,r:Row)=>key==="MONTH"?r.count>0:key==="ALERT"?trainingAlert(r.days):r.status===key;
 const filterButton=(key:string,label:string,hint?:string)=><Metric52 key={key} kind={key} title={label} hint={hint}
   selected={query.filter===key} value={key==="MONTH"?total:rows.filter(r=>active(key,r)).length}
   click={()=>update({filter:query.filter===key?"":key})}/>;
 const sort=query.sort||(assess?"name":"days");
 const visible=rows.filter(r=>matches(r.student.name,query.q)&&(!query.filter||active(query.filter,r)))
  .sort((a,b)=>(sort==="priority"?order.indexOf(a.status)-order.indexOf(b.status):sort==="date"?(b.date||"").localeCompare(a.date||""):sort==="count"?b.count-a.count:sort==="days"?(b.days??-1)-(a.days??-1):0)||a.student.name.localeCompare(b.student.name,"pt-BR"));
 return <section className="panel52">
 <header className="top52"><h1>{title}</h1><span>{rows.length} alunos</span><time>{new Date(today+"T12:00:00").toLocaleDateString("pt-BR",{dateStyle:"full"})}</time></header>
 <div className="meters52">{assess?<>{filterButton("OK","Em dia")}{filterButton("SOON","Próximas do prazo")}{filterButton("EXPIRED","Vencidas")}{filterButton("NONE","Sem avaliação")}{filterButton("MONTH","Realizadas no mês","em "+month)}</>:<>
 <Metric52 title="Treinos no mês" value={total} hint={"em "+month}/><Metric52 title="Alunos que treinaram" value={trained}/><Metric52 title="Média por aluno" value={num(trained?total/trained:0)} hint="treinos"/>{filterButton("ALERT","Precisam de atenção","14+ dias ou sem histórico")}</>}</div>
 <section className="sheet52">
 <div className="row52"><h2>{assess?"Acompanhamento dos alunos":"Frequência dos alunos"}</h2>
 {(query.filter||query.q)&&<button onClick={()=>set(emptyQuery)}>Limpar filtros ({visible.length})</button>}
 <input type="search" aria-label="Buscar aluno pelo nome" placeholder="Buscar aluno pelo nome" value={query.q} onChange={e=>update({q:e.target.value})}/>
 <select aria-label="Ordenar alunos" value={sort} onChange={e=>update({sort:e.target.value})}>
 <option value="name">Nome (A–Z)</option><option value="date">Mais recente</option><option value="days">Mais tempo sem registro</option>
 {assess?<option value="priority">Prazo</option>:<option value="count">Treinos no mês</option>}</select></div>
 <table><thead><tr>{(assess?["Aluno","Última avaliação","Tempo decorrido","Situação","Ações"]:["Aluno","Último treino","Tipo de registro","Treinos no mês","Sem registro","Ações"]).map(v=><th key={v}>{v}</th>)}</tr></thead>
 <tbody>{visible.map(({student:s,date,days,count,status,last})=>{
 const age=days===null?assess?"—":"Sem histórico":days+" dia"+(days===1?"":"s");
 return <tr key={s.id}><td><Name52 name={s.name} onClick={()=>open(s.id)}/></td><td>{dateBR(date)}</td>
 {assess?<><td>{age}</td><td><span className="chip52" data-kind={status}>{states[status]}</span></td></>:<>
 <td>{!last?"—":last.source==="ATTENDANCE"?"Presença":last.workoutName||"Treino"}</td><td>{count}</td>
 <td><span className="chip52" data-kind={trainingAlert(days)?"EXPIRED":"plain"}>{age}</span></td></>}
 <td><div className="actions52">{date&&<button type="button" onClick={()=>history(s.id)}>Histórico</button>}<button type="button" className="soft52" onClick={()=>create(s.id)}>+ {assess?"Avaliar":"Registrar"}</button></div></td></tr>})}</tbody></table>
 {!visible.length&&<p role="status">Nenhum aluno encontrado.</p>}</section></section>;
}
