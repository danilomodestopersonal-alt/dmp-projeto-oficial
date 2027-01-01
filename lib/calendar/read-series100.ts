// One feed request, one account. Nothing is retained between refreshes.
// Calendar batch protocol: https://developers.google.com/workspace/calendar/api/guides/batch
const endpoint = "https://www.googleapis.com/batch/calendar/v3";
const width = 40;
type Series = {id:string;[key:string]:unknown};

function decode(contentType:string, text:string, ids:string[]) {
  if (!/^multipart\/mixed\s*;/i.test(contentType)) return null;
  const match = /;\s*boundary\s*=\s*(?:"([^"\r\n]+)"|([^;\s]+))/i.exec(contentType);
  const boundary = match?.[1] || match?.[2];
  if (!boundary || boundary.length > 100) return null;
  const sections = ("\n"+text.replace(/\r\n/g,"\n")).split("\n--"+boundary);
  if (sections.length !== ids.length+2 || !sections.pop()?.startsWith("--") || sections.shift()?.trim()) return null;
  const rows: (Series|null)[] = [];
  for (const section of sections) {
    const part=section.trimStart();
    const split=part.indexOf("\n\n");
    if(split<0 || !/^content-type:\s*application\/http\b/im.test(part.slice(0,split))) return null;
    const http=part.slice(split+2);
    const code=/^HTTP\/\d(?:\.\d)?\s+(\d{3})\b/i.exec(http);
    if(!code) return null;
    // Let the original token-renewal path retry only an expired credential.
    if(code[1]==="401"){ rows.push(null); continue; }
    if(code[1]!=="200") throw Error("Consulta da série indisponível");
    const pos=http.indexOf("\n\n");
    if(pos<0) return null;
    let item;
    try {item=JSON.parse(http.slice(pos+2));} catch {return null;}
    if(!item || item.id!==ids[rows.length]) return null;
    rows.push(item as Series);
  }
  return rows;
}

// Empty results here mean "use the original individual GET", never "empty calendar".
export async function readSeries100(events:{recurringEventId?:string}[], token:string) {
  const result=new Map<string,Series>();
  const ids=[...new Set(events.map(e=>e.recurringEventId).filter((id):id is string=>
    typeof id==="string" && /^[a-zA-Z0-9_-]{1,1024}$/.test(id)))];
  if(ids.length<=4) return result;
  for(let offset=0;offset<ids.length;offset+=width){
    const group=ids.slice(offset,offset+width);
    const boundary="dmp_"+crypto.randomUUID();
    const body=group.map(id=>
      "--"+boundary+"\r\nContent-Type: application/http\r\n\r\n"+
      "GET /calendar/v3/calendars/primary/events/"+encodeURIComponent(id)+" HTTP/1.1\r\n"+
      "Accept: application/json\r\n\r\n"
    ).join("")+"--"+boundary+"--\r\n";
    let response:Response;
    try {
      response=await fetch(endpoint,{
        method:"POST", cache:"no-store", redirect:"error", signal:AbortSignal.timeout(8000),
        headers:{authorization:"Bearer "+token,"Content-Type":"multipart/mixed; boundary="+boundary},body
      });
    }catch{ break; }
    if(response.status===429 || response.status===403 || response.status>=500)
      throw Error("Consulta da agenda indisponível");
    if(!response.ok) break;
    const text=await response.text().catch(()=>"");
    const rows=decode(response.headers.get("content-type")||"",text,group);
    if(!rows) break;
    for(const row of rows) if(row) result.set(row.id,row);
    if(rows.includes(null)) break;
  }
  return result;
}
