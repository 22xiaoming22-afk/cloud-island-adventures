// Fixed, room-specific anchors. x/y are percent of the unchanged room image;
// y is the point where the object meets the floor. The central walking lane stays clear.
export const FURNITURE_ORDER = ["plant", "rug", "books", "lamp", "cushion", "toy", "jade-bed", "wooden-train", "fox-plush", "cloud-blocks"];
import { EXTRA_FLOOR_SPOTS } from "./floorSpots";
import { FORTY_FLAT_FLOOR } from "./fortyCollection";
import { TWENTY_DECORATIONS, TWENTY_FLOOR, TWENTY_ROOMS } from "./twentyCollection";
type Anchor = [number, number, number, number]; // x, floor y, width, height
const ANCHORS: Record<string, Anchor[]> = {
  bamboo: [[78,62,8,20],[50,86,75,24],[12,64,18,25],[73,61,6,21],[24,82,14,12],[66,86,7,12],[89,75,22,28],[74,88,11,7],[85,87,7,13],[80,81,10,14]],
  blossom: [[78,62,8,20],[50,86,75,24],[11,65,18,26],[73,61,6,21],[24,82,14,12],[66,86,7,12],[89,74,22,28],[74,88,11,7],[85,87,7,13],[80,81,10,14]],
  snow: [[78,62,8,20],[50,86,75,24],[12,65,18,26],[73,61,6,21],[24,82,14,12],[66,86,7,12],[89,74,22,28],[74,88,11,7],[85,87,7,13],[80,81,10,14]],
  sunny: [[78,62,8,20],[50,86,75,24],[10,66,19,27],[73,61,6,21],[24,82,14,12],[66,86,7,12],[90,76,23,28],[74,88,11,7],[85,87,7,13],[80,81,10,14]],
  forest: [[65,55,7,17],[50,84,80,25],[54,55,25,18],[72,57,7,22],[19,76,14,12],[68,82,7,12],[88,66,24,31],[76,83,12,7],[91,75,7,12],[85,79,10,14]],
  cloud: [[76,55,7,17],[53,81,77,23],[8,67,16,31],[80,57,6,23],[24,78,13,12],[69,81,6,11],[92,61,21,27],[76,82,11,7],[87,78,7,13],[82,75,9,13]],
};
export function furnitureAnchor(theme: string, id: string, slot?: number): Anchor {
  const spot = EXTRA_FLOOR_SPOTS.find(value => value.index === slot);
  if (spot) {
    const base = furnitureAnchor(theme, id);
    const depth = spot.y < 75 ? .85 : 1;
    return [spot.x, spot.y, Math.min(base[2], 14) * depth, Math.min(base[3], 23) * depth];
  }
  if (TWENTY_ROOMS.some(room => room.id === theme)) theme = "bamboo";
  if (TWENTY_DECORATIONS.some(item => item.id === id)) {
    const small = TWENTY_FLOOR.some(item => item.id === id);
    const anchors = ANCHORS[theme] ?? ANCHORS.sunny;
    const index = slot !== undefined && slot >= 0 && slot < 10 ? slot : small ? 8 : 2;
    // Use the chosen placement slot, so different purchases do not all overlap.
    const base = anchors[index];
    const flat = [...FORTY_FLAT_FLOOR, "jade-chess", "folded-quilt", "lotus-sand-tray", "scroll-bundle"].includes(id);
    return [base[0], Math.max(base[1], theme === "forest" ? 66 : 73), small ? 9 : 18, small ? flat ? 8 : 14 : id === "bamboo-hammock" || id === "lotus-bench" ? 18 : 29];
  }
  // These rooms deliberately retain the bamboo room's exact camera/floor geometry.
  if (["lotus", "maple", "starlight", "ocean", "wisteria"].includes(theme)) theme = "bamboo";
  const floorLine = theme === "forest" ? 67 : theme === "cloud" ? 73 : 76;
  const newAnchors: Record<string, Anchor> = {
    "tea-table": [25, floorLine + 7, 20, 15],
    "folding-screen": [theme === "forest" ? 12 : 16, floorLine - 9, 22, 35],
    "spinning-top": [70, floorLine + 9, 6, 7],
    "brocade-ball": [82, floorLine + 8, 7, 10],
    "rocking-deer": [15, floorLine + 8, 13, 18],
    "ring-toss": [32, floorLine + 12, 10, 10],
  };
  if (newAnchors[id]) return newAnchors[id];
  // Floor lanterns stand below the wall/railing line, never at the old
  // hanging-light anchors. Extra floor slots above keep their own contact point.
  if (id === "lamp") return theme === "forest" ? [72, 68, 7, 22]
    : theme === "cloud" ? [80, 74, 6, 23] : [73, 74, 6, 21];
  const additions: Record<string, Record<string, Anchor>> = {
    sunny: { "lotus-bowl": [18,67,10,9], "jade-rabbit": [29,68,5,9], "toy-basket": [13,84,9,10], "little-drum": [34,87,7,9] },
    forest: { "lotus-bowl": [33,60,9,8], "jade-rabbit": [43,61,5,9], "toy-basket": [9,74,9,10], "little-drum": [30,82,7,9] },
    cloud: { "lotus-bowl": [20,64,9,8], "jade-rabbit": [30,65,5,9], "toy-basket": [13,79,9,10], "little-drum": [34,85,7,9] },
  };
  const added = (additions[theme] ?? additions.sunny)[id];
  if (added) return added;
  return (ANCHORS[theme] ?? ANCHORS.sunny)[FURNITURE_ORDER.indexOf(id)] ?? [18,75,12,18];
}
export function furnitureSlot(id: string) { return FURNITURE_ORDER.indexOf(id); }
export function furnitureImage(theme: string, id: string) {
  const extra = TWENTY_DECORATIONS.find(item => item.id === id);
  if (extra) return extra.image;
  if (["lotus-bowl", "jade-rabbit", "toy-basket", "little-drum", "tea-table", "folding-screen", "spinning-top", "brocade-ball", "rocking-deer", "ring-toss"].includes(id)) return `/assets/room/decorations/${id}-v1.png`;
  const variant = ["forest", "bamboo", "snow", "maple"].includes(theme) ? "forest" : ["cloud", "starlight"].includes(theme) ? "moon" : "jade";
  return `/assets/room/decorations/${variant}-${id}-v8.png`;
}

// Shop cards use built thumbnails; the room scene still uses furnitureImage.
export function furnitureThumbnail(source: string): string | null {
  const asset = /^\/assets\/room\/decorations\/([\w/-]+)\.(?:png|webp|jpe?g)$/.exec(source);
  return asset ? `/assets/room/furniture-preview-v1/${asset[1]}.webp` : null;
}
