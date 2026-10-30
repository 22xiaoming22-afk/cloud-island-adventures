import {maxHeroHp} from './rig/speakingHealth.mjs';
import {place,costs,key} from './world.mjs';
import {buildingSafetyChange} from './rig/buildingSafety.mjs';
import {buildingCapacityChange} from './rig/buildingCapacity.mjs';
const floors=(w,h)=>Array.from({length:w*h},(_,i)=>({x:i%w,y:Math.floor(i/w),tool:'floor'}));
function cottage(w,h){const parts=floors(w,h),door=Math.floor(w/2);for(let x=0;x<w;x++)for(let y=0;y<h;y++){if(x===door&&y===h-1){parts.push({x,y,tool:'gate'});continue;}for(const[match,rotation]of [[y===0,0],[x===0,1],[y===h-1,2],[x===w-1,3]])if(match)parts.push({x,y,tool:'wall',rotation});}for(let y=0;y<h;y++)for(let x=0;x<w;x++)parts.push({x,y,tool:'roof'});for(const x of [1,w-2])parts.push({x,y:0,tool:'window'});return parts;}
export const blueprints={
 cottage:{name:'Cozy cottage',parts:[...floors(2,3),{x:0,y:0,tool:'wall',rotation:0},{x:1,y:0,tool:'wall',rotation:0},{x:0,y:1,tool:'wall',rotation:1},{x:0,y:0,tool:'roof'},{x:1,y:0,tool:'roof'},{x:1,y:2,tool:'gate'},{x:0,y:2,tool:'lantern'}]},
 outpost:{name:'Guard post',parts:[...floors(2,2),{x:0,y:0,tool:'tower'},{x:1,y:0,tool:'frost'},{x:0,y:1,tool:'wall'},{x:1,y:1,tool:'gate'}]},
 camp:{name:'Garden camp',parts:[...floors(2,2),{x:0,y:0,tool:'garden'},{x:1,y:0,tool:'garden'},{x:0,y:1,tool:'lantern'},{x:1,y:1,tool:'campfire'}]},
 family:{name:'Family home',parts:cottage(4,4)},
 lodge:{name:'Forest lodge',parts:cottage(5,4)},
 studio:{name:'Garden studio',parts:cottage(4,5)},
 hall:{name:'Village hall',parts:cottage(6,5)},
 courtyard:{name:'Tower courtyard',parts:[...floors(5,5),...Array.from({length:5},(_,x)=>({x,y:0,tool:'wall'})),...Array.from({length:4},(_,i)=>({x:0,y:i+1,tool:'wall',rotation:1})),{x:4,y:1,tool:'tower'},{x:4,y:3,tool:'frost'},{x:2,y:4,tool:'gate'},{x:1,y:2,tool:'garden'},{x:2,y:2,tool:'campfire'}]},
};
export function blueprintParts(name,x,y,rotation=0){const plan=blueprints[name];if(!plan)return [];return plan.parts.map(p=>{let dx=p.x,dy=p.y;for(let i=0;i<rotation%4;i++)[dx,dy]=[-dy,dx];return{...p,x:x+dx,y:y+dy,rotation:((p.rotation||0)-rotation+4)%4};});}
// Family homes include a starter building kit. Included pieces cannot be
// dismantled into extra resources; paid floor pieces and the gate still refund.
function paidPart(name,p){return name!=='family'||p.tool==='gate'||(p.tool==='floor'&&p.x<2);}
export function blueprintCost(name){const total={wood:0,stone:0};for(const p of blueprints[name]?.parts||[])if(paidPart(name,p))for(const[m,n]of Object.entries(costs[p.tool]))total[m]=(total[m]||0)+n;return total;}
export function previewBlueprint(s,name,x,y,rotation=0){const parts=blueprintParts(name,x,y,rotation);if(!parts.length)return{ok:false,message:'Choose a blueprint.',parts:[]};const copy={...s,materials:{...s.materials},tiles:new Map([...s.tiles].map(([k,t])=>[k,{...t}])),freeParts:new Set(s.freeParts||[])};
 for(const [i,p] of parts.entries()){copy.creative=s.creative||!paidPart(name,blueprints[name].parts[i]);const message=place(copy,p.x,p.y,p.tool,p.rotation);if(!message.startsWith('Lovely!'))return{ok:false,message,parts};}copy.creative=s.creative;
 const reason=buildingCapacityChange(s,copy)||buildingSafetyChange(s,copy);if(reason)return{ok:false,message:reason,parts};
 return{ok:true,message:`${blueprints[name].name} is ready!`,parts,state:copy};}
export function buildBlueprint(s,name,x,y,rotation=0){const result=previewBlueprint(s,name,x,y,rotation);if(result.ok){s.tiles=result.state.tiles;s.materials=result.state.materials;s.freeParts=result.state.freeParts;s.built=result.state.built;s.fortifications=result.state.fortifications;}return result;}
export function stepHomes(s,dt){
 for(const[k,t]of s.tiles)if(t.garden)s.gardenTimers.set(k,Math.min(25,(s.gardenTimers.get(k)||0)+dt));
 const warm=[...s.tiles].some(([k,t])=>{const[x,y]=k.split(',').map(Number);return t.campfire&&Math.hypot(s.hero.x-x,s.hero.y-y)<2;});
 if(warm&&s.hp<maxHeroHp(s)){s.campfireTimer+=dt;if(s.campfireTimer>=3){s.hp=Math.min(maxHeroHp(s),s.hp+1);s.campfireTimer=0;}}else s.campfireTimer=0;
}
export function interactHome(s,x,y){const tile=s.tiles.get(key(x,y));if(!tile?.garden&&!tile?.campfire)return null;if(Math.hypot(s.hero.x-x,s.hero.y-y)>2)return 'Walk closer to use this.';
 if(tile.campfire)return s.hp<maxHeroHp(s)?'Rest by the fire. Your energy will return.':'Warm and cozy! Your energy is full.';
 const timer=s.gardenTimers.get(key(x,y))||0;if(timer<25)return `Saplings are growing. ${Math.ceil(25-timer)} seconds left.`;
 s.gardenTimers.set(key(x,y),0);s.materials.wood+=5;return 'Your garden is ready! +5 wood. New saplings planted.';
}
