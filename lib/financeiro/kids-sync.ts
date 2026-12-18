// Private historical aliases. Client code imports only the parameterized core.
import {reconcileKidsFinance as reconcile} from "./kids-sync-core";
export type {KidsFinanceAudit} from "./kids-sync-core";
export const aliasPairs = [
  ["Nina Zelenika", "Nina Romanelli Zelenika"],
  ["Pedro Gracitelli", "Pedro Barbosa Gracitelli"],
  ["Theo Vargas", "Theo Santa Rosa Vargas"],
  ["Caio Vargas", "Caio Santa Rosa Vargas"],
  ["Beatriz Roma", "Beatriz Roma Ferrari"],
  ["Eduardo Tenca", "Eduardo Santiago Tenca"],
  ["Luis Felipe Barb.", "Luis Felipe Barbosa de Oliveira"],
  ["Elisa Marques", "Elisa L. Marques Decrescenso"],
  ["Murilo Bitencourt", "Murilo Bittencourt Tonetto"],
  ["Jorge Abrantes", "Jorge Abrantes Marques"],
  ["Felipe Grespam", "Felipe Martins Grespam"],
  ["Enrico Colbano", "Enrico Colbano Martins"],
  ["Larissa Ibe", "Larissa Lopez Ibe"],
  ["João Vasconcelos", "João Vasconcelos Nogueira"],
  ["Livi Marques", "Livia Marques dos Santos"],
  ["Marheus Di Piero", "Matheus Di Piero"],
  ["Ana Amelia", "Ana Amelia de Oliv. Lopes"],
  ["Leandro", "Leandro Cantarin Quartaroli Filho"],
  ["Stela", "Stella Castilha Quartaroli"],
  ["Elis Constanza", "Elisa Golçalves Della Constanza"],
  ["Luca Capabianco", "Luca Fray Cappabianco"],
  ["Bruna Palone", "Bruna Oliveira Pallone"],
  ["Rafaela Masson", "Rafaela Squizzato Masson"],
  ["Felipe Juste", "Felipe de Campos Juste"],
  ["Bruno Oyamada", "Bruno Oyamada da Silva"],
  ["Joaquim Tonelatti", "Joaquim Tonelatti Martins"],
  ["Murilo Duarte", "Murilo Carieri Duarte"],
  ["Gustavo Grespam", "Gustavo Martins Grespam"],
  ["Laura Staut", "Laura Staut Gonçalves"],
  ["Ricardo Gandara", "Ricardo Gandara Monteiro"],
  ["Hekena Zelenika", "Helena Romanelli Zelenika"],
  ["Matheus Leite", "Matheus Leite Victorino de Paula"],
  ["Luiza Kimori", "Luiza Kimori Pereira"],
  ["Luisa Staut", "Luiza Staut"],
] as const;

export function reconcileKidsFinance(...args:Parameters<typeof reconcile>){
  return reconcile(args[0],args[1],args[2],args[3]??aliasPairs);
}
