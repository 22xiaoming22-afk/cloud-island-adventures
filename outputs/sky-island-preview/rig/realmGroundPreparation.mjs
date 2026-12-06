import {realmGroundBounds,fadeFloorEdges} from './realmGroundBounds.mjs';
import {drawCaveGround} from '../cave/caveArt.mjs';

// Build an unchanged floor in bounded batches. The private layer is never
// returned as drawable content until every authored tile and edge is complete.
export function createRealmGroundWork(tiles,image,makeCanvas=()=>document.createElement('canvas')){
 const bounds=realmGroundBounds(tiles),layer=makeCanvas();layer.width=bounds.width;layer.height=bounds.height;
 const context=layer.getContext('2d'),origin={x:bounds.originX,y:bounds.originY};
 let cursor=0,started=false,finished=false,batches=0;
 function step(limit=16){
  if(finished)return true;
  if(!started){
   started=true;
   if(image?.naturalWidth){const pattern=context.createPattern(image,'repeat');if(pattern){pattern.setTransform({a:.5,b:0,c:0,d:.5,e:origin.x-1900,f:origin.y-340});context.fillStyle=pattern;context.fillRect(0,0,layer.width,layer.height);}}
   context.fillStyle='#102b3344';context.fillRect(0,0,layer.width,layer.height);
  }
  const end=Math.min(tiles.length,cursor+Math.max(1,Math.min(32,Math.floor(limit)||16)));
  for(;cursor<end;cursor++){const tile=tiles[cursor];drawCaveGround(context,image,{x:origin.x+(tile.x-tile.y)*36,y:origin.y+(tile.x+tile.y)*19},1,tile.x,tile.y);}
  batches++;if(cursor===tiles.length){fadeFloorEdges(context,layer.width,layer.height);finished=true;}
  return finished;
 }
 return{step,result:()=>finished?{layer,origin}:null,stats:()=>({completed:cursor,total:tiles.length,batches,pixels:layer.width*layer.height,ready:finished})};
}

export function prepareRealmGround(work,{schedule=callback=>requestAnimationFrame(callback),cancel=id=>cancelAnimationFrame(id),signal,onProgress}={}){
 return new Promise((resolve,reject)=>{
  let scheduled=null,settled=false;
  const finish=(result,error)=>{if(settled)return;settled=true;if(scheduled!==null)cancel(scheduled);signal?.removeEventListener('abort',abort);if(error)reject(error);else resolve(result);};
  const abort=()=>finish(null);
  function batch(){scheduled=null;if(signal?.aborted){finish(null);return;}try{const done=work.step();if(onProgress){const {completed,total}=work.stats();onProgress(total?completed/total:1);}if(done)finish(work.result());else scheduled=schedule(batch);}catch(error){finish(null,error);}}
  if(signal?.aborted){finish(null);return;}signal?.addEventListener('abort',abort,{once:true});scheduled=schedule(batch);
 });
}
