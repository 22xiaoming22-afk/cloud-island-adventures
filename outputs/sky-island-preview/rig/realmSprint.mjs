import {caveStep} from '../cave/caveEngine.mjs';
import {stepSprint} from './sprint.mjs';
// Spend energy only on actual travel, not on walls or attack windups.
export function stepRealmMovement(run,energy,dt,weapon,input,wantsRun){
 const walking=run.moveSpeed,before={...run.hero};
 const requested=wantsRun&&!energy.exhausted&&energy.energy>0;
 run.moveSpeed=walking*(requested?1.65:1);
 try{caveStep(run,dt,weapon,input);}finally{run.moveSpeed=walking;}
 const moved=Math.hypot(run.hero.x-before.x,run.hero.y-before.y)>.0001;
 run.running=stepSprint(energy,dt,requested,moved);
 if(run.running)run.walk+=Math.min(.05,Math.max(0,dt))*7*.65;
 return run.running;
}
