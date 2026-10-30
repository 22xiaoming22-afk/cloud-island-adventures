// Shoe-only regions, in each 512px animation cell. Follow each ankle rather
// than replacing a horizontal strip that also contains the other trouser leg.
type Point = [number, number];
const regions: Point[][][] = [
  [[[213,448],[258,453],[269,512],[178,512],[178,473]],[[306,450],[349,446],[390,480],[390,512],[303,512]]],
  [[[188,450],[232,452],[243,512],[154,512],[154,477]],[[282,449],[327,447],[366,480],[366,512],[279,512]]],
  [[[201,452],[261,447],[271,475],[271,512],[166,512],[166,478]]],
  [[[189,418],[236,430],[221,493],[130,493],[125,444]],[[326,420],[359,398],[403,447],[358,491],[306,491],[307,457]]],
  [[[211,429],[256,430],[260,493],[161,493],[162,455]],[[278,418],[309,398],[350,410],[333,463],[299,490],[277,463]]],
  [[[160,418],[205,430],[198,493],[93,493],[93,447]],[[291,427],[331,411],[359,469],[283,493],[263,473]]],
];

export function shoePath(context: CanvasRenderingContext2D, frame: number, clearing = false, clearance = 0) {
  context.beginPath();
  for (const points of regions[frame]) {
    const center = points.reduce((sum, point) => sum + point[0], 0) / points.length;
    const middleY = points.reduce((sum, point) => sum + point[1], 0) / points.length;
    // Include ankle ties and wider soles, not just the old boot's narrow toe.
    // Separate polygons still protect the other trouser leg during a stride.
    points.forEach(([x,y], index) => {
      const expand = clearing || (frame >= 2 && index > 1 && y >= middleY);
      const margin = 8 + (clearing ? clearance : 0);
      const fittedX = expand ? x + (x < center ? -margin : margin) : x;
      const fittedY = expand ? Math.min(512, y + (y < middleY ? -4 - (clearing ? clearance * .45 : 0) : 8 + (clearing ? clearance : 0))) : y;
      if (index) context.lineTo(fittedX,fittedY); else context.moveTo(fittedX,fittedY);
    });
    context.closePath();
  }
  if (clearing && frame === 4) {
    // Some outfit atlases have a longer raised heel in the passing pose.
    // This area is outside the trouser leg and must not retain the old boot.
    context.rect(345, 407, 45, 70);
  }
}

const isolatedShoes = new WeakMap<HTMLImageElement, Map<number, HTMLCanvasElement>>();
const shoeCrops=new WeakMap<HTMLCanvasElement,Map<number,{x:number;y:number;w:number;h:number}>>();
function opaqueShoeCrop(layer:HTMLCanvasElement,source:{x:number;y:number;w:number;h:number},key:number){
 let bank=shoeCrops.get(layer);if(!bank){bank=new Map();shoeCrops.set(layer,bank);}const cached=bank.get(key);if(cached)return cached;
 try{const bytes=layer.getContext('2d')!.getImageData(source.x,source.y,source.w,source.h).data;let left=source.w,top=source.h,right=-1,bottom=-1;
  for(let y=0;y<source.h;y++)for(let x=0;x<source.w;x++)if(bytes[(y*source.w+x)*4+3]>16){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
  if(right>=left){const crop={x:source.x+left,y:source.y+top,w:right-left+1,h:bottom-top+1};bank.set(key,crop);return crop;}
 }catch{/* Retain the safe bounded source if optional pixels cannot be read. */}
 bank.set(key,source);return source;
}
export function fittedShoeCrop(layer:HTMLCanvasElement,side:boolean,foot:number){return opaqueShoeCrop(layer,{x:side?150:foot===0?166:297,y:440,w:side?140:foot===0?112:100,h:72},side?2:foot);}
// Some old atlas exports retain a smooth grey studio floor outside the boot.
// Remove only neutral edge pixels, preserving the protected shoe centre,
// white soles, black seams and textured material. This is cached per cell.
export function cleanShoeEdges(pixels:Uint8ClampedArray,width:number,height:number,frame:number,originY=0){
 const paths=regions[frame];if(!paths||pixels.length<width*height*4)return;
 const original=new Uint8ClampedArray(pixels);
 const bounds=paths.map(points=>({points,left:Math.min(...points.map(p=>p[0])),right:Math.max(...points.map(p=>p[0])),top:Math.min(...points.map(p=>p[1])),bottom:Math.max(...points.map(p=>p[1]))}));
 const distanceSquared=(x:number,y:number,points:Point[])=>{let best=Infinity;for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length],dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));best=Math.min(best,(x-a[0]-dx*t)**2+(y-a[1]-dy*t)**2);}return best;};
 for(let y=Math.max(0,390-originY);y<Math.min(512-originY,height);y++)for(let x=0;x<Math.min(512,width);x++){const at=(y*width+x)*4;if(!original[at+3])continue;const r=original[at],g=original[at+1],b=original[at+2],max=Math.max(r,g,b),min=Math.min(r,g,b);if(max<24||max>195||max-min>30)continue;
  const fullY=y+originY;
  if(bounds.some(p=>x>p.left&&x<p.right&&fullY>p.top&&fullY<p.bottom&&distanceSquared(x,fullY,p.points)>18**2))continue;
  let contrast=0;for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){const n=((y+dy)*width+x+dx)*4;if(x+dx<0||x+dx>=width||y+dy<0||y+dy>=height||!original[n+3])continue;contrast=Math.max(contrast,Math.abs(r-original[n]),Math.abs(g-original[n+1]),Math.abs(b-original[n+2]));}
  if(contrast<24)pixels[at+3]=0;
 }
}
export function drawShoeLayer(context: CanvasRenderingContext2D, image: HTMLImageElement, frame: number, clearance = 0) {
  context.save(); shoePath(context, frame, true, clearance); context.clip();
  context.clearRect(0,0,512,512);
  context.restore();
  // The source atlas also contains a robe: never copy that robe into wider
  // clearance margins when fitting a shorter outfit such as overalls.
  let frames=isolatedShoes.get(image);if(!frames){frames=new Map();isolatedShoes.set(image,frames);}
  let layer=frames.get(frame);
  if(!layer){layer=document.createElement('canvas');layer.width=layer.height=512;const shoe=layer.getContext('2d')!;shoePath(shoe,frame);shoe.clip();const width=image.naturalWidth/3,height=image.naturalHeight/2;shoe.drawImage(image,frame%3*width,Math.floor(frame/3)*height,width,height,0,0,512,512);try{const data=shoe.getImageData(0,389,512,123);if(data?.data?.length===512*123*4){cleanShoeEdges(data.data,512,123,frame,389);shoe.putImageData(data,0,389);}}catch{/* Keep the original shoe if an optional canvas cannot be read. */}frames.set(frame,layer);}
  // Short-trouser outfits expose a higher ankle. Extend only the isolated
  // shoe layer upward, keeping the planted sole fixed and the robe excluded.
  const sole=frame>=3?493:512,stretch=1+Math.max(0,clearance)*.006;
  context.save();context.translate(0,sole);context.scale(1,stretch);context.translate(0,-sole);
  // Fit each opaque boot to its ankle region. Transparent atlas padding must
  // not erase the old ankle and leave a detached shoe below the trouser leg.
  for(const [index,points]of regions[frame].entries()){
   const x=Math.min(...points.map(p=>p[0])),y=Math.min(...points.map(p=>p[1])),right=Math.max(...points.map(p=>p[0])),bottom=Math.max(...points.map(p=>p[1])),target={x,y,w:right-x,h:bottom-y};
   const crop=opaqueShoeCrop(layer,{x:Math.max(0,x-8),y:Math.max(0,y-4),w:Math.min(512,right+8)-Math.max(0,x-8),h:Math.min(512,bottom+8)-Math.max(0,y-4)},100+index);
   context.drawImage(layer,crop.x,crop.y,crop.w,crop.h,target.x,target.y,target.w,target.h);
  }
  context.restore();
}

// These portrait outfits have different ankle spacing and require individual
// attachment boxes. Coordinates are in their native 1024×1536 portrait space.
const standingLayers = new WeakMap<HTMLImageElement, HTMLCanvasElement>();

export function drawPortraitShoes(context: CanvasRenderingContext2D, image: HTMLImageElement, avatarId: string) {
  let layer = standingLayers.get(image);
  if (!layer) {
    layer = document.createElement("canvas"); layer.width = 512; layer.height = 512;
    drawShoeLayer(layer.getContext("2d")!, image, 0);
    standingLayers.set(image, layer);
  }
  const cloud = avatarId === "cloud-mage";
  const boxes = cloud ? [[284,1250,173,224],[620,1248,237,189]] : [[252,1205,197,283],[615,1200,260,254]];
  boxes.forEach(([x,y,w,h], index) => {
    context.clearRect(x,y,w,h);
    const sx = index === 0 ? 190 : 303;
    const sw = index === 0 ? 70 : 76;
    context.drawImage(layer,sx,448,sw,64,x,y,w,h);
  });
}
