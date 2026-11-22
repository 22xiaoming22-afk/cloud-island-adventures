"use client";

import {useEffect,useState,type RefObject} from "react";

// The document's native lazy margin includes many offscreen cards in a short
// panel. Scope it to the shelf's own scroll box and observe only pending cards.
export function useShelfArt(ref:RefObject<HTMLElement|null>,viewKey:string,attribute:"data-room-art"|"data-furniture-art") {
  const [nearby,setNearby]=useState<ReadonlySet<string>>(new Set());
  const [nativeOnly,setNativeOnly]=useState(false);
  useEffect(() => {
    const container=ref.current;if(!container)return;
    const root=container.closest(".sanctuary-panel-scroll");
    if(!root||!("IntersectionObserver" in window)){
      const later=window.setTimeout(()=>setNativeOnly(true),0);
      return ()=>window.clearTimeout(later);
    }
    const observer=new IntersectionObserver(entries=>{
      const ids:string[]=[];
      for(const entry of entries){
        const id=entry.target.getAttribute(attribute);
        if(!entry.isIntersecting||!id)continue;
        ids.push(id);observer.unobserve(entry.target);
      }
      if(ids.length)setNearby(loaded=>new Set([...loaded,...ids]));
    },{root,rootMargin:"120px 0px"});
    for(const card of container.querySelectorAll(`[${attribute}]`))observer.observe(card);
    return ()=>observer.disconnect();
  },[ref,viewKey,attribute]);
  return (id:string,index:number,first=3)=>index<first||nearby.has(id)||nativeOnly;
}

export function thumbnailLoading(index:number,first=3) {
  return {loading:index<first?"eager":"lazy",fetchPriority:index===0?"high":index<first?"auto":"low"} as const;
}
