import { registeredMotionFrames } from './directionalLocomotion';
import { FRONT_BODY_HEIGHT, frontHandAnchor } from './frontWalkArtwork';
import { POSE_CENTERS, type Point } from './adventureMotion';
import { ROOM_AVATARS } from './catalog';
import { OUTFIT_BODY_FITS } from './outfitCollection';
import type {CharacterIdentity,IdentityRegion} from './characterIdentity';
import {drawGirlHead} from './girlIdentity';
import {CANONICAL_HEADS} from './characterIdentityFits';
import {rearHeadScale} from './rearHeadRegistration';
const rearHeadLayers=new WeakMap<object,HTMLCanvasElement>();

/** Every outfit owns a unique local rear body. Never recolour or substitute it. */
export const FLIGHT_REAR_OUTFITS: Record<string, string> = {
  ...Object.fromEntries(ROOM_AVATARS.filter(({id})=>!OUTFIT_BODY_FITS[id]).map(({ id }) => [id, `/assets/room/avatars/flight-rear-v1/${id}.png`])),
  'cloud-robes': '/assets/room/avatars/motion-v2/cloud-robes.png',
  'forest-explorer': '/assets/room/avatars/motion-v2/forest-explorer.png',
};

/** Rear row, first contact pose. Flight holds this cell; it never advances gait. */
export const FLIGHT_REAR_FRAME = 4;

type RearBounds = {
  left: number; right: number; top: number; bottom: number;
  sourceX: number; sourceY: number; width: number; height: number;
};
type RearFit = { scale: number; left: number; top: number; width: number; height: number };
type RearAnchors = { hand: Point; head: Point };
type RearRegistration = RearAnchors & { bound: RearBounds; fit: RearFit;headRegion?:IdentityRegion };

// Trace the actual old rear head down to its narrow neck. A rectangle would
// erase nearby shoulder armor. This alpha read reuses the one registration
// readback and the outline is cached for the lifetime of the decoded image.
export function rearHeadRegion(pixels:Uint8ClampedArray,width:number,bound:RearBounds,fit:RearFit):IdentityRegion|undefined{
 const spans=new Map<number,{left:number;right:number;count:number}>();
 for(let y=bound.top;y<=Math.floor(bound.top+(bound.bottom-bound.top)*.43);y++){
  let left=bound.right,right=bound.left,count=0;
  for(let x=bound.left;x<=bound.right;x++)if(pixels[((bound.sourceY+y)*width+bound.sourceX+x)*4+3]>40){left=Math.min(left,x);right=Math.max(right,x);count++;}
  if(count)spans.set(y,{left,right,count});
 }
 const candidates=[...spans].filter(([y])=>y>=bound.top+(bound.bottom-bound.top)*.25);
 candidates.sort(([a,x],[b,y])=>(x.right-x.left)-(y.right-y.left)||Math.abs(a-bound.top-(bound.bottom-bound.top)*.36)-Math.abs(b-bound.top-(bound.bottom-bound.top)*.36));
 const chosen=candidates[0];if(!chosen)return undefined;const [bottom,neck]=chosen;
 const rows=[...spans].filter(([y])=>y<=bottom),point=(x:number,y:number)=>({x:fit.left+x*fit.scale,y:fit.top+y*fit.scale});
 const outline=[...rows.map(([y,s])=>point(s.left-1,y)),...rows.reverse().map(([y,s])=>point(s.right+1,y))];
 const top=fit.top+bound.top*fit.scale,h=(bottom-bound.top+1)*fit.scale;
 return{x:fit.left+bound.left*fit.scale,y:top,w:(bound.right-bound.left+1)*fit.scale,h,neck:point((neck.left+neck.right)/2,bottom),hair:{x:POSE_CENTERS[0],y:top+h*.4,w:190,h:h*.8},outline};
}

/** The two original atlases retain rear row/frame 4; new assets are one pose. */
export function flightRearIsSheet(image: Pick<HTMLImageElement, 'src'>, outfitId?: string): boolean {
  if (outfitId) return outfitId === 'cloud-robes' || outfitId === 'forest-explorer';
  return !image.src?.includes('/avatars/flight-rear-v1/');
}

/** Alpha bounds of a single authored rear pose, without assumptions about size. */
export function singleFlightRearBounds(pixels: Uint8ClampedArray, width: number, height: number): RearBounds | null {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0 || pixels.length < width * height * 4) return null;
  let left = width, right = -1, top = height, bottom = -1;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (pixels[(y * width + x) * 4 + 3] <= 60) continue;
    left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y);
  }
  return right < left || bottom < top ? null : { left, right, top, bottom, sourceX: 0, sourceY: 0, width, height };
}

/** Register to the regular 512px body cell, not the smaller motion prototype. */
export function flightRearFit(bound: Pick<RearBounds, 'left' | 'right' | 'top' | 'bottom' | 'width' | 'height'>): RearFit | null {
  const { left, right, top, bottom, width, height } = bound;
  if (![left, right, top, bottom, width, height].every(Number.isFinite) ||
      width <= 0 || height <= 0 || left < 0 || top < 0 ||
      right < left || bottom < top || right >= width || bottom >= height) return null;
  const scale = FRONT_BODY_HEIGHT / (bottom - top + 1);
  return {
    scale,
    left: POSE_CENTERS[0] - (left + right) * scale / 2,
    top: 512 - bottom * scale,
    width: width * scale,
    height: height * scale,
  };
}

const registrations = new WeakMap<HTMLImageElement, RearRegistration | null>();

/** Pixel readback occurs once per decoded image, never on each rendered frame. */
export function registerIdleRear(image: HTMLImageElement, outfitId?: string): RearRegistration | null {
  if (!image.naturalWidth || !image.naturalHeight) return null;
  if (registrations.has(image)) return registrations.get(image) ?? null;
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext('2d');
  if (!context) return null;
  context.drawImage(image, 0, 0);
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
  const bound = flightRearIsSheet(image, outfitId)
    ? registeredMotionFrames(image)[FLIGHT_REAR_FRAME]
    : singleFlightRearBounds(pixels, canvas.width, canvas.height);
  const fit = bound ? flightRearFit(bound) : null;
  if (!bound || !fit) { registrations.set(image, null); return null; }
  const paintedHand = frontHandAnchor(pixels, canvas.width, {
    x: bound.sourceX, y: bound.sourceY, ...bound,
  }) ?? {
    x: bound.left + (bound.right - bound.left) * .13,
    y: bound.top + (bound.bottom - bound.top) * .60,
  };
  const hand = { x: fit.left + paintedHand.x * fit.scale, y: fit.top + paintedHand.y * fit.scale };
  const head = {
    x: POSE_CENTERS[0],
    y: fit.top + (bound.top + (bound.bottom - bound.top) * .145) * fit.scale,
  };
  const registration = { bound, fit, hand, head,headRegion:rearHeadRegion(pixels,canvas.width,bound,fit) };
  registrations.set(image, registration);
  return registration;
}

/** Draw body only. The existing equipment rig owns hats, shoes, backs and grips. */
export function drawFlightRear(context: CanvasRenderingContext2D, image: HTMLImageElement, outfitId?: string,identity?:CharacterIdentity,stableHead=false): RearAnchors | null {
  const registration = registerIdleRear(image, outfitId);
  if (!registration) return null;
  const { bound, fit, hand, head } = registration;
  context.drawImage(image, bound.sourceX, bound.sourceY, bound.width, bound.height,
    fit.left, fit.top, fit.width, fit.height);
  const region=registration.headRegion;
  const headScale=stableHead?rearHeadScale(region,CANONICAL_HEADS[outfitId||'']?.[0]):1;
  if(region?.outline&&headScale<.999&&identity?.gender!=='girl'){
    let layer=rearHeadLayers.get(registration);
    if(!layer){
      layer=document.createElement('canvas');layer.width=layer.height=512;
      const brush=layer.getContext('2d')!;
      brush.drawImage(image,bound.sourceX,bound.sourceY,bound.width,bound.height,fit.left,fit.top,fit.width,fit.height);
      brush.globalCompositeOperation='destination-in';brush.beginPath();region.outline.forEach((p,i)=>i?brush.lineTo(p.x,p.y):brush.moveTo(p.x,p.y));brush.closePath();brush.fill();
      rearHeadLayers.set(registration,layer);
    }
    context.save();context.globalCompositeOperation='destination-out';context.beginPath();region.outline.forEach((p,i)=>i?context.lineTo(p.x,p.y):context.moveTo(p.x,p.y));context.closePath();context.fill();context.restore();
    context.save();context.translate(region.neck.x,region.neck.y);context.scale(headScale,headScale);context.drawImage(layer,-region.neck.x,-region.neck.y);context.restore();
  }
  if(identity?.gender==='girl'&&identity.headImage&&registration.headRegion){
    const region=registration.headRegion;context.save();context.globalCompositeOperation='destination-out';context.beginPath();for(const [i,p] of region.outline!.entries())if(i)context.lineTo(p.x,p.y);else context.moveTo(p.x,p.y);context.closePath();context.fill();context.restore();
    drawGirlHead(context,identity.headImage,2,region.h*headScale,region.neck);
  }
  return {hand,head:region&&headScale<.999?{x:region.neck.x+(head.x-region.neck.x)*headScale,y:region.neck.y+(head.y-region.neck.y)*headScale}:head};
}
