// Hidden inventory cards must not decode the entire wardrobe on island entry.
export function createThumbnailLoader(load,Observer=globalThis.IntersectionObserver){
 let generation=0;const jobs=new WeakMap();
 const request=element=>{const job=jobs.get(element);if(!job||job.started)return;job.started=true;const at=generation;void load(job.url).then(image=>{if(at===generation&&element.isConnected!==false)job.paint(image);}).catch(()=>{});};
 const observer=Observer?new Observer(entries=>{for(const entry of entries)if(entry.isIntersecting){observer.unobserve(entry.target);request(entry.target);}},{rootMargin:'80px',threshold:.01}):null;
 return{watch(element,url,paint){jobs.set(element,{url,paint,started:false});if(observer)observer.observe(element);else request(element);},clear(){generation++;observer?.disconnect();}};
}
