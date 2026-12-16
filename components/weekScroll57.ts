import {useLayoutEffect,type RefObject} from "react";

// Sticky inside an overflow-x scroller tracks the scroller, not the page.
// Keep headers in the same column tracks, translating only on the vertical axis.
export function useWeekHeader(ref:RefObject<HTMLDivElement|null>){
  useLayoutEffect(()=>{
    const box=ref.current;
    const header=box?.querySelector<HTMLElement>(".head57,.corner52");
    if(!box||!header)return;
    const update=()=>{
      const top=box.getBoundingClientRect().top+box.clientTop;
      const y=Math.max(0,Math.min(-top,box.clientHeight-header.offsetHeight));
      box.style.setProperty("--pin57",y+"px");
    };
    const watch=new ResizeObserver(update);
    watch.observe(box);watch.observe(header);
    window.addEventListener("scroll",update,{passive:true,capture:true});
    window.addEventListener("resize",update);
    update();
    return ()=>{watch.disconnect();window.removeEventListener("scroll",update,true);window.removeEventListener("resize",update)};
  },[ref]);
}
