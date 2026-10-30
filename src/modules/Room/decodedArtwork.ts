// Bound decode work and share identical URLs across the scene and equipment rig.
// An image is drawable only after decoding, never merely after its download.
export function createDecodedArtwork(makeImage: () => HTMLImageElement = () => new Image(), concurrency = 3, maxPixels = 32*1024*1024) {
 const pending = new Map<string, Promise<HTMLImageElement>>();
 const ready = new Map<string, HTMLImageElement>();
 const queue: Array<{url:string; priority: number; run: () => void}> = [];
 let active = 0;
 let decodedPixels=0;
 const pixels=(image:HTMLImageElement)=>Math.max(1,image.naturalWidth||image.width||1)*Math.max(1,image.naturalHeight||image.height||1);
 function get(url:string){const image=ready.get(url);if(image){ready.delete(url);ready.set(url,image);}return image;}
 const limit = Math.max(1, Math.floor(concurrency) || 1);
 function pump() {
  queue.sort((a,b) => b.priority-a.priority);
  while(active < limit && queue.length) { active++; queue.shift()!.run(); }
 }
 function load(url: string, priority = 0): Promise<HTMLImageElement> {
  const cached=get(url);if(cached)return Promise.resolve(cached);
  const existing = pending.get(url); if(existing) {
   const queued=queue.find(item=>item.url===url);
   if(queued)queued.priority=Math.max(queued.priority,priority);
   return existing;
  }
  const promise = new Promise<HTMLImageElement>((resolve,reject) => {
   queue.push({url,priority, run: () => {
    const image = makeImage(); image.decoding = 'async';
    let settled = false;
    const finish = (error?: unknown) => {
     if(settled) return; settled = true; clearTimeout(timer);
     image.onload = image.onerror = null;
     active--;pending.delete(url);if(error) { reject(error); } else {
      ready.set(url,image);decodedPixels+=pixels(image);
      // Keep recently used complete outfits, not every costume ever previewed.
      // Retaining resolved promises also retained every decoded bitmap.
      while(ready.size>1&&decodedPixels>Math.max(1,maxPixels)){const oldest=ready.keys().next().value!;decodedPixels-=pixels(ready.get(oldest)!);ready.delete(oldest);}
      resolve(image);
     }
     // Give the browser a rendering opportunity between batches.
     setTimeout(pump,0);
    };
    const timer = setTimeout(() => finish(new Error('Artwork timed out: '+url)),15000);
    image.onerror = () => finish(new Error('Artwork unavailable: '+url));
    image.onload = () => {
     if(!image.naturalWidth) { finish(new Error('Empty artwork: '+url)); return; }
     if(typeof image.decode === 'function') void image.decode().then(() => finish(),finish);
     else finish();
    };
    image.src = url;
   }});
  });
  pending.set(url,promise); queueMicrotask(pump); return promise;
 }
 return {load,get,isPending:(url:string)=>pending.has(url),stats:()=>({ready:ready.size,pending:pending.size,pixels:decodedPixels})};
}
export const adventureArtwork = createDecodedArtwork();
