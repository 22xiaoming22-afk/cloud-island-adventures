import test from 'node:test';
import assert from 'node:assert/strict';
import {ROOM_ACCESSORIES,ROOM_AVATARS,ownedAppearance} from '../outputs/sky-island-preview/rig/catalog.mjs';
import {isReleasedGear} from '../outputs/sky-island-preview/rig/archivedGear.mjs';
import {backpackCategories,backpackItems,canEquip,canWear,currentWeapon,normalizeBackpack,syncRoomWeapon} from '../outputs/sky-island-preview/equipment.mjs';

const paused=['jade-training-axe','cloud-trident','bamboo-training-mallet'];
const backpack={format:'cloudhaven-room-link',version:1,slot:'test',coins:0,avatars:ROOM_AVATARS,accessories:ROOM_ACCESSORIES};

test('the sale and wear lists contain only the two approved outfits and headpieces',()=>{
 assert.deepEqual(ROOM_AVATARS.filter(i=>isReleasedGear(i.id,'outfit')).map(i=>i.id).sort(),['cloud-robes','waterfall-jade-armor']);
 assert.deepEqual(ROOM_ACCESSORIES.filter(i=>i.slot==='head'&&isReleasedGear(i.id,i.slot)).map(i=>i.id).sort(),['bamboo-hairband','silk-bow']);
 assert.equal('back' in backpackCategories,false);
 assert.equal('shoes' in backpackCategories,false);
 assert.ok(backpackItems(backpack).some(i=>i.category==='aura'));
 assert.ok(backpackItems(backpack).every(i=>!['back','shoes'].includes(i.category)));
});

test('previously owned paused weapons are retained but unavailable in creative, linked and roaming play',()=>{
 const owned=normalizeBackpack(backpack);
 for(const id of paused){
  assert.ok(owned.accessories.some(i=>i.id===id));
  assert.ok(!backpackItems(owned).some(i=>i.id===id));
  for(const creative of [false,true]){
   const state={backpack:owned,creative,weapon:id};
   assert.ok(!canWear(state,id));
   assert.ok(!canEquip(state,id));
   assert.equal(currentWeapon(state).id,'practice');
   syncRoomWeapon(state,null,{...owned,equippedWeapon:id});
   assert.equal(state.weapon,'practice');
  }
 }
});

test('My Room falls back visually without mutating saved ownership or equipped selections',()=>{
 const room={avatarId:'forest-explorer',unlockedAvatarIds:['forest-explorer'],unlockedAccessoryIds:['star-cape','leaf-headband','cloud-boots',...paused],accessories:{head:'leaf-headband',hand:paused[0],back:'star-cape',shoes:'cloud-boots'}};
 const before=structuredClone(room);
 assert.deepEqual(ownedAppearance(room),{avatarId:'cloud-robes',gear:{head:null,hand:null,back:null,aura:null}});
 assert.deepEqual(room,before);
});
