import type {FinanceData, FinanceExpense} from "../../types/financeiro";

// Only local, fixed SVGs can be selected. No account names or user-supplied
// markup are used for the preference keys or the icon paths.
export const icons90 = {
  Soccer90: ["Futebol", "mint"],
  House90: ["Casa", "sky"],
  Paint90: ["Pintura", "peach"],
  RoadBike90: ["Bicicleta", "mint"],
  Scale90: ["Avaliação física", "lilac"],
  School90: ["Estudos", "gold"],
  HeartPulse: ["Saúde", "peach"],
  Health90: ["Convênio", "mint"],
  Car: ["Carro", "sky"],
  CarShield90: ["Seguro auto", "lilac"],
  Smartphone: ["Telefone", "lilac"],
  Wifi: ["Internet", "sky"],
  Plane90: ["Viagem", "sky"],
  Zap: ["Energia", "gold"],
  CreditCard: ["Cartão", "lilac"],
  ReceiptText: ["Conta", "sky"],
} as const;

export type ExpenseIcon90 = keyof typeof icons90;
export type IconChoice90 = ExpenseIcon90 | "auto";
type Bill = Pick<FinanceExpense,"name"|"kind">;
type Series = Pick<FinanceExpense,"id"|"seriesId">;

function isIcon(value:unknown):value is ExpenseIcon90 {
  return typeof value==="string" && Object.prototype.hasOwnProperty.call(icons90,value);
}

export function suggestedIcon90({name,kind}:Bill):ExpenseIcon90 {
  if(kind==="CARD")return "CreditCard";
  const n=name.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
  if(/\bcartao\b/.test(n))return "CreditCard";
  if(/\b(avant[ie]|palmeiras|futebol)\b/.test(n))return "Soccer90";
  if(/\biptu\b/.test(n))return "House90";
  if(/\bpintura\b/.test(n))return "Paint90";
  if(/\b(bicicleta|bike|speed|ciclismo)\b/.test(n))return "RoadBike90";
  if(/\b((bio ?|mil )?impedancia|avaliacao fisica)\b/.test(n))return "Scale90";
  if(/\b(escola|colegio|faculdade|estudos)\b/.test(n))return "School90";
  if(/\b(sobam|convenio|plano de saude)\b/.test(n))return "Health90";
  if(/\b(saude|fisiotera|fisio\b|medic|hospital|odont)/.test(n))return "HeartPulse";
  if(/^(k|ford k)$|\b(ka|nivus|carro|automovel|auto|estacionamento|seguro (do )?k)\b/.test(n)){
    return /\bseguro\b/.test(n)?"CarShield90":"Car";
  }
  if(/\b(claro|vivo|telefonia|telefone|celular|movel)\b/.test(n))return "Smartphone";
  if(/\b(internet|wi ?fi|fibra)\b/.test(n))return "Wifi";
  if(/\b(energia|luz|eletric)/.test(n))return "Zap";
  if(/\b(viagem|montevide[uo]|passage(m|ns) aereas?)\b/.test(n))return "Plane90";
  return "ReceiptText";
}

export function billIcon90(item:Bill, choice:IconChoice90="auto") {
  const icon=isIcon(choice)?choice:suggestedIcon90(item);
  const [label,tone]=icons90[icon];
  return {icon,label,tone:icon==="ReceiptText" && item.kind==="INSTALLMENT"?"lilac" as const:tone};
}

// A display preference belongs to the account across months. It must not edit
// the financial series, its future amounts, payments, or reconciliation history.
function key(item:Series) {return "bill:"+(item.seriesId||item.id);}
export function iconChoice90(item:Series, prefs?:FinanceData["expenseIcons90"]):IconChoice90 {
  const icon=prefs?.[key(item)];
  return isIcon(icon)?icon:"auto";
}
export function setIcon90(data:FinanceData,item:Series,choice:IconChoice90):FinanceData {
  if((choice!=="auto"&&!isIcon(choice))||iconChoice90(item,data.expenseIcons90)===choice)return data;
  const expenseIcons90={...data.expenseIcons90};
  if(choice==="auto")delete expenseIcons90[key(item)];
  else expenseIcons90[key(item)]=choice;
  return {...data,expenseIcons90};
}
