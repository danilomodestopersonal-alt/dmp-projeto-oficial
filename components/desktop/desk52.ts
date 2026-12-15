import type { Student } from "@/types/models";

export const folded=(s:string)=>s.trim().normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
export const matches=(s:string,q:string)=>folded(s).includes(folded(q));
export const initials=(s:string)=>s.trim().split(/\s+/).filter((_,i,a)=>!i||i===a.length-1).map(v=>v[0]).join("").toUpperCase();
export const dateBR=(s?:string|null)=>s?s.split("-").reverse().join("/"):"—";
export const monthEnd=(key:string)=>new Date(Date.UTC(+key.slice(0,4),+key.slice(5),0)).getUTCDate();
export function cutoffs(month:string,previous:string,today:string){
 const partial=month===today.slice(0,7);
 const day=partial?+today.slice(-2):monthEnd(month);
 const common=Math.min(day,monthEnd(previous));
 const until=(k:string,n:number)=>k+"-"+String(n).padStart(2,"0");
 return {partial,end:until(month,day),previousEnd:until(previous,monthEnd(previous)),pair:[until(month,common),until(previous,common)]};
}
export type RankingRow={student:Student;presence:number;absences:number;done:number;total:number};
export function rankPage(rank:RankingRow[],q:string,sort:string,only:boolean,page:number){
 const rows=rank.map((r,i)=>({...r,position:i+1})).filter(r=>r.total>0&&(!only||r.absences>0)&&matches(r.student.name,q))
 .sort((a,b)=>(sort==="absences"?b.absences-a.absences:sort==="done"?b.done-a.done:0)||a.position-b.position);
 const pages=Math.max(1,Math.ceil(rows.length/10)),index=Math.max(0,Math.min(page,pages-1));
 return {rows:rows.slice(index*10,index*10+10),count:rows.length,pages,index};
}
export function receiptInfo(expected:number,received:number){
 const delta=Math.round(expected*100)-Math.round(received*100);
 return {difference:Math.abs(delta)/100,excess:delta<0,percent:expected>0?100*received/expected:null};
}
export const trainingAlert=(n:number|null)=>n===null||n>=14;
export const countLabel=(n:number)=>n+" "+(n===1?"treino":"treinos");
export const num=(v:number)=>v.toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1});
export type Query={q:string;sort:string;filter:string;page:number};
export const emptyQuery:Query={q:"",sort:"",filter:"",page:0};
