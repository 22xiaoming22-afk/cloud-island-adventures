// Keep deliberately narrow: accepted production sprites, shared runtime
// modules and save-free unit tests are not "drafts" because of their name.
const prefixes=['artwork-staging/'];
const exact=new Set([
 'art-direction/lantern-starter-v1.md',
 'outputs/sky-island-preview/equipment-redraw-review.html',
 'outputs/sky-island-preview/weapon-action-review.html',
 'outputs/sky-island-preview/rig/equipmentredrawreview.mjs',
 'public/assets/room/avatars/wooden-chop-review-v1.png',
 'scripts/speaking-coins-preview.mjs',
 'scripts/speaking-coins-browser.mjs',
 'scripts/speaking-coins-http.test.mjs',
 'scripts/speaking-coins-live.test.mjs',
]);
export function isLocalReviewOnly(file){
 const key=file.replaceAll('\\','/').toLowerCase();
 return exact.has(key)||prefixes.some(prefix=>key.startsWith(prefix));
}
