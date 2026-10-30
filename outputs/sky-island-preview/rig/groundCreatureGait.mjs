import {adventureArtwork} from './decodedArtwork.mjs';
import {registerSpriteSource} from './spriteSources.mjs';
import {creatureFrameBank,drawCreatureFrame} from './creatureFrameIsolation.mjs';

// Authored ground poses, not translations of the old standing illustration.
// Each atlas has four walk poses above anticipation/attack/recovery/hurt.
export const GROUND_GAIT_ART=Object.freeze({
 'rockback-lizard':'/assets/cultivation/cloudhaven-rockback-lizard-motion-v2.png',
 'bamboo-beetle':'/assets/cultivation/cloudhaven-bamboo-beetle-motion-v2.png',
 'frosthorn-fawn':'/assets/cultivation/cloudhaven-frosthorn-fawn-motion-v2.png',
});
const registeredAnchors=(x,walkFloor,actionFloors)=>Object.freeze([walkFloor,walkFloor,walkFloor,walkFloor,...actionFloors].map(y=>Object.freeze([x,y])));
// Coordinates are fractions of the original cell, not of a changing silhouette.
// The horizontal point belongs to the torso. The vertical point is the common
// painted foot-contact line. Turning therefore never pivots around a long tail.
export const GROUND_GAIT_REGISTRATION=Object.freeze({
 'rockback-lizard':Object.freeze({columns:4,rows:2,sourceFacing:-1,referenceSize:100,scale:1.22,anchors:registeredAnchors(.43,.928,[.820,.838,.838,.802])}),
 'bamboo-beetle':Object.freeze({columns:4,rows:2,sourceFacing:-1,referenceSize:88,scale:1.12,anchors:registeredAnchors(.48,.920,[.866,.876,.882,.878])}),
 'frosthorn-fawn':Object.freeze({columns:4,rows:2,sourceFacing:-1,referenceSize:92,scale:1.08,anchors:registeredAnchors(.52,.965,[.874,.874,.872,.872])}),
});

const frameIndex=frame=>Math.max(0,Math.min(7,Math.floor(Number.isFinite(frame)?frame:0)));
/** Read simulation state only; time, drawing frequency and rest do not walk feet. */
export function groundGaitFrame(o){
 if(o.hitTime>0)return 7;
 if(o.windup>0||o.warn>0)return 4;
 if(o.leap>.13)return 5;
 if(o.leap>0)return 6;
 if(!o.moving)return 0;
 const walk=Number.isFinite(o.walk)?o.walk:0;
 return ((Math.floor(walk)%4)+4)%4;
}
export function groundGaitAnchor(kind,frame=0){
 const anchor=GROUND_GAIT_REGISTRATION[kind]?.anchors[frameIndex(frame)];
 return anchor?{x:anchor[0],y:anchor[1]}:{x:.5,y:.9};
}
/** Exact complementary grid cuts also cover odd decoded image dimensions. */
export function groundGaitCrop(kind,frame,width,height){
 const spec=GROUND_GAIT_REGISTRATION[kind];if(!spec)return null;
 const index=frameIndex(frame),column=index%spec.columns,row=Math.floor(index/spec.columns);
 const x=Math.round(column*width/spec.columns),y=Math.round(row*height/spec.rows);
 return {x,y,w:Math.round((column+1)*width/spec.columns)-x,h:Math.round((row+1)*height/spec.rows)-y};
}

/**
 * Analyze original alpha once. Use every non-transparent pixel: no threshold
 * masks, connected-component pruning, recolouring or fabricated foot shapes.
 * All poses share the UNION crop. A bent leg cannot resize the entire creature.
 */
export function analyzeGroundGaitPixels(pixels,width,height){
 const frames=[];let left=1,top=1,right=0,bottom=0;
 for(let index=0;index<8;index++){
  const column=index%4,row=Math.floor(index/4),x=Math.round(column*width/4),y=Math.round(row*height/2);
  const w=Math.round((column+1)*width/4)-x,h=Math.round((row+1)*height/2)-y;
  let fl=w,ft=h,fr=-1,fb=-1,count=0;
  for(let py=0;py<h;py++)for(let px=0;px<w;px++)if(pixels[((y+py)*width+x+px)*4+3]>0){
   fl=Math.min(fl,px);ft=Math.min(ft,py);fr=Math.max(fr,px);fb=Math.max(fb,py);count++;
  }
  const bounds=count?{left:fl/w,top:ft/h,right:(fr+1)/w,bottom:(fb+1)/h}:null;
  if(bounds){left=Math.min(left,bounds.left);top=Math.min(top,bounds.top);right=Math.max(right,bounds.right);bottom=Math.max(bottom,bounds.bottom);}
  frames.push({index,x,y,w,h,bounds,pixelCount:count});
 }
 // Empty or unreadable art retains the whole cell rather than inventing a crop.
 const crop=right>left&&bottom>top?{left,top,right,bottom}:{left:0,top:0,right:1,bottom:1};
 return {crop,frames};
}

const registrations=new WeakMap(),providedImages=new WeakMap(),requests=new Map();
const makeDefaultCanvas=()=>typeof document!=='undefined'?document.createElement('canvas'):typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(1,1):null;
function readableImage(image){return Boolean(image&&(image.naturalWidth||image.width)>0&&(image.naturalHeight||image.height)>0&&image.complete!==false);}
function atlasImage(kind,image){
 const src=GROUND_GAIT_ART[kind];if(!src)return null;
 const loaded=adventureArtwork.get(src);if(readableImage(loaded))return loaded;
 if(readableImage(image)){
  let state=providedImages.get(image);
  if(!state){
   // Classify once. A legacy singleArt image can never become an eight-cell atlas.
   const path=String(image.currentSrc||image.src||'').replace(/^https?:\/\/[^/]+/,'').split(/[?#]/)[0];
   state={path,ready:typeof image.decode!=='function',failed:false};providedImages.set(image,state);
   if((!path||path===src)&&!state.ready){
    try{void image.decode().then(()=>{state.ready=true;},()=>{state.failed=true;});}catch{state.failed=true;}
   }
  }
  if((!state.path||state.path===src)&&state.ready&&!state.failed)return image;
 }
 // One request per species, including failure; a missing atlas must not fetch
 // again every animation frame. Existing standing artwork remains the fallback.
 if(!requests.has(src)&&typeof Image!=='undefined')requests.set(src,adventureArtwork.load(src,2).catch(()=>null));
 return null;
}

/** Prime every cached pose together; subsequent draws neither scan nor allocate. */
export function prepareGroundGait(image,kind,makeCanvas=makeDefaultCanvas){
 if(!GROUND_GAIT_REGISTRATION[kind]||!readableImage(image))return null;
 let bank=registrations.get(image);if(bank)return bank.kind===kind?bank:null;
 const width=image.naturalWidth||image.width,height=image.naturalHeight||image.height;
 const analysisCanvas=makeCanvas();let analysis;
 if(analysisCanvas){
  analysisCanvas.width=width;analysisCanvas.height=height;
  const context=analysisCanvas.getContext('2d',{willReadFrequently:true});
  if(context){
   try{context.drawImage(image,0,0);analysis=analyzeGroundGaitPixels(context.getImageData(0,0,width,height).data,width,height);}catch{/* Preserve full transparent cells if pixel access is unavailable. */}
  }
 }
 if(!analysis)analysis=analyzeGroundGaitPixels(new Uint8Array(0),width,height);
 const spec=GROUND_GAIT_REGISTRATION[kind],crop=analysis.crop,cellWidth=width/spec.columns,cellHeight=height/spec.rows;
 const records=[];
 for(let index=0;index<8;index++){
  const cell=analysis.frames[index],sx=cell.x+Math.floor(crop.left*cell.w),sy=cell.y+Math.floor(crop.top*cell.h);
  const sw=Math.ceil(crop.right*cell.w)-(sx-cell.x),sh=Math.ceil(crop.bottom*cell.h)-(sy-cell.y);
  const layer=makeCanvas(),resolution=Math.min(1,384/Math.max(sw,sh));
  let painted=null;
  if(layer){
   layer.width=Math.max(1,Math.round(sw*resolution));layer.height=Math.max(1,Math.round(sh*resolution));
   const c=layer.getContext('2d');
   if(c){c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(image,sx,sy,sw,sh,0,0,layer.width,layer.height);painted=registerSpriteSource(layer,image,{x:sx,y:sy,w:sw,h:sh});}
  }
  // Normalize by nominal cell dimensions, not by individual painted bounds.
  // Floor/ceil padding keeps even a faint anti-aliased toe inside the crop.
  const anchor=spec.anchors[index];
  records.push(Object.freeze({image:painted||image,sx,sy,sw,sh,cached:Boolean(painted),x:(sx-cell.x)/cellWidth-anchor[0],y:(sy-cell.y)/cellWidth-anchor[1]*cellHeight/cellWidth,w:sw/cellWidth,h:sh/cellWidth}));
 }
 bank=Object.freeze({kind,width,height,crop:Object.freeze({...crop}),frames:Object.freeze(records),analysis});
 registrations.set(image,bank);return bank;
}

/**
 * Draw one authored pose around its registered body/ground point. No body bob,
 * rotations, elapsed-time gait, ghost copies or second shadow are introduced.
 * Returns false until decoded artwork is ready so the caller can draw singleArt.
 */
export function drawGroundCreature(c,image,o,p,size,frame=groundGaitFrame(o),options){
 if(!GROUND_GAIT_ART[o.kind]||!Number.isFinite(size)||size<=0)return false;
 const atlas=atlasImage(o.kind,image);if(!atlas)return false;
 if(typeof document!=='undefined'&&creatureFrameBank(atlas)){
  const index=frameIndex(frame),rect=groundGaitCrop(o.kind,index,atlas.naturalWidth,atlas.naturalHeight),anchor=groundGaitAnchor(o.kind,index),bodySize=size*(GROUND_GAIT_REGISTRATION[o.kind].scale||1),height=bodySize*rect.h/rect.w;
  c.save();c.translate(p.x,p.y);if((o.facing||1)>0)c.scale(-1,1);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
  if(options?.shadow){c.fillStyle=options.shadowColor||'#182d3538';c.beginPath();c.ellipse(0,0,size*.31,size*.075,0,0,Math.PI*2);c.fill();}
  const drawn=drawCreatureFrame(c,atlas,index,rect,{x:-anchor.x*bodySize,y:-anchor.y*height,w:bodySize,h:height});c.restore();if(drawn)return true;
 }
 const bank=prepareGroundGait(atlas,o.kind,options?.makeCanvas);if(!bank)return false;
 const pose=bank.frames[frameIndex(frame)],bodySize=size*(GROUND_GAIT_REGISTRATION[o.kind].scale||1);
 c.save();c.translate(p.x,p.y);
 if((o.facing||1)>0)c.scale(-1,1); // Every authored source creature faces LEFT.
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
 if(options?.shadow){c.fillStyle=options.shadowColor||'#182d3538';c.beginPath();c.ellipse(0,0,size*.31,size*.075,0,0,Math.PI*2);c.fill();}
 if(pose.cached)c.drawImage(pose.image,pose.x*bodySize,pose.y*bodySize,pose.w*bodySize,pose.h*bodySize);
 else c.drawImage(pose.image,pose.sx,pose.sy,pose.sw,pose.sh,pose.x*bodySize,pose.y*bodySize,pose.w*bodySize,pose.h*bodySize);
 c.restore();return true;
}
