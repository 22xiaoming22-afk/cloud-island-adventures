// Equipment is loaded only when selected. A larger shop must not delay room entry.
export function createLazyArtwork(
  load: (url: string) => Promise<HTMLImageElement>,
  entries: ReadonlyArray<{id: string; image: string}>,
  maxEntries = 4,
) {
  const urls = new Map(entries.map(item => [item.id, item.image]));
  const images = new Map<string, HTMLImageElement>();
  const requested = new Set<string>();
  const retryAfter = new Map<string, number>();
  const pending = new Map<string, symbol>();
  function retain(id:string,image:HTMLImageElement){
    images.delete(id);images.set(id,image);
    while(images.size>Math.max(1,maxEntries)){const oldest=images.keys().next().value!;images.delete(oldest);requested.delete(oldest);retryAfter.delete(oldest);}
  }
  function get(id: string | null | undefined) {
    if (!id) return undefined;
    const url = urls.get(id);
    if (url && !requested.has(id) && Date.now() >= (retryAfter.get(id) ?? 0)) {
      requested.add(id);
      const token=Symbol(id);pending.set(id,token);
      void load(url).then(image => {if(pending.get(id)!==token)return;pending.delete(id);retain(id,image);}).catch(() => {
        if(pending.get(id)!==token)return;pending.delete(id);
        requested.delete(id);
        retryAfter.set(id, Date.now() + 3000);
        console.error(`Could not load equipment artwork: ${url}`);
      });
    }
    const image=images.get(id);if(image){images.delete(id);images.set(id,image);}return image;
  }
  function releaseExcept(id:string|null|undefined){for(const key of new Set([...images.keys(),...pending.keys()]))if(key!==id){images.delete(key);pending.delete(key);requested.delete(key);retryAfter.delete(key);}}
  return {ready: Promise.resolve(), get, releaseExcept, stats:()=>({ready:images.size,pending:pending.size}), has: (id: string) => urls.has(id)};
}
