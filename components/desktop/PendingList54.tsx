"use client";
import {useEffect,useState} from "react";
import {createPortal} from "react-dom";
import {initials} from "./desk52";

type Entry={netBalance?:number;status68?:string;id:string;name:string;due:number;replaced:number;absentReplacementEvents:unknown[];pending:number};
type Props={all?:boolean;rows:Entry[];period:string;search:string;more:boolean;open:(id:string)=>void};


function Balance69({entry}:{entry:Entry}) {
  const {netBalance:n,status68:full}=entry;
  if(n==null)return <b>{full??entry.pending}</b>;
  const tone=n<0?"advance":n>0?"due":"clear";
  return <b className="balance69" data-tone={tone} title={full}>
    <span aria-hidden="true">{n<0?"−"+Math.abs(n)+" antec.":n>0?n+" a repor":"✓ Em dia"}</span>
    <span className="sr69">{full}</span>
  </b>;
}

function Table({rows,open,all}:{all?:boolean;rows:Entry[];open?:Props["open"]}) {
  const compact=Boolean(all&&open);
  const labels=compact?["Aluno","Geradas","Presenças","Faltas","Saldo"]:["Aluno","Geradas","Com presença","Faltas com consumo",all?"Saldo":"A repor"];
  return <table aria-label={all?"Todos os alunos":"Reposições pendentes"}>
    <colgroup>{labels.map(label=><col key={label}/>)}</colgroup>
    <thead><tr>{labels.map(label=><th key={label} scope="col">{label}</th>)}</tr></thead>
    <tbody>{rows.map(k=><tr key={k.id} onClick={open?()=>open(k.id):undefined}>
      <td>{open?<button type="button" className="n52"><i aria-hidden="true">{initials(k.name)}</i>{k.name}</button>:k.name}</td>
      <td>{k.due}{compact&&<span className="mini69"> {k.due===1?"gerada":"geradas"}</span>}</td>
      <td>{k.replaced}{compact&&<span className="mini69"> {k.replaced===1?"presença":"presenças"}</span>}</td>
      <td>{k.absentReplacementEvents.length}{compact&&<span className="mini69"> {k.absentReplacementEvents.length===1?"falta":"faltas"}</span>}</td>
      <td>{compact?<Balance69 entry={k}/>:<b>{k.status68??k.pending}</b>}</td>
    </tr>)}</tbody>
  </table>;
}

export function PendingList54({all,rows,period,search,more,open}:Props) {
  const [job,setJob]=useState<{popup:Window;issued:string}|null>(null);
  const [error,setError]=useState("");
  function printList(){
    const popup=window.open("","_blank");
    if(!popup){setError("Permita a abertura da janela de impressão para imprimir a lista.");return}
    popup.opener=null;
    popup.document.title=all?"DMP Kids · Todos os alunos":"DMP Kids · Reposições pendentes";
    popup.document.documentElement.lang="pt-BR";
    setError("");
    setJob({popup,issued:new Date().toLocaleDateString("pt-BR",{timeZone:"America/Sao_Paulo"})});
  }
  useEffect(()=>{
    if(!job)return;
    const w=job.popup;
    const clear=()=>setJob(null);
    const done=()=>{clear();if(!w.closed)w.close()};
    w.addEventListener("pagehide",clear,{once:true});
    w.addEventListener("afterprint",done,{once:true});
    const frame=w.requestAnimationFrame(()=>{
      if(w.closed)return clear();
      try{w.focus();w.print()}catch{setError("Não foi possível abrir a impressão. Tente novamente.");done()}
    });
    return ()=>{if(!w.closed){w.cancelAnimationFrame(frame);w.removeEventListener("pagehide",clear);w.removeEventListener("afterprint",done)}};
  },[job]);
  const count=rows.length+(rows.length===1?" aluno":" alunos");
  return <>
    <div className="row52 printBar54">
      <strong role="status">{rows.length?count:"Nenhum registro para este filtro."}</strong>
      <button disabled={!rows.length||!!job} type="button" onClick={printList}>
        <svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
          <path d="M6 8V3h12v5M6 17H3V8h18v9h-3M6 13h12v8H6zM16 10.5h2"/>
        </svg>Imprimir lista
      </button>
    </div>
    {error&&<p role="alert">{error}</p>}
    <div className="pending54" tabIndex={0} role="region" aria-label={all?"Todos os alunos":"Alunos com reposições pendentes"}>
      <Table all={all} rows={rows} open={open}/>
    </div>
    {job&&createPortal(<div className="sheetPrint54">
      <style>{`
        @page {size:A4 portrait;margin:12mm}
        body{margin:0}
        @media screen {body{padding:24px;max-width:186mm;margin:auto}}
        body>.sheetPrint54{display:block!important;font:10pt/1.35 Arial,sans-serif;color:#172e26}
        .sheetPrint54 h1{font-size:16pt;color:#17483b;margin:0 0 2mm}
        .sheetPrint54 p{margin:0 0 4mm;overflow-wrap:anywhere}
        .sheetPrint54 table{display:table;width:100%;table-layout:fixed;border-collapse:collapse;color:inherit;font:inherit}
        .sheetPrint54 thead{display:table-header-group}
        .sheetPrint54 tr{break-inside:avoid;page-break-inside:avoid}
        .sheetPrint54 th,.sheetPrint54 td{padding:1.5mm 1mm;text-align:center;border:0.2mm solid #b9c9c2;overflow-wrap:anywhere}
        .sheetPrint54 tr>:first-child{text-align:left}
        .sheetPrint54 col:first-child{width:40%}
        .sheetPrint54 col:nth-child(4){width:19%}
        .sheetPrint54 th{background:#eef4f0;color:#153e33;font-size:9pt}
      `}</style>
      <h1>DMP Kids · {all?"Reposições de todos os alunos":"Reposições pendentes"}</h1>
      <p>{period} · Emissão em {job.issued} · {count}{more?" · 2 ou mais":""}{search.trim()&&" · Busca por “"+search.trim()+"”"}</p>
      <Table all={all} rows={rows}/>
    </div>,job.popup.document.body)}
  </>;
}
