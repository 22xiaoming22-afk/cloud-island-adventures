// Populate the SAME bounded sceneryCell cache used by the live renderer.
// Prepare walking/turning frames too, not just the initial idle painting.
export async function prepareSceneSprites(art,draw,yieldWork=()=>new Promise(r=>setTimeout(r,0))){
 const started=performance.now(),skipped=[];let cells=0;
 for(const [name,cols,rows,sizes]of [['creatures',4,3,[100,180]],['foxWalk',4,2,[76]],['props',3,3,[100,180]]]){
  if(!art[name]){skipped.push(name);continue;}
  for(const size of sizes)for(let frame=0;frame<cols*rows;frame++){
   draw(art[name],frame,cols,rows,{x:-10000,y:-10000},size);cells++;await yieldWork();
  }
 }
 return{cells,skipped,milliseconds:+(performance.now()-started).toFixed(1)};
}
