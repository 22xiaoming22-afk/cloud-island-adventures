// Exact source URLs remain the renderer's sprite identities (including hit masks).
import {fieldArt} from './island-field-art.mjs';
import {animationStems,roomSceneStems,terrainDeliveryStems,losslessRigDeliveryStems} from '../outputs/sky-island-preview/rig/entryAtlas.mjs';
export const islandEntryImages = Object.freeze(Object.fromEntries([
  ...fieldArt,...roomSceneStems,
  'cultivation/cave-entrance-v2','cultivation/sky-island-v2',
  ...['cloud-owl','leaf-ray','sun-moth','sky-ray'].map(id=>'cultivation/coastal-wildlife-v1/'+id+'-flight'),
  'room/cloudhaven-story/warm-stone-v1','room/cloudhaven-story/soft-leaves-v1',
  ...['cave-glowtail-trapped','cave-glowtail-rescued','cave-crystal-pip','cave-moss-puff',
    'vault-rune-beetle','vault-ember-salamander','vault-dust-pangolin','vault-prismroot-colossus',
    'explore-waterfall','explore-forest','explore-ruins','explore-ruins-open','snow-island/portal'].map(id=>'cultivation/'+id+'-v1'),
  ...terrainDeliveryStems,...animationStems,...losslessRigDeliveryStems,
  'room/avatars/cloud-robes-atlas-v1','room/companions/cloud-fox-v2','room/companions/cloud-fox-walk-v3',
  'cultivation/cloudhaven-bramble-boar-v1'
].map(stem=>['/assets/'+stem+'.png','/assets/island-entry-v1/'+stem.replaceAll('/','--')+'.webp'])));
