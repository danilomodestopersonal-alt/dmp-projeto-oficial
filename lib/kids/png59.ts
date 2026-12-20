// Work on detached copies of the P44 print sheet. Nothing here edits Kids records.
const width=794, height=1123, inset=38, inner=width-2*inset, limit=height-2*inset-2;
const fixed=`
 html,body{margin:0!important;padding:0!important;background:#fff!important}
 .report-sheet{box-sizing:border-box!important;width:${inner}px!important;max-width:none!important;
 padding:0!important;margin:0!important;box-shadow:none!important;display:flow-root}
 .report-attendance{grid-template-columns:repeat(4,minmax(0,1fr))!important}
 .report-groups li{grid-template-columns:1fr 1fr!important}
`;
function check(signal:AbortSignal){if(signal.aborted)throw new DOMException("Prévia substituída","AbortError")}
async function raster(xml:string,signal:AbortSignal){
 const img=new Image();
 img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(xml);
 await img.decode(); check(signal);
 const canvas=document.createElement("canvas");
 canvas.width=2480; canvas.height=3508;
 try{
  const ctx=canvas.getContext("2d",{alpha:false});
  if(!ctx)throw Error("Canvas indisponível");
  ctx.fillStyle="white"; ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(img,0,0,canvas.width,canvas.height);
  return await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b&&b.size?resolve(b):reject(Error("PNG incompleto")),"image/png"));
 }finally{canvas.width=canvas.height=0}
}
export async function pages59(html:string,signal:AbortSignal){
 check(signal);
 const frame=document.createElement("iframe");
 frame.hidden=false;
 frame.title="Preparação local da imagem";
 frame.setAttribute("aria-hidden","true");
 frame.tabIndex=-1;
 frame.setAttribute("sandbox","allow-same-origin");
 frame.style.cssText="position:fixed;left:-10000px;top:0;width:794px;height:1123px;visibility:hidden;pointer-events:none;border:none";
 document.body.appendChild(frame);
 try{
  const page=frame.contentDocument!;
  const parsed=new DOMParser().parseFromString(html,"text/html");
  const css=Array.from(parsed.querySelectorAll("style"),s=>s.textContent).join("\n")+fixed;
  const style=page.createElement("style");style.textContent=css;page.head.appendChild(style);
  const original=parsed.querySelector<HTMLElement>("article.report-sheet");
  if(!original||!original.querySelector(".kids-student-report"))throw Error("Prévia inválida");
  original.querySelectorAll("style,script").forEach(el=>el.remove());
  const img=original.querySelector<HTMLImageElement>(".report-logo")!;
  const logo=new Image();
  logo.src=img.src;
  await logo.decode(); check(signal);
  const asset=document.createElement("canvas");asset.width=logo.naturalWidth;asset.height=logo.naturalHeight;
  asset.getContext("2d")!.drawImage(logo,0,0);
  img.src=asset.toDataURL("image/png");asset.width=asset.height=0;
  const sheet=page.importNode(original,true);page.body.appendChild(sheet);
  await page.querySelector("img")!.decode();
  await page.fonts.ready;check(signal);
  const wrapper=sheet.querySelector<HTMLElement>(".kids-student-report")!;
  const sections=Array.from(wrapper.children);
  wrapper.replaceChildren();
  const pages:Blob[]=[];
  const overflow=()=>sheet.getBoundingClientRect().height>limit||sheet.scrollWidth>inner+1;
  let written=0;
  async function flush(){
   check(signal);
   if(overflow()||!wrapper.children.length)throw Error("Uma seção não cabe em A4. Confira a impressão.");
   const htmlRoot=page.createElement("div");
   htmlRoot.lang="pt-BR";htmlRoot.style.cssText="font-family:Arial,sans-serif;color:#173d37;background:white";
   htmlRoot.append(style.cloneNode(true),sheet.cloneNode(true));
   const xml=new XMLSerializer().serializeToString(htmlRoot);
   const svg='<svg xmlns="http://www.w3.org/2000/svg" width="2480" height="3508" viewBox="0 0 '+width+' '+height+'"><foreignObject x="'+inset+'" y="'+inset+'" width="'+inner+'" height="'+(limit+2)+'">'+xml+'</foreignObject></svg>';
   pages.push(await raster(svg,signal)); check(signal);
   wrapper.replaceChildren();
  }
  // Keep headings with their first row and repeat the student's identity on each page.
  for(const section of sections){
   const body=section.querySelector("tbody,ul.report-groups");
   if(!body){
    wrapper.append(section);
    if(overflow()){section.remove();await flush();wrapper.append(section)}
    continue;
   }
   const rows=Array.from(body.children);body.replaceChildren();
   const template=section.cloneNode(true) as HTMLElement;
   let block=section, target=body;wrapper.append(block);
   for(const row of rows){
    target.append(row);
    if(overflow()){
     row.remove(); if(!target.children.length)block.remove();
     await flush();
     block=template.cloneNode(true) as HTMLElement;wrapper.append(block);
     target=block.querySelector("tbody,ul.report-groups")!;target.append(row);
     if(overflow())throw Error("Registro maior que a página");
    }
    written++;
   }
  }
  await flush();
  if(written!==original.querySelectorAll("tbody tr,ul.report-groups li").length)throw Error("Registros divergentes");
  return pages.map((blob,i)=>new File([blob],"DMP-Kids-"+String(i+1).padStart(3,"0")+".png",{type:"image/png"}));
 }finally{frame.remove()}
}
