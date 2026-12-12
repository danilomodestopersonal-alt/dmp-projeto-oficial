import { annualPdf, LayoutError, type Assets } from "@/lib/retrospective/pdf";
import type { AnnualData } from "@/lib/retrospective/annual";

let assets:Promise<Assets>|undefined;
async function local(path:string) {
  const response=await fetch(path);
  if(!response.ok) throw Error("Arquivo indisponível");
  return new Uint8Array(await response.arrayBuffer());
}
function brand(){
  return assets ??= Promise.all([local("/fonts/dmp-evolution-inter.ttf"),local("/logo-danilo.jpg")])
    .then(([font,logo])=>({font,logo})).catch(e=>{assets=undefined;throw e;});
}

// Render the actual download. The worker receives a copy, never the download buffer.
export async function makePreview(data:AnnualData,message:string,health:boolean) {
  const pdfjs=await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc=new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs",import.meta.url).toString();
  const bytes=await annualPdf(data,message,health,await brand()).catch(e=>{
    if(e instanceof LayoutError) e.name="AnnualInputError";
    throw e;
  });
  const task=pdfjs.getDocument({data:bytes.slice(),useSystemFonts:true});
  try {
    const pdf=await task.promise;
    if(pdf.numPages!==1)throw Error("Paginação inválida");
    const page=await pdf.getPage(1);
    const canvas=document.createElement("canvas");
    const viewport=page.getViewport({scale:2});
    canvas.width=Math.ceil(viewport.width);
    canvas.height=Math.ceil(viewport.height);
    const ctx=canvas.getContext("2d");
    if(!ctx)throw Error("Canvas indisponível");
    await page.render({canvas,canvasContext:ctx,viewport}).promise;
    const description=(await page.getTextContent()).items.map((v:{str?:string})=>v.str || "").join(" ");
    return {image:canvas.toDataURL("image/png"),description,pdf:new Blob([bytes.slice()],{type:"application/pdf"})};
  } finally {await task.destroy();}
}
