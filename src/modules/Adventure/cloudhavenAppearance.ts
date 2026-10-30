import { cloudhavenAllowed, validCloudhavenSlot } from "./cloudhavenBackpack";

const ARMOR = "waterfall-jade-armor";

// The island owns the rare reward; My Room only mirrors its appearance.
// Repeated refreshes must not override an outfit chosen in My Room.
export function syncIslandArmor(storage: Storage, slot: string, armor: unknown) {
  if (!validCloudhavenSlot(slot) || !cloudhavenAllowed(slot, storage)) throw Error("Not connected");
  if (armor !== ARMOR && armor !== null) throw Error("Invalid armor");
  const key = `pokemon-adventure-save-v2-slot-${slot}`;
  const data = JSON.parse(storage.getItem(key) || "null");
  if (!data?.room || !Array.isArray(data.room.unlockedAvatarIds)) throw Error("Missing room");
  const room = data.room;
  if ((room.islandArmor ?? null) === armor) return false;
  if (armor === ARMOR) {
    room.preIslandArmorAvatarId = room.avatarId === ARMOR ? null : room.avatarId;
    room.unlockedAvatarIds = [...new Set([...room.unlockedAvatarIds, ARMOR])];
    room.avatarId = ARMOR;
  } else if (room.avatarId === ARMOR) {
    const previous = room.preIslandArmorAvatarId;
    room.avatarId = typeof previous === "string" && room.unlockedAvatarIds.includes(previous) ? previous : "forest-explorer";
  }
  room.islandArmor = armor;
  data.updatedAt = new Date().toISOString();
  storage.setItem(key, JSON.stringify(data));
  return true;
}
