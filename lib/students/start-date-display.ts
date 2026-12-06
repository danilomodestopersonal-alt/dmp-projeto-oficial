// A registration date is a civil date, not an instant. Never convert it through UTC.
export function studentStartDateDisplay(value:unknown):string|null{
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return null;
 const [year,month,day]=value.split('-').map(Number);
 if(year<1||month<1||month>12)return null;
 const leap=year%4===0&&(year%100!==0||year%400===0);
 const days=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31];
 if(day<1||day>days[month-1])return null;
 return `${value.slice(8,10)}/${value.slice(5,7)}/${value.slice(0,4)}`;
}
