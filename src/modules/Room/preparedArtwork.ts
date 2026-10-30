// Immutable wearable cutouts are sampled at display resolution, not from a
// multi-megapixel source for every cape strip. Weak ownership releases old gear.
const prepared=new WeakMap<HTMLImageElement,HTMLCanvasElement>();
export function preparedWearable(image:HTMLImageElement|null):HTMLImageElement|HTMLCanvasElement|null{
 if(!image||Math.max(image.width,image.height)<=640)return image;
 const cached=prepared.get(image);if(cached)return cached;
 const scale=640/Math.max(image.width,image.height),layer=document.createElement('canvas');layer.width=Math.max(1,Math.ceil(image.width*scale));layer.height=Math.max(1,Math.ceil(image.height*scale));
 const c=layer.getContext('2d');if(!c)return image;c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(image,0,0,layer.width,layer.height);prepared.set(image,layer);return layer;
}
