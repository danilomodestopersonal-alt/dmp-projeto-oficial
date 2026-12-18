// Each programmed student counts once. Use the complement of "ainda faltam"
// so a duplicated record can never make the bar overflow.
export function DayProgress64({total,attended,remaining}:{total:number;attended:number;remaining:number}){
  if(!total)return null;
  const marked=total-remaining;
  const absent=marked-attended;
  const percent=Math.round(marked*100/total);
  return <span className="day-progress64" role="progressbar" aria-label="Alunos com registro"
    aria-valuemin={0} aria-valuemax={total} aria-valuenow={marked}
    aria-valuetext={`${marked} de ${total} com registro, ${attended} atendidos, ${absent} ausentes, ${remaining} pendentes`}>
    <span>{marked} de {total} com registro</span><span>{percent}%</span>
    <i aria-hidden="true" style={{gap:`min(4px, ${25/total}%)`}}>
      {Array.from({length:total},(_,i)=>
        <b key={i} data-status={i<absent?"absent":i<marked?"attended":"pending"}/>)}
    </i>
  </span>;
}
