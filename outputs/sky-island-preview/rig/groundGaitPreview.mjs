// A save-free engine scene, not an alternative gameplay animation loop.
// The normal island movement, facing, combat and rendering update these actors.
export function seedGroundGaitPreview(s){
 s.hero={x:18,y:18};s.fox={x:17,y:18};s.creative=true;
 s.loadout={outfit:'cloud-robes'};s.weapon='practice';
 s.objects=['rockback-lizard','bamboo-beetle','frosthorn-fawn'].map((kind,i)=>{
  const x=20+i*1.7,y=18+i*1.1;
  return{id:'ground-gait-preview-'+i,type:'slime',kind,x,y,home:{x,y},hp:30,maxHp:30,phase:i,rest:0,facing:-1};
 });
}
import {caveSight} from '../cave/caveEngine.mjs';
// In explicit unsaved QA tours only, start on a real reachable floor tile near
// the ground actor. The normal maze engine still owns chase, hit and idle state.
export function previewGroundApproach(run){
 const groundKinds=['rockback-lizard','bamboo-beetle','frosthorn-fawn'];
 const enemy=run.enemies.find(e=>groundKinds.includes(e.kind))||run.enemies[0];
 if(!enemy)return;
 const spot=run.layout.tiles.find(p=>{const d=Math.hypot(p.x-enemy.x,p.y-enemy.y);return d>=2.8&&d<=3.2&&caveSight(enemy,p,run.layout);});
 if(spot)run.hero={...spot};
}
