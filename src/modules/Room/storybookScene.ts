import { ROOM_AVATARS, ROOM_ACCESSORIES, ROOM_BACKGROUNDS, ROOM_DECORATIONS, ROOM_SPOTS, type RoomCompanion, type RoomDecoration } from "./catalog";
import type { RoomProgress } from "@/modules/Save/storage";
import { createHeroSprite } from "./heroSprite";
import { createCompanion } from "./companionMotion";
import { HAND_EQUIPMENT } from "./handEquipment";
import { furnitureImage, roomFurnitureLayout, roomFriendLane } from "./furnitureLayout";
import { SPIRIT_CHARMS, createSpiritCharm } from "./spiritCharms";
import { backEquipmentClass } from "./backEquipment";
import { isAtlasOutfit } from "./outfitCollection";
import { heroDisplayName } from "@/modules/Save/playerProfile";
import {roomItemCue} from './roomItemSpeech.mjs';

export type SanctuaryZone = "overview" | "hero" | "wardrobe" | "weapons" | "accessories" | "shop" | "furniture" | "friends";
export type SanctuaryController = ReturnType<typeof createSanctuary>;
const defaultShell="/assets/room/room-preview-v1/scene-jade-empty-v5.webp";

// Each room is already painted with its view through the windows. Keep it
// intact: an approximate mask cannot follow window frames and railings.
export function createSanctuary(host: HTMLDivElement, onZone: (zone: SanctuaryZone) => void, onError: () => void, onFurniture?:(item:RoomDecoration)=>void, onFriend?:()=>void, onLoadProgress?:(value:number)=>void) {
  const stage = document.createElement("div"); stage.className = "storybook-stage";
  const shell = document.createElement("img"); shell.className = "storybook-shell";shell.alt="";shell.src=defaultShell; shell.fetchPriority="high";
  let savedRoom: RoomProgress | null = null;
  let displayedTheme = "sunny";
  let previewDecorationId: string | null = null, previewSlot = 0;
  let movingFriend: ReturnType<typeof createCompanion> | null = null;
  let reflowDecorations=()=>{};
  let furniturePlacement: {scene: string; slots: readonly string[]; anchors: ReturnType<typeof roomFurnitureLayout>; locked: boolean} | undefined;
  const artworkRatios=new Map<string,number>();
  const decorationObserver=new ResizeObserver(()=>reflowDecorations());
  decorationObserver.observe(stage);
  const hero = document.createElement("button"); hero.className = "storybook-hero"; hero.setAttribute("aria-label", "Open character wardrobe"); hero.onclick = () => onZone("hero");
  const nameplate = document.createElement("span"); nameplate.className = "storybook-player-name"; nameplate.setAttribute("aria-hidden", "true");
  // Presentation only: the owner supplies this slot's name separately from
  // saved room equipment. Never parse names as markup or reuse outfit labels.
  function playerName(value?: string) { const name = heroDisplayName(value); nameplate.textContent = name; hero.setAttribute("aria-label", `${name} · Open character wardrobe`); }
  playerName();
  const heroArt = document.createElement("img"); heroArt.className = "storybook-body"; heroArt.alt = "Your hero";
  const sprite = createHeroSprite({roomEntry:true});
  let nameAnchor = '50%';
  let previewHand = false;
  let activeGear: RoomProgress["accessories"] = { head: null, hand: null, back: null, aura: null }, spriteActive = true, currentZone: SanctuaryZone = "overview";
  let lastTime = 0, animation = 0;
  // My Room is a dressing display, not another movement scene. Keep the
  // equipment on its registered front pose; companions own their own motion.
  hero.style.left = "50%";
  hero.dataset.stationary = "true";
  let activeAvatar = "forest-explorer";
  const atmosphere = document.createElement("div"); atmosphere.className = "storybook-atmosphere"; atmosphere.setAttribute("aria-hidden", "true");
  const mist = document.createElement("div"); mist.className = "storybook-near-mist"; mist.setAttribute("aria-hidden", "true");
  for (let i = 0; i < 9; i++) { const mote = document.createElement("i"); mote.style.setProperty("--mote-x", `${8 + i * 10}%`); mote.style.setProperty("--mote-delay", `${-i * 2.3}s`); atmosphere.append(mote); }
  hero.append(heroArt, sprite.canvas, nameplate); stage.append(shell, atmosphere, hero, mist); host.append(stage);
  let disposed = false, zoomed = false;
  const images = new Map<string, Promise<void>>();
  const preload = (url: string) => {
    if (!images.has(url)) images.set(url, new Promise<void>((resolve, reject) => { const image = new window.Image(); image.onload = () => resolve(); image.onerror = () => reject(new Error("Artwork unavailable")); image.src = url; }));
    return images.get(url)!;
  };
  let appearanceVersion = 0, roomVersion = 0;
  const imageNode = (src: string, className: string, alt = "") => { const el = document.createElement("img"); el.src = src; el.className = className; el.alt = alt; el.draggable = false; return el; };
  let finished=0;
  const ready = Promise.all([sprite.ready,preload(defaultShell)].map(async job=>{
    await job;
    onLoadProgress?.(20+40*++finished);
  })).then(() => undefined);
  function appearance(value: { avatarId: string; gear: RoomProgress["accessories"]; previewHand?: boolean }) {
    const version = ++appearanceVersion;
    const avatar = ROOM_AVATARS.find(item => item.id === value.avatarId) ?? ROOM_AVATARS[0];
    const equipment = ROOM_ACCESSORIES.filter(item => value.gear[item.slot] === item.id);
    void Promise.all([preload(avatar.image), ...equipment.map(item => preload(item.image))]).then(() => {
      if (disposed || version !== appearanceVersion) return;
      heroArt.src = avatar.image; heroArt.alt = avatar.name;
      activeAvatar = avatar.id;
      spriteActive = isAtlasOutfit(avatar.id);
      activeGear = value.gear;
      previewHand = value.previewHand === true;
      heroArt.hidden = true; sprite.canvas.hidden = false;
      hero.classList.toggle("storybook-hero--sprite", spriteActive);
      hero.querySelectorAll(".storybook-gear").forEach(item => item.remove());
      for (const item of equipment) {
        if (item.slot === "shoes" || item.slot === "head" || HAND_EQUIPMENT.some(weapon => weapon.id === item.id)) continue;
        hero.append(SPIRIT_CHARMS.includes(item.id) ? createSpiritCharm(item.id) : imageNode(item.image, `storybook-gear storybook-gear--${item.slot} storybook-gear--${item.id} ${item.slot === "back" ? backEquipmentClass(item.id) : ""}`, item.name));
      }
    }).catch(() => { /* Keep the last valid appearance; optional gear must not hide the room. */ });
  }
  function room(value: RoomProgress, companion?: RoomCompanion, previewTheme?: string | null) {
    savedRoom = value;
    const version = ++roomVersion;
    const theme = previewTheme ?? (value.unlockedThemeIds.includes(value.theme) ? value.theme : "sunny");
    const background = ROOM_BACKGROUNDS.find(item => item.id === theme) ?? ROOM_BACKGROUNDS[0];
    displayedTheme = background.id;
    const shellUrl=background.id==="sunny"?defaultShell:background.image;
    void preload(shellUrl).then(() => {
      if (disposed || version !== roomVersion) return;
      shell.src = shellUrl; stage.dataset.theme = background.id;
    }).catch(() => { if (!disposed && version === roomVersion) onError(); });
    movingFriend?.dispose(); movingFriend = null;
    stage.querySelectorAll(".storybook-friend").forEach(el => el.remove());
    if (companion) { movingFriend = createCompanion(companion, () => onFriend?onFriend():onZone("friends"), onError,roomFriendLane); stage.append(movingFriend.button); }
    renderDecorations();
  }
  function renderDecorations() {
    stage.querySelectorAll(".storybook-decoration,.storybook-floor-spot").forEach(el => el.remove());
    reflowDecorations=()=>{};
    if (!savedRoom) return;
    const previewItem = ROOM_DECORATIONS.find(item => item.id === previewDecorationId);
    const layout = displayedTheme === savedRoom.theme ? savedRoom.decorations : savedRoom.decorationLayouts?.[displayedTheme] ?? [];
    const renderItems=(preview=false)=>ROOM_SPOTS.flatMap((_, index) => {
      const candidate = preview ? previewItem : undefined;
      const id = candidate && previewSlot === index ? candidate.id : layout[index];
      const isPreview = Boolean(candidate && previewSlot === index);
      if (!isPreview && (id === candidate?.id || !savedRoom!.unlockedDecorationIds.includes(id))) return [];
      const item = ROOM_DECORATIONS.find(item => item.id === id);
      return item?[{item,id:item.id,slot:index,size:item.size,preview:isPreview,interactive:Boolean(onFurniture&&roomItemCue(item,false))}]:[];
    });
    const savedItems=renderItems(),visible=previewItem?renderItems(true):savedItems;
    const nodes=new Map<number,HTMLElement>();
    let pendingArt=0;
    reflowDecorations=()=>{
      const width=stage.clientWidth,height=stage.clientHeight,hasFriend=Boolean(movingFriend);
      const scene=JSON.stringify([displayedTheme,width,height,hasFriend]);
      const prior=furniturePlacement?.scene===scene?furniturePlacement:undefined;
      // Keep the existing footprints through preview and commit. A different
      // room or viewport still gets a layout sized for that view.
      const replaced=savedItems.some(({id,slot})=>prior?.anchors.has(slot)&&prior.slots[slot]!==id);
      const locked=Boolean(prior?.locked||replaced);
      const arrange=(items:typeof visible,fixed?:ReturnType<typeof roomFurnitureLayout>)=>roomFurnitureLayout(displayedTheme,items.map(entry=>({...entry,ratio:artworkRatios.get(furnitureImage(displayedTheme,entry.id))})),hasFriend,width,height,fixed);
      const anchors=arrange(savedItems,locked?prior?.anchors:undefined);
      furniturePlacement={scene,slots:layout,anchors,locked};
      const placements=previewItem?arrange(visible,locked||anchors.has(previewSlot)?anchors:undefined):anchors;
      for(const [index,[x,y,width,height]] of placements){
        Object.assign(nodes.get(index)!.style,{left:`${x}%`,bottom:`${100-y}%`,width:`${width}%`,height:`${height}%`});
      }
    };
    for(const {item,slot:index,preview:isPreview,interactive} of visible) {
      const el=interactive&&!isPreview?document.createElement('button'):document.createElement('div');
      if(onFurniture&&el instanceof HTMLButtonElement){
        el.type='button';el.dataset.roomListen='';el.setAttribute('aria-label',`Hear ${item.name}`);el.onclick=()=>onFurniture(item);
      }
      el.className = `storybook-decoration storybook-decoration--${index} storybook-decoration--${item.size ?? "regular"}`;
      nodes.set(index,el);
      el.style.zIndex=item.size==='rug'?"0":"1";
      const art = document.createElement("canvas");
      art.setAttribute("role", "img"); art.setAttribute("aria-label", `${item.name}${isPreview ? " preview" : ""}`);
      const source = new Image();
      const artwork=furnitureImage(displayedTheme,item.id);
      pendingArt++;
      source.onload = () => {
        if (disposed || !el.isConnected) return;
        const [x, y, width, height] = [0, 0, source.naturalWidth, source.naturalHeight];
        art.width = width; art.height = height;
        art.getContext("2d")?.drawImage(source, x, y, width, height, 0, 0, width, height);
        if(height)artworkRatios.set(artwork,width/height);
        if(--pendingArt===0)reflowDecorations();
      };
      source.onerror = () => { if (!disposed&&el.isConnected){if(--pendingArt===0)reflowDecorations();onError();} };
      source.src = artwork;
      el.append(art);
      el.dataset.itemId = item.id; el.dataset.slot = String(index);
      stage.append(el);
    }
    reflowDecorations();
  }
  function decorationPreview(id: string | null, slot: number, visible: boolean) {
    const nextId=visible||id?id:null,nextSlot=Math.max(0,Math.min(ROOM_SPOTS.length-1,slot));
    if(nextId===previewDecorationId&&(!nextId||nextSlot===previewSlot))return;
    previewDecorationId=nextId;previewSlot=nextSlot;
    renderDecorations();
  }
  const move = (event: PointerEvent) => { if (matchMedia("(prefers-reduced-motion: reduce)").matches) return; const bounds = stage.getBoundingClientRect(); stage.style.setProperty("--look-x", `${((event.clientX - bounds.left) / bounds.width - .5) * 12}px`); stage.style.setProperty("--look-y", `${((event.clientY - bounds.top) / bounds.height - .5) * 5}px`); };
  const reset = () => { stage.style.setProperty("--look-x", "0px"); stage.style.setProperty("--look-y", "0px"); };
  stage.addEventListener("pointermove", move); stage.addEventListener("pointerleave", reset);
  function zoom(close: boolean) { zoomed = close; stage.classList.toggle("storybook-stage--close", zoomed); }
  function tick(time: number) {
    const delta = Math.min((time-lastTime)/1000,.05); lastTime=time;
    sprite.canvas.dataset.roomNameAnchor ??= '';
    sprite.draw(0,false,1,activeGear,activeAvatar,savedRoom?.heroGender||'boy',previewHand);
    const x = sprite.canvas.dataset.roomNameAnchor;
    const nextNameAnchor = spriteActive && x ? `${100 * Number(x) / sprite.canvas.width}%` : '50%';
    if (nextNameAnchor !== nameAnchor) {
      nameAnchor = nextNameAnchor;
      nameplate.style.left = nameAnchor;
    }
    movingFriend?.update(delta, currentZone === "overview" && !zoomed, matchMedia("(prefers-reduced-motion: reduce)").matches);
    animation=requestAnimationFrame(tick);
  }
  animation=requestAnimationFrame(tick);
  return { ready, appearance, room, playerName, decorationPreview, focus(zone: SanctuaryZone) { currentZone=zone; }, zoom, dispose() { disposed = true; decorationObserver.disconnect(); sprite.dispose(); movingFriend?.dispose(); cancelAnimationFrame(animation); stage.removeEventListener("pointermove", move); stage.removeEventListener("pointerleave", reset); stage.remove(); } };
}
