import {caveSight} from '../cave/caveEngine.mjs';

// Outdoor mazes share collision/LOS with the caves, but not their darkness.
export const REALM_PATH_SIGHT_RADIUS=6.25;
export const REALM_TRAIL_STEP_LIMIT=3;
export const REALM_FOG_LIGHTING=Object.freeze({
 'mist-trail':Object.freeze({color:'#294637',unvisitedOpacity:.70,visitedOpacity:.14,edgeBlur:12}),
 'waterfall-garden':Object.freeze({color:'#33595b',unvisitedOpacity:.66,visitedOpacity:.12,edgeBlur:12}),
 'sky-seals':Object.freeze({color:'#303b3e',unvisitedOpacity:.87,visitedOpacity:.32,edgeBlur:8}),
});
const defaultLighting=REALM_FOG_LIGHTING['sky-seals'];
const fogKeys=new WeakMap();
const tileIndexes=new WeakMap(),bucketSize=4;
function indexFor(layout){
 const existing=tileIndexes.get(layout);if(existing?.tiles===layout.tiles)return existing;
 const buckets=new Map(),bounds={minX:Infinity,maxX:-Infinity,minY:Infinity,maxY:-Infinity};layout.tiles.forEach((tile,order)=>{const x=Math.floor(tile.x/bucketSize),y=Math.floor(tile.y/bucketSize),key=`${x},${y}`;bounds.minX=Math.min(bounds.minX,x);bounds.maxX=Math.max(bounds.maxX,x);bounds.minY=Math.min(bounds.minY,y);bounds.maxY=Math.max(bounds.maxY,y);if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push({tile,order,key:`${tile.x},${tile.y}`});});
 const index={tiles:layout.tiles,buckets,bounds};tileIndexes.set(layout,index);return index;
}
function nearbyEntries(index,minX,maxX,minY,maxY){
 const result=[];
 for(let x=Math.max(index.bounds.minX,Math.floor(minX/bucketSize));x<=Math.min(index.bounds.maxX,Math.floor(maxX/bucketSize));x++)for(let y=Math.max(index.bounds.minY,Math.floor(minY/bucketSize));y<=Math.min(index.bounds.maxY,Math.floor(maxY/bucketSize));y++){
  for(const entry of index.buckets.get(`${x},${y}`)||[])if(entry.tile.x>=minX&&entry.tile.x<=maxX&&entry.tile.y>=minY&&entry.tile.y<=maxY)result.push(entry);
 }
 return result;
}
export function visibleRealmTiles(run,radius=REALM_PATH_SIGHT_RADIUS){
 if(!(radius>=0))return [];
 // Query only nearby immutable floor cells; collision/line-of-sight still uses
 // the engine's exact authored map and the hero's current (unrounded) position.
 if(!Number.isFinite(radius)||!Number.isFinite(run.hero.x)||!Number.isFinite(run.hero.y))return run.layout.tiles.filter(p=>Math.hypot(p.x-run.hero.x,p.y-run.hero.y)<=radius&&caveSight(run.hero,p,run.layout));
 const index=indexFor(run.layout);
 return nearbyEntries(index,run.hero.x-radius,run.hero.x+radius,run.hero.y-radius,run.hero.y+radius)
  .filter(({tile})=>Math.hypot(tile.x-run.hero.x,tile.y-run.hero.y)<=radius&&caveSight(run.hero,tile,run.layout))
  .sort((a,b)=>a.order-b.order).map(entry=>entry.tile);
}
function viewportEntries(run,point,scale,width,height){
 // Invert the current isometric projection so previously visited routes are
 // queried from screen-local buckets, not by scanning the whole maze each frame.
 const origin=point(0,0),px=point(1,0),py=point(0,1),a=px.x-origin.x,b=py.x-origin.x,d=px.y-origin.y,e=py.y-origin.y,det=a*e-b*d;
 if(!Number.isFinite(det)||Math.abs(det)<.0001)return [];
 const pad=120*scale,bounds=[];
 for(const x of [-pad,width+pad])for(const y of [-pad,height+pad]){const sx=x-origin.x,sy=y-origin.y;bounds.push({x:(e*sx-b*sy)/det,y:(a*sy-d*sx)/det});}
 return nearbyEntries(indexFor(run.layout),Math.floor(Math.min(...bounds.map(p=>p.x))),Math.ceil(Math.max(...bounds.map(p=>p.x))),Math.floor(Math.min(...bounds.map(p=>p.y))),Math.ceil(Math.max(...bounds.map(p=>p.y))));
}
// Keep the existing short-route helper available to callers; visual cues use a
// stricter visible prefix, never a straight arrow or an automatically solved maze.
export function trailSegment(run,route){if(!route.length)return [];return route.slice(0,8);}
export function visibleRealmTrail(run,route=run.path,limit=REALM_TRAIL_STEP_LIMIT){
 const result=[],count=Math.max(0,Math.min(REALM_TRAIL_STEP_LIMIT,Math.floor(limit)||0));let previous={x:Math.round(run.hero.x),y:Math.round(run.hero.y)};
 if(!Array.isArray(route))return result;
 for(let i=0;i<route.length&&result.length<count;i++){
  const p=route[i];if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y))break;
  const distance=Math.abs(p.x-previous.x)+Math.abs(p.y-previous.y);
  if(distance>1||!run.layout.floor.has(`${p.x},${p.y}`)||Math.hypot(p.x-run.hero.x,p.y-run.hero.y)>REALM_PATH_SIGHT_RADIUS||!caveSight(run.hero,p,run.layout))break;
  result.push(p);previous=p;
 }
 return result;
}
export function drawRealmTrail(c,run,point,scale){
 const steps=visibleRealmTrail(run);if(!steps.length)return 0;
 c.save();c.globalAlpha=.72;c.fillStyle='#f8d693';c.strokeStyle='#8a7044';c.lineWidth=scale;
 for(const p of steps){const q=point(p.x,p.y),r=5*scale;c.beginPath();c.moveTo(q.x,q.y-r*.55);c.lineTo(q.x+r,q.y);c.lineTo(q.x,q.y+r*.55);c.lineTo(q.x-r,q.y);c.closePath();c.fill();c.stroke();}
 c.restore();return steps.length;
}
export function drawRealmFog(c,layer,run,point,scale,width,height){
 const lighting=REALM_FOG_LIGHTING[run.layout.id]||defaultLighting,key=[run.layout.id,Math.round(run.hero.x*4),Math.round(run.hero.y*4),run.discovered.size,width,height,scale].join(':'),cached=fogKeys.get(layer);
 if(cached?.run===run&&cached.layout===run.layout&&cached.discovered===run.discovered&&cached.key===key){c.drawImage(layer,0,0,width,height);return;}
 fogKeys.set(layer,{run,layout:run.layout,discovered:run.discovered,key});
 if(layer.width!==Math.ceil(width)||layer.height!==Math.ceil(height)){layer.width=Math.ceil(width);layer.height=Math.ceil(height);}
 const f=layer.getContext('2d');f.clearRect(0,0,width,height);f.fillStyle=lighting.color;f.globalAlpha=lighting.unvisitedOpacity;f.fillRect(0,0,width,height);f.globalAlpha=1;f.globalCompositeOperation='destination-out';
 const diamond=p=>{const q=point(p.x,p.y);if(q.x<-80*scale||q.x>width+80*scale||q.y<-60*scale||q.y>height+120*scale)return;f.moveTo(q.x,q.y-21*scale);f.lineTo(q.x+39*scale,q.y);f.lineTo(q.x,q.y+21*scale);f.lineTo(q.x-39*scale,q.y);f.closePath();};
 f.beginPath();for(const {tile,key}of viewportEntries(run,point,scale,width,height))if(run.discovered.has(key))diamond(tile);f.globalAlpha=1-lighting.visitedOpacity/lighting.unvisitedOpacity;f.fill();
 // One softly blurred fill, not one filtered draw per floor tile. Only the
 // wall-occluded local path opens up; no unrestricted radial cutout reveals turns.
 f.beginPath();for(const p of visibleRealmTiles(run)){diamond(p);const q=point(p.x,p.y);f.rect(q.x-32*scale,q.y-105*scale,64*scale,105*scale);}f.globalAlpha=1;f.filter=`blur(${lighting.edgeBlur}px)`;f.fill();f.filter='none';
 f.globalCompositeOperation='source-over';c.drawImage(layer,0,0,width,height);
}
