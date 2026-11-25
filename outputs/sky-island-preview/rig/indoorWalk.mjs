import {blockedInside, homestead, insideRoute} from '../homestead.mjs';
import {locomotionFacing} from './directionalLocomotion.mjs';

const directions = {
  arrowup: [0,-1], w: [0,-1], arrowdown: [0,1], s: [0,1],
  arrowleft: [-1,0], a: [-1,0], arrowright: [1,0], d: [1,0]
};

export function mountIndoorWalk(dialog, getState, sendHome, paused, save, floorView, active, atBoundary) {
  const keys = new Set();
  let room, tile, target, segment, path = [], pending = null;
  let facing = 'front', face = 1, stride = 0;

  function reset() {
    room = null;
    pending = null;
    segment = null;
    path = [];
    keys.clear();
    face = 1;
    facing = 'front';
    stride = 0;
  }

  function synchronize() {
    const state = getState(), location = homestead(state).location;
    if (!location) {
      if (room) reset();
      return;
    }
    const key = JSON.stringify([location.kind, location.id, location.floor]);
    if (key !== room) {
      reset();
      room = key;
      tile = {x: location.x, y: location.y};
      target = tile;
    } else if (sendHome && !pending && (target.x !== location.x || target.y !== location.y)) {
      // If the server redirects or rejects a step, finish the current step
      // before taking the new path around furniture.
      target = {x: location.x, y: location.y};
      path = insideRoute(state, target.x, target.y, segment?.to || tile);
      if (!segment && !path.length) tile = target;
    }
    return location;
  }

  function walk(x, y, failed) {
    const location = synchronize();
    if (!location || paused()) return false;
    if (pending) return false;
    const state = getState();
    const next = insideRoute(state, x, y, segment?.to || tile);
    if (!next.length || (sendHome && !insideRoute(state, x, y, location).length)) return false;
    path = next;
    target = {x, y};
    if (sendHome) {
      // Start the animation now. Only a successful response updates the save.
      const request = pending = {};
      const finish = ok => {
        if (pending !== request) return;
        pending = null;
        synchronize();
        if (!ok) failed?.();
      };
      void sendHome({kind:'home_walk', x, y}).then(finish, () => finish(false));
    }
    return true;
  }

  function steer() {
    if (!keys.size || segment || path.length || pending) return;
    let sx = 0, sy = 0;
    for (const key of keys) {
      sx += directions[key][0];
      sy += directions[key][1];
    }
    // Pick the adjacent cell whose on-screen vector best fits the pressed key.
    const view=floorView();
    let dx=Math.sign(Math.sign(sx)+Math.sign(sy)),dy=Math.sign(Math.sign(sy)-Math.sign(sx));
    if(view && (sx||sy)){
      const start=view(tile.x,tile.y);let best=-Infinity;
      for(const [x,y] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]){
        const end=view(tile.x+x,tile.y+y),vx=end.x-start.x,vy=end.y-start.y;
        const score=(vx*sx+vy*sy)/Math.hypot(vx,vy);
        if(score>best){best=score;dx=x;dy=y;}
      }
    }
    if (!dx && !dy) return;
    const x = tile.x + dx, y = tile.y + dy, state = getState();
    if(atBoundary(tile,x,y))return;
    if (blockedInside(state,x,y) || (dx && dy &&
        (blockedInside(state,x,tile.y) || blockedInside(state,tile.x,y)))) return;
    walk(x,y);
  }

  function frame(now) {
    const location = synchronize(), state = getState();
    if (!location) return {...tile, moving:false, face, facing, stride};
    steer();
    if (!segment && path.length) {
      let to = path.shift();
      // Cut a clear corner only when both bordering tiles are walkable.
      const next = path[0];
      if (next && Math.abs(next.x-tile.x) === 1 && Math.abs(next.y-tile.y) === 1 &&
          !blockedInside(state,next.x,tile.y) && !blockedInside(state,tile.x,next.y)) to = path.shift();
      if (blockedInside(state,to.x,to.y)) path = [];
      else {
        const dx = to.x-tile.x, dy = to.y-tile.y;
        const view=floorView(),length=Math.hypot(dx,dy);
        let duration=230*length, travel=length*3;
        if(view){
          const start=view(tile.x,tile.y),end=view(to.x,to.y);
          const sx=end.x-start.x,sy=end.y-start.y;
          facing=Math.abs(sx)>Math.abs(sy)?(sx<0?'left':'right'):(sy<0?'back':'front');
          if(facing==='left'||facing==='right')face=Math.sign(sx);
          const pixels=Math.hypot(sx,sy);
          duration=pixels/(.15+.05*to.y/4);
          travel=pixels/16;
        }else{
          facing = locomotionFacing(dx,dy,facing);
          face = Math.sign(dx-dy) || face;
        }
        segment = {to,start:now,duration,travel};
      }
    }
    if (!segment) return {...tile, moving:false, face, facing, stride};
    const {to,start,duration,travel}=segment;
    const t = Math.min(1, (now-start)/duration);
    const pose = {x:tile.x+(to.x-tile.x)*t, y:tile.y+(to.y-tile.y)*t,
      moving:true, face, facing, stride:stride+t*travel};
    if (t === 1) {
      tile = to;
      stride = pose.stride;
      segment = null;
      if (!sendHome) {
        Object.assign(location,tile);
        if (!path.length) save();
      }
    }
    return pose;
  }

  dialog.addEventListener('keydown', event => {
    const key = event.key.toLowerCase();
    if (!active() || !Object.hasOwn(directions,key) || event.altKey || event.ctrlKey || event.metaKey ||
        event.target.closest('input,select,textarea,[contenteditable=true]') || !synchronize()) return;
    event.preventDefault();
    keys.add(key);
    steer();
  });
  window.addEventListener('keyup', event => keys.delete(event.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());
  document.addEventListener('visibilitychange', () => { if (document.hidden) keys.clear(); });
  dialog.addEventListener('close', reset);
  return {frame, walk, reset, isPending:()=>pending!==null};
}
