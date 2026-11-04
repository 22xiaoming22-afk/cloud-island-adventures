// Exact source URLs remain the renderer's sprite identities (including hit masks).
export const islandEntryImages = Object.freeze(Object.fromEntries([
  'cultivation/cave-ground-v1','cultivation/cave-rock-v1','cultivation/cave-lantern-v1','room/cloudhaven-preview/creature-walk-v1','room/accessories/creature-combat-v2',
  'room/avatars/cloud-robes-atlas-v1', 'room/avatars/motion-v2/cloud-robes',
  'room/avatars/cloud-robes-front-walk-v1','room/accessories/wooden-spirit-sword',
  'room/companions/cloud-fox-v2','room/companions/cloud-fox-walk-v3','cultivation/cloudhaven-bramble-boar-v1'
].map(stem=>['/assets/'+stem+'.png','/assets/island-entry-v1/'+stem.replaceAll('/','--')+'.webp'])));
