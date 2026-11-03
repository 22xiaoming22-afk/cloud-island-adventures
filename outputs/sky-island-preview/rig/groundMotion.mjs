// Bounded visual prediction. The command journal, rewards and authoritative
// position are separate. Unacknowledged tiles are never a source of rewards.
export function createGroundMotion({start,blocked,animate}){
 let base={x:Math.round(start.x),y:Math.round(start.y)},queue=[],due=0,retryAt=0,flight=null;
 const end=()=>queue.at(-1)?.end||base;
 const pos=p=>({x:p.x,y:p.y});
 const same=(a,b)=>a.x===b.x&&a.y===b.y;
 function clear(p){queue=[];base=pos(p);flight=null;retryAt=0;}
 return {end,pending:()=>queue.length,active:()=>!!flight,
  predict(dx,dy,ms){
   if(queue.length>=6||ms<due||!Number.isInteger(dx)||!Number.isInteger(dy)||Math.abs(dx)+Math.abs(dy)!==1)return false;
   const p=end(),next={x:p.x+dx,y:p.y+dy};if(blocked(next.x,next.y))return false;
   queue.push({end:next,dir:dx===1?'E':dx===-1?'W':dy===1?'S':'N',ms});animate(next);due=ms+310;return true;
  },next(ms,flush){
   if(flight||!queue.length||ms<retryAt||(!flush&&queue.length<3&&ms-queue[0].ms<650))return null;
   const n=Math.min(4,queue.length);flight={n,end:queue[n-1].end};
   return {kind:'walk_path',fromX:base.x,fromY:base.y,dirs:queue.slice(0,n).map(i=>i.dir).join('')};
  },ack(p){
   if(!flight||!same(flight.end,p)){clear(p);return false;}
   queue.splice(0,flight.n);flight=null;base=pos(p);return true;
  },cooldown(ms){flight=null;retryAt=ms+320;},clear};
}
