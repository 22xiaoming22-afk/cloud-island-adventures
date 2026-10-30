import {advanceDefense} from '../world.mjs';

// Keep the siege running without moving or attacking the player's outdoor proxy.
export function stepIndoorDefense(s,d,dt){
 advanceDefense(s,d,dt);
 return indoorDefenseMessage(s,d);
}
export function indoorDefenseMessage(s,d){
 if(d.paused)return 'Paused. The village is waiting.';
 if(d.phase==='day')return 'Daytime. Your village is quiet.';
 if(d.phase==='dusk')return `Night in ${Math.ceil(d.time)}s. Your towers are ready.`;
 if(d.phase==='dawn')return d.won?'You made it! Your village is safe.':'Your village fell. Cloud Fox kept you safe. Repair and try again!';
 const count=s.objects.filter(o=>o.raid&&o.hp>0).length;
 return `Night · Wave ${d.wave}/3 · Village ${d.hp}/100 · ${count} creatures. Towers keep fighting. Your village still needs you!`;
}
