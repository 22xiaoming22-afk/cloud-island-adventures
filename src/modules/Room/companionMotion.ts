import type { CompanionMotion, RoomCompanion } from "./catalog";
import {drawIsolatedFrame,loadSpriteFrameRegistry,type SpriteFrameRegistry} from './spriteFrameIsolation';

export type CompanionTravel = { x: number; direction: number; rest: number; elapsed: number };
const defaultLane={left:64,right:77};
export function advanceCompanion(state: CompanionTravel, motion: CompanionMotion, delta: number, active: boolean, lane=defaultLane) {
  if (!active) return false;
  const step = Math.min(Math.max(delta, 0), .05);
  if (state.rest > 0) {
    state.rest = Math.max(0, state.rest - step);
    if (motion.kind === "fly" || motion.kind === "swim") state.elapsed += step;
    return false;
  }
  state.elapsed += step;
  const hop = motion.kind !== "hop" || state.elapsed % 1.8 < .75;
  if (!hop) return false;
  state.x += state.direction * motion.speed * step;
  if (state.x <= lane.left || state.x >= lane.right) {
    state.x = Math.max(lane.left, Math.min(lane.right, state.x));
    state.direction *= -1;
    state.rest = motion.kind === "fly" || motion.kind === "swim" ? .5 : 2.2;
    if (motion.kind === "hop") state.elapsed = 0;
  }
  return true;
}

export function createCompanion(visitor: RoomCompanion, onClick: () => void, onError: () => void, lane?:typeof defaultLane) {
  const motion = visitor.motion ?? { kind: "walk", speed: 2 };
  const button = document.createElement("button");
  button.className = `storybook-friend storybook-friend--animated storybook-friend--${motion.kind}`;
  button.setAttribute("aria-label", visitor.name); button.onclick = onClick;
  button.dataset.motion = motion.kind;
  const art = document.createElement("img"); art.src = visitor.image; art.alt = visitor.name; art.draggable = false;
  const canvas = document.createElement("canvas"),padding=visitor.frameFitRegistry?112.5:0,extent=450+padding*2; canvas.width = extent; canvas.height = extent;
  if(padding)canvas.style.cssText='position:absolute;left:-25%;top:-25%;width:150%;height:150%;max-width:none;pointer-events:none';
  const ctx = canvas.getContext("2d");
  const shadow = document.createElement("span"); shadow.className = "storybook-pet-shadow"; shadow.setAttribute("aria-hidden", "true");
  button.append(shadow, art);
  const state: CompanionTravel = { x: lane?(lane.left+lane.right)/2:73, direction: -1, rest: .6, elapsed: 0 };
  let sheet: HTMLImageElement | null = null, disposed = false, lastFrame = -1, lastFlip = false,frameRegistry:SpriteFrameRegistry={};
  if(visitor.frameFitRegistry)void loadSpriteFrameRegistry(visitor.frameFitRegistry).then(registry=>{if(!disposed){frameRegistry=registry;lastFrame=-1;}});
  if (visitor.motionSheet) {
    const image = new Image();
    image.onload = () => { if (!disposed && ctx) { sheet = image; art.replaceWith(canvas); } };
    image.onerror = () => { if (!disposed) onError(); };
    image.src = visitor.motionSheet;
  }
  function update(delta: number, active: boolean, reduced: boolean) {
    const moving = advanceCompanion(state, motion, delta, active && !reduced,lane);
    const t = state.elapsed, airborne = motion.kind === "fly" || motion.kind === "swim";
    const lift = reduced ? 0 : motion.kind === "fly" ? 3 * Math.sin(t * 2) : motion.kind === "swim" ? 2 * Math.sin(t * 1.5) : motion.kind === "hop" && moving ? Math.sin((t % 1.8) / .75 * Math.PI) * 8 : 0;
    button.style.left = `${state.x}%`;
    button.style.bottom = `${(airborne ? 31 : 9) + lift}%`;
    // Flip the artwork, not the button: the tap target and shadow remain stable.
    const flip = (state.direction > 0) !== Boolean(motion.facesRight);
    const rock = !sheet && moving && !airborne ? Math.sin(t * (motion.kind === "crawl" ? 3 : 8)) * 1.6 : 0;
    art.style.transform = `scaleX(${flip ? -1 : 1}) rotate(${rock}deg)`;
    shadow.style.opacity = airborne ? ".12" : ".23";
    shadow.style.transform = `translateX(-50%) scale(${1 - Math.abs(lift) * .035})`;
    if (!sheet || !ctx) return;
    const columns = motion.columns ?? 2, rows = motion.rows ?? 2;
    const animate = !reduced && active && (moving || airborne);
    // Hop artwork follows takeoff/landing rather than an unrelated wall clock.
    const frame = animate ? motion.kind === "hop"
      ? Math.min(3, Math.floor((t % 1.8) / .75 * 4))
      : Math.floor(t * 1000 / (motion.frameMs ?? 180)) % (motion.frames ?? 4)
      : motion.idleFrame ?? 1;
    if (frame === lastFrame && flip === lastFlip) return;
    lastFrame = frame; lastFlip = flip;
    const width = sheet.width / columns, height = sheet.height / rows;
    ctx.clearRect(0, 0, extent, extent); ctx.save();
    if (flip) { ctx.translate(extent, 0); ctx.scale(-1, 1); }
    ctx.translate(padding,padding);
    const leftInset = Math.max(0, Math.min(.25, motion.frameLeftInsets?.[frame] ?? 0));
    const source=String(sheet.currentSrc||sheet.src).replace(/^https?:\/\/[^/]+/,'').split(/[?#]/)[0];
    if(!drawIsolatedFrame(ctx,sheet,frameRegistry[source],frame,{x:frame%columns*width,y:Math.floor(frame/columns)*height,w:width,h:height},{x:0,y:0,w:450,h:450}))ctx.drawImage(sheet, frame % columns * width + width * leftInset, Math.floor(frame / columns) * height, width * (1-leftInset), height, 450 * leftInset, 0, 450 * (1-leftInset), 450);
    ctx.restore();
  }
  update(0, false, false);
  return { button, update, dispose() { disposed = true; button.remove(); } };
}
