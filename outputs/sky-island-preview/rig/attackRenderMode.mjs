export const ONLINE_GROUND_SWING_SECONDS=.7;

// A collision can briefly report no movement even with a direction held.
// Once a swing uses the walking rig, keep it for that swing. Otherwise a
// different whole-body painting can flash on every stop at a cave wall.
export function createAttackRenderMode(){
 const swings=new WeakMap();
 return function useMovingRig(canvas,attack,moving){
  if(!(attack>0)){swings.delete(canvas);return moving;}
  const previous=swings.get(canvas),fresh=!previous||attack>previous.attack+.015;
  const useRig=!!moving||(!fresh&&previous.useRig);
  swings.set(canvas,{attack,useRig});return useRig;
 };
}
