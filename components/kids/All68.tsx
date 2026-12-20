"use client";
import {useMemo,useState} from "react";
import type {KidsData} from "@/types/kids";
import {directory68,find68,status68} from "@/lib/kids/directory68";
import {computeKidsReplacementOperationMetrics,KidsReplacementOperationSummary} from "./KidsReplacementBalance";
import {PendingList54} from "../desktop/PendingList54";
export function All68({data,query,month=false,select}:{data:KidsData;query:string;month?:boolean;select?:(id:string)=>void}){
 const [id,choose]=useState("");
 const period=month?"month":"semester";
 const roster=useMemo(()=>new Map(directory68(data).map(x=>[x.id,x])),[data]);
 const metrics=useMemo(()=>computeKidsReplacementOperationMetrics(data,period,true),[data,period]);
 const matches=find68(data,query);
 const rows=metrics.rows.filter(x=>matches.has(x.id)).map(x=>{
  const child=roster.get(x.id)!;
  return {...x,name:child.name+(child.active?"":" (inativo)"),status68:status68(x.netBalance)}
 }).sort((a,b)=>a.name.localeCompare(b.name,"pt-BR"));
 return <section className="all68">
 <style>{".all68 .pending54{overflow:auto;max-height:55vh}.all68 table{width:100%;min-width:570px}.all68 td,.all68 th{padding:9px 5px}.all68 td:last-child b{white-space:normal}.all68 tr{cursor:pointer}.all68 tbody tr:hover{background:#e6f6ed}.all68 .n52 i{margin-right:7px}.all68 .printBar54 svg{vertical-align:middle;margin-right:5px}"}</style>
 <h3>Todos os alunos</h3>
 <small>Saldo do semestre · Positivo a repor, zero em dia, negativo antecipado. {month?"As outras colunas mostram o mês.":""}</small>
 <PendingList54 all rows={rows} period={(month?"Este mês · Saldo do semestre":"Semestre")+" · "+[data.semesterStart,data.semesterEnd].map(d=>d.split("-").reverse().join("/")).join(" a ")} search={query} more={false} open={select||choose}/>
 {id&&<KidsReplacementOperationSummary key={id} data={data} studentTarget={id} onCloseDetail={()=>choose("")}/>}
 </section>
}
