// Public scene atlases only. URLs used for authored creature frame lookups,
// outfit layers and hit masks must keep their original identity.
export const compactEntryArt=Object.freeze({
 // Walking and combat use their canonical URLs in both scenes. The server negotiates lossless WebP.
 props:'/assets/room/cloudhaven-optimized/d3933535e257a060.webp',
 ground:'/assets/room/cloudhaven-optimized/79a554b5272e0bba.webp',
 // The equipment rig, friend card and companion animation also use these three
 // original PNGs. Use one authored URL and decoded image instead of two atlases.
 gate:'/assets/room/cloudhaven-optimized/4bb851f1d264821e.webp',
 skyCliff:'/assets/cultivation/sky-cliff-v2.webp',
});
