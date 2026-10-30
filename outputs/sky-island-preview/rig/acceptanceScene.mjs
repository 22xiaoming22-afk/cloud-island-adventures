import {adventureEquipment} from './adventureRig.mjs';
import {blocked} from '../world.mjs';
export function seedAcceptanceBoss(s){
 const boss=s.objects.find(o=>o.kind==='stormhorn-guardian'&&o.hp>0);if(!boss)return false;
 const spot=[[4,0],[-4,0],[0,4],[0,-4]].map(([x,y])=>({x:boss.home.x+x,y:boss.home.y+y})).find(p=>!blocked(s,p.x,p.y));if(!spot)return false;
 s.hero={...spot};s.fox={x:spot.x-1,y:spot.y};s.hp=5;s.creative=false;
 s.weapon='cloud-trident';s.loadout={outfit:'cloud-robes'};
 return true;
}
// Called only by the existing save-free tour. Never loaded into a saved island.
export function seedAcceptanceNight(s,d,{soak=false}={}){
 const items=adventureEquipment.filter(i=>i.ready);
 s.backpack={format:'cloudhaven-room-link',version:1,slot:'test',updatedAt:'',coins:0,avatars:items.filter(i=>i.slot==='outfit'),accessories:items.filter(i=>i.slot!=='outfit'),spirits:[]};
 s.loadout={outfit:'cloud-mage',head:'tiny-top-hat',back:'comet-ribbon-mantle',aura:'flame-circle',shoes:'snow-shoes'};s.weapon='snow-crystal-wand';s.creative=false;
 for(const[x,y]of [[9,7],[7,9],[11,9],[9,11]])if(!blocked(s,x,y))s.tiles.set(`${x},${y}`,{floor:true,tower:true,frost:true});
 d.phase='night';d.day=3;d.wave=1;d.time=4;if(soak)d.hp=50000;
 let count=0;for(let y=8;y<17&&count<20;y++)for(let x=10;x<20&&count<20;x++)if(!blocked(s,x,y)){const kind=['moss','runner','stone'][count%3],hp=soak?300:30;s.objects.push({id:'acceptance-'+count,type:'slime',raid:true,kind,x,y,home:{x,y},hp,maxHp:hp,phase:count,rest:0});count++;}
 return count;
}
