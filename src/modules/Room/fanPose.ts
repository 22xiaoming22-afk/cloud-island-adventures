// Full sleeve/arm pose variants, used only while Cloud Fan is equipped.
// Keep the existing outfit IDs, ownership and independent accessory slots.
import { NEW_OUTFITS } from "./outfitCollection";
import { createLazyArtwork } from "./lazyArtwork";
export const FAN_POSE_ASSETS: Record<string, string> = {
  ...Object.fromEntries(NEW_OUTFITS.map(item => [item.id, `/assets/room/avatars/${item.id}-fan-v1.png`])),
  "forest-explorer": "/assets/room/avatars/jade-fan-pose-v3.png",
  "jade-swordsman": "/assets/room/avatars/jade-fan-pose-v3.png",
  "cloud-robes": "/assets/room/avatars/cloud-fan-pose-v3.png",
  "phoenix-robes": "/assets/room/avatars/phoenix-fan-pose-v3.png",
  "star-ranger": "/assets/room/avatars/ranger-fan-pose-v3.png",
  "cloud-mage": "/assets/room/avatars/mage-fan-pose-v3.png",
};

export function createFanPoses(load: (url: string) => Promise<HTMLImageElement>) {
  return createLazyArtwork(load, Object.entries(FAN_POSE_ASSETS).map(([id,image]) => ({id,image})));
}
