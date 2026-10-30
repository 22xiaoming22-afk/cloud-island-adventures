import {enemyPreparation} from '../cave/combatRecovery.mjs';
const approaches=[{name:'East',x:14,y:8},{name:'North',x:7,y:1},{name:'South',x:8,y:13}];
export function raidPlan(day,wave){
 const approach=approaches[(day+wave-2)%approaches.length];
 const elite=day>=2&&wave===3?(day%2?'thorn-knight':'mountain-warden'):null;
 return {...approach,elite,count:4+wave+Math.min(3,Math.floor((day-1)/2))};
}
export function raidStats(kind){
 if(kind==='mountain-warden')return {hp:12,speed:.42,damage:5,coreDamage:9,windup:enemyPreparation(1.3)};
 if(kind==='thorn-knight')return {hp:10,speed:.58,damage:3,coreDamage:6,windup:enemyPreparation(1.1)};
 return {hp:kind==='stone'?7:kind==='runner'?3:4,speed:kind==='runner'?1.5:kind==='stone'?.55:.85,damage:kind==='stone'?4:2,coreDamage:kind==='stone'?8:4,windup:enemyPreparation(kind==='stone'?.95:.75)};
}
