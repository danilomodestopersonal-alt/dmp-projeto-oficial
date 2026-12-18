// Historical rosters exist only in the authenticated server module.
import {createKidsSeed as createFromRoster} from "./seed-core";
export {normalizeKidsData,kidsClassName,KIDS_SEMESTER_START,KIDS_SEMESTER_END,KIDS_HOLIDAYS} from "./seed-core";
const historicalRosters = [
["Nina Zelenika","Camila Oyamada","Luiza Staut","Laura Staut","Rafaela Masson"],
["Ricardo Gandara","Luis Felipe","Helena Zelenika","Julia Fais","Matheus Di Piero","Felipe Grespam","Gustavo Grespam"],
["Luiza Kimori","Gabriela Soares","João Vasconcelos"],
["Livia Marques","Leandro","Ana Amelia"],
["Nina Zelenika","Camila Oyamada","Laura Staut","Rafaela Masson"],
["Pedro Gracitelli","Helena Zelenika","Ricardo Gandara","Lucca Cappabianco","Julia Fais"],
["Henrique Felicio","Bruno Oyamada","Stela"],
["Eduardo Piton","Gabriela Soares","João Vasconcelos","Lucca Cappabianco","Ricardo Gandara","Larissa Ibe"],
["Eduardo Tenca","Joaquim Tonelatti","Joaquim Beltrame","Tiago Perez"],
["Otavio Subi","Murilo Duarte"],
["Elisa Marques","Murilo Bitencourt","Jorge Marques","Davi Modesto","Alice"],
["Pedro Gracitelli","Felipe Grespam","Gustavo Grespam","Chiara Pallone","Matheus Di Piero"],
["Beatriz Roma","Bruna Pallone","Enrico Colbano","Elisa Constanza","Theo Vargas","Caio Vargas","Matheus Leite"]
] as const;
export function createKidsSeed(){return createFromRoster(historicalRosters);}
