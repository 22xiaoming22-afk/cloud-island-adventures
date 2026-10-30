type Foe={rest:number;windup?:number;warn?:number;intent?:unknown;dash?:unknown;slow?:number};
type Weapon={family?:string;kind?:string;slow?:number;push?:number};
const protection=new WeakMap<Foe,number>();
// Shared enemy tempo: quicker releases without removing readable danger tells.
export function enemyPreparation(base:number,minimum=.35,maximum=1.1){
 const value=Number.isFinite(base)&&base>0?base:1;
 return Math.round(Math.max(minimum,Math.min(maximum,value*.6))*100)/100;
}
// Hit flashes are visual. Slow affects speed, not permission to attack.
// A foe can be interrupted only once per 2.4 seconds, not on every projectile.
export function enemyHitReaction(foe:Foe,weapon:Weapon|null,now:number){
 if(weapon?.slow)foe.slow=Math.max(foe.slow||0,weapon.slow);
 const heavy=weapon?.family==='heavy',remaining=Math.max(foe.windup||0,foe.warn||0);
 // Normal hits still flash and deal damage, but cannot erase a committed cast.
 // Heavy attacks retain a deliberate interrupt window, not its final release.
 if((remaining>0||foe.dash)&&(!heavy||(remaining>0&&remaining<=.18)))return{interrupt:false,recoil:0};
 if(now<(protection.get(foe)||0))return{interrupt:false,recoil:0};
 protection.set(foe,now+2.4);
 foe.rest=Math.max(foe.rest||0,heavy?.28:.12);
 if(foe.windup!==undefined)foe.windup=0;if(foe.warn!==undefined)foe.warn=0;
 if('intent' in foe)foe.intent=null;if('dash' in foe)foe.dash=null;
 return{interrupt:true,recoil:heavy?.32:Math.min(weapon?.push||.12,.3)};
}
