import {maxHeroHp} from './rig/speakingHealth.mjs';
import {hit,blocked} from './world.mjs';
const groups={
 heal:['Leaf Deer','Moon Bunny','Peach Panda','Dew Hedgehog','Snow Lamb','Clover Alpaca','Mint Koala','Peach Piglet','Sun Capybara','Lotus Duck','Daisy Duckling','Lilac Hippo'],
 slow:['Cloud Fox','Mist Otter','Dew Frog','Pearl Koi','Rain Dragon','Silver Seal','Tide Axolotl','Silk Spider','Pebble Penguin','Crystal Snail'],
 strike:['Fire Bird','Dawn Phoenix','Star Cat','Lantern Lynx','Jade Qilin','Honey Bee','Amber Beetle','Lantern Moth','Rust Red Panda','Apricot Monkey'],
 push:['Wind Crane','Cloud Pup','Amber Kangaroo','Rose Flamingo','Petal Elephant','Willow Pony','Peach Goat','Plum Parrot'],
 repair:['Stone Cub','River Turtle','Bamboo Panda','Plum Turtle','Coral Crab','Jade Pangolin','Maple Beaver','Pebble Badger','Cocoa Wombat','Sand Meerkat'],
 stun:['Jade Owl','Moss Raccoon','Petal Squirrel','Acorn Mouse','Fern Gecko','Reed Ferret','Maple Bat','Berry Hamster','Hazel Chipmunk','Ink Tanuki','Moss Sloth','Mint Tapir']
};
const descriptions={heal:'Restores one heart nearby.',slow:'Slows one nearby foe.',strike:'Hits one nearby foe.',push:'Blows one nearby foe back.',repair:'Repairs the village crystal nearby.',stun:'Stops one nearby foe for a moment.'};
const names={heal:'Kind Wish',slow:'Mist Ring',strike:'Bright Spark',push:'Breeze Burst',repair:'Home Blessing',stun:'Quiet Song'};
const colors={heal:'#b6efb7',slow:'#b8e9ff',strike:'#ffc17b',push:'#ddf4d4',repair:'#ffe6a4',stun:'#d8c4ff'};
export const spiritAbilities=new Map();
for(const[type,list]of Object.entries(groups))list.forEach((name,i)=>{const id='spirit-'+name.toLowerCase().replaceAll(' ','-');spiritAbilities.set(id,Object.freeze({id,name:`${name.split(' ')[0]} ${names[type]}`,type,description:descriptions[type],cooldown:(type==='heal'?24:type==='repair'?18:8)+i%4,range:3+(i%3)*.5,duration:2+(i%3)*.5,color:colors[type]}));});
const guide=Object.freeze({id:'guide',name:'Little Cloud',type:'slow',description:'Your guest guide slows a nearby foe.',cooldown:14,range:2.5,duration:1.5,color:colors.slow});
export function abilityFor(id){return id==='guide'?guide:spiritAbilities.get(id)||null;}
// Session-local cooldowns start full; reloads and companion swapping never grant a free cast.
export function createSpiritSkills(){
 const timers=new Map();let slot;
 return function step(s,d,dt,actors){
  if(d.paused||s.creative||!Number.isFinite(dt)||dt<=0)return[];
  if(slot!==s.backpack?.slot){slot=s.backpack?.slot;timers.clear();}
  const events=[],seen=new Set(),owned=new Set(s.backpack?.spirits?.map(f=>f.id)||[]);
  const active=new Set([s.spiritParty?.follower,...(s.spiritParty?.residents||[]).map(r=>r.id)]);
  for(const actor of actors){const a=abilityFor(actor.id);if(!a||seen.has(actor.id)||!Number.isFinite(actor.x)||!Number.isFinite(actor.y))continue;
   if(actor.id==='guide'?!!s.spiritParty?.follower:!owned.has(actor.id)||!active.has(actor.id))continue;
   seen.add(actor.id);const remaining=Math.max(0,(timers.get(actor.id)??a.cooldown)-Math.min(dt,.1));timers.set(actor.id,remaining);if(remaining>0)continue;
   const near=(p,r=a.range)=>Math.hypot(actor.x-p.x,actor.y-p.y)<=r;
   let target=null,text='',applied=false;
   if(a.type==='heal'){if(s.hp<maxHeroHp(s)&&near(s.hero)){s.hp=Math.min(maxHeroHp(s),s.hp+1);target=s.hero;text='+1 heart';applied=true;}}
else if(a.type==='repair'){if(d.phase==='night'&&d.hp<100&&near({x:7,y:7})){d.hp=Math.min(100,d.hp+4);target={x:7,y:7};text='+4 village';applied=true;}}
   else {target=s.objects.filter(o=>o.type==='slime'&&o.hp>0&&near(o)&&(o.raid||Math.hypot(o.x-s.hero.x,o.y-s.hero.y)<4)).sort((x,y)=>Math.hypot(x.x-actor.x,x.y-actor.y)-Math.hypot(y.x-actor.x,y.y-actor.y))[0];
    if(target){if(a.type==='strike'){hit(s,target);target.hitTime=.4;if(target.hp===0)target.fade=.75;text='Spark!';}
     else if(a.type==='slow'){target.slow=Math.max(target.slow||0,a.duration);target.rest=Math.max(target.rest||0,a.duration);text='Slow!';}
     else if(a.type==='stun'){target.rest=Math.max(target.rest||0,a.duration);target.slow=Math.max(target.slow||0,a.duration);target.windup=0;target.spiritStun=a.duration;target.raidCooldown=Math.max(target.raidCooldown||0,a.duration);text='Rest!';}
     else {const dx=target.x-actor.x,dy=target.y-actor.y,len=Math.hypot(dx,dy)||1,nx=target.x+dx/len,ny=target.y+dy/len;if(!blocked(s,Math.round(nx),Math.round(ny))){target.x=nx;target.y=ny;}target.windup=0;target.rest=Math.max(target.rest||0,1);text='Whoosh!';}applied=true;}
   }
   if(applied){timers.set(actor.id,a.cooldown);events.push({id:actor.id,name:a.name,type:a.type,color:a.color,x:target.x,y:target.y,fromX:actor.x,fromY:actor.y,text});}
  }return events;
 };
}
