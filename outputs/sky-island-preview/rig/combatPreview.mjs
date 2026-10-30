import {adventureEquipment} from './adventureRig.mjs';
// Used exclusively by the save-free tour, with no shop or learning connection.
export function seedCombatPreview(s){
 const items=adventureEquipment.filter(i=>i.ready);
 s.backpack={format:'cloudhaven-room-link',version:1,slot:'test',updatedAt:'',coins:0,avatars:items.filter(i=>i.slot==='outfit'),accessories:items.filter(i=>i.slot!=='outfit'),spirits:[]};
 s.loadout={outfit:'cloud-robes'};s.weapon='bamboo-sheath-sword';s.creative=false;
 s.hero={x:18,y:18};s.fox={x:17,y:18};
 s.objects=[['moss',21,18],['runner',22,20],['stone',19,22]].map(([kind,x,y],i)=>({id:'combat-preview-'+i,type:'slime',kind,x,y,home:{x,y},hp:30,maxHp:30,phase:i,rest:0,facing:-1}));
}
