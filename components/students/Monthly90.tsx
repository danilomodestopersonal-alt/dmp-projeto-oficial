"use client";
import {useEffect,useState} from "react";
import type {Student} from "@/types/models";
import {saoPauloDate} from "@/lib/students/lifecycle";
import {money90,parseMoney90,rateAt90,labelMonth90,type Fee90,type FeeView90} from "@/lib/financeiro/rates90";
import css from "./Schedule86.module.css";

type Access={unlocked:boolean;until:number;csrfToken:string};
async function access90(){
  const response=await fetch('/api/finance/pin',{cache:'no-store'});
  const auth:Access=await response.json();
  if(!response.ok||!auth.csrfToken)throw Error("Não foi possível conferir o acesso ao Financeiro.");
  return auth;
}
export function useMonthly90(student:Student|undefined,date:string,resetError:()=>void){
  const [auth,setAuth]=useState<Access|null>(null);
  const [pin,setPin]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  const [text,setText]=useState(''),[month,setMonth]=useState<string|null>(null);
  const today=saoPauloDate().slice(0,7),from=month??date.slice(0,7);
  const active=!!student?.financialActive&&Number.isFinite(student.monthlyAmount)&&!!student.financeDueDay;
  useEffect(()=>{
    if(!active)return;
    let alive=true;
    access90().then(a=>{if(alive)setAuth(a);}).catch(e=>{if(alive)setError(e.message);});
    return ()=>{alive=false;};
  },[active,student?.id]);
  useEffect(()=>{
    if(!auth?.unlocked||!auth.until)return;
    const timer=setTimeout(()=>setAuth(a=>a&&{...a,unlocked:false}),Math.max(0,auth.until-Date.now()));
    return ()=>clearTimeout(timer);
  },[auth]);
  async function unlock(){
    if(busy)return;
    setBusy(true);setError('');resetError();
    try{
      const challenge=await access90();
      if(challenge.unlocked){setAuth(challenge);return;}
      const r=await fetch('/api/finance/pin',{method:'POST',cache:'no-store',
        headers:{'Content-Type':'application/json','x-dmp-finance-csrf':challenge.csrfToken},
        body:JSON.stringify({pin})});
      const a=await r.json();
      if(!r.ok||!(a.until>Date.now()))throw Error(a.message||'Confira o PIN do Financeiro.');
      setAuth({...challenge,unlocked:true,until:a.until});
    }catch(e){setError(e instanceof Error?e.message:'Confira a conexão.');}
    finally{setPin('');setBusy(false);}
  }
  const editing=!!text.trim();
  function change():Fee90|undefined{
    if(!editing||!student)return;
    if(!auth?.unlocked||!active)throw Error("Desbloqueie o Financeiro para alterar o valor.");
    const amount=parseMoney90(text);
    if(!Number.isFinite(amount))throw Error('Informe um valor válido em reais, por exemplo 600,00.');
    if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(from)||from<today)throw Error('Escolha o mês atual ou um mês futuro.');
    return {studentId:student.id,from,amount,previous:student.monthlyAmount!,dueDay:student.financeDueDay!,rates:student.monthlyRates90};
  }
  async function send(body:object){
    if(!auth?.unlocked)throw Error("Volte e desbloqueie o Financeiro para confirmar o valor.");
    const r=await fetch('/api/finance/pin/monthly',{method:'POST',cache:'no-store',
      headers:{'Content-Type':'application/json','x-dmp-finance-csrf':auth.csrfToken},
      body:JSON.stringify(body)});
    if(r.status===403)setAuth(a=>a&&{...a,unlocked:false});
    const data=await r.json().catch(()=>null);
    if(!r.ok||!data?.ok)throw Error(data?.message||"Não foi possível confirmar a mensalidade. Confira a conexão.");
    return data;
  }
  const fields=!student?null:!active?<p className={css.notice}>Para editar a mensalidade aqui, ative o Financeiro com valor e vencimento no cadastro do aluno.</p>:
    <section className={css.fee} data-fee90="" aria-label="Mensalidade do aluno">
      <div className={css.feeTitle}><b>Mensalidade</b>{auth?.unlocked&&<strong>Atual · {money90(rateAt90(student,today)!)}</strong>}</div>
      {auth?.unlocked?<div>
        {student.monthlyRates90?.changes.filter(c=>c.from>today).map(c=><p key={c.from}>A partir de {labelMonth90(c.from)} · <b>{money90(c.amount)}</b></p>)}
        <div className={css.feeFields}>
          <label>Novo valor (R$)<input type="text" data-amount90="" inputMode="decimal" maxLength={20} autoComplete="off"
            placeholder="Manter valor" value={text} onChange={e=>{setText(e.target.value);resetError();}}/></label>
          <label>A partir de<input type="month" data-month90="" min={today} value={from}
            onChange={e=>{setMonth(e.target.value);resetError();}}/></label>
        </div>
        <small>Vencimento dia {student.financeDueDay}. {editing?'O Financeiro será atualizado ao confirmar.':'Deixe o valor em branco para manter a mensalidade.'}</small>
      </div>:auth||error?<div>
        <div className={css.pinRow}><input type="password" inputMode="numeric" value={pin} maxLength={4} placeholder="PIN financeiro" autoComplete="off"
          aria-label="PIN do Financeiro" onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();void unlock();}}}
          onChange={e=>setPin(e.target.value.replace(/\D/g,''))}/>
          <button type="button" disabled={busy} onClick={unlock}>{busy?'Conferindo…':'Desbloquear'}</button>
        </div>
        {editing&&<button type="button" onClick={()=>setText('')}>Manter valor atual</button>}
        <small>Você pode editar só os horários sem desbloquear.</small>
        {error&&<p role="alert">{error}</p>}
      </div>:<small>Conferindo acesso ao Financeiro…</small>}
    </section>;
  return {fields,change,send,editing,busy,unlocked:auth?.unlocked};
}

export function FeePreview90({view,only}:{view:FeeView90;only?:boolean}){
  return <section data-fee-preview90="" className={css.fee}>
    <div className={css.feeTitle}><b>Mensalidade</b><strong>{labelMonth90(view.from)}</strong></div>
    <div className={css.feeValues}>{money90(view.old)} → <b>{money90(view.amount)}</b></div>
    {view.updated.length>0&&<p>Cobranças em aberto · {view.updated.map(labelMonth90).join(', ')}</p>}
    {view.protected.length>0&&<p className={css.warn}>Cobranças preservadas · {view.protected.map(labelMonth90).join(', ')}</p>}
    {view.until&&<p>O valor já programado para {labelMonth90(view.until)} será mantido.</p>}
    <small>Os meses fechados e as cobranças canceladas ou com pagamentos ficam como estão.</small>
    {only&&<p><b>Os horários permanecem iguais.</b></p>}
  </section>;
}
