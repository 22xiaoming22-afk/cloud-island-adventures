import { ROOM_ACCESSORIES, ROOM_AVATARS, type RoomAccessorySlot } from "./catalog";
import { isReleasedGear } from "./archivedGear";

export type EquipmentPreview = Partial<Record<"outfit" | RoomAccessorySlot, string>>;
export function previewSlot(id: string) {
  if (ROOM_AVATARS.some(item => item.id === id)) return "outfit" as const;
  return ROOM_ACCESSORIES.find(item => item.id === id)?.slot;
}
export function toggleEquipmentPreview(current: EquipmentPreview, id: string): EquipmentPreview {
  const slot = previewSlot(id);
  if (!slot || !isReleasedGear(id, slot)) return current;
  const next = { ...current };
  if (next[slot] === id) delete next[slot];
  else next[slot] = id;
  return next;
}
export function clearEquipmentPreview(current: EquipmentPreview, id: string): EquipmentPreview {
  const next = { ...current }, slot = previewSlot(id);
  if (slot) delete next[slot];
  return next;
}
