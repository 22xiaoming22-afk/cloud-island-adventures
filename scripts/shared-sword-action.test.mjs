import test from 'node:test';
import assert from 'node:assert/strict';
import {drawSharedSwordAction,usesSharedSwordAction,starSwordSideFrame,FLOWER_WATER_BOY_CONTACT_IMAGE,STAR_SWORD_IMAGE,WOODEN_NORTH_CONTACT_IMAGE,WOODEN_SWORD_EDGE_IMAGE,THREE_SWORD_EDGES_IMAGE} from '../outputs/sky-island-preview/rig/starSwordSide.mjs';
import {attackAim,updateStrikeAim} from '../outputs/sky-island-preview/cave/combatAim.mjs';
import {sharedWeaponIdleProfile} from '../outputs/sky-island-preview/rig/sharedWeaponWalk.mjs';

const flower='mist-flower-sword',bamboo='bamboo-sheath-sword',outfits=['cloud-robes','waterfall-jade-armor'];
const art=id=>id===flower?{handAsset:{id,image:STAR_SWORD_IMAGE}}:{};
test('the exact Flower, Wooden, and Bamboo Sword overlays use fixed-scale full-body cels and hit the facing lane',()=>{
 const old=globalThis.Image;
 globalThis.Image=class {
  get naturalWidth(){return this.src===FLOWER_WATER_BOY_CONTACT_IMAGE?768:this.src===STAR_SWORD_IMAGE?1330:this.src===THREE_SWORD_EDGES_IMAGE?384:this.src===WOODEN_SWORD_EDGE_IMAGE?512:this.src.endsWith('.webp')?1536:350;}
  get naturalHeight(){return this.src===STAR_SWORD_IMAGE?1182:this.src===THREE_SWORD_EDGES_IMAGE||this.src===WOODEN_SWORD_EDGE_IMAGE?768:(this.src===WOODEN_NORTH_CONTACT_IMAGE||this.src===FLOWER_WATER_BOY_CONTACT_IMAGE)?512:this.src.endsWith('.webp')?1024:525;}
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
     const {frame,active,tip,grip,origin,sole,contactArtwork}=JSON.parse(canvas.dataset.sharedSwordAction);
     assert.equal(active,i!==0);assert.equal(frame,i?i-1:0);
     const scale=calls.filter(a=>a[0]==='scale'&&a[1]!==1);
     assert.equal(scale.length,1);assert.equal(scale[0][1],scale[0][2]);sameScale??=scale[0][1];assert.equal(scale[0][1],sameScale);
     assert.equal(scale[0][1],132/sharedWeaponIdleProfile(loadout,id===bamboo?'practice':id,facing).density);
     assert.ok(!calls.some(a=>a[0]==='transform'));
     const paints=calls.filter(a=>a[0]==='drawImage');
     const wooden=['practice','wooden-spirit-sword'].includes(id);
     const depth=['front','back'].includes(facing);
     const rearChop=(wooden||id===flower)&&facing==='back';
     const newContact=id===flower&&outfit==='waterfall-jade-armor'&&heroGender==='boy'&&depth&&frame===2;
     const edgeOn=active&&(facing==='front'&&!newContact||facing==='back'&&(frame===2||rearChop&&id!==flower&&frame===3));
     const expectedBlade=edgeOn?(wooden?WOODEN_SWORD_EDGE_IMAGE:THREE_SWORD_EDGES_IMAGE):
      id===flower?STAR_SWORD_IMAGE:id===bamboo?'/assets/room/accessories/bamboo-sheath-sword-v1.png':'/assets/room/accessories/wooden-spirit-sword.png';
     const bladePaints=paints.filter(a=>a[1].src===expectedBlade);
     assert.ok(bladePaints.length>0,'the front-facing chop uses its own edge even during its lift');
     if(edgeOn&&!wooden)assert.deepEqual(bladePaints[0].slice(2,6),[id===flower?128:0,0,128,768]);
     if(active)assert.equal(bladePaints.length,1,'there is only one visible weapon layer during an attack');
     if((wooden||id===flower)&&depth&&frame===1)assert.ok(tip[1]<grip[1]-120,'the blade starts above the fist');
     if(id===flower&&!edgeOn)assert.deepEqual(bladePaints[0].slice(2,6),[325,0,245,1182]);
     if(active&&depth)assert.ok(tip[1]<=sole-8,[outfit,heroGender,facing,frame,tip[1],sole].join('/'));
     if(active&&id===flower){
      if(!depth||rearChop&&frame===2&&!newContact){
       assert.equal(paints[1],bladePaints[0],'the profile blade joins the visible fist');
       assert.ok(calls.some(a=>a[0]==='clip'),'the fist covers the handle');
      }
      if(frame===3)assert.ok(tip[1]<grip[1]-80,'the sword returns to a raised guard');
     }
     if(active&&id!==flower&&frame===3&&depth){
      const direction=facing==='front'||rearChop?1:-1;
      assert.ok(direction*(tip[1]-grip[1])>100,'the blade follows through in the direction of the strike');
     }
     if(newContact){
      assert.equal(contactArtwork,FLOWER_WATER_BOY_CONTACT_IMAGE);
      assert.ok(paints.some(paint=>paint[1].src===contactArtwork));
      assert.ok((facing==='front'?1:-1)*(tip[1]-grip[1])>100,'the tip extends toward the target');
      if(facing==='front')assert.ok(tip[1]>sole-30,'the lowered tip reaches near the soles without touching the ground');
      continue;
     }
     if(!active||frame!==2)continue;
     if(facing==='front'||facing==='back'){
      assert.ok((facing==='front'||rearChop?1:-1)*(tip[1]-grip[1])>100);
      if(rearChop){
       assert.equal(contactArtwork,WOODEN_NORTH_CONTACT_IMAGE);
       assert.equal(paints.at(-1)[1].src,contactArtwork);
       assert.ok(grip[1]>=230,'the north contact uses the new low fist registration');
       assert.ok(tip[0]>grip[0]&&Math.abs(tip[0]-origin)<60,'the blade drops inward near the target lane');
       drawSharedSwordAction(ctx,{x:100,y:200},132,loadout,id,.7*(1-.37),0,{facing});
       const crossing=JSON.parse(canvas.dataset.sharedSwordAction);
       assert.ok(crossing.tip[0]>crossing.grip[0]&&Math.abs(crossing.tip[0]-crossing.origin)<40);
       assert.ok(crossing.tip[1]>crossing.grip[1]+90,'the strike crosses inward while descending');
       if(id===flower)assert.ok(crossing.tip[1]<crossing.sole-8);
      }else{
       assert.equal(contactArtwork,undefined);
       assert.ok(Math.abs(tip[0]-origin)<22,[outfit,heroGender,id,facing,tip[0],origin].join('/'));
      }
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
