// Authored cut of original procedural forest sites. A cleared actor stays in
// saved checkpoints but no longer renders, blocks the path, or yields wood.
// Starter trees, landmarks and player-planted decor are outside this list.
const clearedSites=[
 // First Blue-Flower Trail / pond / waterfall pass.
 [38,21],[21,39],[20,41],[28,34],[34,31],[41,26],
 [32,37],[38,34],[46,27],[29,45],[44,33],[43,35],
 [34,46],[32,50],[40,43],[39,45],[44,46],
 [52,39],[37,59],[40,56],[47,51],[55,44],[45,57],
 [53,50],[46,59],[58,49],[56,55],[63,50],[61,56],[50,73],
 // Second pass: open the paths in and around the pond, trail and waterfall.
 [39,19],[37,23],[35,29],[45,29],[29,32],[39,32],[49,32],[22,37],
 [57,38],[31,39],[41,41],[61,41],[38,49],[27,51],[55,57],
 // Forest / Snow Gate / Ruins approaches and the Moon Lake to south path.
 [27,10],[37,10],[21,11],[22,22],[26,25],[21,26],[14,44],[19,45],[22,50],[26,53],
 // Highlands and Crystal Cave; leave scattered trees on both sides.
 [41,13],[51,13],[46,14],[56,14],[59,19],[63,22],[47,25],[57,25],[62,26],[56,27],
 // East Reach, Big Rock Cave approach and lower valley.
 [94,31],[89,32],[79,34],[63,37],[64,37],[82,50],[75,68],[45,74],[40,75],
];
const clearedTrees=new Map(clearedSites.map(([x,y])=>[`forest-${x}-${y}`,{x,y}]));

export function isClearedMeadowTree(object){
 if(object?.type!=='tree')return false;
 const original=clearedTrees.get(object.id);
 return !!original&&object.x===original.x&&object.y===original.y;
}
export const isLiveIslandObject=object=>object.hp>0&&!isClearedMeadowTree(object);
