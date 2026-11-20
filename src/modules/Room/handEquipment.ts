import { TWENTY_HANDS } from "./twentyCollection";
import { createLazyArtwork } from "./lazyArtwork";
import {weaponPresentation,weaponRenderHeight} from './weaponPresentation';
import {clipHoldingHand} from './handOcclusion';
export type HandEquipment = {
  id: string; name: string; image: string; cost: number; description: string;
  grip: [number, number]; height: number; angle: number;
};

export const HAND_EQUIPMENT: HandEquipment[] = [
  ...TWENTY_HANDS,
  {id:"pearl-shell-wand",name:"Pearl Shell Wand",image:"/assets/room/accessories/pearl-shell-wand-v1.png",cost:2,description:"A gentle magic wand for your adventures.",grip:[.5,.75],height:125,angle:-.12},
  {id:"sunflower-staff",name:"Sunflower Staff",image:"/assets/room/accessories/sunflower-staff-v1.png",cost:2,description:"A gentle magic staff for your adventures.",grip:[.5,.75],height:190,angle:-.12},
  {id:"snow-crystal-wand",name:"Snow Crystal Wand",image:"/assets/room/accessories/snow-crystal-wand-v1.png",cost:2,description:"A gentle magic wand for your adventures.",grip:[.5,.75],height:125,angle:-.12},
  {id:"rainbow-cloud-wand",name:"Rainbow Cloud Wand",image:"/assets/room/accessories/rainbow-cloud-wand-v1.png",cost:2,description:"A gentle magic wand for your adventures.",grip:[.5,.75],height:125,angle:-.12},
  {id:"amber-bell-staff",name:"Bell Staff",image:"/assets/room/accessories/amber-bell-staff-v1.png",cost:2,description:"A gentle magic staff for your adventures.",grip:[.5,.75],height:190,angle:-.12},
  {id:"lotus-wand",name:"Flower Staff",image:"/assets/room/accessories/lotus-wand-v1.png",cost:2,description:"A blooming lotus for gentle magic.",grip:[.5,.65],height:180,angle:-.12},
  {id:"star-wand",name:"Starlight Wand",image:"/assets/room/accessories/star-wand-v1.png",cost:2,description:"Carry a little star on your adventures.",grip:[.5,.75],height:110,angle:-.2},
  {id:"bamboo-sheath-sword",name:"Bamboo Practice Sword",image:"/assets/room/accessories/bamboo-sheath-sword-v1.png",cost:3,description:"A wooden practice sword carried safely on your back.",grip:[.5,.84],height:155,angle:3.05},
  {id:"moon-lantern",name:"Moon Lantern",image:"/assets/room/accessories/moon-lantern.png",cost:2,description:"Carry a warm little moon in your hand.",grip:[.86,.245],height:153,angle:0},
  {id:"wooden-spirit-sword",name:"Wooden Sword",image:"/assets/room/accessories/wooden-spirit-sword.png",cost:2,description:"A wooden sword for a brave little hero.",grip:[.42,.665],height:177,angle:3.2},
  {id:"jade-bamboo-staff",name:"Jade Bamboo Staff",image:"/assets/room/accessories/jade-bamboo-staff-v1.png",cost:2,description:"A jade-tipped staff for forest adventures.",grip:[.5,.52],height:200,angle:-.12},
  {id:"cloud-folding-fan",name:"Cloud Fan",image:"/assets/room/accessories/cloud-folding-fan-v1.png",cost:2,description:"Wave a little breeze with your cloud fan.",grip:[.5,.69],height:88,angle:-.95},
  {id:"moon-practice-sword",name:"Moon Sword",image:"/assets/room/accessories/moon-practice-sword-v1.png",cost:3,description:"A little moon sword for pretend quests.",grip:[.5,.78],height:155,angle:3.05},
];

export const isBackCarriedSword = (id: string | null) => id === "wooden-spirit-sword" || id === "moon-practice-sword" || id === "bamboo-sheath-sword";

// Ground cels share one shoulder attachment for standing and walking.
// Side offsets are signed from the painted head centre toward the back.
export function adventureSheathedSwordPose(facing:string,headX:number,headY:number,density:number,height:number,moving:boolean){
 const k=density/560,side=facing==='left'||facing==='right',rear=facing==='back';
 return {x:headX+k*(rear?57:facing==='left'?39:facing==='right'?-39:-37),y:headY+k*(side?103:moving?105:100),
  height:height*k,angle:Math.PI+(rear?.44:facing==='left'?.24:-.24),widthScale:1};
}

// Walking frames have different shoulder positions. Attach to the torso, not
// the swinging hand or one fixed point outside the character silhouette.
export function walkingSwordPose(id: string, frame: number) {
  const shoulders = [[280,209],[298,211],[285,214],[290,212]];
  const [x, y] = shoulders[Math.max(0, Math.min(3, frame - 2))];
  return {
    x, y,
    height: id === "wooden-spirit-sword" ? 245 : 280,
    // The wooden artwork already leans diagonally; compensate its source axis.
    angle: Math.PI - (id === "wooden-spirit-sword" ? .40 : .10) + (frame === 4 ? .015 : 0),
    widthScale: .78,
  };
}

// The blade is enclosed, while the painted handle remains visible. Draw this
// behind the torso; the binding loops meet the shoulder instead of floating.
export function drawSheathedSword(ctx:CanvasRenderingContext2D,item:HandEquipment,image:HTMLImageElement,anchor:ReturnType<typeof walkingSwordPose>){
 const h=anchor.height,w=h*image.width/image.height;
 ctx.save();ctx.translate(anchor.x,anchor.y);
 ctx.strokeStyle='#635038';ctx.lineWidth=8;ctx.lineCap='round';
 ctx.beginPath();ctx.moveTo(-25,14);ctx.quadraticCurveTo(10,7,9,33);ctx.lineTo(-19,48);ctx.stroke();
 ctx.rotate(anchor.angle);ctx.scale(anchor.widthScale,1);
 ctx.translate(-item.grip[0]*w,-item.grip[1]*h);
 const diagonal=item.id==='wooden-spirit-sword',mouth={x:diagonal?.54*w:.5*w,y:.57*h},tip={x:diagonal?.88*w:.5*w,y:.13*h};
 ctx.save();ctx.beginPath();ctx.rect(0,mouth.y,w,h-mouth.y);ctx.clip();ctx.drawImage(image,0,0,w,h);ctx.restore();
 ctx.strokeStyle='#304b45';ctx.lineWidth=diagonal?17:20;ctx.beginPath();ctx.moveTo(mouth.x,mouth.y);ctx.lineTo(tip.x,tip.y);ctx.stroke();
 ctx.strokeStyle='#b49758';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(mouth.x-7,mouth.y-3);ctx.lineTo(mouth.x+7,mouth.y+3);ctx.moveTo(tip.x-5,tip.y-2);ctx.lineTo(tip.x+5,tip.y+2);ctx.stroke();
 ctx.restore();
}

export function createHandEquipment(load: (url: string) => Promise<HTMLImageElement>) {
  const images = createLazyArtwork(load, HAND_EQUIPMENT);
  let fanGrip: HTMLImageElement | undefined;
  const ready = Promise.all([
    load("/assets/room/accessories/cloud-fan-grip-v2.png").then(image => { fanGrip = image; }),
  ]);
  function draw(context: CanvasRenderingContext2D, id: string | null, body: HTMLImageElement, frame: number, portrait = false) {
    const item = HAND_EQUIPMENT.find(value => value.id === id);
    const image = id ? images.get(id) : undefined;
    if (!item || !image || isBackCarriedSword(id)) return;
    const hands = [[199,332],[185,332],[243,334],[357,295],[330,302],[323,297]];
    const [x,y] = portrait ? frame === 0 ? [813,867] : [815,913] : hands[frame];
    const size = portrait ? 2.35 : 1;
    if (id === "cloud-folding-fan" && fanGrip) {
      // Replace the idle fist, not just the object next to it. The new art
      // contains the thumb, curled fingers and fan handle as one fitted pose.
      context.save();
      context.globalCompositeOperation = "destination-out";
      context.beginPath(); context.ellipse(x,y,17*size,21*size,0,0,Math.PI*2); context.fill();
      context.restore();
      const width = 112*size, height = width*fanGrip.height/fanGrip.width;
      context.save();
      context.translate(x + (portrait ? -4 : 4)*size, y - 19*size);
      if (portrait) context.scale(-1,1);
      context.rotate(-.85);
      context.drawImage(fanGrip,-.858*width,-.775*height,width,height);
      context.restore();
      // Sleeve sits in front of the wrist seam, preserving the selected outfit.
      context.save(); context.beginPath(); context.rect(x-24*size,y-35*size,48*size,16*size); context.clip();
      if (portrait) context.drawImage(body,0,0,1024,1536);
      else context.drawImage(body,frame%3*512,Math.floor(frame/3)*512,512,512,0,0,512,512);
      context.restore();
      return;
    }
    const fit=weaponPresentation(item.id), grip=fit?.grip??item.grip;
    const height = weaponRenderHeight(item.id,item.height)*size, width = height*image.width/image.height;
    context.save(); context.translate(x,y);
    // Portraits use the free hand on the opposite side of the body.
    // Keep the fan upright and tilted out from the body, with its short
    // wrapped handle inside the fingers, not its pivot or paper surface.
    const angle = fit ? frame>=3 ? fit.side : fit.front : item.angle;
    context.rotate(portrait ? -angle : angle + (frame >= 3 ? -.15 : 0));
    if (portrait && id === "moon-lantern") context.scale(-1,1);
    context.shadowColor="rgba(47,35,20,.18)"; context.shadowBlur=2*size;
    context.drawImage(image,-grip[0]*width,-grip[1]*height,width,height);
    context.restore();
    // Restore the foreground fingers over the handle: equipment sits inside
    // the grip instead of covering the fist like a sticker.
    context.save(); context.beginPath();
    clipHoldingHand(context,x,y,portrait?2.35:1); context.clip();
    if (portrait) context.drawImage(body,0,0,1024,1536);
    else context.drawImage(body,frame%3*512,Math.floor(frame/3)*512,512,512,0,0,512,512);
    context.restore();
  }
  function drawBack(context: CanvasRenderingContext2D, id: string | null, frame: number, portrait = false) {
    if (!isBackCarriedSword(id)) return;
    const item = HAND_EQUIPMENT.find(value => value.id === id), image = id ? images.get(id) : undefined;
    if (!item || !image) return;
    const side = frame >= 3;
    const pose = side && !portrait ? walkingSwordPose(item.id, frame) : null;
    const height = pose?.height ?? (portrait ? 850 : 345);
    const width = height*image.width/image.height;
    context.save();
    context.translate(pose?.x ?? (portrait ? 747 : 373), pose?.y ?? (portrait ? 440 : 179));
    context.rotate(pose?.angle ?? (Math.PI + .48));
    if (pose) context.scale(pose.widthScale, 1);
    context.drawImage(image,-item.grip[0]*width,-item.grip[1]*height,width,height);
    context.restore();
  }
  return {ready,draw,drawBack,get:images.get,has:images.has};
}
