import type { RoomProgress } from "@/modules/Save/storage";
import { drawPortraitShoes, drawShoeLayer } from "./shoeLayers";
import { createHandEquipment } from "./handEquipment";
import { createHeadEquipment } from "./headEquipment";
import { createFanPoses } from "./fanPose";
import { createShoeCollection } from "./shoeCollection";
import { createOutfitCollection, OUTFIT_BODY_FITS } from "./outfitCollection";
import { createAdventureRig, adventureEquipment } from "./adventureRig";

const registeredOutfits = new Set(adventureEquipment.filter(item => item.slot === "outfit").map(item => item.id));

// The approved six-pose illustration, composited with owned equipment at runtime.
export function createHeroSprite({roomEntry=false}={}) {
  const canvas = document.createElement("canvas"); canvas.width = 512; canvas.height = 560;
  canvas.className = "storybook-body";
  const ctx = canvas.getContext("2d")!;
  const fittedRig = createAdventureRig();
  const load = (src: string) => new Promise<HTMLImageElement>((resolve, reject) => { const image = new Image(); image.onload = () => resolve(image); image.onerror = reject; image.src = src; });
  let art: HTMLImageElement[] | undefined;
  let legacyHand:ReturnType<typeof createHandEquipment>|undefined;
  const legacyWeapons=()=>legacyHand??=createHandEquipment(load);
  const headwear = createHeadEquipment(load);
  const fanPoses = createFanPoses(load);
  const shoes = createShoeCollection(load);
  const outfits = createOutfitCollection(load);
  let hatlessMage: HTMLImageElement;
  let legacyReady:Promise<void>|undefined,entryTimer:ReturnType<typeof setTimeout>|undefined;
  function prepareLegacy(){
    return legacyReady??=Promise.all([
      Promise.all([load("/assets/room/labs/hero-dress-walk-v1/hero.png"), load("/assets/room/labs/hero-dress-walk-v1/headwear.png"), load("/assets/room/accessories/wooden-spirit-sword.png"),load("/assets/room/avatars/cloud-robes-atlas-v1.png"),load("/assets/room/avatars/phoenix-robes-atlas-v1.png"),load("/assets/room/accessories/moon-phoenix-crowns-v1.png"),load("/assets/room/avatars/star-ranger-outfit-v2.png"),load("/assets/room/avatars/cloud-lantern-outfit-v2.png")]),
      load("/assets/room/avatars/cloud-lantern-hatless-v1.png"),legacyWeapons().ready,headwear.ready,fanPoses.ready,shoes.ready,outfits.ready
    ]).then(([value,hatless])=>{art=value;hatlessMage=hatless;});
  }
  let firstPaint:(()=>void)|undefined;
  const ready=roomEntry?new Promise<void>((resolve,reject)=>{
    firstPaint=()=>{clearTimeout(entryTimer);firstPaint=undefined;resolve();};
    entryTimer=setTimeout(()=>{firstPaint=undefined;reject(new Error("Room hero artwork timed out"));},24000);
  }):prepareLegacy();
  function draw(time: number, walking: boolean, direction: number, gear: RoomProgress["accessories"], avatarId: string,heroGender:'boy'|'girl'='boy',previewHand=false) {
    canvas.dataset.roomFacing = walking ? direction < 0 ? "left" : "right" : "front";
    canvas.dataset.roomWalking = String(walking);
    canvas.dataset.roomAvatar = avatarId;
    // The room and island must share wrist registration for every catalog
    // outfit, not only armor. Keep the legacy fallback for unknown old IDs.
    if (OUTFIT_BODY_FITS[avatarId] || registeredOutfits.has(avatarId)) {
      if (canvas.width !== 512) canvas.width = 512;
      if (canvas.height !== 560) canvas.height = 560;
      ctx.clearRect(0, 0, 512, 560);
      // Room scene owns the external cape/aura DOM layers; do not draw twice.
      const loadout = {outfit:avatarId,head:gear.head ?? undefined,shoes:gear.shoes ?? undefined,heroGender,previewHand};
      const drawn = fittedRig(ctx, {x:256,y:547}, 490, loadout, gear.hand || '', walking, direction, time / 1000, 0, 0, time / 170, walking, {facing:walking ? direction < 0 ? 'left' : 'right' : 'front',running:false});
      canvas.dataset.loading = String(!drawn);
      if(drawn)firstPaint?.();
      return;
    }
    if(!art){void prepareLegacy().catch(()=>{});return;}
    firstPaint?.();
    const weapons=legacyWeapons();
    const shoeArt = shoes.get(gear.shoes) ?? (gear.shoes === "cloud-boots" ? art[3] : gear.shoes === "phoenix-boots" ? art[4] : undefined);
    const portrait = avatarId === "star-ranger" || avatarId === "cloud-mage";
    const fanPose = gear.hand === "cloud-folding-fan" ? fanPoses.get(avatarId) : undefined;
    const selectedOutfit = outfits.get(avatarId);
    const selectedHead = headwear.get(gear.head);
    const selectedHand = weapons.get(gear.hand);
    // Keep the previous complete frame until a newly selected combination is
    // ready; never briefly show another outfit or half of an equipment set.
    const waiting = (outfits.has(avatarId) && !selectedOutfit)
      || (gear.shoes && shoes.has(gear.shoes) && !shoeArt)
      || (gear.head && headwear.has(gear.head) && !selectedHead)
      || (gear.hand && weapons.has(gear.hand) && !selectedHand)
      || (gear.hand === "cloud-folding-fan" && fanPoses.has(avatarId) && !fanPose);
    canvas.dataset.loading = waiting ? "true" : "false";
    if (waiting) return;
    const width = portrait ? 1024 : 512, height = portrait ? 1536 : 560;
    if (canvas.width !== width) { canvas.width = width; canvas.height = height; }
    if (portrait) {
      ctx.clearRect(0,0,width,height);
      weapons.drawBack(ctx,gear.hand,0,true);
      const portraitBody = fanPose ?? art[avatarId === "star-ranger" ? 6 : 7];
      const fittedMageHead = avatarId === "cloud-mage" && Boolean(gear.head) && hatlessMage;
      if (fittedMageHead) {
        // Replace the baked-in hat, not the outfit. Both lantern and fan poses
        // keep their original hands, clothing and independently equipped shoes.
        ctx.drawImage(portraitBody,0,490,1024,1046,0,490,1024,1046);
        ctx.drawImage(hatlessMage,0,0,1024,470,0,20,1024,470);
      } else ctx.drawImage(portraitBody,0,0,width,height);
      if (shoeArt) drawPortraitShoes(ctx,shoeArt,avatarId);
      if (!fanPose) weapons.draw(ctx,gear.hand,art[avatarId === "star-ranger" ? 6 : 7],avatarId === "star-ranger" ? 0 : 1,true);
      if (fittedMageHead) {
        ctx.save(); ctx.translate(510, 180); ctx.rotate(-.12);
        ctx.shadowColor = "#39251c55"; ctx.shadowBlur = 4; ctx.shadowOffsetY = 3;
        if (gear.head === "leaf-headband") ctx.drawImage(art[1],50,250,560,200,-190,-105,380,136);
        else if (gear.head === "cloud-crown") ctx.drawImage(art[1],50,760,570,280,-190,-150,380,187);
        else if (gear.head === "moon-tiara" || gear.head === "phoenix-circlet") {
          const sheet = art[5];
          ctx.drawImage(sheet,0,gear.head === "moon-tiara" ? 0 : sheet.height/2,sheet.width/2,sheet.height/2,-200,-140,400,200);
        } else headwear.draw(ctx,gear.head,0,25,360,false,190);
        ctx.restore();
        return;
      }
      const crown = gear.head === "leaf-headband" ? 0 : gear.head === "cloud-crown" ? 1 : -1;
      if (crown >= 0) ctx.drawImage(art[1],0,crown*640,640,640,avatarId === "star-ranger" ? 300 : 300,avatarId === "star-ranger" ? -150 : -75,420,420);
      if (gear.head === "moon-tiara" || gear.head === "phoenix-circlet") { const sheet = art[5]; ctx.drawImage(sheet,0,gear.head === "moon-tiara" ? 0 : sheet.height/2,sheet.width/2,sheet.height/2,320,avatarId === "star-ranger" ? 30 : 100,370,185); }
      headwear.draw(ctx, gear.head, 505, avatarId === "star-ranger" ? 175 : 245, 350, false, avatarId === "star-ranger" ? 170 : 235);
      return;
    }
    const [, crowns] = art;
    const body = selectedOutfit ?? art[avatarId === "cloud-robes" ? 3 : avatarId === "phoenix-robes" ? 4 : 0];
    const frame = avatarId === "waterfall-jade-armor"
      ? walking ? [4, 1, 4, 1][Math.floor(time / 170) % 4] : 0
      : walking ? [3, 4, 5, 4][Math.floor(time / 150) % 4] : time % 4900 > 4700 ? 1 : 0;
    const centers = [280, 268, 240, 260, 247, 252];
    // The old six-cell paintings face left before mirroring. Only this fallback
    // needs inversion; the shared adventure rig accepts screen-space direction.
    ctx.clearRect(0, 0, 512, 560); ctx.save(); ctx.translate(256, 35); ctx.scale(walking ? -direction : 1, 1); ctx.translate(-centers[frame], 0);
    if (walking) ctx.translate(0, 15);
    weapons.drawBack(ctx,gear.hand,frame);
    const renderedBody = fanPose ?? body;
    const frameWidth = renderedBody.width/3, frameHeight = renderedBody.height/2;
    ctx.drawImage(renderedBody,frame%3*frameWidth,Math.floor(frame/3)*frameHeight,frameWidth,frameHeight,0,0,512,512);
    if (shoeArt) drawShoeLayer(ctx,shoeArt,frame);
    if (!fanPose) weapons.draw(ctx,gear.hand,body,frame);
    const crown = gear.head === "leaf-headband" ? 0 : gear.head === "cloud-crown" ? 1 : -1;
    if(crown >= 0){const x = frame < 2 ? centers[frame] : [0,0,240,251,239,238][frame];ctx.save();ctx.shadowColor="#251b1840";ctx.shadowBlur=3;ctx.shadowOffsetY=2;ctx.drawImage(crowns,walking?640:0,crown*640,640,640,x-76,-46,152,152);ctx.restore();}
    if(gear.head === "moon-tiara" || gear.head === "phoenix-circlet") {
      const sheet=art[5],cw=sheet.width/2,ch=sheet.height/2,x=frame<2?centers[frame]:[0,0,240,251,239,238][frame];
      // Seat the band in the hair instead of balancing it above the silhouette.
      ctx.save(); ctx.shadowColor="#39251c66"; ctx.shadowBlur=2; ctx.shadowOffsetY=1;
      ctx.drawImage(sheet,walking?cw:0,gear.head==="moon-tiara"?0:ch,cw,ch,x-71,walking?18:20,142,71);
      ctx.restore();
    }
    headwear.draw(ctx, gear.head, frame < 2 ? centers[frame] : [0,0,240,251,239,238][frame], walking ? 82 : 86, 138, walking);
    ctx.restore();
  }
  return { canvas, ready, draw,dispose(){clearTimeout(entryTimer);firstPaint=undefined;} };
}
