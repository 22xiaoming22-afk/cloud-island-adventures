import {buildBlueprint} from '../building.mjs';
import {homes,enterHome} from '../homestead.mjs';
// Called only in the existing no-save scenery tour, never in a child's slot.
export function seedHomeRecoveryPreview(s){
 s.objects=[];s.tiles.clear();buildBlueprint(s,'family',19,18);
 const home=homes(s)[0];if(!home)throw Error('Recovery preview needs a real house');
 s.hero={x:home.x,y:home.y};s.fox={...s.hero};s.hp=1;
 const error=enterHome(s,home.id);if(error)throw Error(error);
}
