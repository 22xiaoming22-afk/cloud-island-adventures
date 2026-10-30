import {connectedHomes,enclosedHome} from '../house-layout.mjs';
import {blueprintCost} from '../building.mjs';
import {inventory,craft} from '../homestead.mjs';
export function storyHouse(s){return connectedHomes(s).filter(h=>h.group.length>=9&&enclosedHome(s,h.group)).sort((a,b)=>Math.hypot(a.x-s.hero.x,a.y-s.hero.y)-Math.hypot(b.x-s.hero.x,b.y-s.hero.y))[0]||null;}
export function missingMaterials(s,cost){return Object.entries(cost).map(([key,n])=>({key,count:Math.max(0,n-(s.materials[key]??inventory(s)[key]??0))})).filter(x=>x.count>0);}
export const missingText=items=>items.length?'Need '+items.map(i=>`${i.count} ${i.key}`).join(' + ')+'.':'Ready to build!';
export function nestCost(s){return {wood:3+Math.ceil(Math.max(0,2-(inventory(s).planks||0))/4)*2};}
export function craftStoryNest(s){
 if(s.creative)return 'Make your story nest in Adventure.';
 if(inventory(s).nest>0)return 'Your nest is ready to place.';
 const missing=missingMaterials(s,nestCost(s));if(missing.length)return missingText(missing);
 if((inventory(s).planks||0)<2)craft(s,'planks');craft(s,'nest');return 'Nest ready! Put it on a green tile inside your home.';
}
export function storyBuildingHint(s){const h=storyHouse(s);if(!h)return {kind:'build',home:null,missing:missingMaterials(s,blueprintCost('family'))};if(!(inventory(s).nest>0))return {kind:'craft',home:h,missing:missingMaterials(s,nestCost(s))};return {kind:'place',home:h,missing:[]};}
