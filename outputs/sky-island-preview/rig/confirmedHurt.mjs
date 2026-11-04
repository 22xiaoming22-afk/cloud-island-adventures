/*! Adapted from BrowserQuest Character.hurt / stopHurting (Little Workshop / Mozilla).
 * https://github.com/mozilla/BrowserQuest/blob/af32d247cac3495ca430d0effbb88dd5f3250b2c/client/js/character.js
 * This Source Code Form is subject to the terms of the Mozilla Public License, v. 2.0.
 * A copy is available at https://mozilla.org/MPL/2.0/. Source of this adapter: /island/rig/confirmedHurt.mjs
 */
// The original restores the ordinary sprite 75ms after setting its hurt sprite.
// Use paint time instead of scheduling timers on objects replaced by network snapshots.
export function confirmedHurt(onContact){
 let revision=-1,previous=new Map(),ends=new Map();
 return {
  accept(next,actors,now){
   if(next<=revision)return false;
   const hp=new Map(),active=new Map();
   for(const o of actors){
    if(o.type!=='slime')continue;
    hp.set(o.id,o.hp);
    if(previous.get(o.id)>o.hp){
     if(o.hp>0)active.set(o.id,now+75);
     onContact(o);
    }else if(o.hp>0&&ends.get(o.id)>now)active.set(o.id,ends.get(o.id));
   }
   previous=hp;ends=active;revision=next;return true;
  },
  remaining(id,now){return Math.max(0,(ends.get(id)??0)-now)/1000;}
 };
}
