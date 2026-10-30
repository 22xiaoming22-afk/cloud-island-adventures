// One canonical identity for the visible NPC, popup portrait and voice role.
export const REALM_FRIENDS:Record<string,{id:string;name:string;image:string;sheet:string}>={
 'mist-trail':{id:'realm-cloud-pup',name:'Cloud Pup',image:'/assets/cultivation/cloud-pup.png',sheet:'/assets/cultivation/cloud-pup-motion-v1.png'},
 'waterfall-garden':{id:'realm-moss-raccoon',name:'Moss Raccoon',image:'/assets/cultivation/moss-raccoon-v1.png',sheet:'/assets/cultivation/moss-raccoon-motion-v1.png'},
 'sky-seals':{id:'realm-jade-pangolin',name:'Jade Pangolin',image:'/assets/cultivation/jade-pangolin-v1.png',sheet:'/assets/cultivation/jade-pangolin-motion-v1.png'},
};
export const REALM_GEAR=[
 {id:'mist-flower-sword',name:'Flower Sword',type:'weapon',image:'/assets/cultivation/realm-mistblade-v1.png',description:'Every 5th hit does 1 extra damage.',source:'mist-trail',style:'jade'},
 {id:'waterfall-jade-armor',name:'Water Armor',type:'armor',image:'/assets/cultivation/realm-waterward-v1.png',description:'Blocks 1 hit for every 5 hits taken.',source:'waterfall-garden',style:'pearl'},
 {id:'sky-seal-sword',name:'Star Sword',type:'weapon',image:'/assets/cultivation/realm-skyblade-v1.png',description:'Every 5th hit does 1 extra damage. Makes a gold spark.',source:'sky-seals',style:'star'},
] as const;
export const REALMS=[
 {id:'mist-trail',name:'Blue Flower Woods',floor:'/assets/cultivation/realm-forest-floor-v1.png',scene:'/assets/cultivation/explore-forest-v1.png',color:'#35584a',rooms:[[2,15,8,18],[6,11,9,16],[6,11,14,13],[11,7,14,12],[11,7,20,9],[17,3,21,8]],goals:[{x:7,y:13},{x:13,y:9},{x:19,y:5}],enemies:[{x:9,y:12},{x:15,y:8}],enemyKinds:['mist-bat','bamboo-beetle'],steps:['Follow the blue flowers.','Find the footprints near the old tree.','Find the little Cloud Pup.'],buttons:['Follow the flowers','Look for footprints','Help Cloud Pup'],reward:'mist-flower-sword'},
 {id:'waterfall-garden',name:'Waterfall Garden',floor:'/assets/cultivation/realm-water-floor-v1.png',scene:'/assets/cultivation/explore-waterfall-v1.png',color:'#476e70',rooms:[[2,15,8,18],[6,11,10,17],[8,10,19,13],[16,4,20,13],[9,5,18,7],[8,5,11,11]],goals:[{x:9,y:12},{x:18,y:6}],enemies:[{x:11,y:11},{x:16,y:7}],enemyKinds:['scarlet-dragonfly','rockback-lizard'],steps:['Fill the jug at the shallow water.','Water the garden behind the falls.'],buttons:['Fill the jug','Water the garden'],reward:'waterfall-jade-armor'},
 {id:'sky-seals',name:'Star Room',floor:'/assets/cultivation/realm-ruins-floor-v1.png',scene:'/assets/cultivation/explore-ruins-v1.png',color:'#67675b',rooms:[[2,15,8,18],[6,12,11,16],[8,9,16,13],[13,5,20,11],[17,3,22,7]],goals:[{x:8,y:13},{x:14,y:10},{x:19,y:5}],enemies:[{x:11,y:11},{x:17,y:7}],enemyKinds:['thunder-hawk','rockback-lizard'],steps:['Touch the sun stone.','Find and touch the moon stone.','Touch the star stone to open the chest.'],buttons:['Touch Sun','Touch Moon','Touch Star'],reward:'sky-seal-sword'},
];
// Small authored mazes: narrow turns, one loop, and a few short dead ends.
// Quest IDs and step counts stay unchanged so existing treasure progress loads.
const MAZES=[
 {id:'mist-trail',rooms:[[2,15,6,19],[5,16,11,18],[9,7,11,18],[9,7,25,9],[23,8,25,23],[24,21,34,23],[32,4,34,22],[30,3,36,7],[13,8,15,15],[14,13,20,15],[19,8,21,14],[6,18,8,26],[4,24,9,28]],goals:[{x:10,y:8},{x:24,y:21},{x:33,y:5}],enemies:[{x:20,y:8},{x:33,y:16}]},
 {id:'waterfall-garden',rooms:[[2,15,6,19],[5,16,10,18],[8,17,10,31],[8,29,25,31],[23,17,25,30],[15,17,24,19],[15,6,17,18],[16,6,33,8],[31,7,33,16],[29,13,36,17],[24,21,31,23],[29,22,31,27],[27,25,33,28],[9,16,16,18]],goals:[{x:9,y:30},{x:32,y:15}],enemies:[{x:20,y:30},{x:28,y:7}]},
 {id:'sky-seals',rooms:[[2,15,6,19],[5,16,13,18],[11,3,13,17],[12,3,25,5],[23,4,25,15],[24,13,36,15],[34,14,36,31],[23,29,35,31],[23,21,25,30],[21,20,27,24],[12,10,19,12],[17,8,24,10],[17,9,19,11],[34,18,40,20],[38,18,41,23]],goals:[{x:12,y:4},{x:35,y:14},{x:24,y:22}],enemies:[{x:24,y:9},{x:35,y:25}]},
];
for(const maze of MAZES){const realm=REALMS.find(r=>r.id===maze.id);if(realm)Object.assign(realm,maze);}
const forest=REALMS.find(r=>r.id==='mist-trail');if(forest){forest.steps=['Help Cloud Pup follow the blue flowers.','Find the footprints near the old tree.','Bring Cloud Pup to the safe grove.'];forest.buttons=['Follow the flowers','Look for footprints','Reach the safe grove'];}
