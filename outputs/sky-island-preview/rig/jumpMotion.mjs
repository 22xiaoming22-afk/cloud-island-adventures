// A short ground hop: position/collision remain on the current walkable tiles.
// Jumping can dodge a timed hit, but never crosses a wall or an island edge.
export function createJumpMotion({duration=.62,cooldown=.42,height=30}={}){
 let elapsed=duration,rest=0;
 return {
  start(){if(elapsed<duration||rest>0)return false;elapsed=0;rest=duration+cooldown;return true;},
  step(dt){if(!Number.isFinite(dt)||dt<=0)return;elapsed=Math.min(duration,elapsed+dt);rest=Math.max(0,rest-dt);if(rest<1e-6)rest=0;},
  reset(){elapsed=duration;rest=0;},
  get active(){return elapsed<duration;},
  get ready(){return elapsed>=duration&&rest<=0;},
  get height(){return elapsed>=duration?0:Math.sin(Math.PI*elapsed/duration)*height;},
  get dodging(){const phase=elapsed/duration;return phase>=.24&&phase<=.76;},
 };
}
