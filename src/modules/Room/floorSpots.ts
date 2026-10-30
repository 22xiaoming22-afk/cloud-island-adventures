import { TWENTY_FURNITURE } from "./twentyCollection";
export const ROOM_SLOT_COUNT = 14;
export const EXTRA_FLOOR_SPOTS = [
  { index: 10, name: "Floor · left back", x: 12, y: 64 },
  { index: 11, name: "Floor · left front", x: 27, y: 87 },
  { index: 12, name: "Floor · right back", x: 86, y: 64 },
  { index: 13, name: "Floor · right front", x: 91, y: 92 },
];
export const canUseFloorSpot = (id: string) => !["rug", "books", "jade-bed", "tea-table", "folding-screen"].includes(id) && !TWENTY_FURNITURE.some(item => item.id === id);
