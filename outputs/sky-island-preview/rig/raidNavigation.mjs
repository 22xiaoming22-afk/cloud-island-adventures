// One reverse distance field is shared by every raider. Routes are transient:
// only the cell a raider is already approaching travels with the actor.
import {structureBlocks} from './fortifications.mjs';
import {isLiveIslandObject} from './meadowTrees.mjs';
const fields=new WeakMap();
export const raidBarrier=(tile,damage=0)=>!!tile&&(tile.wall!==undefined||!!tile.gate||!!tile.tower||!!tile.frost)&&damage<12;
class Heap{
 items=[];
 push(value){const a=this.items;a.push(value);let i=a.length-1;while(i>0){const p=(i-1)>>1;if(a[p].cost<=value.cost)break;a[i]=a[p];i=p;}a[i]=value;}
 pop(){const a=this.items,first=a[0],last=a.pop();if(a.length){let i=0;while(i*2+1<a.length){let child=i*2+1;if(child+1<a.length&&a[child+1].cost<a[child].cost)child++;if(a[child].cost>=last.cost)break;a[i]=a[child];i=child;}a[i]=last;}return first;}
}
export function createRaidNavigator({width,height,land,water,scenery}){
 const cell=(x,y)=>y*width+x,key=(x,y)=>`${x},${y}`,breachCost=width*height+1;
 function field(s,d){
  // Damage only invalidates the field when a barrier actually falls.
  const occupied=s.objects.filter(o=>o.type!=='slime'&&isLiveIslandObject(o)).map(o=>cell(Math.round(o.x),Math.round(o.y)));
  for(const p of scenery(s))occupied.push(cell(p.x,p.y));
  const signature=occupied.join(',')+'|'+[...s.tiles].map(([k,t])=>`${k}:${t.floor?1:0}:${structureBlocks(s,k,d.damage.get(k)||0)?1:0}`).join(';');
  let f=fields.get(s);if(f?.signature===signature)return f;
  const n=width*height,solid=new Set(occupied),cost=new Float64Array(n).fill(Infinity),next=new Int32Array(n).fill(-1),walls=new Uint8Array(n),valid=new Uint8Array(n);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){const id=cell(x,y),k=key(x,y),t=s.tiles.get(k);valid[id]=land(x,y)&&(!water(x,y)||!!t?.floor)&&!solid.has(id)?1:0;walls[id]=structureBlocks(s,k,d.damage.get(k)||0)?1:0;}
  const goal=cell(7,7),heap=new Heap();if(valid[goal]){cost[goal]=0;heap.push({id:goal,cost:0});}
  while(heap.items.length){const a=heap.pop();if(a.cost!==cost[a.id])continue;const x=a.id%width,y=Math.floor(a.id/width);
   for(const[dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy;if(nx<0||nx>=width||ny<0||ny>=height)continue;const id=cell(nx,ny);if(!valid[id])continue;
    // Every walkable route is cheaper than breaking even one barrier.
    const candidate=a.cost+1+(walls[a.id]?breachCost:0);if(candidate>=cost[id])continue;cost[id]=candidate;next[id]=a.id;heap.push({id,cost:candidate});
   }
  }
  f={signature,cost,next,walls,valid,version:(f?.version||0)+1};fields.set(s,f);return f;
 }
 return {
  prepare:field,
  spawn(s,d,preferred){const f=field(s,d);for(let r=0;r<15;r++)for(let dx=-r;dx<=r;dx++)for(let dy=-r;dy<=r;dy++){
   if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;const x=preferred.x+dx,y=preferred.y+dy;if(x<0||x>=width||y<0||y>=height||Math.hypot(x-7,y-7)<5)continue;
   const id=cell(x,y);if(f.valid[id]&&!f.walls[id]&&Number.isFinite(f.cost[id])&&!s.tiles.has(key(x,y))&&!s.objects.some(o=>Math.hypot(o.x-x,o.y-y)<.8&&isLiveIslandObject(o)))return{x,y};
  }return null;},
  intent(s,d,o,prepared){const f=prepared||field(s,d),x=Math.round(o.x),y=Math.round(o.y);if(x<0||x>=width||y<0||y>=height)return null;
   const current=cell(x,y);if(!Number.isFinite(f.cost[current]))return null;
   // Online ticks reconstruct actor objects. Keep heading toward the same cell
   // across ticks, but discard the step if a changed wall invalidates its route.
   let target=o.raidNextCell;
   if(target!==current&&target!==f.next[current])target=current;
   if(target===current&&Math.hypot(o.x-x,o.y-y)<.001&&f.next[current]>=0)target=f.next[current];
   if(!Number.isInteger(target)||target<0)target=current;
   o.raidNextCell=target;
   const tx=target%width,ty=Math.floor(target/width);
   const k=key(tx,ty);return{x:tx,y:ty,key:k,barrier:structureBlocks(s,k,d.damage.get(k)||0),version:f.version};
  },
 };
}
