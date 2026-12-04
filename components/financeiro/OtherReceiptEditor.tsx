'use client';
import {useEffect,useRef,useState} from 'react';
import type {FinanceData,OtherReceipt} from '@/types/financeiro';
import {receiptRevision,receiptFinancialLock,type ReceiptEditCommand} from '@/lib/financeiro/receipt-edit';
import styles from './OtherReceipts.module.css';
export type ReceiptEditing={data:FinanceData;disabled:boolean;onSaving:(value:boolean)=>void;onSaved:(data:FinanceData,updatedAt:string,message:string)=>void};
export default function OtherReceiptEditor({receipt,editing,onClose}:{receipt:OtherReceipt;editing:ReceiptEditing;onClose:()=>void}){
 const [description,setDescription]=useState(receipt.description||''),[note,setNote]=useState(receipt.note||''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[uncertain,setUncertain]=useState(false);
 const flight=useRef(false),attempt=useRef<ReceiptEditCommand|null>(null),dialog=useRef<HTMLFormElement>(null);
 const [revision]=useState(()=>receiptRevision(receipt));
 const current=editing.data.otherReceipts?.find(r=>r.id===receipt.id);
 const blocked=!current||receiptRevision(current)!==revision?'O recebimento mudou. Volte e abra novamente para conferir.':!['OPEN','REOPENED'].includes(editing.data.competences[receipt.competence]?.status)?'Esta competência está fechada. Reabra o mês antes de editar.':'';
 useEffect(()=>{const previous=document.activeElement as HTMLElement|null,overflow=document.body.style.overflow;document.body.style.overflow='hidden';dialog.current?.querySelector<HTMLInputElement>('input')?.focus();return()=>{document.body.style.overflow=overflow;if(previous?.isConnected)previous.focus();};},[]);
 async function save(){
  if(flight.current)return;
  if(editing.disabled||blocked){setError(blocked||'Aguarde a sincronização do Financeiro.');return;}
  if(!uncertain&&(!description.trim()||description.trim().length>300)){setError('Informe uma descrição com até 300 caracteres.');return;}
  const command=uncertain&&attempt.current?attempt.current:{receiptId:receipt.id,description:description.trim(),note:note.trim(),expectedReceipt:revision,operationId:crypto.randomUUID(),confirmed:true};
  attempt.current=command;flight.current=true;setBusy(true);setError('');editing.onSaving(true);
  try{
   const response=await fetch('/api/finance/other-receipt',{method:'POST',headers:{'Content-Type':'application/json','x-dmp-action':'other-receipt-edit','x-dmp-expected-updated-at':sessionStorage.getItem('dmp_finance_cloud_updated_at')||''},body:JSON.stringify(command)});
   const result=await response.json().catch(()=>null);
   if(!response.ok){setUncertain(response.status>=500);setError(result?.error||'Não foi possível salvar. Confira sua conexão e tente novamente.');return;}
   if(result?.ok!==true||result?.data?.version!==1||!Array.isArray(result.data.otherReceipts)||!result.data.otherReceiptAudit?.some((a:{operationId:string})=>a.operationId===command.operationId)||typeof result.updatedAt!=='string'||!Number.isFinite(Date.parse(result.updatedAt)))throw Error('Resposta incompleta');
   editing.onSaved(result.data,result.updatedAt,'Recebimento atualizado. Valor, data e vínculos preservados.');onClose();
  }catch{setUncertain(true);setError('Não foi possível confirmar o resultado. Tente novamente; a mesma edição será consultada sem duplicar registros.');}
  finally{flight.current=false;setBusy(false);editing.onSaving(false);}
 }
 const audit=(editing.data.otherReceiptAudit||[]).filter(a=>a.entityId===receipt.id).slice().reverse();
 return <div className={styles.backdrop}><form ref={dialog} className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="receipt-edit-title" aria-busy={busy} noValidate onSubmit={e=>{e.preventDefault();void save();}} onKeyDown={e=>{
  if(e.key==='Escape'&&!flight.current){e.preventDefault();onClose();}
  if(e.key==='Tab'){const items=Array.from(dialog.current?.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),textarea:not(:disabled),summary')||[]),first=items[0],last=items.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}}
 }}>
  <h2 id="receipt-edit-title">Editar recebimento</h2>
  <p className={styles.original}>{receipt.date.split('-').reverse().join('/')} · {new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(receipt.amount)}</p>
  <p className={styles.hint}>{receiptFinancialLock(receipt)}</p>
  <label>Descrição<input value={description} maxLength={300} required disabled={busy||uncertain} onChange={e=>setDescription(e.target.value)}/></label>
  <label>Observação<textarea value={note} maxLength={1000} rows={3} disabled={busy||uncertain} onChange={e=>setNote(e.target.value)}/></label>
  {blocked||error?<p role="alert" className={styles.error}>{blocked||error}</p>:null}
  {audit.length?<details className={styles.audit}><summary>Histórico de edições · {audit.length}</summary><ul>{audit.map(a=><li key={a.operationId}>{new Date(a.occurredAt).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'})} · {a.operator}<br/>Descrição e observação atualizadas.</li>)}</ul></details>:null}
  <footer><button type="button" disabled={busy} onClick={onClose}>Voltar</button><button type="submit" className="primary" disabled={busy||editing.disabled||!!blocked}>{busy?'Salvando…':uncertain?'Conferir e tentar novamente':'Salvar alterações'}</button></footer>
 </form></div>;
}
