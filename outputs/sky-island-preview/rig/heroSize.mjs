// Terrain zoom is scene-specific; the player's screen size must not change
// simply because travel opens a full-width canvas instead of the home sidebar.
export const HERO_BASE_SIZE=132;
export function heroDrawSize(worldScale=1){
 return HERO_BASE_SIZE*(Number.isFinite(worldScale)&&worldScale>0?worldScale:1);
}
