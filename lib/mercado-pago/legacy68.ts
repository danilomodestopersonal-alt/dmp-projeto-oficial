export function legacy68<T extends {name:string;competence:string;remaining:number;closed:boolean}>(rows:T[]){
 const found=rows.filter(x=>x.competence==="2026-08"&&x.name.normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim().toLowerCase()==="cartao cvc")
 return found.length===1&&!found[0].closed&&Math.round(found[0].remaining*100)===480000?found[0]:undefined
}
