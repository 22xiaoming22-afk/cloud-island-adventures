import {caveStep} from '../cave/caveEngine.mjs';
// The old extra argument is intentionally ignored: Shift cannot boost speed.
export function stepRealmMovement(run,_energy,dt,weapon,input){
 run.running=false;caveStep(run,dt,weapon,input);return false;
}
