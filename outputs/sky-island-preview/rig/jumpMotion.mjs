// Retired player mechanic. Keep the renderer contract for old scene modules,
// but no caller (including old keyboard hooks) can activate a hop or dodge.
// Sword flight and creature leaps are separate mechanics and stay unchanged.
export function createJumpMotion(){
 return Object.freeze({start:()=>false,step(){},reset(){},active:false,ready:false,height:0,dodging:false});
}
