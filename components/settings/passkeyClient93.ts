"use client";

import type {
  PublicKeyCredentialRequestOptionsJSON as SignOptions,
  PublicKeyCredentialCreationOptionsJSON as CreateOptions
} from "@simplewebauthn/browser";

export type State93 = {
  protected: boolean;
  remaining: number;
  keys: {id:string;label:string;createdAt:string;lastUsedAt:string|null}[];
};
type Prompt<T=SignOptions> = {flow:string; options:T};
type Codes = {flow:string; codes:string[]};
const settings="/api/settings/passkeys";
const login="/api/auth/passkeys";
const unknown="A conexão falhou. Confira o estado da proteção antes de tentar de novo.";
const unsupported="Este navegador não oferece chaves de acesso. Use o Chrome ou o Edge atualizado.";
export function available93() {
  return typeof window!=="undefined" && window.isSecureContext===true &&
    typeof window.PublicKeyCredential!=="undefined" && !!window.navigator.credentials &&
    typeof window.navigator.credentials.get==="function" && typeof window.navigator.credentials.create==="function";
}

async function request<T>(path:string, input?:Record<string,unknown>):Promise<T>{
  const controller=new AbortController();
  const timer=window.setTimeout(()=>controller.abort(),25000);
  try{
    const response=await fetch(path,{
      ...(input?{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(input)}:{}),
      credentials:"same-origin",cache:"no-store",signal:controller.signal,redirect:"error"
    }).catch(()=>null);
    if(!response) throw Error(unknown);
    const data=await response.json().catch(()=>null);
    if(!response.ok || !data || typeof data!=="object") {
      throw Error(typeof data?.message==="string" ? data.message : unknown);
    }
    return data as T;
  }finally{window.clearTimeout(timer);}
}

async function credential<T>(task:()=>Promise<T>) {
  if(!available93()) throw Error(unsupported);
  try { return await task(); }
  catch(e) {
    const name=e instanceof Error?e.name:"";
    if(name==="InvalidStateError") throw Error("Já existe uma chave neste gerenciador. Para uma chave diferente, escolha outro dispositivo ou gerenciador.");
    if(name==="NotSupportedError"||name==="SecurityError") throw Error("Não foi possível usar uma chave neste aparelho. Confira o endereço do DMP e o bloqueio de tela.");
    throw Error("A confirmação foi cancelada ou nenhuma chave compatível foi encontrada.");
  }
}
async function sign<T>(path:string, action:string, prompt:Prompt) {
  const response=await credential(async()=>{
    const {startAuthentication}=await import("@simplewebauthn/browser");
    return startAuthentication({optionsJSON:prompt.options});
  });
  return request<T>(path,{action,flow:prompt.flow,response});
}
async function admin<T>(input:Record<string,unknown>) {
  const result=await request<T & {stepUp?:true} & Prompt>(settings,input);
  if(!result.stepUp) return result as T;
  await sign(settings,"elevate",result);
  const checked=await request<T & {stepUp?:true}>(settings,input);
  if(checked.stepUp) throw Error("Confirme esta alteração novamente.");
  return checked as T;
}
export async function loginKey93():Promise<void> {
  const prompt=await request<Prompt>(login,{action:"loginStart"});
  const data=await sign<{ok:boolean}>(login,"loginFinish",prompt);
  if(data.ok!==true) throw Error(unknown);
}
export async function status93():Promise<State93> {
  const state=await request<State93>(settings);
  if(typeof state.protected!=="boolean" || !Number.isInteger(state.remaining) || !Array.isArray(state.keys)) throw Error(unknown);
  return state;
}
function confirmKey(prompt:Prompt) {
  return async()=>{await sign(settings,"confirmRegister",prompt);};
}
export async function register93(label:string,currentPassword:string):Promise<()=>Promise<void>> {
  const begin=await admin<Prompt<CreateOptions>>({action:"registerStart",label,currentPassword});
  const response=await credential(async()=>{
    const {startRegistration}=await import("@simplewebauthn/browser");
    return startRegistration({optionsJSON:begin.options});
  });
  const proof=await request<Prompt>(settings,{action:"registerFinish",flow:begin.flow,response});
  return confirmKey(proof);
}
function confirmCodes(flow:string) {
  return async(code:string)=>{await request(settings,{action:"protectConfirm",flow,code});};
}
export async function protect93(currentPassword:string) {
  const begin=await request<Prompt>(settings,{action:"protectStart",currentPassword});
  const pending=await sign<Codes>(settings,"protectProve",begin);
  if(!Array.isArray(pending.codes)||pending.codes.length!==6) throw Error(unknown);
  return {codes:pending.codes,confirm:confirmCodes(pending.flow)};
}
export async function remove93(id:string,currentPassword:string):Promise<void> {
  await admin({action:"remove",id,currentPassword});
}
export async function disable93(currentPassword:string):Promise<void> {
  await admin({action:"disable",currentPassword});
}
