import {eligibleElite} from './eliteRespawn.mjs';

// Explicit scenery-tour fixture only. Exercises the real legacy-return timer;
// it never loads a slot, grants rewards, or changes production cooldowns.
export function seedEliteRespawnPreview(s){
 s.creative=false;s.hero={x:7,y:9};s.fox={x:6,y:10};
 for(const o of s.objects)if(eligibleElite(o)){
  o.hp=0;o.fade=0;o.intent=null;o.windup=0;o.dash=null;
  delete o.eliteRespawnRemaining;
 }
}
