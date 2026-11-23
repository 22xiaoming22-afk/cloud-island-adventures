import test from 'node:test';
import assert from 'node:assert/strict';
import {drawSharedSwordAction,usesSharedSwordAction,starSwordSideFrame,STAR_SWORD_IMAGE} from '../outputs/sky-island-preview/rig/starSwordSide.mjs';
import {attackAim,updateStrikeAim} from '../outputs/sky-island-preview/cave/combatAim.mjs';
import {sharedWeaponIdleProfile} from '../outputs/sky-island-preview/rig/sharedWeaponWalk.mjs';

const flower='mist-flower-sword',bamboo='bamboo-sheath-sword',outfits=['cloud-robes','waterfall-jade-armor'];
const art=id=>id===flower?{handAsset:{id,image:STAR_SWORD_IMAGE}}:{};
test('the exact Flower, Wooden, and Bamboo Sword overlays use fixed-scale full-body cels and hit the facing lane',()=>{
 const old=globalThis.Image;
 globalThis.Image=class {
  get naturalWidth(){return this.src===STAR_SWORD_IMAGE?1330:this.src.endsWith('.webp')?1536:350;}
  get naturalHeight(){return this.src===STAR_SWORD_IMAGE?1182:this.src.endsWith('.webp')?1024:525;}
  async decode(){}
 };
 try{
  const calls=[],canvas={dataset:{}};
  const ctx=new Proxy({canvas},{get(target,key){return target[key]??((...args)=>calls.push([key,...args]));}});
  for(const outfit of outfits)for(const heroGender of ['boy','girl'])for(const id of [flower,'practice','wooden-spirit-sword',bamboo]){
   const loadout={outfit,heroGender,head:heroGender==='girl'?'silk-bow':'bamboo-leaf-band',...art(id)};
   assert.ok(usesSharedSwordAction(loadout,id));
   for(const facing of ['front','back','left','right']){
    let sameScale;
    for(const [i,attack] of [0,.68,.55,.38,.08].entries()){
     calls.length=0;
     if(id===bamboo&&!attack){
      assert.equal(drawSharedSwordAction(ctx,{x:100,y:200},132,loadout,id,attack,0,{facing}),'unused');
      continue;
     }
     assert.equal(drawSharedSwordAction(ctx,{x:100,y:200},132,loadout,id,attack,0,{facing}),'drawn');
     const {frame,active,tip,grip,origin}=JSON.parse(canvas.dataset.sharedSwordAction);
     assert.equal(active,i!==0);assert.equal(frame,i?i-1:0);
     const scale=calls.filter(a=>a[0]==='scale'&&a[1]!==1);
     assert.equal(scale.length,1);assert.equal(scale[0][1],scale[0][2]);sameScale??=scale[0][1];assert.equal(scale[0][1],sameScale);
     assert.equal(scale[0][1],132/sharedWeaponIdleProfile(loadout,id===bamboo?'practice':id,facing).density);
     assert.ok(!calls.some(a=>a[0]==='transform'));
     const paints=calls.filter(a=>a[0]==='drawImage');
     assert.ok(paints.some(a=>a[1].src=== (id===flower?STAR_SWORD_IMAGE:id===bamboo?'/assets/room/accessories/bamboo-sheath-sword-v1.png':'/assets/room/accessories/wooden-spirit-sword.png')));
     if(id===flower)assert.deepEqual(paints.find(a=>a[1].src===STAR_SWORD_IMAGE).slice(2,6),[325,0,245,1182]);
     if(active&&frame===3&&['front','back'].includes(facing)){
      const direction=facing==='front'?1:-1;
      assert.ok(direction*(tip[1]-grip[1])>100,'the blade follows through in the direction of the strike');
     }
     if(!active||frame!==2)continue;
     if(facing==='front'||facing==='back'){
      assert.ok((facing==='front'?1:-1)*(tip[1]-grip[1])>100);
      assert.ok(Math.abs(tip[0]-origin)<22,[outfit,heroGender,id,facing,tip[0],origin].join('/'));
     }else assert.ok((facing==='left'?-1:1)*(tip[0]-grip[0])>100);
    }
   }
  }
 }finally{globalThis.Image=old;}
});

test('the rear wind-up holds the ready pose longer and keeps the contact timing',()=>{
 const clock=progress=>.7*(1-progress);
 for(const facing of ['front','left','right'])assert.equal(starSwordSideFrame(clock(.17),facing),1);
 assert.equal(starSwordSideFrame(clock(.17),'back'),0);
 assert.equal(starSwordSideFrame(clock(.25),'back'),1);
 assert.equal(starSwordSideFrame(clock(.46),'back'),2);
});

test('shared action never replaces an unrelated weapon, outfit or unknown Flower Sword image',()=>{
 const loadout={outfit:'cloud-robes',...art(flower)};
 assert.equal(usesSharedSwordAction(loadout,'sky-seal-sword'),false);
 assert.equal(usesSharedSwordAction({...loadout,outfit:'phoenix-robes'},flower),false);
 assert.equal(usesSharedSwordAction({...loadout,handAsset:{id:flower,image:'/x.png'}},flower),false);
 assert.equal(usesSharedSwordAction({...loadout,back:'cape'},flower),false);
 assert.equal(drawSharedSwordAction({},null,132,loadout,flower,.6,0,{facing:'front',airborne:true}),'unused');
});

test('crossing the target at release does not switch a registered sword pose mid-swing',()=>{
 const from={x:0,y:0},initial=attackAim(from,{x:-1,y:-1}),next={x:1,y:1};
 for(const id of ['practice','wooden-spirit-sword',bamboo,flower,'sky-seal-sword']){
  const contact=updateStrikeAim(from,next,initial,id);
  assert.equal(contact.facing,'back');assert.equal(contact.screenAngle,initial.screenAngle);
  assert.ok(contact.dx>0&&contact.dy>0);
 }
 assert.equal(updateStrikeAim(from,next,initial,'moon-magnifier').facing,'front');
});
