import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {ROOM_ACCESSORIES,ROOM_AVATARS,ownedAppearance} from '../outputs/sky-island-preview/rig/catalog.mjs';
import {isActiveGear,isReleasedGear} from '../outputs/sky-island-preview/rig/archivedGear.mjs';
import {backpackCategories,backpackItems,canEquip,canWear,currentWeapon,normalizeBackpack,normalizeLoadout,syncRoomWeapon,weaponMenuEntries,weapons} from '../outputs/sky-island-preview/equipment.mjs';
import {activeCharm} from '../outputs/sky-island-preview/charm-effects.mjs';

const newlyPaused=new Map([
 ['cloud-scoop','Cloud Scoop'],['lotus-hand-mirror','Flower Mirror'],['lotus-sun-disc','Flower Disc'],['moon-scepter','Moon Wand'],
 ['lotus-wand','Flower Staff'],['moon-magnifier','Moon Glass'],['moon-lantern','Moon Lantern'],['moon-practice-sword','Moon Sword'],
]);
const paused=['jade-training-axe','cloud-trident','bamboo-training-mallet',...newlyPaused.keys()];
const charms=ROOM_ACCESSORIES.filter(i=>i.slot==='aura');
const backpack={format:'cloudhaven-room-link',version:1,slot:'test',coins:0,avatars:ROOM_AVATARS,accessories:ROOM_ACCESSORIES};

test('the sale and wear lists contain only the approved outfits, headpieces and gear categories',()=>{
 assert.deepEqual(ROOM_AVATARS.filter(i=>isReleasedGear(i.id,'outfit')).map(i=>i.id).sort(),['cloud-robes','waterfall-jade-armor']);
 assert.deepEqual(ROOM_ACCESSORIES.filter(i=>i.slot==='head'&&isReleasedGear(i.id,i.slot)).map(i=>i.id).sort(),['bamboo-hairband','silk-bow']);
 assert.equal('back' in backpackCategories,false);
 assert.equal('shoes' in backpackCategories,false);
 assert.equal('aura' in backpackCategories,false);
 assert.ok(backpackItems(backpack).every(i=>!['back','shoes','aura'].includes(i.category)));
});

test('previously owned paused weapons are retained but unavailable in creative, linked and roaming play',()=>{
 const owned=normalizeBackpack(backpack);
 for(const id of paused){
  assert.ok(owned.accessories.some(i=>i.id===id));
  assert.ok(!backpackItems(owned).some(i=>i.id===id));
  assert.equal(normalizeBackpack({...backpack,equippedWeapon:id}).equippedWeapon,id);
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

test('Wooden Sword is restored under one menu name, without rewriting old ownership',()=>{
 const id='wooden-spirit-sword',item=ROOM_ACCESSORIES.find(i=>i.id===id);
 assert.equal(item.name,'Wooden Sword');
 const old={...backpack,accessories:[{...item,name:'Spirit Sword'}],equippedWeapon:id};
 assert.equal(normalizeBackpack(old).accessories[0].name,'Spirit Sword');
 assert.equal(backpackItems(old).find(x=>x.id===id).name,'Wooden Sword');
 assert.equal(canEquip({creative:false},'practice'),true);
 assert.equal(canEquip({creative:false,backpack:old},id),true);
 const state={backpack:old,creative:false,weapon:'practice'};
 syncRoomWeapon(state,null,normalizeBackpack(old));
 assert.equal(state.weapon,id);
 assert.equal(currentWeapon(state).name,'Wooden Sword');
 for(const pick of ['practice',id]){
  const menu=weaponMenuEntries(pick);
  assert.deepEqual(menu.filter(([,w])=>w.name==='Wooden Sword').map(([key])=>key),[pick]);
  assert.ok(!menu.some(([key])=>key==='moon-practice-sword'));
  assert.equal(weapons[pick].name,'Wooden Sword');
 }
 assert.equal(isActiveGear('moon-practice-sword'),false);
 for(const id of ['mist-flower-sword','sky-seal-sword','bamboo-sheath-sword'])assert.equal(canEquip({creative:true},id),true);
});

test('Room checks the new weapon IDs and every Spirit charm before purchase and try-on',()=>{
 const files=(name,dependencies={})=>{
  const source=readFileSync(new URL('../src/modules/Room/'+name+'.ts',import.meta.url),'utf8');
  const code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  const api={};
  new Function('exports','require',code)(api,id=>{assert.ok(Object.hasOwn(dependencies,id),id);return dependencies[id];});
  return api;
 };
 const policy=files('archivedGear'),dependencies={'./archivedGear':policy,'./catalog':{ROOM_ACCESSORIES,ROOM_AVATARS}};
 const {purchaseAccessory}=files('purchaseAccessory',dependencies);
 const {toggleEquipmentPreview}=files('equipmentPreview',dependencies);
 assert.ok(charms.length>0);
 for(const [id,name] of newlyPaused)assert.equal(ROOM_ACCESSORIES.find(i=>i.id===id)?.name,name);
 for(const item of ROOM_ACCESSORIES){
  assert.equal(policy.isReleasedGear(item.id,item.slot),isReleasedGear(item.id,item.slot));
  if(!newlyPaused.has(item.id)&&item.slot!=='aura')continue;
  assert.equal(purchaseAccessory({unlockedAccessoryIds:[]},99,item.id),null);
  assert.deepEqual(toggleEquipmentPreview({},item.id),{});
 }
 assert.ok(purchaseAccessory({unlockedAccessoryIds:[]},99,'lotus-ladle'));
 assert.ok(purchaseAccessory({unlockedAccessoryIds:[]},99,'wooden-spirit-sword'));
 assert.deepEqual(toggleEquipmentPreview({},'wooden-spirit-sword'),{hand:'wooden-spirit-sword'});
 assert.deepEqual(toggleEquipmentPreview({},'moon-tambourine'),{hand:'moon-tambourine'});
 assert.equal(canEquip({creative:true},'mist-flower-sword'),true);
});

test('old Spirit charm ownership is retained while the equipped effect is disabled',()=>{
 const owned=normalizeBackpack(backpack);
 for(const {id} of charms){
  const state={backpack:owned,creative:false,loadout:{head:'silk-bow',aura:id}};
  assert.ok(state.backpack.accessories.some(item=>item.id===id));
  assert.equal(canWear(state,id),false);
  assert.equal(activeCharm(state),null);
  assert.deepEqual(normalizeLoadout(state),{head:'silk-bow'});
 }
});

test('My Room falls back visually without mutating saved ownership or equipped selections',()=>{
 const room={avatarId:'forest-explorer',unlockedAvatarIds:['forest-explorer'],unlockedAccessoryIds:['star-cape','leaf-headband','cloud-boots','gold-halo',...paused],accessories:{head:'leaf-headband',hand:paused[0],back:'star-cape',shoes:'cloud-boots',aura:'gold-halo'}};
 const before=structuredClone(room);
 assert.deepEqual(ownedAppearance(room),{avatarId:'cloud-robes',gear:{head:null,hand:null,back:null,aura:null}});
 assert.deepEqual(room,before);
});
