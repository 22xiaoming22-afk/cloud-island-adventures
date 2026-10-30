// Each outfit has its own six registered poses, not a color filter.
import { TWENTY_OUTFITS } from "./twentyCollection";
import { createLazyArtwork } from "./lazyArtwork";
export const NEW_OUTFITS = [
  ...TWENTY_OUTFITS,
  { id: "trail-tunic", name: "Trail Scout", description: "A short tunic and shorts for sunny paths." },
  { id: "garden-overalls", name: "Garden Helper", description: "Pocket overalls for a little gardener." },
  { id: "winter-coat", name: "Winter Coat", description: "A padded toggle coat for snowy quests." },
  { id: "jade-armor", name: "Jade Armor", description: "Light armor for a kind guardian." },
  { id: "patchwork-poncho", name: "Patchwork Coat", description: "A woven poncho with a soft fringe." },
  { id: "martial-wrap", name: "Mountain Student", description: "A short wrap jacket and roomy trousers." },
].map(item => ({ ...item, cost: 3, image: `/assets/room/avatars/${item.id}-atlas-v1.png` }));

export const ISLAND_OUTFITS = [{ id: "waterfall-jade-armor", name: "Water Armor", description: "A rare outfit earned beyond the island.", cost: 0, image: "/assets/room/avatars/waterfall-jade-armor-atlas-v1.png" }];
// Registered front/profile/rear and stepping wrists for complete-body outfits.
export const OUTFIT_BODY_FITS:Record<string,{hands:{x:number;y:number}[];motion?:string}>={
 "waterfall-jade-armor":{motion:'/assets/room/avatars/waterfall-jade-armor-motion-v2.png',hands:[{x:177,y:338},{x:276,y:349},{x:119,y:350},{x:149,y:293},{x:346,y:291},{x:133,y:308}]},
};

export function isAtlasOutfit(id: string) {
  return ["forest-explorer", "jade-swordsman", "cloud-robes", "phoenix-robes"].includes(id) || [...NEW_OUTFITS, ...ISLAND_OUTFITS].some(item => item.id === id);
}

export function createOutfitCollection(load: (url: string) => Promise<HTMLImageElement>) {
  return createLazyArtwork(load, [...NEW_OUTFITS, ...ISLAND_OUTFITS]);
}
