// One browser turn only. No response is retained across navigation, writes,
// session changes or subsequent revalidation. Never share server requests.
type Source = "/api/kids" | "/api/appointments";
const batch = new Map<Source,{request:Promise<Response>;readers:number}>();

export function parallelRead(url:Source):Promise<Response>{
  if(typeof window==="undefined")return fetch(url,{cache:"no-store"});
  let entry=batch.get(url);
  if(!entry){
    entry={request:fetch(url,{cache:"no-store"}),readers:0};
    batch.set(url,entry);
    queueMicrotask(()=>batch.delete(url));
  }
  const group=entry;
  group.readers++;
  // Independent bodies. Deliver the original last, leaving no unused stream.
  return group.request.then(response=>--group.readers>0?response.clone():response);
}
