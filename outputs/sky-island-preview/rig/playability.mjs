// Render budgets never alter world scale, hit tests, movement or save data.
export function renderRatio(dpr=1,touch=false,width=0,height=0){
 const base=Math.max(1,Math.min(Number.isFinite(dpr)&&dpr>0?dpr:1,touch?1.25:1.5));
 // A DPR cap alone still creates a 3–8MP canvas on a large desktop. Bound
 // actual backing pixels while keeping CSS/world projection and hit tests.
 return Number.isFinite(width)&&Number.isFinite(height)&&width>0&&height>0?Math.min(base,Math.sqrt(2_000_000/(width*height))):base;
}
// A 15ms gate accidentally halves 75/90Hz displays (13.3/11.1ms callbacks).
// Keep those native frames while still skipping redundant 120Hz callbacks.
export const frameReady=(now,last)=>!last||now-last>=10;
export function firstNightUnlocked(s,d){
 if(s.creative||d.day>1||d.phase!=='day')return true;
 return !!(s.buddyRequests?.count||s.buddyRequests?.active?.phase==='work'||s.caveAdventure?.rescued?.length||s.companionHelp?.done?.length||s.islandTasks?.done?.length||s.islandTasks?.active&&s.islandTasks.active.phase!=='talk'||s.realmProgress?.done?.length||Object.values(s.realmProgress?.runs||{}).some(q=>q.phase==='work'||q.phase==='ready'));
}
