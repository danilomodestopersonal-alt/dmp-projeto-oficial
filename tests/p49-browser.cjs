'use strict';
// This runs inside the P48 local Chrome fixture. Intercept only the synthetic
// download in the fixture, never a user's Downloads directory.
module.exports=function imageTests({q,assert,wait,delay,fetchFile}){
 const downloads=[];
 const btn=()=>Array.from(document.querySelectorAll('dialog button')).find(b=>b.textContent==='Baixar imagem'||b.textContent==='Gerando…');
 document.addEventListener('click',event=>{
  const a=event.target.closest('a[download$=".png"]');
  if(!a)return;
  event.preventDefault();
  downloads.push({name:a.download,href:a.href});
 },true);

 async function compare(label){
  const pdf=q('a[download$=".pdf"]'),button=btn();
  assert(button&&!button.disabled,'missing image action');
  const a=pdf.getBoundingClientRect(),b=button.getBoundingClientRect();
  assert(Math.abs(a.y-b.y)<1&&a.right<b.left&&b.right<=innerWidth+1&&b.height>=44&&
    button.scrollWidth<=button.clientWidth+1,'image layout '+innerWidth);
  const oldHref=pdf.href,start=downloads.length;
  button.click();
  button.click();
  await wait(()=>downloads.length>start,'download '+label);
  await wait(()=>!button.disabled,'busy flag');
  assert(downloads.length===start+1,'duplicate PNG');
  const last=downloads[start];
  assert(last.name==='Retrospectiva-2026-Marina-Almeida.png'&&last.href.startsWith('blob:'),'PNG name or URL');
  assert(pdf.href===oldHref&&q('a[download$=".pdf"]')===pdf,'PDF changed');
  const image=await (await fetchFile(last.href)).blob();
  assert(image.type==='image/png','PNG MIME');
  const header=new Uint8Array(await image.slice(0,8).arrayBuffer());
  assert(header.join(',')==='137,80,78,71,13,10,26,10','PNG signature');
  const bitmap=await createImageBitmap(image);
  const width=bitmap.width,height=bitmap.height;
  assert(width===2480&&height===3508,'A4 resolution');
  const pdfjs=await import('pdfjs-dist/legacy/build/pdf.mjs');
  const task=pdfjs.getDocument({data:await (await fetchFile(oldHref)).arrayBuffer(),useSystemFonts:true});
  const ref=document.createElement('canvas'),strip=document.createElement('canvas');
  try{
   const doc=await task.promise;
   assert(doc.numPages===1,'PDF pages');
   const page=await doc.getPage(1),v=page.getViewport({scale:300/72});
   ref.width=width;ref.height=height;
   const ctx=ref.getContext('2d',{alpha:false});
   await page.render({canvas:ref,canvasContext:ctx,viewport:v,transform:[width/v.width,0,0,height/v.height,0,0]}).promise;
   // Compare in strips to keep peak memory bounded. No screenshot is involved.
   strip.width=width;strip.height=128;
   const actual=strip.getContext('2d',{willReadFrequently:true});
   let pixels=0;
   for(let y=0;y<height;y+=strip.height){
    const h=Math.min(height-y,strip.height);
    actual.drawImage(bitmap,0,y,width,h,0,0,width,h);
    const expected=new Uint32Array(ctx.getImageData(0,y,width,h).data.buffer);
    const got=new Uint32Array(actual.getImageData(0,0,width,h).data.buffer);
    for(let k=0;k<got.length;k++)if(got[k]!==expected[k])throw Error('PNG differs from PDF at '+(k%width)+','+(y+Math.floor(k/width)));
    pixels+=got.length;
   }
   assert(pixels===width*height,'all pixels');
   return {label,width,height,pixels,bytes:image.size};
  }finally{
   ref.width=strip.width=0;bitmap.close();await task.destroy();
  }
 }

 async function failure(){
  const proto=HTMLCanvasElement.prototype,original=proto.toBlob;
  const before=downloads.length,pdf=q('a[download]').href;
  try{
   proto.toBlob=function(cb){cb(null)};
   btn().click();
   await wait(()=>q('dialog [role=alert]'),'PNG error');
   assert(downloads.length===before&&q('a[download]').href===pdf&&!btn().disabled,'PDF must survive PNG failure');
  }finally{proto.toBlob=original}
 }
 async function invalidate(change){
  const proto=HTMLCanvasElement.prototype,original=proto.toBlob,before=downloads.length;
  let resume;
  try{
   proto.toBlob=function(cb,type){resume=()=>original.call(this,cb,type)};
   btn().click();
   await wait(()=>resume,'encoding');
   change('Esta mensagem foi substituída.');
   await wait(()=>!q('a[download]')&&btn()?.disabled,'stale PNG must be disabled');
   await delay(25);
   resume();
  }finally{proto.toBlob=original}
  return ()=>assert(downloads.length===before,'outdated file downloaded');
 }
 return {compare,failure,invalidate,btn};
};
