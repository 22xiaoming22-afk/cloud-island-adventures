// Keep the currently worn outfit stable even when scenery evicts the shared
// decode LRU. Re-decoding creates new image identities and repeats pose scans.
// Switching gear releases the previous lease; old requests cannot refill it.
export function createActiveArtwork(maxPixels=32*1024*1024){
 let key='',generation=0,pixels=0;
 const images=new Map<string,HTMLImageElement>();
 const cost=(im:HTMLImageElement)=>Math.max(1,im.naturalWidth||im.width||1)*Math.max(1,im.naturalHeight||im.height||1);
 return {
  select(next:string){if(next!==key){key=next;generation++;images.clear();pixels=0;}return generation;},
  get(url:string){const im=images.get(url);if(im){images.delete(url);images.set(url,im);}return im;},
  keep(url:string,im:HTMLImageElement,token=generation){
   if(token!==generation)return;
   const old=images.get(url);if(old)pixels-=cost(old);images.delete(url);images.set(url,im);pixels+=cost(im);
   while(images.size>1&&(pixels>maxPixels||images.size>12)){const oldest=images.keys().next().value!;pixels-=cost(images.get(oldest)!);images.delete(oldest);}
  },
  token:()=>generation,
  stats:()=>({images:images.size,pixels})
 };
}
