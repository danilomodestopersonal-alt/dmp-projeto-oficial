import { PDFDocument, PDFFont, StandardFonts, rgb } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { AnnualData, MESSAGE_LIMIT } from "./annual";

const W = 595.28, H = 841.89;
const color = (hex:string) => rgb(...([0,2,4].map(i => parseInt(hex.slice(i,i+2),16)/255) as [number,number,number]));
const green = color("0A302B"), ink = color("123D34"), lime = color("D3F266"), white = color("FFFFFF"),
  gold = color("EDCA86"), pale = color("EFF5EE"), muted = color("49665E"), bronze = color("876022"),
  lineColor = color("D6E0D6");
export class LayoutError extends Error {}
export type Assets = {font:Uint8Array; logo:Uint8Array};
export async function annualPdf(data:AnnualData, message:string, includeComparison:boolean, assets:Assets) {
  const body = message.trim().normalize("NFC");
  if (!body || message.length > MESSAGE_LIMIT) throw new LayoutError("Escreva uma mensagem de até 320 caracteres.");
  if (data.conflicts) throw new LayoutError("Há registros divergentes da mesma aula. Confira o histórico antes de exportar.");
  const doc = await PDFDocument.create();
  doc.setTitle("Seu Ano em Treinos · 2026");
  doc.setAuthor("Danilo Modesto Personal Trainer");
  doc.registerFontkit(fontkit);
  const [regular, bold, italic, logo] = await Promise.all([
    doc.embedFont(assets.font,{subset:true}), doc.embedFont(StandardFonts.HelveticaBold),
    doc.embedFont(StandardFonts.TimesRomanItalic), doc.embedJpg(assets.logo)
  ]);
  const chars = new Set(regular.getCharacterSet());
  for (const c of data.name + body.replace(/\r?\n/g,"")) {
    if (!chars.has(c.codePointAt(0)!)) throw new LayoutError("A fonte do PDF não inclui o caractere “" + c + "”. Substitua-o para continuar.");
  }
  const page = doc.addPage([W,H]);
  function rect(x:number,t:number,w:number,h:number,fill=white){
    page.drawRectangle({x,y:H-t-h,width:w,height:h,color:fill});
  }
  function line(x:number,t:number,x2:number,t2:number,stroke=lineColor,width=.7,opacity=1) {
    page.drawLine({start:{x,y:H-t},end:{x:x2,y:H-t2},thickness:width,color:stroke,opacity});
  }
  function text(s:string,x:number,t:number,size:number,fill=ink,font=regular,align:"left"|"center"|"right"="left") {
    const width = font.widthOfTextAtSize(s,size);
    const left = x - (align === "left" ? 0 : align === "center" ? width/2 : width);
    if (left < 0 || left + width > W+.1 || t > H-3) throw new LayoutError("Confira o comprimento do texto para caber na página.");
    page.drawText(s,{x:left,y:H-t,size,font,color:fill});
  }
  function fit(s:string,w:number,size:number,minimum:number,maxLines:number,font:PDFFont=regular) {
    for (let f = size; f >= minimum; f -= .25) {
      const lines:string[] = [];
      const fits = (value:string) => font.widthOfTextAtSize(value,f) <= w;
      let ok = true;
      for (const paragraph of s.split(/\r?\n/)) {
        let row = "";
        for (const word of paragraph.trim().split(/\s+/)) {
          if (!fits(word)) { ok = false; break; }
          const next = row ? row + " " + word : word;
          if (fits(next)) row = next;
          else { lines.push(row); row = word; }
        }
        lines.push(row);
      }
      if (ok && lines.length <= maxLines) return {lines,size:f};
    }
    throw new LayoutError("O texto ficou grande para uma página. Encurte as palavras ou retire quebras de linha.");
  }
  function sparkle(x:number,t:number,r:number,fill=gold) {
    for (let i=0;i<4;i++) {
      const a=Math.PI*i/4, dx=Math.cos(a)*r, dy=Math.sin(a)*r;
      line(x-dx,t-dy,x+dx,t+dy,fill,i%2?.5:1);
    }
  }
  function firework(x:number,t:number,r:number) {
    for (let i=0;i<32;i++) {
      const a=Math.PI*i/16+.09, dx=Math.cos(a), dy=Math.sin(a);
      const end = r*(i%2 ? .68 : .93) * (1+.09*Math.sin(i*5));
      const start = r*(.16+.14*Math.cos(i));
      const tint = i%3 ? gold : lime;
      line(x+dx*start,t+dy*start,x+dx*end,t+dy*end,tint,i%2?.6:1,.67);
      page.drawCircle({x:x+dx*(end+4),y:H-t-dy*(end+4),size:i%2?.8:1.35,color:tint,opacity:.9});
    }
    sparkle(x,t,4);
  }
  rect(0,0,W,H);
  page.drawImage(logo,{x:31,y:H-55,width:111,height:111*logo.height/logo.width});
  text("RETROSPECTIVA",W-104,39,10.4,muted,bold,"right");
  line(W-92,23,W-92,47,bronze);
  text("2026",W-31,43,23,ink,italic,"right");
  rect(0,68,W,205,green);
  firework(490,144,65);firework(412,218,33);
  for(const [x,t,r] of [[392,104,4],[548,197,5],[515,232,3],[461,224,2],[406,172,4],[569,111,3]])sparkle(x,t,r);
  text("Seu Ano em Treinos",32,112,32,white,italic);
  text("Uma celebração do tempo que você dedicou a si.",33,133,11.4,gold);
  const name = fit(data.name || "Seu ano",366,22,13,2);
  name.lines.forEach((s,i)=>text(s,32,165+i*(name.size+1),name.size,white));
  const number = String(data.total), size = number.length>3 ? 48 : 64;
  if (data.total) {
    text(number,30,249,size,lime,bold);
    const nx=42+bold.widthOfTextAtSize(number,size);
    text(data.total===1?"treino realizado":"treinos realizados",nx,228,16,white,bold);
    text("em 2026",nx,247,13,white);
  } else {
    text("Cada começo merece ser celebrado.",32,232,20,lime,italic);
    text("0 treinos registrados em 2026",33,253,11.5,white);
  }
  const comparison = includeComparison ? data.comparison : null;
  const single = includeComparison ? data.singleAssessment : null;
  const hasAssessment = !!(comparison || single);
  const letter = fit(body,W-64,hasAssessment?11.5:12.5,10,hasAssessment?5:6);
  // Reserve the extra lines of a custom dedication before placing either chart.
  const shift = comparison ? Math.max(0,letter.lines.length-3)*15 : 0;
  const extra = hasAssessment ? 0 : 30;
  const chartSpace = comparison ? 8+shift : 0;
  text("Mês a mês",32,308,22,green,italic);
  text("Até " + data.until,W-32,305,10,muted,regular,"right");
  const axis = 411+extra-chartSpace, step=(W-64)/12, peak=data.best?.count || 1;
  if (!data.total) text("Um convite para se movimentar no seu ritmo.",W/2,axis-52,16,muted,italic,"center");
  line(32,axis,W-32,axis);
  for (const {index,label,count} of data.months) {
    const x=32+(index+.5)*step, high=count===peak;
    const h=count ? Math.max(3,count/peak*(70+extra-shift)) : 0;
    if(h){
      rect(x-11,axis-h,22,h,high?green:color("80B49F"));
      if(high)rect(x-11,axis-h,22,3,lime);
    }
    text(count===null?"–":String(count),x,axis-h-7,11.5,count===null?muted:green,bold,"center");
    text(label.slice(0,3),x,axis+17,10,high?green:muted,high?bold:regular,"center");
  }
  if (data.months.some(m=>m.count===null)) {
    if (comparison) text("–   Fora do período considerado",W/2,305,9.2,muted,regular,"center");
    else text("–   Fora do período considerado",32,axis+36,9.2,muted);
  }
  const top = comparison ? 441-shift : 462+extra;
  line(32,top-4,W-32,top-4);
  line(W/2,top+13,W/2,top+88);
  for (const [x,label,title,copy] of [
    [32,data.peakLabel,data.peakTitle,data.peakText],[W/2+16,data.quietLabel,data.quietTitle,data.quietText]
  ] as const) {
    text(label.toLocaleUpperCase("pt-BR"),x,top+21,9.3,bronze,bold);
    const heading=fit(title,250,15.5,11,1,bold);
    text(title,x,top+42,heading.size,green,bold);
    const note=fit(copy,246,11.1,10,3);
    note.lines.forEach((s,i)=>text(s,x,top+59+i*14,note.size,ink));
  }
  if (comparison) {
    const {items,from,to} = comparison;
    const y = 539-shift, width = (W-64)/items.length;
    const barColor = color("115545"), shade = color("EDF5F1");
    text("Suas avaliações",32,y+17,21,green,italic);
    // Start at zero and share the same scale across measurements of the same unit.
    function upperBound(unit:"kg"|"%") {
      const max = Math.max(...items.filter(m=>m.unit===unit).flatMap(m=>m.values));
      const step = unit==="kg" ? 5 : 10;
      return Math.ceil(max/step)*step;
    }
    const shortBars = items.some(m=>m.values.some(v=>63*v/upperBound(m.unit)<20));
    const baseline = y + (shortBars ? 108 : 125), height = shortBars ? 46 : 63;
    const halfBar = items.length===3 ? 26 : 36, offset = halfBar+9;
    items.forEach((m,i)=>{
      const left = 32+i*width, center = left+width/2;
      const span = Math.min(width-22,224);
      if (i) line(left,y+28,left,y+153);
      text(m.label,center,y+40,14,green,bold,"center");
      line(center-span/2,baseline,center+span/2,baseline);
      m.values.forEach((value,j)=>{
        const cx = center+(j?offset:-offset);
        const h = height*value/upperBound(m.unit);
        const label = j ? m.after : m.before;
        const size = fit(label,2*offset-4,13.5,10,1,bold).size;
        rect(cx-halfBar,baseline-h,2*halfBar,h,barColor);
        if (h>6) rect(cx-halfBar,baseline-h,2*halfBar,2.25,lime);
        text(label,cx,baseline-h-4,size,green,bold,"center");
        text((j?to:from).slice(0,5),cx,baseline+(shortBars?14:-7.5),12.4,shortBars?green:white,bold,"center");
      });
      rect(center-span/2,y+131,span,23,shade);
      const diff = fit(m.difference,span-9,m.unit==="%"?12.15:13.1,9,1);
      text(m.difference,center,y+146.8,diff.size,barColor,regular,"center");
    });
  } else if (single) {
    const width = (W-64)/single.items.length;
    text("Sua avaliação",32,582,21,green,italic);
    text(single.date,W-32,580,12,muted,bold,"right");
    single.items.forEach(({label,value},i)=>{
      const x=32+i*width, center=x+width/2;
      rect(x+2,593,width-4,65,pale);
      text(label,center,614,13,ink,bold,"center");
      text(value,center,643,21,green,bold,"center");
    });
  }
  const footer = comparison ? 708-shift : single ? 675 : 626;
  rect(0,footer,W,H-footer,green);
  rect(32,footer,56,3,lime);
  text("Boas Festas e Feliz 2027!",32,footer+32,24,gold,italic);
  sparkle(W-53,footer+28,7);sparkle(W-36,footer+37,3);
  letter.lines.forEach((s,i)=>text(s,32,footer+53+i*(letter.size+3),letter.size,white));
  line(32,H-42,W-32,H-42,gold,.5,.45);
  text("Danilo Modesto",32,H-19,14.5,white,bold);
  text("PERSONAL TRAINER",W-32,H-20,9.5,gold,bold,"right");
  return doc.save();
}
