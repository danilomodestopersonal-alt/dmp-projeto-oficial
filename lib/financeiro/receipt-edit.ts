import type {FinanceData,OtherReceipt,FinanceOperationAudit} from '@/types/financeiro';
import {receiptDescription} from './other-receipts';

export class ReceiptEditError extends Error {}
const fail=(message:string):never=>{throw new ReceiptEditError(message);};
function canonical(value:unknown):string{
 if(Array.isArray(value))return '['+value.map(canonical).join(',')+']';
 if(value&&typeof value==='object')return '{'+Object.entries(value).filter(([,v])=>v!==undefined).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>JSON.stringify(k)+':'+canonical(v)).join(',')+'}';
 return JSON.stringify(value);
}
export const receiptRevision=(receipt:OtherReceipt)=>canonical(receipt);
export function receiptFinancialLock(receipt:OtherReceipt){
 return receipt.mercadoPago||receipt.fingerprint?'Valor e data vinculados à movimentação original. Você pode editar a descrição e a observação.':'A origem deste recebimento não permite confirmar uma alteração de valor ou data. Você pode editar a descrição e a observação.';
}
export type ReceiptEditCommand={receiptId:string;description:string;note:string;expectedReceipt:string;operationId:string;confirmed:boolean};
export function editOtherReceipt(data:FinanceData,input:ReceiptEditCommand,operator:string,now:string):FinanceData{
 if(!input||input.confirmed!==true||typeof input.receiptId!=='string'||!input.receiptId||input.receiptId.length>512||typeof input.expectedReceipt!=='string'||input.expectedReceipt.length>20000||typeof input.operationId!=='string'||!/^[-a-zA-Z0-9]{16,80}$/.test(input.operationId))fail('Reabra o recebimento e confirme a edição.');
 if(Object.keys(input).some(k=>!['receiptId','description','note','expectedReceipt','operationId','confirmed'].includes(k)))fail('Somente descrição e observação podem ser alteradas. Valor, data e vínculos estão protegidos.');
 let description:string;try{description=receiptDescription(input.description);}catch(e){return fail(e instanceof Error?e.message:'Descrição inválida.');}
 if(typeof input.note!=='string'||input.note.length>1000||/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/.test(input.note))fail('Use uma observação com até 1.000 caracteres.');
 if(!operator.trim()||!Number.isFinite(Date.parse(now)))fail('Operador ou horário indisponível.');
 const note=input.note.trim(),request=JSON.stringify([input.receiptId,description,note,input.expectedReceipt]);
 const audit=data.otherReceiptAudit||[],retry=audit.find(a=>a.operationId===input.operationId);
 if(retry){if(retry.request!==request||retry.operator!==operator||retry.entityId!==input.receiptId)fail('Identificador já usado em outra edição. Reabra o recebimento.');return data;}
 const rows=(data.otherReceipts||[]).filter(r=>r.id===input.receiptId);if(rows.length!==1)fail('Recebimento inexistente ou ambíguo. Atualize o Financeiro.');
 const before=rows[0];if(receiptRevision(before)!==input.expectedReceipt)fail('Este recebimento foi alterado em outra aba. Atualize e confira antes de editar.');
 if(!['OPEN','REOPENED'].includes(data.competences[before.competence]?.status)||before.date.slice(0,7)!==before.competence)fail('Competência fechada ou inconsistente. Reabra e confira o mês antes de editar.');
 const after={...before,description,note};
 const entry:FinanceOperationAudit={operationId:input.operationId,request,occurredAt:now,operator,competence:before.competence,entityId:before.id,action:'OTHER_RECEIPT_EDIT',reason:'Edição de descrição e observação',before:{description:before.description,note:before.note??''},after:{description,note}};
 return {...data,otherReceipts:data.otherReceipts!.map(r=>r.id===before.id?after:r),otherReceiptAudit:[...audit,entry],history:[...(data.history||[]),{id:'receipt-edit-'+input.operationId,occurredAt:now,competence:before.competence,kind:'OTHER_RECEIPT_UPDATED',description:'Outros recebimentos · descrição/observação atualizadas',entityId:before.id}]};
}
