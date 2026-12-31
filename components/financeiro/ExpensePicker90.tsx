import type {FinanceExpense} from "@/types/financeiro";
import {billIcon90,icons90,type ExpenseIcon90,type IconChoice90} from "@/lib/financeiro/expense-icons90";
import {Icon78} from "./Icon78";
import s from "./Manage78.module.css";

type Props={
  item:Pick<FinanceExpense,"name"|"kind">;
  choice:IconChoice90;
  onChange:(next:IconChoice90)=>void;
  creating?:boolean;
};

export function ExpensePicker90({item,choice,onChange,creating=false}:Props) {
  const active=billIcon90(item,choice);
  const choices:IconChoice90[]=["auto",...Object.keys(icons90) as ExpenseIcon90[]];
  const content=<div className={s.picker90} data-icon-picker90="">
    <div role="group" aria-label="Escolher ícone">
      {choices.map(option=>{
        const {icon,label,tone}=billIcon90(item,option);
        return <button type="button" key={option} data-choice90={option}
          className={s[tone]} aria-pressed={choice===option} onClick={()=>onChange(option)}>
          <span><Icon78 name={icon} size={22}/></span>{option==="auto"?"Automático":label}
        </button>;
      })}
    </div>
    <small>{item.kind!=="VARIABLE"?"O ícone vale para todos os meses desta conta. ":""}No modo automático, ele acompanha o nome e o tipo da conta.</small>
  </div>;
  if(!creating)return content;
  return <details className={s.pickCreate90} data-icon-create90="">
    <summary className={s[active.tone]}><span><Icon78 name={active.icon} size={21}/></span>
      <strong>Escolher ícone</strong>
      <span>{choice==="auto"?"Automático":active.label}</span>
      <Icon78 name="ChevronDown" size={16}/>
    </summary>
    {content}
  </details>;
}
