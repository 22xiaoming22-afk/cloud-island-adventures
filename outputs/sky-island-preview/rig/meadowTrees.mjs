// Only original procedural trees in the Blue-Flower Trail / big pond /
// Waterfall Garden view. Leave the saved actors in place so old checkpoints
// do not need a migration; player-planted decor lives separately in tiles.
const clearedSites=[
 [38,21],[21,39],[20,41],[28,34],[34,31],[41,26],
 [32,37],[38,34],[46,27],[29,45],[44,33],[43,35],
 [34,46],[32,50],[40,43],[39,45],[44,46],
 [52,39],[37,59],[40,56],[47,51],[55,44],[45,57],
 [53,50],[46,59],[58,49],[56,55],[63,50],[61,56],[50,73],
];
const clearedTrees=new Map(clearedSites.map(([x,y])=>[`forest-${x}-${y}`,{x,y}]));

export function isClearedMeadowTree(object){
 if(object?.type!=='tree')return false;
 const original=clearedTrees.get(object.id);
 return !!original&&object.x===original.x&&object.y===original.y;
}
export const isLiveIslandObject=object=>object.hp>0&&!isClearedMeadowTree(object);
