import {buildBlueprint} from '../building.mjs';
import {normalizeHomeAdventure} from './homeAdventure.mjs';
// Explicitly unsaved art/interaction fixtures, only reached behind tour mode.
export function seedStoryPreview(s,kind){
 s.creative=false;s.homeAdventure=normalizeHomeAdventure({started:true,leaves:true,stone:true});s.fieldGuide=[...new Set([...s.fieldGuide,'bramble-boar'])];s.materials={wood:200,stone:100,crystal:0};
 s.hero={x:21,y:22};s.fox={x:20,y:22};
 s.objects=s.objects.filter(o=>o.type!=='slime');
 if(kind==='story-build')s.materials={wood:24,stone:12,crystal:0};
 if(kind==='story-nest'){const result=buildBlueprint(s,'family',19,18);if(!result.ok)throw Error(result.message);}
}
