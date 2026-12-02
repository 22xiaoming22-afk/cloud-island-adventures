import {flightAttackFrames,flightInstrumentFrames,flightSweepFrames,flightCastFrames} from './flightAttackFrames.mjs';
import {flightSwordGrips} from './flightSwordGrips.mjs';
import {flightInstrumentGrips} from './flightInstrumentGrips.mjs';
import {flightSweepGrips} from './flightSweepGrips.mjs';
import {flightCastGrips} from './flightCastGrips.mjs';
import {flightToolsBodies,flightPaddleBodies,flightFluteBodies} from './flightToolBodies.mjs';
import {HAND_EQUIPMENT} from './handEquipment.mjs';
import {weaponPresentation} from './weaponPresentation.mjs';
import {flightIdentityLayers,paintFlightIdentity} from './flightIdentity.mjs';
import {adventureArtwork} from './decodedArtwork.mjs';
import {equipmentAttackFrame} from './equipmentAction.mjs';

const facingColumn = {front: 0, back: 1, left: 2, right: 3};
// Angle measured from the upward-facing tip of the painted weapon.
const swordAngles = [
  [-.36, .43, .55, -.55],
  [-.08, .28, -.70, .70],
  [-2.55, -.37, -1.88, 1.88],
  [-1.04, .50, -.92, .92],
];
const bladeAtlas = '/assets/room/avatars/three-sword-edges-v1.webp';
const realmBlades = '/assets/cultivation/realm-swords-worn-v2.png';
const wooden = {image: '/assets/room/avatars/wooden-sword-edge-v1.webp', hand: [.5, .668], height: 312};
const blades = {
  practice: wooden,
  'wooden-spirit-sword': wooden,
  'bamboo-sheath-sword': {image: bladeAtlas, cell: [0, 0, 128, 768], hand: [59 / 128, 656 / 768], height: 261},
  'mist-flower-sword': {
    image: realmBlades, cell: [325, 0, 245, 1182], hand: [119 / 245, 862 / 1182], height: 465,
    edge: {image: bladeAtlas, cell: [128, 0, 128, 768], hand: [63 / 128, 551 / 768], height: 437},
  },
  'sky-seal-sword': {
    image: realmBlades, cell: [750, 0, 305, 1182], hand: [141 / 305, 832 / 1182], height: 465,
    edge: {image: bladeAtlas, cell: [256, 0, 128, 768], hand: [62 / 128, 548 / 768], height: 437},
  },
};

function items(ids) {
  return Object.fromEntries(HAND_EQUIPMENT.filter(item => ids.includes(item.id)).map(item => {
    const presentation = weaponPresentation(item.id);
    return [item.id, {image: item.image, hand: presentation.grip, height: presentation.height}];
  }));
}

const instruments = items(['moon-tambourine','pearl-maraca','lotus-rattle','crystal-tuning-fork','pearl-hand-bell']);
const sweepTools = items(['cloud-folding-fan','bamboo-butterfly-net','ribbon-gym-baton','feather-whisk','cloud-pinwheel']);
const instrumentAngles = [
  [-.22, .22, -.18, .18],
  [-.32, .32, -.46, .46],
  [-.65, .65, -.84, .84],
  [-.22, .22, -.18, .18],
];
const sweepAngles = [
  [.38, -.38, .45, -.45],
  [-.55, .43, -.63, .63],
  [-1.24, 1.03, -1.42, 1.42],
  [-.20, .30, -.28, .28],
];
const castAngles = [
  [-.25, .28, -.30, .30],
  [-.35, .45, -.64, .64],
  [-.67, .39, -1.23, 1.23],
  [-.27, .30, -.31, .31],
];
// Each row follows the painted windup, extension, contact and recovery.
const thrustAngles = [
  [-.30, .30, -.35, .35],
  [-.72, .72, -1.09, 1.09],
  [-1.14, 1.14, -1.48, 1.48],
  [-.32, .32, -.42, .42],
];
const paddleAngles = [
  [-.46, .46, -.48, .48],
  [.55, -.55, .43, -.43],
  [-1.95, 1.95, -2.15, 2.15],
  [-.40, .40, -.46, .46],
];
const actions = [
  {weapons: items(['jade-compass-staff','cloud-rake','silk-lantern-pole','amber-bell-staff']), bodies: flightToolsBodies, angles: thrustAngles},
  {weapons: items(['cloud-wood-paddle']), bodies: flightPaddleBodies, angles: paddleAngles},
  {weapons: items(['jade-flute']), bodies: flightFluteBodies},
  {weapons: blades, bodies: flightAttackFrames, grips: flightSwordGrips, angles: swordAngles},
  {weapons: instruments, bodies: flightInstrumentFrames, grips: flightInstrumentGrips, angles: instrumentAngles},
  {weapons: sweepTools, bodies: flightSweepFrames, grips: flightSweepGrips, angles: sweepAngles, mirrorRobesBoy: true},
  {weapons: items(['lotus-ladle']), bodies: flightCastFrames, grips: flightCastGrips, angles: castAngles, mirrorRobesBoy: true},
];

function profile(loadout, weapon) {
  const action = actions.find(entry => Object.hasOwn(entry.weapons, weapon));
  if (!action || loadout.head || loadout.back || loadout.shoes || loadout.aura) return null;
  const gender = loadout.heroGender === 'girl' ? 'girl' : 'boy';
  const outfit = loadout.bodyAtlas ? 'water-armor' : loadout.outfit || 'cloud-robes';
  const key = outfit + '-' + gender;
  const body = action.bodies[key];
  return body ? {key, body, blade: action.weapons[weapon], action} : null;
}

export function flightAttackFrame(loadout, weapon, facing, progress) {
  const setup = profile(loadout, weapon);
  const column = facingColumn[facing];
  if (!setup || column === undefined || !Number.isFinite(progress)) return null;
  const frame = progress < .24 ? 0 : progress < .43 ? 1 : progress < .68 ? 2 : 3;
  const mirror = setup.action.mirrorRobesBoy && setup.key==='cloud-robes-boy' && column===3;
  const sourceColumn = mirror ? 2 : column;
  const grips = setup.body.grips ?? setup.action.grips[setup.key];
  const grip = grips[frame][sourceColumn];
  if (!grip) return null;
  const edge = column < 2;
  const front = column === 0 ? setup.body.front : null;
  return {
    ...setup, frame, grip, mirror, body: front ?? setup.body,
    cell: front ? front.cells[frame] : setup.body.frames[frame][sourceColumn],
    blade: edge && setup.blade.edge ? setup.blade.edge : setup.blade,
    angle: grip[3] ?? setup.action.angles[frame][sourceColumn],
    projection: setup.action.weapons===blades && edge && frame === 2 ? .63 : 1,
  };
}

const artwork = new Map();
function image(url) {
  if (!artwork.has(url)) {
    const bitmap = new Image();
    artwork.set(url, bitmap);
    bitmap.src = url;
    void bitmap.decode?.().catch(()=>{});
  }
  return artwork.get(url);
}

const warmCels=new Set(),queuedCels=new Set();
export function warmFlightAttack(loadout, weapon, facing, paintIdle) {
  const setup = profile(loadout, weapon);
  if (!setup) return;
  image(setup.body.image);
  if (setup.body.front) image(setup.body.front.image);
  image(setup.blade.image);
  if (setup.blade.edge) image(setup.blade.edge.image);
  if(!paintIdle)return;
  const order=[facing,'front','back','left','right'];
  for(const view of order){
    const pose=flightAttackFrame(loadout,weapon,view,0);
    if(!pose)continue;
    const rider=image(pose.body.image);
    const key=pose.body.image+':'+view;
    if(!rider.naturalWidth||warmCels.has(key)||queuedCels.has(key))continue;
    queuedCels.add(key);
    const prepare=()=>{
      queuedCels.delete(key);
      if(flightIdentityLayers(pose,rider,view,paintIdle))warmCels.add(key);
    };
    if(typeof requestIdleCallback==='function')requestIdleCallback(prepare,{timeout:140});
    else setTimeout(prepare,0);
    break;
  }
}

export function drawFlightAttack(ctx, foot, size, loadout, weapon, facing, progress, paintIdle) {
  const pose = flightAttackFrame(loadout, weapon, facing, progress);
  if (!pose) return null;
  const {body, blade, cell, grip, projection} = pose;
  const rider = image(body.image), held = image(blade.image);
  if (!rider.naturalWidth || !held.naturalWidth) return null;
  const layers = flightIdentityLayers(pose, rider, facing, paintIdle);
  if (!layers) return null;
  const [x, y, , , pivotX, pivotY] = cell;
  const [handX, handY, fingers, , secondHandX, secondHandY] = grip;
  const scale = size * .94 / body.density;
  const source = blade.cell ?? [0, 0, held.naturalWidth, held.naturalHeight];
  const height = blade.height * body.density * projection / (560 * .94);
  const width = height * source[2] / source[3];
  ctx.save();
  ctx.translate(foot.x, foot.y);
  ctx.scale(pose.mirror ? -scale : scale, scale);
  ctx.translate(-pivotX, -pivotY);
  const paintRider = () => paintFlightIdentity(ctx,layers,x,y);
  const paintHeld = () => {
    ctx.save();
    ctx.translate(handX, handY);
    ctx.rotate(pose.angle);
    ctx.drawImage(held, ...source, -width * blade.hand[0], -height * blade.hand[1], width, height);
    ctx.restore();
  };
  if (fingers < 0) paintHeld();
  paintRider();
  if (fingers > 0) {
    paintHeld();
    // The same painted fingers wrap the handle, with the guard and blade
    // staying in front of clothing outside this grip.
    ctx.beginPath();
    ctx.ellipse(handX, handY, fingers, fingers * .83, 0, 0, 2 * Math.PI);
    if (secondHandX !== undefined) {
      ctx.moveTo(secondHandX + fingers, secondHandY);
      ctx.ellipse(secondHandX, secondHandY, fingers, fingers * .83, 0, 0, 2 * Math.PI);
    }
    ctx.clip();
    paintRider();
  }
  ctx.restore();
  return pose.frame;
}

// Original, planted full-body cels. Ground characters use the walking atlas
// as their size reference; the rider's head overlay is not part of this pose.
// One calibration per sheet/view, never one scale per frame of a gesture.
const groundDensity = new Map([
  [flightSweepFrames,[[334,349,343,345],[275,293,275,269],[405,396,410,402],[363,373,371,369]]],
  [flightCastFrames,[[350,364,360,362],[280,301,281,281],[407,396,422,419],[680,293,296,294]]],
  [flightInstrumentFrames,[[391,409,400,399],[291,311,290,289],[291,288,299,293],[289,300,302,292]]],
  [flightToolsBodies,[[382,393,391,395],[288,310,283,282],[400,390,409,401],[341,349,356,351]]],
  [flightPaddleBodies,[[336,341,341,343],[281,292,281,279],[404,396,409,400],[403,416,410,404]]],
  [flightFluteBodies,[[384,391,396,389],[285,310,288,284],[373,370,383,382],[398,403,407,402]]],
]);
function groundBitmap(url){
  const ready=adventureArtwork.get(url);
  if(!ready&&!adventureArtwork.isPending(url))void adventureArtwork.load(url).catch(()=>{});
  return ready;
}
export function groundToolFrame(loadout,id,dir,progress){
  if(!id||id==='practice'||id.includes('sword'))return null;
  let pose=flightAttackFrame(loadout,id,dir,progress);
  if(!pose)return null;
  // The inventory paddle has a short grip. The overhead two-fist painting
  // is for a long shaft: its second fist would close on air. Keep the actual
  // paddle at its inventory size and use this character's one-arm sweep.
  if(pose.action.bodies===flightPaddleBodies){
    const sweep=flightAttackFrame(loadout,'cloud-folding-fan',dir,progress);
    pose={...sweep,blade:pose.blade};
  }
  // Some original pole frontal cels alternate dominant arms. Use the intact
  // one-handed cast sequence of this SAME outfit/character for those views,
  // while retaining the pole, its handle and its thrust direction.
  if((pose.action.bodies===flightToolsBodies&&pose.key.endsWith('boy')&&
      (dir==='front'||dir==='back'&&pose.key==='water-armor-boy'))||
     (pose.action.bodies===flightCastFrames&&pose.key==='water-armor-girl'&&(dir==='front'||dir==='back'))){
    const donor=flightAttackFrame(loadout,pose.action.bodies===flightToolsBodies?'lotus-ladle':'pearl-maraca',dir,progress);
    pose={...donor,blade:pose.blade,angle:pose.angle};
  }
  // Rear pole paintings use the other hand for the entire sequence. Reflect
  // the complete cel AND prop about their common foot pivot, not a limb.
  if(dir==='back'&&pose.action.bodies===flightToolsBodies)pose={...pose,mirror:!pose.mirror};
  // Side-on, the sweep/thrust sheets throw with the far hand to the right;
  // the spoon can instead use the near hand to the left. The walking right
  // hand is the near arm on the right and far arm on the left. Use a whole
  // directional body that actually acts with that arm, preserving prop pitch.
  const sideDonor=dir==='right'&&(pose.action.bodies===flightSweepFrames||pose.action.bodies===flightToolsBodies)?'lotus-ladle':
    dir==='left'&&pose.action.bodies===flightCastFrames?'jade-compass-staff':null;
  if(sideDonor){
    const donor=flightAttackFrame(loadout,sideDonor,dir,progress);
    const angle=Boolean(pose.mirror)!==Boolean(donor.mirror)?-pose.angle:pose.angle;
    pose={...donor,blade:pose.blade,angle};
  }
  return pose;
}
export function groundToolPose(ctx,foot,size,loadout,id,dir,attack){
  const progress=attack>0?Math.max(0,Math.min(1,1-attack/.7)):0;
  const pose=groundToolFrame(loadout,id,dir,progress);
  if(!pose)return null;
  const table=groundDensity.get(pose.action.bodies);
  if(!table)return null;
  const rider=groundBitmap(pose.body.image),held=groundBitmap(pose.blade.image);
  if(attack<=0)return null;
  if(!rider||!held)return 'pending';
  const density=table[(pose.key.startsWith('water-armor')?2:0)+(pose.key.endsWith('girl')?1:0)][facingColumn[dir]];
  const [x,y,w,h,px,py]=pose.cell,[hx,hy,r,,hx2,hy2]=pose.grip;
  const scale=size/density,source=pose.blade.cell??[0,0,held.naturalWidth,held.naturalHeight];
  const wh=pose.blade.height*density/560,ww=wh*source[2]/source[3];
  ctx.save();ctx.translate(foot.x,foot.y);ctx.scale(pose.mirror?-scale:scale,scale);ctx.translate(-px,-py);
  const body=()=>ctx.drawImage(rider,x,y,w,h,x,y,w,h);
  const prop=()=>{ctx.save();ctx.translate(hx,hy);ctx.rotate(pose.angle);
    ctx.drawImage(held,...source,-ww*pose.blade.hand[0],-wh*pose.blade.hand[1],ww,wh);ctx.restore();};
  if(r<0)prop();
  body();
  if(r>=0){prop();if(r>0){ctx.beginPath();ctx.ellipse(hx,hy,r,r*.83,0,0,2*Math.PI);
    if(hx2!==undefined){ctx.moveTo(hx2+r,hy2);ctx.ellipse(hx2,hy2,r,r*.83,0,0,2*Math.PI);}
    ctx.clip();body();}}
  ctx.restore();
  ctx.canvas.dataset.equipmentAttackFrame=id+':'+dir+':'+equipmentAttackFrame(progress).index;
  ctx.canvas.dataset.groundToolCel=String(pose.frame);
  return 'painted';
}
