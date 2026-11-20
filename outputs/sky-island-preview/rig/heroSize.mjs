// Terrain zoom is scene-specific; the player's screen size must not change
// simply because travel opens a full-width canvas instead of the home sidebar.
export const HERO_DISPLAY_MULTIPLIER=1.5;
export const HERO_BASE_SIZE=132*HERO_DISPLAY_MULTIPLIER;
// Use the layout viewport, not the world canvas: opening the pocket
// menu can shrink the canvas without changing the device or orientation.
export function islandViewportZoom(viewportWidth){
 return viewportWidth<600?.82:1;
}
export function heroDrawSize(worldScale=1){
 return HERO_BASE_SIZE*(Number.isFinite(worldScale)&&worldScale>0?worldScale:1);
}
