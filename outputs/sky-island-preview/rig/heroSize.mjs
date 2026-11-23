// Terrain zoom is scene-specific; the player's screen size must not change
// simply because travel opens a full-width canvas instead of the home sidebar.
// 80% of the previous 1.5× display scale; the rig and gameplay do not stretch.
export const ISLAND_HERO_DISPLAY_MULTIPLIER=1.2;
export const ISLAND_HERO_BASE_SIZE=132*ISLAND_HERO_DISPLAY_MULTIPLIER;
export const HERO_BASE_SIZE=ISLAND_HERO_BASE_SIZE;
// Use the layout viewport, not the world canvas: opening the pocket
// menu can shrink the canvas without changing the device or orientation.
export function islandViewportZoom(viewportWidth){
 return viewportWidth<600?.82:1;
}
export function heroDrawSize(worldScale=1,baseSize=HERO_BASE_SIZE){
 return baseSize*(Number.isFinite(worldScale)&&worldScale>0?worldScale:1);
}
