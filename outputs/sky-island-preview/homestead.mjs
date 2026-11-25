import {maxHeroHp} from './rig/speakingHealth.mjs';
import {connectedHomes,homeForDoor,layoutForHome,indoorLayout,enclosedHome,isFamilyRoom,previousIndoorLayout} from './house-layout.mjs';
export const furnitureKinds=['lamp','chest','bed','table','bookshelf','nest'];
export const recipes={
 planks:{name:'Wood planks ×4',cost:{wood:2},output:'planks',count:4},
 pickaxe:{name:'Stone pickaxe',cost:{wood:4,stone:3},output:'pickaxe',count:1,unique:true},
 ingot:{name:'Iron ingot',cost:{ironOre:2,wood:1},output:'ingot',count:1},
 ironPick:{name:'Iron pickaxe',cost:{ingot:3,planks:2},output:'ironPick',count:1,unique:true},
 stairs:{name:'Stair kit',cost:{planks:6,stone:2},output:'stairs',count:1},
 lamp:{name:'Crystal lamp',cost:{crystal:2,planks:2},output:'lamp',count:1},
 chest:{name:'Storage chest',cost:{planks:4,ingot:1},output:'chest',count:1},
 bed:{name:'Cozy bed',cost:{planks:6,wood:2},output:'bed',count:1},
 table:{name:'Crafting table',cost:{planks:4,stone:2},output:'table',count:1},
 bookshelf:{name:'Bookcase',cost:{planks:5,wood:2},output:'bookshelf',count:1},
 nest:{name:'Spirit nest',cost:{wood:3,planks:2},output:'nest',count:1},
 potion:{name:'Healing potion',cost:{crystal:3},output:'potion',count:1},
 repairKit:{name:'Repair kit',cost:{wood:2,stone:1},output:'repairKit',count:1},
 reinforceKit:{name:'Strong wall kit',cost:{planks:2,stone:3,essence:1},output:'reinforceKit',count:1},
 wardBeacon:{name:'Ward light',cost:{crystal:3,ingot:1,essence:2},output:'wardBeacon',count:1},
};
export const mineEntrance={x:28,y:20};
export const deposits=Array.from({length:18},(_,i)=>({id:String(i),x:1+i%6,y:1+Math.floor(i/6)*2,kind:i%3===0?'crystal':i%3===1?'ironOre':'stone'}));
export function newHomestead(){return{homes:{},inventory:{},creativeInventory:{},mined:[],location:null};}
const integer=(v,max=100000)=>Number.isInteger(v)&&v>=0&&v<=max;
const savedIndoorLayout=home=>isFamilyRoom(home)&&home.roomFormat!==24?previousIndoorLayout(home):indoorLayout(home);
export function normalizeHomestead(raw){
 if(!raw)return newHomestead();
 const inv=v=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.entries(v).every(([k,n])=>['ironOre','essence',...Object.keys(recipes)].includes(k)&&integer(n));
 if(!inv(raw.inventory)||!inv(raw.creativeInventory)||!Array.isArray(raw.mined)||raw.mined.length>18||!raw.mined.every(id=>deposits.some(d=>d.id===id))||!raw.homes||typeof raw.homes!=='object'||Object.keys(raw.homes).length>722)throw Error('Invalid home save');
 for(const[id,home]of Object.entries(raw.homes)){
  if(!/^\d{1,3},\d{1,2}$/.test(id)||!integer(home.floors,3)||home.floors<1||!Array.isArray(home.furniture)||home.furniture.length>432)throw Error('Invalid house');
  const q=home.layout??indoorLayout(home),cell=p=>p&&integer(p.x,q.width-1)&&integer(p.y,q.height-1)&&q.cells.some(c=>c.x===p.x&&c.y===p.y);
  if(!integer(q.width,12)||q.width<1||!integer(q.height,12)||q.height<1||!Array.isArray(q.cells)||q.cells.length>144||!q.cells.every(p=>integer(p.x,q.width-1)&&integer(p.y,q.height-1))||new Set(q.cells.map(p=>`${p.x},${p.y}`)).size!==q.cells.length||!cell(q.exit)||!cell(q.stairs))throw Error('Invalid floor plan');
  const room=savedIndoorLayout(home);
  if(!home.furniture.every(f=>furnitureKinds.includes(f.kind)&&room.cells.some(p=>p.x===f.x&&p.y===f.y)&&integer(f.floor,2)&&f.floor<home.floors&&(f.rotation===undefined||f.rotation===0||f.rotation===1)&&(f.free===undefined||typeof f.free==='boolean')))throw Error('Invalid furniture');
  if(q.origin&&(!integer(q.origin.x,103)||!integer(q.origin.y,89)))throw Error('Invalid floor origin');
  if(home.storage&&(typeof home.storage!=='object'||Array.isArray(home.storage)||!Object.entries(home.storage).every(([k,n])=>['wood','stone','crystal','ironOre','planks','ingot'].includes(k)&&integer(n,1e9))))throw Error('Invalid storage');
 }
 const l=raw.location,q=l?.kind==='house'?savedIndoorLayout(raw.homes[l.id]):{width:8,height:8};if(l&&(!['house','mine'].includes(l.kind)||!integer(l.x,q.width-1)||!integer(l.y,q.height-1)||(l.kind==='house'&&(!raw.homes[l.id]||!integer(l.floor,2)||l.floor>=raw.homes[l.id].floors))))throw Error('Invalid indoor position');
 const saved=JSON.parse(JSON.stringify(raw));
 for(const [id,house] of Object.entries(saved.homes)){
  if(isFamilyRoom(house)&&house.roomFormat!==24)fitFamilyFurniture(saved,id,house);
 }
 return saved;
}
function fitFamilyFurniture(saved,id,house){
 const room=indoorLayout(house),prior=saved.location,items=house.furniture;
 const state={homestead:saved};
 house.furniture=[];
 // Seat the resident's nest first. Keep usable positions and find the nearest
 // legal spot for displaced items. Both door and stairs must remain reachable.
 const ordered=[...items.filter(f=>f.kind==='nest'),...items.filter(f=>f.kind!=='nest')];
 for(const f of ordered){
  saved.location={kind:'house',id,floor:f.floor,...room.exit};
  const distance=p=>Math.abs(p.x-f.x)+Math.abs(p.y-f.y);
  const cell=[...room.cells].sort((a,b)=>distance(a)-distance(b))
   .find(p=>!furniturePlacementError(state,f.kind,p.x,p.y));
  if(cell)house.furniture.push({...f,...cell});
  else{
   const bag=f.free?saved.creativeInventory:saved.inventory;
   bag[f.kind]=(bag[f.kind]||0)+1;
  }
 }
 saved.location=prior;
 if(prior?.kind==='house'&&prior.id===id&&
   (blockedInside(state,prior.x,prior.y)||(!(prior.x===room.exit.x&&prior.y===room.exit.y)&&!insideRoute(state,room.exit.x,room.exit.y).length)))Object.assign(prior,room.exit);
 house.roomFormat=24;
}
export function homestead(s){return s.homestead??=newHomestead();}
export function inventory(s){const h=homestead(s);return s.creative?h.creativeInventory:h.inventory;}
export function count(s,k){return s.materials[k]??inventory(s)[k]??0;}
export function pay(s,cost){if(s.creative)return true;if(Object.entries(cost).some(([k,n])=>count(s,k)<n))return false;for(const[k,n]of Object.entries(cost)){if(k in s.materials)s.materials[k]-=n;else inventory(s)[k]-=n;}return true;}
export function craft(s,id){const r=recipes[id];if(!r)return 'Choose a recipe.';if(r.unique&&inventory(s)[r.output])return 'You already have this tool.';if(!pay(s,r.cost))return 'Gather the missing materials first.';inventory(s)[r.output]=(inventory(s)[r.output]||0)+r.count;return `Made ${r.name}!`;}
export function homes(s){return connectedHomes(s);}
export function enterHome(s,door){const home=homeForDoor(s,door);if(!home)return 'Join a floor, door and roof to make a house.';const [x,y]=door.split(',').map(Number);if(Math.hypot(s.hero.x-x,s.hero.y-y)>2)return 'Walk to the house door first.';
 // Door location controls entry; the room and its saved contents retain the main ID.
 const id=home.id,h=homestead(s),layout=layoutForHome(s,id);if(!h.homes[id]&&layout&&!enclosedHome(s,home.group))return 'Finish the outside walls first.';
 s.fortifications??={openGates:[],reinforced:[],beacons:[]};if(!s.fortifications.openGates.includes(door))s.fortifications.openGates.push(door);h.homes[id]??={floors:1,furniture:[],...(layout?{layout}:{})};
 // Only footprint-aware homes migrate on expansion. Legacy rooms retain their
 // original space, and a smaller footprint never silently deletes furniture.
 const house=h.homes[id],old=house.layout;if(old?.origin&&layout&&enclosedHome(s,home.group)){const dx=old.origin.x-layout.origin.x,dy=old.origin.y-layout.origin.y,next=house.furniture.map(f=>({...f,x:f.x+dx,y:f.y+dy}));if(next.every(f=>indoorLayout({layout}).cells.some(p=>p.x===f.x&&p.y===f.y)&&![layout.stairs,layout.exit].some(p=>Math.abs(p.x-f.x)+Math.abs(p.y-f.y)<=1))){house.layout=layout;house.furniture=next;}}
 const q=indoorLayout(house);h.location={kind:'house',id,floor:0,...q.exit};return null;}
export function enterMine(s){if(Math.hypot(s.hero.x-mineEntrance.x,s.hero.y-mineEntrance.y)>2)return 'Walk to the ruins mine entrance first.';homestead(s).location={kind:'mine',x:3,y:7};return null;}
export function addFloor(s){const h=homestead(s),l=h.location;if(l?.kind!=='house')return 'Enter a house first.';const house=h.homes[l.id];if(house.floors>=3)return 'Your house already has three floors.';if(!pay(s,{stairs:1,planks:8}))return 'You need 1 stair kit and 8 planks.';house.floors++;return `Floor ${house.floors} built! Walk to the stairs.`;}
export function changeFloor(s,delta){const h=homestead(s),l=h.location;if(l?.kind!=='house')return false;const q=indoorLayout(h.homes[l.id]),next=l.floor+delta;if(Math.abs(l.x-q.stairs.x)+Math.abs(l.y-q.stairs.y)>1||next<0||next>=h.homes[l.id].floors)return false;l.floor=next;Object.assign(l,q.stairs);return true;}
export function blockedInside(s,x,y){const h=homestead(s),l=h.location;if(!l)return true;const q=l.kind==='mine'?{width:8,height:8}:indoorLayout(h.homes[l.id]);if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=q.width||y>=q.height)return true;if(l.kind==='mine')return deposits.some(d=>d.x===x&&d.y===y&&!h.mined.includes(d.id));return !q.cells.some(p=>p.x===x&&p.y===y)||h.homes[l.id].furniture.some(f=>f.floor===l.floor&&f.x===x&&f.y===y);}
export function insideRoute(s,x,y,start=homestead(s).location){const l=start;if(!l||blockedInside(s,x,y))return [];const q=[{x:l.x,y:l.y}],visited=new Map([[`${l.x},${l.y}`,null]]);for(let i=0;i<q.length;i++){const p=q[i];if(p.x===x&&p.y===y){const path=[];let cur=p;while(cur){path.unshift(cur);cur=visited.get(`${cur.x},${cur.y}`);}return path.slice(1);}for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const n={x:p.x+dx,y:p.y+dy},k=`${n.x},${n.y}`;if(!visited.has(k)&&!blockedInside(s,n.x,n.y)){visited.set(k,p);q.push(n);}}}return [];}
export function furniturePlacementError(s,kind,x,y){const h=homestead(s),l=h.location;if(l?.kind!=='house'||!furnitureKinds.includes(kind))return 'Choose house furniture.';const home=h.homes[l.id],q=indoorLayout(home);if(blockedInside(s,x,y)||(x===l.x&&y===l.y)||[q.stairs,q.exit].some(p=>Math.abs(p.x-x)+Math.abs(p.y-y)<=1))return 'Keep the stairs and door clear.';
 const f={kind,x,y,floor:l.floor,rotation:0,free:s.creative===true};home.furniture.push(f);const reachable=[q.stairs,q.exit].every(p=>(p.x===l.x&&p.y===l.y)||insideRoute(s,p.x,p.y).length);home.furniture.pop();if(!reachable)return 'Leave a path to the door and stairs.';
 return null;}
export function placeFurniture(s,kind,x,y){const error=furniturePlacementError(s,kind,x,y);if(error)return error;const h=homestead(s),l=h.location;if(!pay(s,{[kind]:1}))return 'Craft this item first.';h.homes[l.id].furniture.push({kind,x,y,floor:l.floor,rotation:0,free:s.creative===true});return 'Placed!';}
const furnitureHistory=new WeakMap();
const roomFingerprint=h=>JSON.stringify({...h,location:h.location?{kind:h.location.kind,id:h.location.id,floor:h.location.floor}:null});
export function editFurniture(s,run){const h=homestead(s);const before=structuredClone(h);const message=run();if(roomFingerprint(before)!==roomFingerprint(h))furnitureHistory.set(s,{before,after:roomFingerprint(h),creative:s.creative});return message;}
export function undoFurniture(s){const e=furnitureHistory.get(s);if(!e)return 'Nothing to undo yet.';if(e.creative!==s.creative||roomFingerprint(homestead(s))!==e.after)return 'Your room changed. Make a new edit first.';const location=structuredClone(s.homestead.location);s.homestead=structuredClone(e.before);if(location&&!s.homestead.homes[location.id]?.furniture.some(f=>f.floor===location.floor&&f.x===location.x&&f.y===location.y))s.homestead.location=location;furnitureHistory.delete(s);return 'Undone!';}
export function changeFurniture(s,x,y,action,target){const h=homestead(s),l=h.location;if(l?.kind!=='house')return 'Enter a house first.';const home=h.homes[l.id],i=home.furniture.findIndex(f=>f.floor===l.floor&&f.x===x&&f.y===y),f=home.furniture[i];if(!f)return 'Choose a piece of furniture.';
 if(action==='turn'){f.rotation=f.rotation?0:1;return 'Turned!';}
 if(action==='remove'){if(f.kind==='chest'&&Object.values(home.storage||{}).some(n=>n>0))return 'Empty the chest first.';home.furniture.splice(i,1);const inv=f.free?h.creativeInventory:h.inventory;inv[f.kind]=(inv[f.kind]||0)+1;return 'Back in your bag!';}
 if(action==='move'&&target){home.furniture.splice(i,1);const inv=inventory(s),old=inv[f.kind]||0;inv[f.kind]=old+1;const msg=placeFurniture(s,f.kind,target.x,target.y);inv[f.kind]=old;if(msg!=='Placed!'){home.furniture.splice(i,0,f);return msg;}Object.assign(home.furniture.at(-1),{free:f.free,rotation:f.rotation||0});return 'Moved!';}return 'Choose a clear spot.';
}
export function storeMaterials(s,key,amount){const h=homestead(s),l=h.location;if(s.creative)return 'Storage is for Adventure mode.';if(l?.kind!=='house'||!['wood','stone','crystal','ironOre','planks','ingot'].includes(key)||!Number.isInteger(amount)||Math.abs(amount)>999||!amount)return 'Choose some materials.';const home=h.homes[l.id];if(!home.furniture.some(f=>f.kind==='chest'&&f.floor===l.floor&&Math.hypot(f.x-l.x,f.y-l.y)<=1.5))return 'Walk beside a chest first.';home.storage??={};const bag=key in s.materials?s.materials:inventory(s);if(amount>0&&(bag[key]||0)<amount||amount<0&&(home.storage[key]||0)<-amount)return 'Not enough materials.';bag[key]=(bag[key]||0)-amount;home.storage[key]=(home.storage[key]||0)+amount;return amount>0?'Stored safely!':'Back in your bag!';}
export function mine(s,id){const h=homestead(s),l=h.location,d=deposits.find(o=>o.id===id);if(l?.kind!=='mine'||!d||h.mined.includes(id))return 'Choose an ore rock.';if(Math.hypot(l.x-d.x,l.y-d.y)>1.5)return 'Walk beside the ore first.';if(s.creative)return 'Creative mining preview. No materials or coins earned.';if(!inventory(s).pickaxe&&!inventory(s).ironPick)return 'Craft a stone pickaxe first.';if(d.kind==='crystal'&&!inventory(s).ironPick)return 'Use an iron pickaxe for crystal.';h.mined.push(id);const amount=d.kind==='stone'?4:2;if(d.kind in s.materials)s.materials[d.kind]+=amount;else h.inventory[d.kind]=(h.inventory[d.kind]||0)+amount;return `Mined +${amount} ${d.kind}!`;}
export function usePotion(s){const inv=inventory(s);if(s.hp>=maxHeroHp(s))return 'Your energy is full.';if(!(inv.potion>0))return 'Craft a healing potion first.';inv.potion--;s.hp=maxHeroHp(s);return 'Energy restored!';}
