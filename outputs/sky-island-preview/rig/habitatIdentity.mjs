// Explicit regional rosters. No extra population, reward or save namespace.
export const HABITAT_THEMES=Object.freeze([
 {id:'forest',name:'Bamboo Woods',spot:[34,10],kinds:['bamboo-beetle','bramble-boar']},
 {id:'lake',name:'Pond Path',spot:[18,32],kinds:['reed-toad','scarlet-dragonfly']},
 {id:'hills',name:'Rock Hill',spot:[58,27],kinds:['quartz-crab','rockback-lizard']},
 {id:'wood',name:'Deep Woods',spot:[37,52],kinds:['bramble-boar','lantern-moth']},
 {id:'east',name:'East Cliffs',spot:[83,43],kinds:['rockback-lizard','thunder-hawk']},
 {id:'valley',name:'Sunny Valley',spot:[65,76],kinds:['reed-toad','scarlet-dragonfly','frosthorn-fawn']},
]);
export function updateHabitatResident(o,kind,def){
 if(o.kind===kind)return false;
 // A wounded actor must not gain HP during the update; dead actors remain dead.
 Object.assign(o,{kind,maxHp:def.hp,hp:Math.min(Math.max(0,o.hp||0),def.hp),intent:null,windup:0,dash:null});
 return true;
}
