import {sceneryCell} from './scenerySprites.mjs';
import {adventureArtwork} from './decodedArtwork.mjs';
import {drawCreatureFrame,prepareCreatureFrames} from './creatureFrameIsolation.mjs';
export const FLYING_ART={
 'cloud-owl':'/assets/cultivation/coastal-wildlife-v1/cloud-owl-flight.png',
 'leaf-ray':'/assets/cultivation/coastal-wildlife-v1/leaf-ray-flight.png',
 'sun-moth':'/assets/cultivation/coastal-wildlife-v1/sun-moth-flight.png',
 'sky-ray':'/assets/cultivation/coastal-wildlife-v1/sky-ray-flight.png',
 'mist-bat':'/assets/cultivation/cloudhaven-mist-bat-flight-v2.png',
 'thunder-hawk':'/assets/cultivation/cloudhaven-thunder-hawk-flight-v2.png',
 'scarlet-dragonfly':'/assets/cultivation/cloudhaven-scarlet-dragonfly-flight-v2.png',
};
// Register the eyes in each authored cell; wing extent must never resize bodies.
const eyes={
 'cloud-owl':[[198,384],[146,384],[195,283],[171,292]],
 'leaf-ray':[[134,395],[98,395],[139,265],[117,300]],
 'sun-moth':[[192,412],[153,415],[198,251],[158,308]],
 'sky-ray':[[70,298],[48,298],[69,261],[53,279]],
 'mist-bat':[[225,329],[218,328],[229,279],[233,309]],
 'thunder-hawk':[[207,337],[184,360],[218,361],[219,356]],
 'scarlet-dragonfly':[[174,453],[186,472],[170,431],[182,453]],
};
const cadence={'mist-bat':8,'thunder-hawk':6,'scarlet-dragonfly':14,'cloud-owl':7,'leaf-ray':5.5,'sun-moth':10,'sky-ray':4.8};
// Both raised-wing paintings must pass through the mid pose on the upstroke.
// The old 0,1,2,3,1 loop jumped directly from lowest to highest, then doubled back.
export const WING_CYCLE=Object.freeze([0,1,2,1,3,1,2,1]);
export function flyingPose(kind,time,phase=0,reduced=false){
 // Flapping identifies a flying actor. Reduce its cadence and omit whole-body
 // bobbing in reduced motion; do not move a frozen portrait across the screen.
 const rate=reduced?Math.min(3,cadence[kind]||8):(cadence[kind]||8);
 const at=(Number.isFinite(time)?Math.max(0,time):0)*rate+(Number.isFinite(phase)?phase:0);
 const frame=WING_CYCLE[((Math.floor(at)%WING_CYCLE.length)+WING_CYCLE.length)%WING_CYCLE.length],anchor=eyes[kind]?.[frame]||[313,313];
 return {frame,anchor:{x:anchor[0]/627,y:anchor[1]/627}};
}
const images=new Map();
const pending=new Map(),retryAt=new Map();
function flightSheet(src,visible=false){
 if(images.has(src))return Promise.resolve(images.get(src));
 if(pending.has(src)){if(visible&&adventureArtwork.isPending(src))void adventureArtwork.load(src,8).catch(()=>{});return pending.get(src);}
 if((retryAt.get(src)||0)>Date.now())return Promise.resolve(null);
 const job=adventureArtwork.load(src,visible?8:2).then(async im=>{await prepareCreatureFrames([im]);images.set(src,im);retryAt.delete(src);return im;})
  .catch(()=>{retryAt.set(src,Date.now()+2000);return null;}).finally(()=>pending.delete(src));
 pending.set(src,job);return job;
}
export async function prepareFlyingCreatures(){return (await Promise.all(Object.values(FLYING_ART).map(src=>flightSheet(src)))).filter(Boolean);}
export function drawFlyingCreature(c,o,p,size,time,reduced=false){const src=FLYING_ART[o.kind];if(!src)return false;const im=images.get(src);if(!im){void flightSheet(src,true);return false;}const pose=flyingPose(o.kind,time,o.phase||0,reduced),sw=im.naturalWidth/2,sh=im.naturalHeight/2,h=size*sh/sw;
 const rect={x:(pose.frame%2)*sw,y:Math.floor(pose.frame/2)*sh,w:sw,h:sh};
 c.save();c.translate(p.x-size*.12,p.y-size*.65+(reduced?0:Math.sin(time*4+(o.phase||0))*2));if((o.facing||1)>0)c.scale(-1,1);if(o.hitTime>0)c.filter='brightness(1.18)';if(!drawCreatureFrame(c,im,pose.frame,rect,{x:-pose.anchor.x*size,y:-pose.anchor.y*h,w:size,h})){const cell=typeof document!=='undefined'?sceneryCell(im,rect,size):null;if(cell)c.drawImage(cell,-pose.anchor.x*size,-pose.anchor.y*h,size,h);else c.drawImage(im,rect.x,rect.y,sw,sh,-pose.anchor.x*size,-pose.anchor.y*h,size,h);}c.restore();return true;}
