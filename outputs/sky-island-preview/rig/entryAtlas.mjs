// Public scene atlases only. URLs used for authored creature frame lookups,
// outfit layers and hit masks must keep their original identity.
export const compactEntryArt=Object.freeze({
 // Walking and combat keep canonical URLs and exact alpha in both scenes.
 props:'/assets/room/cloudhaven-optimized/d3933535e257a060.webp',
 ground:'/assets/room/cloudhaven-optimized/79a554b5272e0bba.webp',
 // The equipment rig, friend card and companion animation also use these three
 // original PNGs. Use one authored URL and decoded image instead of two atlases.
 gate:'/assets/room/cloudhaven-optimized/4bb851f1d264821e.webp',
 skyCliff:'/assets/cultivation/sky-cliff-v2.webp',
});

// Keep frame registration and picking on the canonical URL. The first two
// sheets use lossless pixels; the combat sheets use original-size Q88 RGB.
export const animationStems=Object.freeze([
 'cultivation/moon-bunny-motion-v1','cultivation/peach-panda-motion-v1',
 'room/cloudhaven-preview/creature-walk-v1','room/accessories/creature-combat-v2',
]);

// Delivery-only replacements; source URLs, frame geometry and saved IDs stay put.
// Wearable/reward artwork is lossless. Distant backgrounds keep full dimensions.
export const roomSceneStems=Object.freeze([
 'room/avatars/jade-armor-front-walk-v1',
 'cultivation/realm-waterward-v1',
 'room/backgrounds/forest-distance-v4',
 'room/backgrounds/mountain-distance-v3',
]);
