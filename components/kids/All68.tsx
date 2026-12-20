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
 <style>{`
 @layer dmpDesktop52 {
 .all68{min-width:0;color:#163f36}
 .all68 .printBar54{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;margin:10px 0}
 .all68 .printBar54 button{display:inline-flex;align-items:center;gap:6px;border:0;background:#17483b;color:#fff;border-radius:9px;padding:9px 12px;font-weight:650}
 .all68 .printBar54 button:disabled{opacity:.55}
 .all68 .pending54{container:roster69 / inline-size;overflow:auto;max-height:59vh;max-height:59dvh;border:1px solid #d8e5de;border-radius:10px}
 .all68 .pending54 table{font:inherit;font-size:14px;font-variant-numeric:tabular-nums;border-collapse:separate;border-spacing:0;table-layout:fixed;width:100%;min-width:0}
 main .kid52 .all68 .pending54 col:first-child,.all68 .pending54 col:first-child{width:40%}
 main .kid52 .all68 .pending54 col:nth-child(4),.all68 .pending54 col:nth-child(4){width:auto}
 .all68 .pending54 col:last-child{width:128px}
 .all68 .pending54 th{position:sticky;top:0;background:#edf4f0;z-index:1;text-align:center;font-size:13px}
 .all68 .pending54 th:first-child{text-align:left}
 .all68 .pending54 td{text-align:center;border-bottom:1px solid #e4ece6}
 .all68 .pending54 td:first-child{text-align:left}
 .all68 .pending54 tbody tr{cursor:pointer}
 .all68 .pending54 tbody tr:is(:hover,:focus-within) td{background:#e6f6ed}
 .all68 .pending54 tr>:is(th,td){padding:6px}
 main .kid52 .all68 .pending54 tbody tr>td{padding:4px 6px!important}
 .all68 .pending54 .n52{background:transparent;color:inherit;border:0;font:inherit;display:flex;align-items:center;gap:7px;text-align:left;padding:2px;font-weight:650;max-width:100%;white-space:normal;overflow-wrap:anywhere;cursor:pointer}
 .all68 .pending54 .n52 i{display:none}
 main .sheet52 .all68 .pending54 .n52 i{display:grid;place-items:center;height:27px;flex-basis:27px}
 .all68 .pending54 td:last-child::after{content:"›";font-size:17px;margin-left:7px;color:#527165;vertical-align:middle}
 .all68 .pending54 td:last-child b.balance69{display:inline-block;white-space:nowrap;font-size:13px;line-height:1.25;min-width:72px;padding:4px 8px;border-radius:12px;background:#e5f5df;color:#24602c}
 .all68 .pending54 td:last-child b.balance69[data-tone="due"]{background:#fff0cb;color:#834608}
 .all68 .pending54 td:last-child b.balance69[data-tone="advance"]{background:#e0efff;color:#155684}
 .all68 .pending54 .sr69{position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden;white-space:nowrap}
 .all68 .pending54 .mini69{display:none}
 @container roster69 (max-width: 640px) {
   .all68 .pending54 :is(table,tbody){display:block}
   .all68 .pending54 colgroup,.all68 .pending54 thead{display:none}
   .all68 .pending54 tbody tr{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-items:center;position:relative;padding:8px 4px;gap:3px 0;border-bottom:1px solid #e4ece6}
   .all68 .pending54 tbody tr:last-child{border-bottom:0}
   main .kid52 .all68 .pending54 table tbody tr>td:nth-child(n),.all68 .pending54 table tbody tr>td:nth-child(n){min-width:0;display:block;border:0!important;padding:3px!important;font-size:12px!important;color:#455f56;line-height:1.4!important}
   main .kid52 .all68 .pending54 table tbody tr>td:first-child,.all68 .pending54 table tbody tr>td:first-child{grid-column:1/-1;padding-right:96px!important;font-size:14px!important;color:#163f36}
   .all68 .pending54 table tbody tr>td:last-child{position:absolute;right:4px;top:8px}
   .all68 .pending54 td .n52 i{display:none!important}
   .all68 .pending54 td:last-child b.balance69{font-size:12px;min-width:0;padding:4px 7px}
   .all68 .pending54 td:last-child::after{display:none}
   .all68 .pending54 .mini69{display:inline}
 }
 }
 `}</style>
 {month&&<small>As quantidades são do mês. O saldo é do semestre.</small>}
 <PendingList54 all rows={rows} period={(month?"Este mês · Saldo do semestre":"Semestre")+" · "+[data.semesterStart,data.semesterEnd].map(d=>d.split("-").reverse().join("/")).join(" a ")} search={query} more={false} open={select||choose}/>
 {id&&<KidsReplacementOperationSummary key={id} data={data} studentTarget={id} onCloseDetail={()=>choose("")}/>}
 </section>
}
