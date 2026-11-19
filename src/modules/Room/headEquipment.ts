import { TWENTY_HEADS, TWENTY_HEAD_FITS } from "./twentyCollection";
import { createLazyArtwork } from "./lazyArtwork";
export const HEAD_EQUIPMENT = [
  ...TWENTY_HEADS,
  {id: "lotus-circlet", name: "Lotus Crown", cost: 2, description: "Soft lotus petals nestled in your hair."},
  {id: "star-moon-band", name: "Star Moon Band", cost: 2, description: "A little moon and stars above your smile."},
  {id: "bamboo-hairband", name: "Bamboo Leaf Band", cost: 2, description: "A light bamboo band for every outfit."},
  {id: "little-antlers", name: "Little Antlers", cost: 2, description: "Little deer antlers for a forest adventure."},
  {id: "bunny-ear-band", name: "Bunny Ear Band", cost: 2, description: "Two soft bunny ears peek above your hair."},
  {id: "silk-bow", name: "Silk Bow", cost: 2, description: "A big silk bow with a little jade knot."},
  {id: "bamboo-travel-hat", name: "Bamboo Travel Hat", cost: 2, description: "A woven hat for sunny mountain paths."},
  {id: "feather-adventure-cap", name: "Feather Adventure Cap", cost: 2, description: "A soft adventure cap with one tall feather."},
].map(item => ({...item, image: `/assets/room/accessories/${item.id}-v1.png`, slot: "head" as const}));

export const HEAD_FITS: Record<string, {scale: number; maxHeight: number; drop: number}> = {
  ...TWENTY_HEAD_FITS,
  "little-antlers": {scale: 1.12, maxHeight: .72, drop: 0},
  "bunny-ear-band": {scale: 1, maxHeight: .78, drop: 0},
  "silk-bow": {scale: .9, maxHeight: .56, drop: -.04},
  "bamboo-travel-hat": {scale: 2.2, maxHeight: .95, drop: .13},
  "feather-adventure-cap": {scale: 1.8, maxHeight: .93, drop: .12},
};

export function createHeadEquipment(load: (url: string) => Promise<HTMLImageElement>) {
  const images = createLazyArtwork(load, HEAD_EQUIPMENT);
  const ready = images.ready;
  function draw(ctx: CanvasRenderingContext2D, id: string | null, x: number, bottom: number, width: number, side = false, headroom = Infinity, dropLimit = Infinity) {
    const image = id ? images.get(id) : undefined;
    if (!image) return;
    const fit = HEAD_FITS[id!] ?? {scale: 1, maxHeight: .5, drop: 0};
    const idealWidth = width * fit.scale;
    const height = Math.min(idealWidth * image.height / image.width, width * fit.maxHeight, HEAD_FITS[id!] ? headroom : Infinity);
    // The new cutouts have their own tall ears/brims. Fit their width to the
    // head independently, so a tall silhouette does not shrink into a badge.
    const newFit = TWENTY_HEAD_FITS[id!];
    const fittedWidth = (newFit ? width * Math.min(fit.scale, 1.55) : HEAD_FITS[id!] ? height * image.width / image.height : width) * (side ? .86 : 1);
    const drop = Math.min(dropLimit,newFit && fit.drop > 0 ? Math.max(fit.drop, .28) : fit.drop);
    ctx.save();
    ctx.shadowColor = "#39251c55"; ctx.shadowBlur = 2; ctx.shadowOffsetY = 1;
    ctx.drawImage(image, x - fittedWidth / 2, bottom + width * drop - height, fittedWidth, height);
    ctx.restore();
    return bottom + width * drop - height;
  }
  return {ready, draw, get: images.get, has: images.has, releaseExcept:images.releaseExcept};
}
