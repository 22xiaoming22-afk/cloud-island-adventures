// Rescue progress is authoritative across visits; never change the child's rewards.
export function caveRescueFinished(progress,id){return Array.isArray(progress?.rescued)&&progress.rescued.includes(id);}
export function settleRescuedCave(run,progress,id){
 if(!run||!caveRescueFinished(progress,id))return false;
 if(run.enemies.length)run.enemies=[];if(run.shots.length)run.shots=[];run.target=null;if(run.events.length)run.events=[];
 return true;
}
