// Only this invoice may be hidden. Its amount and outstanding balance can change.
type Bill = {id:string; name:string; competence:string; kind?:string};
export function cvcInvoice80(rows: readonly Bill[]): string {
  const matches=rows.filter(item=>
    item?.competence==="2026-08" && (!item.kind || item.kind==="CARD") &&
    typeof item.name==="string" &&
    item.name.normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim().toLowerCase().replace(/\s+/g," ")==="cartao cvc"
  );
  const id=matches[0]?.id;
  return matches.length===1 && typeof id==="string" && id && rows.filter(item=>item?.id===id).length===1 ? id : "";
}

export type CvcPreference80 = {expenseId:string; hidden:boolean};

export function cvcHidden80(expenseId:string, saved:CvcPreference80|null, previous:string) {
  if(!expenseId) return "";
  if(saved) return saved.expenseId===expenseId && saved.hidden ? expenseId : "";
  return previous===expenseId ? expenseId : "";
}

// Keep a selection already in progress, including an allocation being reviewed.
export function suggestions80<T extends {id:string}>(rows:T[], hiddenId:string, selected:readonly string[]) {
  return hiddenId && !selected.includes(hiddenId) ? rows.filter(item=>item.id!==hiddenId) : rows;
}
