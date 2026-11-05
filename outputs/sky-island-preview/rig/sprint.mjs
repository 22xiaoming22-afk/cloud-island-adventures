export function sprintState(){return {energy:100,delay:0,exhausted:false};}
// Compatibility for older scene callers; running is no longer a player action.
export function stepSprint(){return false;}
export function mountSprint(){
 return {state:sprintState(),selected:()=>false,release(){},update(){}};
}
