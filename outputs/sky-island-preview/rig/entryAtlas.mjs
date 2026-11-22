// Public scene atlases only. URLs used for authored creature frame lookups,
// outfit layers and hit masks must keep their original identity.
export const compactEntryArt=Object.freeze({
 // Walking and combat keep canonical URLs and exact alpha in both scenes.
 props:'/assets/ink-jade-v1/village.webp',
 ground:'/assets/ink-jade-v1/ground.webp',
 // The equipment rig, friend card and companion animation also use these three
 // original PNGs. Use one authored URL and decoded image instead of two atlases.
 gate:'/assets/room/cloudhaven-optimized/4bb851f1d264821e.webp',
 skyCliff:'/assets/ink-jade-v1/cliff.webp',
});

// Keep frame registration and picking on the canonical URL. The first two
// sheets use lossless pixels; the combat sheets use original-size Q88 RGB.
export const animationStems=Object.freeze([
 'cultivation/moon-bunny-motion-v1','cultivation/peach-panda-motion-v1',
 'room/cloudhaven-preview/creature-walk-v1','room/accessories/creature-combat-v2',
]);

// Network-only copies of the exact atlases used by the standalone renderer.
export const terrainDeliveryStems=Object.freeze([
 'cultivation/cave-ground-v1','cultivation/cave-rock-v1','cultivation/cave-lantern-v1',
 'cultivation/sky-cliff-v2','room/cloudhaven-preview/ground-materials-v1','room/cloudhaven-preview/village-props-v1',
]);

// Pixel-verified lossless copies for the opening rig sheets still served as
// PNG by the standalone server. Leave its smaller fox/base-atlas variants alone.
export const losslessRigDeliveryStems=Object.freeze([
 'room/avatars/motion-v2/cloud-robes',
 'room/avatars/cloud-robes-front-walk-v1','room/accessories/wooden-spirit-sword',
]);

// Delivery-only replacements; source URLs, frame geometry and saved IDs stay put.
// Wearable/reward artwork is lossless. Distant backgrounds keep full dimensions.
export const roomSceneStems=Object.freeze([
 'room/avatars/jade-armor-front-walk-v1',
 'cultivation/realm-waterward-v1',
 'room/backgrounds/forest-distance-v4',
 'room/backgrounds/mountain-distance-v3',
]);
