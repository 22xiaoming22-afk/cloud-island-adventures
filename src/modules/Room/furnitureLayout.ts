// Fixed, room-specific anchors. x/y are percent of the unchanged room image;
// y is the point where the object meets the floor. The central walking lane stays clear.
export const FURNITURE_ORDER = ["plant", "rug", "books", "lamp", "cushion", "toy", "jade-bed", "wooden-train", "fox-plush", "cloud-blocks"];
import { EXTRA_FLOOR_SPOTS } from "./floorSpots";
import { FORTY_FLAT_FLOOR } from "./fortyCollection";
import { TWENTY_DECORATIONS, TWENTY_FLOOR, TWENTY_ROOMS } from "./twentyCollection";
type Anchor = [number, number, number, number]; // x, floor y, width, height
const ANCHORS: Record<string, Anchor[]> = {
  bamboo: [[78,62,8,20],[50,86,75,24],[12,64,18,25],[73,61,6,21],[24,82,14,12],[66,86,7,12],[89,75,22,28],[74,88,11,7],[85,87,7,13],[80,81,10,14]],
  blossom: [[78,62,8,20],[50,86,75,24],[11,65,18,26],[73,61,6,21],[24,82,14,12],[66,86,7,12],[89,74,22,28],[74,88,11,7],[85,87,7,13],[80,81,10,14]],
  snow: [[78,62,8,20],[50,86,75,24],[12,65,18,26],[73,61,6,21],[24,82,14,12],[66,86,7,12],[89,74,22,28],[74,88,11,7],[85,87,7,13],[80,81,10,14]],
  sunny: [[78,62,8,20],[50,86,75,24],[10,66,19,27],[73,61,6,21],[24,82,14,12],[66,86,7,12],[90,76,23,28],[74,88,11,7],[85,87,7,13],[80,81,10,14]],
  forest: [[65,55,7,17],[50,84,80,25],[54,55,25,18],[72,57,7,22],[19,76,14,12],[68,82,7,12],[88,66,24,31],[76,83,12,7],[91,75,7,12],[85,79,10,14]],
  cloud: [[76,55,7,17],[53,81,77,23],[8,67,16,31],[80,57,6,23],[24,78,13,12],[69,81,6,11],[92,61,21,27],[76,82,11,7],[87,78,7,13],[82,75,9,13]],
};
export function furnitureAnchor(theme: string, id: string, slot?: number): Anchor {
  const spot = EXTRA_FLOOR_SPOTS.find(value => value.index === slot);
  if (spot) {
    const base = furnitureAnchor(theme, id);
    const depth = spot.y < 75 ? .85 : 1;
    return [spot.x, spot.y, Math.min(base[2], 14) * depth, Math.min(base[3], 23) * depth];
  }
  if (TWENTY_ROOMS.some(room => room.id === theme)) theme = "bamboo";
  if (TWENTY_DECORATIONS.some(item => item.id === id)) {
    const small = TWENTY_FLOOR.some(item => item.id === id);
    const anchors = ANCHORS[theme] ?? ANCHORS.sunny;
    const index = slot !== undefined && slot >= 0 && slot < 10 ? slot : small ? 8 : 2;
    // Use the chosen placement slot, so different purchases do not all overlap.
    const base = anchors[index];
    const flat = [...FORTY_FLAT_FLOOR, "jade-chess", "folded-quilt", "lotus-sand-tray", "scroll-bundle"].includes(id);
    return [base[0], Math.max(base[1], theme === "forest" ? 66 : 73), small ? 9 : 18, small ? flat ? 8 : 14 : id === "bamboo-hammock" || id === "lotus-bench" ? 18 : 29];
  }
  // These rooms deliberately retain the bamboo room's exact camera/floor geometry.
  if (["lotus", "maple", "starlight", "ocean", "wisteria"].includes(theme)) theme = "bamboo";
  const floorLine = theme === "forest" ? 67 : theme === "cloud" ? 73 : 76;
  const newAnchors: Record<string, Anchor> = {
    "tea-table": [25, floorLine + 7, 20, 15],
    "folding-screen": [theme === "forest" ? 12 : 16, floorLine - 9, 22, 35],
    "spinning-top": [70, floorLine + 9, 6, 7],
    "brocade-ball": [82, floorLine + 8, 7, 10],
    "rocking-deer": [15, floorLine + 8, 13, 18],
    "ring-toss": [32, floorLine + 12, 10, 10],
  };
  if (newAnchors[id]) return newAnchors[id];
  // Floor lanterns stand below the wall/railing line, never at the old
  // hanging-light anchors. Extra floor slots above keep their own contact point.
  if (id === "lamp") return theme === "forest" ? [72, 68, 7, 22]
    : theme === "cloud" ? [80, 74, 6, 23] : [73, 74, 6, 21];
  const additions: Record<string, Record<string, Anchor>> = {
    sunny: { "lotus-bowl": [18,67,10,9], "jade-rabbit": [29,68,5,9], "toy-basket": [13,84,9,10], "little-drum": [34,87,7,9] },
    forest: { "lotus-bowl": [33,60,9,8], "jade-rabbit": [43,61,5,9], "toy-basket": [9,74,9,10], "little-drum": [30,82,7,9] },
    cloud: { "lotus-bowl": [20,64,9,8], "jade-rabbit": [30,65,5,9], "toy-basket": [13,79,9,10], "little-drum": [34,85,7,9] },
  };
  const added = (additions[theme] ?? additions.sunny)[id];
  if (added) return added;
  return (ANCHORS[theme] ?? ANCHORS.sunny)[FURNITURE_ORDER.indexOf(id)] ?? [18,75,12,18];
}
export function furnitureSlot(id: string) { return FURNITURE_ORDER.indexOf(id); }

type FloorItem={id:string;slot:number;size?:'small'|'large'|'rug';ratio?:number;interactive?:boolean};
type Bounds={left:number;right:number;top:number;bottom:number};
const bounds=([x,y,w,h]:Anchor):Bounds=>({left:x-w/2,right:x+w/2,top:y-h,bottom:y});
const intersection=(a:Bounds,b:Bounds,gap=0)=>Math.max(0,Math.min(a.right+gap,b.right)-Math.max(a.left-gap,b.left))*Math.max(0,Math.min(a.bottom+gap,b.bottom)-Math.max(a.top-gap,b.top));
export const roomFriendLane={left:65,right:74};

// Pack the visible items, without migrating saved slots. Chosen floor
// spots take priority; the usual spots are preferences, not fixed positions.
export function roomFurnitureLayout(theme:string,items:FloorItem[],hasFriend:boolean,stageWidth:number,stageHeight:number,fixed?:ReadonlyMap<number,Anchor>){
 const placements=new Map<number,Anchor>();
 const occupied:Bounds[]=[{left:40,right:60,top:32,bottom:100},{left:0,right:16,top:84,bottom:100},{left:86,right:100,top:80,bottom:90}];
 if(hasFriend)occupied.push({left:roomFriendLane.left-7,right:roomFriendLane.right+7,top:33,bottom:91});
 const floor=theme==='forest'?61:theme==='cloud'||theme==='starlight'?65:68;
 const usual=items.flatMap(item=>{
  const previous=fixed?.get(item.slot);
  if(previous){
   placements.set(item.slot,previous);
   if(item.size!=='rug')occupied.push(bounds(previous));
   return [];
  }
  const anchor:Anchor=[...furnitureAnchor(theme,item.id,item.slot)];
  if(item.ratio&&stageWidth&&stageHeight&&item.size!=='rug'){
   const ratio=item.ratio*stageHeight/stageWidth;
   anchor[2]=Math.min(anchor[2],anchor[3]*ratio);
   anchor[3]=Math.min(anchor[3],anchor[2]/ratio);
  }
  return [{item,anchor}];
 });
 usual.sort((a,b)=>Number(b.item.size==='large')-Number(a.item.size==='large')||Number(b.item.slot>=10)-Number(a.item.slot>=10)||b.anchor[2]*b.anchor[3]-a.anchor[2]*a.anchor[3]||a.item.slot-b.item.slot);
 for(const {item,anchor} of usual){
  if(item.size==='rug'){placements.set(item.slot,anchor);continue;}
  const [preferredX,preferredY,width,height]=anchor;
  const manual=item.slot>=10;
  const centers=[preferredX,...Array.from({length:46},(_,i)=>5+i*2)];
  const rows=[Math.max(floor,preferredY),...Array.from({length:1+Math.floor((95-floor)/2)},(_,i)=>floor+i*2)];
  let best:Anchor=anchor,bestScore=Infinity,bestOverlap=Infinity;
  const scales=item.size==='large'?[1,.9,.8,.7]:[1,.9,.8,.7,.6,.55];
  function search(edgeAligned:boolean){
   for(const scale of scales){
    const w=Math.max(width*scale,item.interactive?3200/Math.max(stageWidth,320):0);
    const h=Math.max(height*scale,item.interactive?4400/Math.max(stageHeight,300):0);
    const candidatesX=edgeAligned?[...centers,...occupied.flatMap(area=>[area.left-w/2-.5,area.right+w/2+.5])]:centers;
    const candidatesY=edgeAligned?[...rows,...occupied.flatMap(area=>[area.top-.5,area.bottom+h+.5]).filter(y=>y>=floor&&y<=95)]:rows;
    for(const center of candidatesX)for(const y of candidatesY){
     const edge=edgeAligned?2:3;
     const x=Math.max(w/2+edge,Math.min(100-edge-w/2,center)),candidate:Anchor=[x,y,w,h];
     const footprint=bounds(candidate);
     const overlap=occupied.reduce((sum,area)=>sum+intersection(footprint,area),0);
     const tight=occupied.reduce((sum,area)=>sum+intersection(footprint,area,1.2),0);
     const score=tight*3+(1-scale)*185+Math.abs(x-preferredX)*(manual?2:1)+Math.abs(y-preferredY)*(manual?3:1.7);
     if(overlap<bestOverlap-1e-6||(Math.abs(overlap-bestOverlap)<1e-6&&score<bestScore)){
      best=candidate;bestScore=score;bestOverlap=overlap;
     }
    }
   }
  }
  search(false);
  if(bestOverlap>0)search(true);
  placements.set(item.slot,best);
  occupied.push(bounds(best));
 }
 return placements;
}

export function furnitureImage(theme: string, id: string) {
  const extra = TWENTY_DECORATIONS.find(item => item.id === id);
  if (extra) return extra.image;
  if (["lotus-bowl", "jade-rabbit", "toy-basket", "little-drum", "tea-table", "folding-screen", "spinning-top", "brocade-ball", "rocking-deer", "ring-toss"].includes(id)) return `/assets/room/decorations/${id}-v1.png`;
  const variant = ["forest", "bamboo", "snow", "maple"].includes(theme) ? "forest" : ["cloud", "starlight"].includes(theme) ? "moon" : "jade";
  if (variant === "moon" && id === "fox-plush") return "/assets/room/decorations/moon-fox-plush-v9.png";
  return `/assets/room/decorations/${variant}-${id}-v8.png`;
}

// Shop cards use built thumbnails; the room scene still uses furnitureImage.
export function furnitureThumbnail(source: string): string | null {
  const asset = /^\/assets\/room\/decorations\/([\w/-]+)\.(?:png|webp|jpe?g)$/.exec(source);
  return asset ? `/assets/room/furniture-preview-v1/${asset[1]}.webp` : null;
}
