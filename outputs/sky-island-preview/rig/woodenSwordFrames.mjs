import {drawGirlHead,GIRL_HEAD_IMAGE} from './girlIdentity.mjs';
import {drawPaintedGear} from './paintedGearFrames.mjs';

// Original upright jade armour artwork, with the actual wooden blade painted
// into each pose. Never substitute it for an unrelated avatar or accessory.
const sheets = Object.freeze({
  right: '/assets/room/avatars/wooden-chop-right-v1.webp',
  left: '/assets/room/avatars/wooden-chop-left-v1.webp',
  front: '/assets/room/avatars/wooden-chop-front-v1.webp',
  back: '/assets/room/avatars/wooden-chop-back-v1.webp',
});
const frames = {
  right: [[258,477],[258,477],[270,477],[253,478],[233,478],[263,478]],
  left: [[282,481],[244,480],[221,481],[274,481],[268,481],[257,482]],
  front: [[263,479],[263,478],[263,479],[262,479],[262,479],[263,479]],
  back: [[252,477],[244,477],[236,477],[255,477],[245,478],[238,477]],
};
const phases = [0, .09, .23, .39, .46, .72];
const images = new Map();
let girlHead;
const girlFrames=new Map();
// Separate head trim/neck registration for each painted pose, in 256px cells.
// These are body paintings, not the hand-only fallback. The painted sword and
// sleeve stay on the original layer; only the hair/face is exchanged.
const girlNecks={
 front:[[132,93,86,177],[131,93,86,179],[131,93,87,177],[140,98,97,189],[142,98,93,185],[132,94,86,177]],
 back:[[124,86,82,169],[123,86,79,168],[118,86,74,160],[123,88,78,169],[121,88,78,166],[116,87,71,161]],
 left:[[135,88,97,198],[92,86,46,147],[107,87,64,163],[136,89,92,189],[128,94,85,181],[131,90,88,185]],
 right:[[126,89,69,164],[135,88,69,161],[142,87,79,174],[122,90,86,185],[139,93,92,187],[128,89,75,169]],
};
function girlPoseCanvas(direction,index,image){
 const key=direction+':'+index;if(girlFrames.has(key))return girlFrames.get(key);
 if(!girlHead?.ready||typeof document==='undefined')return null;
 const layer=document.createElement('canvas');layer.width=layer.height=256;const ctx=layer.getContext('2d');if(!ctx)return null;
 const [x,y,left,right]=girlNecks[direction][index];
 ctx.drawImage(image,index%3*256,Math.floor(index/3)*256,256,256,0,0,256,256);
 ctx.save();ctx.globalCompositeOperation='destination-out';ctx.beginPath();
 ctx.moveTo(left,3);ctx.lineTo(right,3);ctx.lineTo(right,y-35);ctx.lineTo(right-5,y-11);ctx.lineTo(x+16,y-5);ctx.lineTo(x+8,y-1);ctx.lineTo(x-8,y-1);ctx.lineTo(x-20,y-5);ctx.lineTo(left+4,y-13);ctx.lineTo(left,y-33);ctx.closePath();ctx.fill();ctx.restore();
 ctx.save();ctx.translate(x,y+1);if(direction==='right')ctx.scale(-1,1);
 drawGirlHead(ctx,girlHead.image,direction==='front'?0:direction==='back'?2:1,83,{x:0,y:0});ctx.restore();
 girlFrames.set(key,layer);return layer;
}
export function warmWoodenSwordFrames(createImage = () => new Image(), gender = 'boy') {
  if (!images.size) {
    for (const [direction, url] of Object.entries(sheets)) {
      const image = createImage();
      const entry = {image, ready: false, loaded: null};
      images.set(direction, entry);
      image.src = url;
      entry.loaded = image.decode().then(() => {
        entry.ready = image.naturalWidth === 768 && image.naturalHeight === 512;
        return entry.ready;
      }).catch(() => false);
    }
  }
  if(gender==='girl'&&!girlHead){
    const image=createImage();girlHead={image,ready:false,loaded:null};image.src=GIRL_HEAD_IMAGE;
    girlHead.loaded=image.decode().then(()=>girlHead.ready=!!image.naturalWidth).catch(()=>false);
  }
  const pending=Array.from(images.values(),entry=>entry.loaded);if(gender==='girl')pending.push(girlHead.loaded);
  return Promise.all(pending).then(results=>results.every(Boolean));
}
export function woodenSwordFrameIndex(attackTime) {
  if (!(attackTime > 0)) return -1;
  const progress = 1 - Math.min(.7, attackTime) / .7;
  return phases.findLastIndex(start => progress + 1e-9 >= start);
}
export function woodenSwordArtworkMatches(loadout, weapon) {
  if (weapon !== 'practice' && weapon !== 'wooden-spirit-sword') return false;
  if (loadout.handAsset || loadout.head ||
    loadout.back || loadout.aura || loadout.shoes) return false;
  return loadout.bodyAtlas === '/assets/cultivation/waterward-armor-hero-storyboard-v2.png' ||
    (!loadout.bodyAtlas && loadout.outfit === 'waterfall-jade-armor');
}
export function drawWoodenSwordFrames(ctx, point, size, loadout, weapon, attackTime, hurt, motion, moving = false) {
  const data = ctx.canvas.dataset;
  if (data.woodenSwordFrame) delete data.woodenSwordFrame;
  // These full-body paintings have planted feet. Travelling strikes must use
  // the layered rig, where the feet keep stepping while the weapon swings.
  if (moving || motion?.airborne || hurt > 1.6 || !woodenSwordArtworkMatches(loadout, weapon)) return false;
  const girl=loadout.heroGender==='girl';
  if(girl&&drawPaintedGear(ctx,point,size,loadout,weapon,attackTime,hurt,motion,moving))return true;
  if (!images.size||girl&&!girlHead) void warmWoodenSwordFrames(undefined,loadout.heroGender);
  const direction = motion?.facing, entry = images.get(direction), index = woodenSwordFrameIndex(attackTime);
  if (index < 0 || !entry?.ready) return false;
  const layer=girl?girlPoseCanvas(direction,index,entry.image):null;
  if(girl&&!layer)return false;
  const [anchor, bottom] = frames[direction][index];
  const scale = size * .885 / 458;
  ctx.drawImage(layer||entry.image, layer?0:(index % 3) * 256, layer?0:Math.floor(index / 3) * 256, 256, 256,
    point.x - anchor * scale, point.y - bottom * scale, 512 * scale, 512 * scale);
  data.woodenSwordFrame = direction + ':' + index;
  data.bodyAtlasSprite = 'true';
  data.rigHandAsset = weapon;
  data.rigReady = 'true';
  return true;
}
