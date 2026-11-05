import {drawFlyingCreature} from './flyingAnimation.mjs';
import {drawGroundCreature} from './groundCreatureGait.mjs';
import {encounterPreparation,encounters} from './encounters.mjs';
import {creatureFrameBank,drawCreatureFrame} from './creatureFrameIsolation.mjs';
import {sceneryCell} from './scenerySprites.mjs';
export async function prepareEncounterArtwork(image,kind){
 if(typeof document==='undefined'||!image?.naturalWidth||creatureFrameBank(image))return;
 const def=encounters[kind];if(!def)return;
 // One resolution per species: 256px ordinary bodies, 512px large bosses.
 // Do not retain duplicate 256/512 banks for every small creature on the map.
 for(const size of [def.size>128?180:100])for(let frame=0;frame<(def.singleArt?1:8);frame++){
  const rect=def.singleArt?{x:0,y:0,w:image.naturalWidth,h:image.naturalHeight}:encounterCrop(kind,frame,image.naturalWidth,image.naturalHeight);
  const layer=sceneryCell(image,rect,size);try{layer.getContext('2d').getImageData?.(0,0,1,1);}catch{}
  await new Promise(resolve=>setTimeout(resolve,0));
 }
}
// Authored sheets are not perfectly uniform: paws cross nominal cell edges.
// Register crops in the original coordinate system, never resize each pose.
const columns={
 'stormhorn-guardian':[[0,444,887,1331,1774],[0,444,895,1331,1774]],
 'mountain-warden':[[0,462,889,1330,1774],[0,468,925,1354,1774]],
 'quartz-crab':[[0,443,887,1330,1774],[0,443,887,1337,1774]],
 'lantern-moth':[[0,443,887,1330,1774],[0,438,890,1351,1774]],
 'thorn-knight':[[0,443,887,1330,1774],[0,443,906,1330,1774]],
};
// Ground registration belongs to the body, not to the complete silhouette.
// Magic Fox's large tails put the image midpoint behind its torso. Mirroring
// around that midpoint made the body jump sideways whenever it turned.
const bodyAnchors={
 'stormhorn-guardian':[[221.75,412],[221.75,412],[221.75,412],[221.75,415],[221.75,376.5],[221.75,375.5],[221.75,381.5],[221.75,376.5]],
 'mirage-fox':[[174,392],[170,396],[174,398],[170,397],[174,382],[203,383],[203,385],[199,382]],
};
export function encounterAnchor(kind,frame){
 const p=bodyAnchors[kind]?.[Math.max(0,Math.min(7,Math.floor(frame)))];
 return p?{x:p[0]/443.5,y:p[1]/443.5}:{x:.5,y:.92};
}
const turnStates=new WeakMap();
export function updateCreatureFacing(o,dx,dy,dt){
 const distance=Math.hypot(dx,dy),horizontal=dx-dy;
 // Ignore nearly vertical movement and numerical nudges. Require a sustained
 // reversal, rather than flipping an asymmetric sprite every simulation tick.
 if(distance<.0001||Math.abs(horizontal)<distance*.16||o.windup>0||o.hitTime>0){turnStates.delete(o);return;}
 const next=horizontal>0?1:-1;
 if(!o.facing){o.facing=next;return;}
 if(next===o.facing){turnStates.delete(o);return;}
 let pending=turnStates.get(o);if(!pending||pending.direction!==next){pending={direction:next,time:0};turnStates.set(o,pending);}
 pending.time+=Math.min(.1,Math.max(0,dt));
 if(pending.time>=.12){o.facing=next;turnStates.delete(o);}
}
export function encounterCrop(kind,frame,width,height){
 const index=Math.max(0,Math.min(7,Math.floor(frame))),row=Math.floor(index/4),col=index%4,cuts=columns[kind]?.[row]||[0,443.5,887,1330.5,1774];
 const x=Math.round(cuts[col]/1774*width),end=Math.round(cuts[col+1]/1774*width),y=Math.round(row*height/2),bottom=Math.round((row+1)*height/2);
 // Toad's water jet crosses the grid line above the preceding pose's feet.
 // Use complementary contours; a straight crop either duplicates the jet
 // on anticipation or amputates the preceding pose's rear foot.
 if(kind==='reed-toad'&&row===1&&col<2){
  const left=col===0?0:Math.round(380/1774*width),right=end;
  const contour=col===0?[[0,443.5],[380,443.5],[380,675],[443.5,675],[443.5,887],[0,887]]:[[380,443.5],[887,443.5],[887,887],[443.5,887],[443.5,675],[380,675]];
  return {x:left,y,w:right-left,h:bottom-y,offset:(left-col*width/4)/(width/4),scale:(right-left)/(width/4),contour:contour.map(([px,py])=>[px/443.5-col,py/443.5-row])};
 }
 return {x,y,w:end-x,h:bottom-y,offset:(x-col*width/4)/(width/4),scale:(end-x)/(width/4)};
}
export function encounterMotion(o,def){
 const face=(o.facing||1)>0?1:-1;
 if(o.hitTime>0){const t=Math.min(1,o.hitTime/.22);return {x:-face*5*Math.sin(t*Math.PI),y:0,angle:-face*.045*Math.sin(t*Math.PI)};}
 if(o.kind==='stormhorn-guardian'&&o.windup>0&&o.intent){
  const t=Math.max(0,Math.min(1,1-o.windup/o.intent.duration)),lift=Math.sin(Math.PI*t/2);
  // Brace for the rush, lift the shoulders for the stomp, raise horns for thunder.
  const charge=o.intent.move==='boss-charge',thunder=o.intent.move==='boss-thunder';
  return {x:-face*(charge?3:1.5)*lift,y:(charge?1.6:thunder?-.8:-1.8)*lift,angle:-face*(charge?.06:.04)*lift};
 }
 if(o.windup>0){const t=Math.max(0,Math.min(1,1-o.windup/(o.intent?.duration||encounterPreparation(o,def))));return {x:-face*4*t,y:Math.sin(t*Math.PI)*2,angle:-face*.035*t};}
 if(o.leap>0){const t=Math.max(0,Math.min(1,1-o.leap/.45)),pulse=Math.sin(t*Math.PI);return {x:face*(def.move==='charge'?7:4)*pulse,y:def.move==='slam'||def.move==='boss'?-5*pulse:0,angle:face*.055*pulse};}
 // Walking already has authored footfalls. Additional whole-body rocking
 // makes the tail silhouette sweep left/right between those frames.
 return {x:0,y:0,angle:0};
}
export function drawEncounterBody(ctx,image,o,def,p,size,frame,time){
 if(def.flying&&drawFlyingCreature(ctx,o,p,size,time,typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches))return;
 if(!image||drawGroundCreature(ctx,image,o,p,size))return;
 if(typeof document!=='undefined'&&creatureFrameBank(image)){
  const bank=creatureFrameBank(image),sw=image.naturalWidth/bank.columns,sh=image.naturalHeight/bank.rows,anchor=encounterAnchor(o.kind,frame),motion=encounterMotion(o,def),unit=size/100;
  ctx.save();ctx.translate(p.x+motion.x*unit,p.y+motion.y*unit);ctx.rotate(motion.angle);if((o.facing||1)>0)ctx.scale(-1,1);
  const drawn=drawCreatureFrame(ctx,image,frame,{x:frame%bank.columns*sw,y:Math.floor(frame/bank.columns)*sh,w:sw,h:sh},{x:-anchor.x*size,y:-anchor.y*size,w:size,h:size});ctx.restore();if(drawn)return;
 }
 if(def.singleArt){const motion=encounterMotion(o,def),h=size*image.naturalHeight/image.naturalWidth,lift=def.flying?(20+Math.sin(time*3+(o.phase||0))*3)*size/def.size:0;ctx.save();ctx.translate(p.x+motion.x*size/100,p.y-lift+motion.y*size/100);ctx.rotate(motion.angle);if((o.facing||1)>0)ctx.scale(-1,1);const cell=typeof document!=='undefined'?sceneryCell(image,{x:0,y:0,w:image.naturalWidth,h:image.naturalHeight},def.size>128?180:100):null;if(cell)ctx.drawImage(cell,-size/2,-h,size,h);else ctx.drawImage(image,-size/2,-h,size,h);ctx.restore();return;}
 const r=encounterCrop(o.kind,frame,image.width,image.height),anchor=encounterAnchor(o.kind,frame),motion=encounterMotion(o,def,time),unit=size/100;
 ctx.save();ctx.translate(p.x+motion.x*unit,p.y+motion.y*unit);ctx.rotate(motion.angle);const flip=(o.facing||1)>0;if(flip)ctx.scale(-1,1);
 ctx.imageSmoothingEnabled=true;
 if(r.contour){ctx.beginPath();r.contour.forEach(([x,y],i)=>{if(i===0)ctx.moveTo((x-anchor.x)*size,(y-anchor.y)*size);else ctx.lineTo((x-anchor.x)*size,(y-anchor.y)*size);});ctx.closePath();ctx.clip();}
 const cell=typeof document!=='undefined'?sceneryCell(image,r,def.size>128?180:100):null;
 if(cell)ctx.drawImage(cell,(-anchor.x+r.offset)*size,-anchor.y*size,size*r.scale,size);else ctx.drawImage(image,r.x,r.y,r.w,r.h,(-anchor.x+r.offset)*size,-anchor.y*size,size*r.scale,size);
 ctx.restore();
}
