import type { RoomProgress } from "@/modules/Save/storage";
import { HAND_EQUIPMENT } from "./handEquipment";
import { isReleasedGear } from "./archivedGear";
import { HEAD_EQUIPMENT } from "./headEquipment";
import { NEW_SHOES } from "./shoeCollection";
import { ISLAND_OUTFITS, NEW_OUTFITS } from "./outfitCollection";
import { NEW_CAPES } from "./capeCollection";
import { BACK_ORNAMENTS } from "./backEquipment";
import { TWENTY_CHARMS, TWENTY_ROOMS, TWENTY_DECORATIONS } from "./twentyCollection";
import { EXTRA_FLOOR_SPOTS, ROOM_SLOT_COUNT, canUseFloorSpot } from "./floorSpots";

export type CompanionMotion = { kind: "walk" | "crawl" | "hop" | "fly" | "swim"; speed: number; frameMs?: number; columns?: number; rows?: number; frames?: number; idleFrame?: number; facesRight?: boolean; frameLeftInsets?: number[] };
export type RoomCompanion = { id: string; name: string; image: string; world: "Adventure" | "Immortal"; blendDarkBackground?: boolean; motionSheet?: string; motion?: CompanionMotion; frameFitRegistry?: string };
export type RoomAvatar = { id: string; name: string; image: string; cost: number; description: string };
export type RoomAccessorySlot = "head" | "hand" | "back" | "aura" | "shoes";
export type RoomAccessory = { id: string; name: string; image: string; cost: number; description: string; slot: RoomAccessorySlot };
export type RoomDecoration = { id: string; name: string; image: string; cost: number; kind?: "furniture" | "toy"; size?: "small" | "large" | "rug"; crop?: [number, number, number, number] };
export type RoomBackground = { id: string; name: string; image: string; cost: number; distance: string; shell: string; windowPath?: string };
export const ROOM_BACKGROUNDS: RoomBackground[] = [
  { id: "sunny", name: "Jade Pavilion", image: "/assets/room/backgrounds/jade-empty-v5.png", cost: 0, distance: "/assets/room/backgrounds/mountain-distance-v3.png", shell: "/assets/room/backgrounds/jade-empty-v5.png", windowPath: "M734 38C840 0 959 29 1034 104C1105 176 1132 244 1113 324C1103 376 1079 413 1042 447H682C631 407 599 355 595 293C586 189 643 77 734 38Z" },
  { id: "forest", name: "Forest Cabin", image: "/assets/room/backgrounds/forest-empty-v5.png", cost: 5, distance: "/assets/room/backgrounds/forest-distance-v4.png", shell: "/assets/room/backgrounds/forest-empty-v5.png", windowPath: "M548 8H851C953 32 1004 94 1001 165C1001 266 914 337 804 348H575C493 345 460 304 455 241C442 157 485 62 548 8Z" },
  { id: "cloud", name: "Moon Palace", image: "/assets/room/backgrounds/moon-empty-v5.png", cost: 7, distance: "/assets/room/backgrounds/moon-distance-v4.png", shell: "/assets/room/backgrounds/moon-empty-v5.png", windowPath: "M579 369C527 324 510 274 512 216C516 108 612 41 738 42C856 42 950 112 957 219C961 277 939 333 908 369Z M1103 205H1259V365H1103Z" },
];
ROOM_BACKGROUNDS.push(...TWENTY_ROOMS);
ROOM_BACKGROUNDS.push(...[
  {id:"bamboo",name:"Bamboo Retreat",cost:5,windowPath:"M442 153H1228V494H442Z"},
  {id:"blossom",name:"Peach Blossom Hall",cost:6,windowPath:"M522 66H1144L1166 95H1220Q1220 248 1267 316L1258 420H1162L1144 438H522L501 421H416L403 316Q448 230 452 96H507Z"},
  {id:"snow",name:"Snow Mountain Lodge",cost:7,windowPath:"M562 79H1107V94H1150V127H1174V404H498V128H519V97H562Z"},
  ...[
    {id:"lotus",name:"Lotus Lake Pavilion",cost:5},
    {id:"maple",name:"Amber Maple Hall",cost:5},
    {id:"starlight",name:"Starlight Observatory",cost:7},
    {id:"ocean",name:"Sea Cloud Pavilion",cost:7},
    {id:"wisteria",name:"Wisteria Garden Hall",cost:6},
  ].map(item => ({...item, windowPath:"M442 153H1228V494H442Z"})),
].map(item => ({...item, image:`/assets/room/backgrounds/${item.id}-room-v1.png`, shell:`/assets/room/backgrounds/${item.id}-room-v1.png`, distance:`/assets/room/backgrounds/${item.id}-distance-v1.png`})));
export function purchaseBackground(room: RoomProgress, coins: number, id: string) {
  const item = ROOM_BACKGROUNDS.find(value => value.id === id);
  if (!item || !Number.isFinite(coins) || coins < item.cost || room.unlockedThemeIds.includes(id)) return null;
  return { coins: coins - item.cost, room: switchRoomTheme({ ...room, unlockedThemeIds: [...room.unlockedThemeIds, id] }, id) };
}

export function switchRoomTheme(room: RoomProgress, theme: string): RoomProgress {
  if (theme === room.theme || !ROOM_BACKGROUNDS.some(item => item.id === theme) || !room.unlockedThemeIds.includes(theme)) return room;
  const decorationLayouts = { ...room.decorationLayouts, [room.theme]: [...room.decorations] };
  return { ...room, theme, decorationLayouts, decorations: [...(decorationLayouts[theme] ?? Array(ROOM_SLOT_COUNT).fill("none"))] };
}

// Future slots use the same ownership ledger; no parallel currency or inventory.
export type ModelSlot = "headwear" | "hair" | "face" | "upper" | "lower" | "shoes" | "weapon" | "back" | "waist" | "special";
export type ModelAsset = { url: string; node?: string; attachment: ModelSlot; rarity?: "common" | "rare"; eventId?: string };
export type FurnitureTransform = { itemId: string; position: [number, number, number]; rotation: [number, number, number]; scale: [number, number, number] };

export const ROOM_AVATARS: RoomAvatar[] = [
  { id: "forest-explorer", name: "Forest Explorer", image: "/assets/room/labs/hero-dress-walk-v1/hero.png", cost: 0, description: "Ready to explore every green path." },
  { id: "cloud-robes", name: "Cloud Robes", image: "/assets/room/avatars/cloud-robes-atlas-v1.png", cost: 3, description: "Blue silk and silver clouds. Made for your walking hero." },
  { id: "phoenix-robes", name: "Phoenix Robes", image: "/assets/room/avatars/phoenix-robes-atlas-v1.png", cost: 3, description: "Warm red robes with golden feathers." },
  { id: "jade-swordsman", name: "Jade Sword Outfit", image: "/assets/room/avatars/jade-sword-outfit-v2.png", cost: 4, description: "Jade robes for a brave young hero." },
  { id: "star-ranger", name: "Star Ranger Outfit", image: "/assets/room/avatars/star-ranger-outfit-v2.png", cost: 5, description: "Blue-and-gold star explorer gear." },
  { id: "cloud-mage", name: "Cloud Lantern Outfit", image: "/assets/room/avatars/cloud-lantern-outfit-v2.png", cost: 5, description: "Soft cloud robes for night quests." },
  ...NEW_OUTFITS,
  ...ISLAND_OUTFITS,
];
export const ROOM_ACCESSORIES: RoomAccessory[] = [
  ...TWENTY_CHARMS,
  ...NEW_SHOES,
  ...HEAD_EQUIPMENT,
  { id: "cloud-boots", name: "Cloud Boots", image: "/assets/room/avatars/cloud-robes-atlas-v1.png", cost: 1, slot: "shoes", description: "Blue cloud shoes for your walking hero." },
  { id: "phoenix-boots", name: "Phoenix Boots", image: "/assets/room/avatars/phoenix-robes-atlas-v1.png", cost: 1, slot: "shoes", description: "Red and gold shoes. Mix with any new robe." },
  { id: "moon-tiara", name: "Moon Tiara", image: "/assets/room/accessories/moon-phoenix-crowns-v1.png", cost: 2, slot: "head", description: "A small silver moon above your hair." },
  { id: "phoenix-circlet", name: "Phoenix Circlet", image: "/assets/room/accessories/moon-phoenix-crowns-v1.png", cost: 2, slot: "head", description: "Golden feathers and a ruby jewel." },
  { id: "leaf-headband", name: "Leaf Headband", image: "/assets/room/labs/hero-dress-walk-v1/headwear.png", cost: 0, slot: "head", description: "A free forest welcome gift." },
  { id: "cloud-crown", name: "Cloud Crown", image: "/assets/room/labs/hero-dress-walk-v1/headwear.png", cost: 2, slot: "head", description: "A crown as light as a cloud." },
  ...HAND_EQUIPMENT.map(item => ({...item,slot:"hand" as const})),
  { id: "star-cape", name: "Star Cape", image: "/assets/room/accessories/star-cape.png", cost: 2, slot: "back", description: "A short cape filled with stars." },
  ...NEW_CAPES,
  ...BACK_ORNAMENTS,
  { id: "cloud-wing-pack", name: "Cloud Wings", image: "/assets/room/accessories/cloud-wing-pack.png", cost: 3, slot: "back", description: "A fluffy backpack with cloud wings." },
  { id: "jade-silk-cape", name: "Jade Silk Cape", image: "/assets/room/accessories/jade-silk-cape-v1.png", cost: 3, slot: "back", description: "Soft jade silk with golden edges." },
  { id: "night-silk-cape", name: "Midnight Silk Cape", image: "/assets/room/accessories/night-silk-cape-v1.png", cost: 3, slot: "back", description: "Deep blue silk covered in golden stars." },
  { id: "sun-mandala", name: "Sun Guardian", image: "/assets/room/accessories/star-aura.png", cost: 3, slot: "aura", description: "A golden sun shines behind you." },
  { id: "moon-mandala", name: "Moon Guardian", image: "/assets/room/accessories/cloud-aura.png", cost: 3, slot: "aura", description: "A silver moon circle watches over you." },
  { id: "jade-mandala", name: "Jade Armor", image: "/assets/room/accessories/cloud-aura.png", cost: 3, slot: "aura", description: "A jade light circle glows behind you." },
  { id: "gold-halo", name: "Golden Halo", image: "/assets/room/accessories/star-aura.png", cost: 2, slot: "aura", description: "A little golden halo above your head." },
  { id: "moon-halo", name: "Moon Halo", image: "/assets/room/accessories/cloud-aura.png", cost: 2, slot: "aura", description: "A soft blue halo above your hair." },
  { id: "jade-halo", name: "Jade Halo", image: "/assets/room/accessories/cloud-aura.png", cost: 2, slot: "aura", description: "A glowing jade halo floats above you." },
  { id: "star-aura", name: "Star Aura", image: "/assets/room/accessories/star-aura.png", cost: 2, slot: "aura", description: "Golden stars sparkle all around." },
  { id: "cloud-aura", name: "Cloud Aura", image: "/assets/room/accessories/cloud-aura.png", cost: 2, slot: "aura", description: "Gentle cloud wisps follow the hero." },
  { id: "firefly-charm", name: "Firefly Friends", image: "/assets/room/accessories/star-aura.png", cost: 1, slot: "aura", description: "Little green lights dance beside you." },
  { id: "blossom-charm", name: "Blossom Breeze", image: "/assets/room/accessories/cloud-aura.png", cost: 2, slot: "aura", description: "Soft pink petals float around you." },
  { id: "snow-charm", name: "Snow Sparkles", image: "/assets/room/accessories/star-aura.png", cost: 2, slot: "aura", description: "Tiny icy stars twinkle gently." },
  { id: "leaf-charm", name: "Dancing Leaves", image: "/assets/room/accessories/cloud-aura.png", cost: 1, slot: "aura", description: "Golden green leaves follow your steps." },
  { id: "star-circle", name: "Golden Star Circle", image: "/assets/room/accessories/star-aura.png", cost: 2, slot: "aura", description: "A bright star circle spins under your feet." },
  { id: "lotus-circle", name: "Jade Lotus Bloom", image: "/assets/room/accessories/cloud-aura.png", cost: 3, slot: "aura", description: "Stand on a glowing jade lotus." },
  { id: "cloud-circle", name: "Moon Cloud Ring", image: "/assets/room/accessories/cloud-aura.png", cost: 2, slot: "aura", description: "A blue cloud ring follows your steps." },
  { id: "flame-circle", name: "Phoenix Fire Ring", image: "/assets/room/accessories/star-aura.png", cost: 3, slot: "aura", description: "Gentle golden flames dance at your feet." },
];
export const ROOM_DECORATIONS: RoomDecoration[] = [
  ...TWENTY_DECORATIONS,
  { id: "tea-table", name: "Little Tea Table", image: "/assets/room/decorations/tea-table-v1.png", cost: 2, size: "large" },
  { id: "folding-screen", name: "Bamboo Silk Screen", image: "/assets/room/decorations/folding-screen-v1.png", cost: 3, size: "large" },
  { id: "spinning-top", name: "Jade Spinning Top", image: "/assets/room/decorations/spinning-top-v1.png", cost: 1, kind: "toy", size: "small" },
  { id: "brocade-ball", name: "Brocade Ball", image: "/assets/room/decorations/brocade-ball-v1.png", cost: 1, kind: "toy", size: "small" },
  { id: "rocking-deer", name: "Woodland Rocker", image: "/assets/room/decorations/rocking-deer-v1.png", cost: 2, kind: "toy", size: "small" },
  { id: "ring-toss", name: "Jade Ring Toss", image: "/assets/room/decorations/ring-toss-v1.png", cost: 1, kind: "toy", size: "small" },
  { id: "lotus-bowl", name: "Lotus Water Bowl", image: "/assets/room/decorations/lotus-bowl-v1.png", cost: 2 },
  { id: "jade-rabbit", name: "Jade Rabbit", image: "/assets/room/decorations/jade-rabbit-v1.png", cost: 2, size: "small" },
  { id: "toy-basket", name: "Bamboo Toy Basket", image: "/assets/room/decorations/toy-basket-v1.png", cost: 1, kind: "toy", size: "small" },
  { id: "little-drum", name: "Little Jade Drum", image: "/assets/room/decorations/little-drum-v1.png", cost: 1, kind: "toy", size: "small" },
  { id: "plant", name: "Berry Plant", image: "/assets/room/decorations/plant-v6.png", cost: 1, crop: [91, 16, 1271, 1081] },
  { id: "rug", name: "Cloud Weave Rug", image: "/assets/room/decorations/rug-v6.png", cost: 2, size: "rug", crop: [29, 307, 1631, 525] },
  { id: "books", name: "Scroll Bookcase", image: "/assets/room/decorations/books-v6.png", cost: 2, crop: [55, 82, 1425, 894] },
  { id: "lamp", name: "Moon Paper Lantern", image: "/assets/room/decorations/lamp-v6.png", cost: 2, crop: [80, 53, 998, 1251] },
  { id: "cushion", name: "Cloud Cushion", image: "/assets/room/decorations/cushion-v6.png", cost: 1, crop: [17, 109, 1503, 805] },
  { id: "toy", name: "Cloud Boat Toy", image: "/assets/room/decorations/toy-v6.png", cost: 2, kind: "toy", size: "small", crop: [18, 10, 1363, 1103] },
  { id: "jade-bed", name: "Jade Daybed", image: "/assets/room/decorations/jade-bed-v6.png", cost: 3, size: "large", crop: [30, 138, 1624, 744] },
  { id: "wooden-train", name: "Little Cloud Train", image: "/assets/room/decorations/wooden-train-v6.png", cost: 1, kind: "toy", size: "small", crop: [50, 85, 1291, 976] },
  { id: "fox-plush", name: "Cloud Fox Plush", image: "/assets/room/decorations/fox-plush-v6.png", cost: 1, kind: "toy", size: "small", crop: [58, 47, 1108, 1183] },
  { id: "cloud-blocks", name: "Palace Blocks", image: "/assets/room/decorations/cloud-blocks-v6.png", cost: 1, kind: "toy", size: "small", crop: [79, 23, 1262, 1092] },
];
export const ROOM_SPOTS = ["Plant corner", "Rug area", "Bookcase wall", "Lantern corner", "Cushion area", "Boat area", "Bed area", "Train area", "Plush area", "Blocks area", ...EXTRA_FLOOR_SPOTS.map(spot => spot.name)];
export function placeDecoration(room: RoomProgress, id: string, slot: number): RoomProgress | null {
  if (slot >= 10 && id !== "none" && !canUseFloorSpot(id)) return null;
  if (slot >= 10 && id !== "none" && room.decorations[slot] && room.decorations[slot] !== "none" && room.decorations[slot] !== id) return null;
  if (!Number.isInteger(slot) || slot < 0 || slot >= ROOM_SPOTS.length || (id !== "none" && (!ROOM_DECORATIONS.some(item => item.id === id) || !room.unlockedDecorationIds.includes(id)))) return null;
  const decorations = Array.from({length: ROOM_SPOTS.length}, (_, index) => room.decorations[index] ?? "none");
  // One purchase owns one reusable object, not six copies of it.
  if (id !== "none") decorations.forEach((value, index) => { if (value === id) decorations[index] = "none"; });
  decorations[slot] = id;
  return { ...room, decorations, decorationLayouts: { ...room.decorationLayouts, [room.theme]: [...decorations] } };
}
export function purchaseDecoration(room: RoomProgress, coins: number, id: string, slot: number) {
  const item = ROOM_DECORATIONS.find(value => value.id === id);
  if (!item || !Number.isFinite(coins) || coins < item.cost || room.unlockedDecorationIds.includes(id)) return null;
  const nextRoom = placeDecoration({ ...room, unlockedDecorationIds: [...room.unlockedDecorationIds, id] }, id, slot);
  return nextRoom ? { coins: coins - item.cost, room: nextRoom } : null;
}
export const EMPTY_ACCESSORIES: RoomProgress["accessories"] = { head: null, hand: null, back: null, aura: null };

export function ownedAppearance(room: RoomProgress) {
  const avatarId = isReleasedGear(room.avatarId,"outfit") && ROOM_AVATARS.some(item => item.id === room.avatarId) && room.unlockedAvatarIds.includes(room.avatarId) ? room.avatarId : "cloud-robes";
  const gear = { ...EMPTY_ACCESSORIES };
  for (const item of ROOM_ACCESSORIES) if (isReleasedGear(item.id,item.slot) && room.unlockedAccessoryIds.includes(item.id) && room.accessories[item.slot] === item.id) gear[item.slot] = item.id;
  return { avatarId, gear };
}

export type RoomActionResult = void | boolean | Promise<void | boolean>;
export type SharedRoomProps = { room: RoomProgress; playerName?: string; companions: RoomCompanion[]; coins: number; onBack: () => void; onChange: (room: RoomProgress) => RoomActionResult; onBuyAvatar: (avatar: RoomAvatar) => RoomActionResult; onBuyAccessory: (accessory: RoomAccessory) => RoomActionResult; onBuyDecoration: (decoration: RoomDecoration, slot: number) => RoomActionResult; onBuyBackground: (background: RoomBackground) => RoomActionResult; trailVocabulary?: readonly string[]; onVocabulary?: (word: string, outcome: "heard" | "right" | "miss") => void };
