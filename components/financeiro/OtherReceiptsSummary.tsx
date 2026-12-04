'use client';
import {useState} from 'react';
import type {OtherReceipt} from "@/types/financeiro";
import OtherReceiptEditor,{type ReceiptEditing} from './OtherReceiptEditor';
import styles from './OtherReceipts.module.css';
const money=new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"});
export default function OtherReceiptsSummary({receipts,total,editing}:{receipts:OtherReceipt[];total:number;editing?:ReceiptEditing}){
 const [selected,setSelected]=useState<OtherReceipt|null>(null);
 if(!receipts.length)return null;
 return <section className={styles.section}><div className={styles.header}><h2>Outros recebimentos</h2><strong>{money.format(total)}</strong></div><ul className={styles.list}>{receipts.slice().sort((a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id)).map(receipt=><li className={styles.row} key={receipt.id}><div className={styles.text}><strong>{receipt.description?.trim()||'Recebimento sem descrição'}</strong><small className={styles.meta}>{receipt.date.split("-").reverse().join("/")}{receipt.mercadoPago?.payerName?` · ${receipt.mercadoPago.payerName}`:""}</small>{receipt.note?<span className={styles.note}>{receipt.note}</span>:null}</div><strong className={styles.amount}>{money.format(receipt.amount)}</strong>{editing?<button type="button" className={styles.edit} disabled={editing.disabled} aria-label={`Editar recebimento: ${receipt.description||'sem descrição'}`} onClick={()=>setSelected(receipt)}>Editar</button>:null}</li>)}</ul>{selected&&editing?<OtherReceiptEditor receipt={selected} editing={editing} onClose={()=>setSelected(null)}/>:null}</section>;
}
