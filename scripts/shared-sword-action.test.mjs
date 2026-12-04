import test from 'node:test';
import assert from 'node:assert/strict';
import {drawSharedSwordAction,usesSharedSwordAction,starSwordSideFrame,swordDepthContact,STAR_SWORD_IMAGE,WOODEN_SWORD_EDGE_IMAGE,THREE_SWORD_EDGES_IMAGE} from '../outputs/sky-island-preview/rig/starSwordSide.mjs';
import {attackAim,updateStrikeAim} from '../outputs/sky-island-preview/cave/combatAim.mjs';
import {sharedWeaponIdleProfile,woodenPalm} from '../outputs/sky-island-preview/rig/sharedWeaponWalk.mjs';

const flower='mist-flower-sword',bamboo='bamboo-sheath-sword',outfits=['cloud-robes','waterfall-jade-armor'];
const art=id=>id===flower?{handAsset:{id,image:STAR_SWORD_IMAGE}}:{};
test('the exact Flower, Wooden, and Bamboo Sword overlays use fixed-scale full-body cels and hit the facing lane',()=>{
 const old=globalThis.Image;
 globalThis.Image=class {
  get naturalWidth(){return this.src.includes('-contact-')?768:this.src===STAR_SWORD_IMAGE?1330:this.src===THREE_SWORD_EDGES_IMAGE?384:this.src===WOODEN_SWORD_EDGE_IMAGE?512:this.src.endsWith('.webp')?1536:350;}
  get naturalHeight(){return this.src===STAR_SWORD_IMAGE?1182:this.src===THREE_SWORD_EDGES_IMAGE||this.src===WOODEN_SWORD_EDGE_IMAGE?768:this.src.includes('-contact-')?512:this.src.endsWith('.webp')?1024:525;}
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
     if(active&&frame===0&&(id==='practice'||id==='wooden-spirit-sword')&&outfit==='cloud-robes'&&(heroGender==='boy'&&facing==='right'||heroGender==='girl'&&facing==='left')){
      const [,,handX,handY]=sharedWeaponIdleProfile(loadout,id,facing).frames[0];
      assert.deepEqual(grip,woodenPalm(loadout,facing,true,handX,handY),'the sword stays on its authored hand when the swing begins');
     }
     const scale=calls.filter(a=>a[0]==='scale'&&a[1]!==1);
     assert.equal(scale.length,1);assert.equal(scale[0][1],scale[0][2]);sameScale??=scale[0][1];assert.equal(scale[0][1],sameScale);
     assert.equal(scale[0][1],132/sharedWeaponIdleProfile(loadout,id===bamboo?'practice':id,facing).density);
     assert.ok(!calls.some(a=>a[0]==='transform'));
     const paints=calls.filter(a=>a[0]==='drawImage');
     const wooden=['practice','wooden-spirit-sword'].includes(id);
     const depth=['front','back'].includes(facing);
     const contact=depth&&frame===2?swordDepthContact(outfit==='cloud-robes'?outfit:'water-armor',heroGender):null;
     const edgeOn=active&&(facing==='front'&&!contact||facing==='back'&&!!contact);
     const expectedBlade=edgeOn?(wooden?WOODEN_SWORD_EDGE_IMAGE:THREE_SWORD_EDGES_IMAGE):
      id===flower?STAR_SWORD_IMAGE:id===bamboo?'/assets/room/accessories/bamboo-sheath-sword-v1.png':'/assets/room/accessories/wooden-spirit-sword.png';
     const bladePaints=paints.filter(a=>a[1].src===expectedBlade);
     if(active&&!depth&&(frame===0||frame===3)){
      const ahead=(facing==='right'?1:-1)*(tip[0]-grip[0]),rise=grip[1]-tip[1];
      assert.ok(ahead>rise&&rise>0,'entry and recovery maintain the forward guard');
      assert.equal(paints[1],bladePaints[0],'guard remains visible on the same side of the body as in locomotion');
     }
     assert.ok(bladePaints.length>0,'the front-facing chop uses its own edge even during its lift');
     if(edgeOn&&!wooden)assert.deepEqual(bladePaints[0].slice(2,6),[id===flower?128:0,0,128,768]);
     if(active)assert.equal(bladePaints.length,1,'there is only one visible weapon layer during an attack');
     if((wooden||id===flower)&&depth&&frame===1)assert.ok(tip[1]<grip[1]-120,'the blade starts above the fist');
     if(id===flower&&!edgeOn)assert.deepEqual(bladePaints[0].slice(2,6),[325,0,245,1182]);
     if(active&&depth)assert.ok(tip[1]<=sole-8,[outfit,heroGender,facing,frame,tip[1],sole].join('/'));
     if(active&&id===flower&&!depth){
      assert.equal(paints[1],bladePaints[0],'profile blade joins the visible fist');
      assert.ok(calls.some(a=>a[0]==='clip'),'the fist covers the handle');
     }
     if(active&&frame===3&&depth)assert.ok(tip[1]<grip[1]-80,'the sword returns to a raised guard');
     if(contact){
      assert.equal(contactArtwork,contact.image);
      assert.ok(paints.some(paint=>paint[1].src===contactArtwork));
      assert.deepEqual(grip,contact[facing].slice(2,4));
      if(facing==='front'){
       assert.ok(tip[0]>grip[0]+45&&tip[1]>grip[1]+100,'blade exits the front thumb diagonally down');
       assert.ok(calls.some(a=>a[0]==='clip'),'fingers cover the grip during contact');
      }else{
       assert.ok(tip[0]>grip[0]+40&&tip[1]<grip[1]-100,'blade exits the rear thumb toward the lane ahead');
       assert.equal(paints.at(-1)[1].src,contactArtwork,'body occludes the rear hand and blade');
      }
     }else if(active&&frame===2){
      assert.ok((facing==='left'?-1:1)*(tip[0]-grip[0])>100);
     }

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

test('mounted swords recover into the identical guard cel; side strikes mirror the blade about its grip',async()=>{
 const {drawMountedSword,flightSwordFit}=await import('../outputs/sky-island-preview/rig/starSwordSide.mjs');
 const previous=globalThis.Image;
 globalThis.Image=class{
  get naturalWidth(){return this.src.includes('-contact-')?768:1536;}
  get naturalHeight(){return this.src.includes('-contact-')?512:1024;}
  async decode(){}
 };
 try{
  for(const outfit of outfits)for(const heroGender of ['boy','girl'])
   for(const weapon of ['practice','wooden-spirit-sword',bamboo,flower,'sky-seal-sword']){
    const gear={outfit,heroGender,...(weapon===flower||weapon==='sky-seal-sword'?{handAsset:{id:weapon,image:STAR_SWORD_IMAGE}}:{})};
    const fit=flightSwordFit(gear,weapon);
    assert.ok(fit);
    for(const facing of ['left','right','front','back']){
     const shots=[];
     for(const [time,phase] of [[0,0],[.69,0],[.49,1],[.36,2],[.1,3],[0,0]]){
      const ops=[],canvas={dataset:{}},ctx=new Proxy({canvas},{get:(target,key)=>target[key]??((...args)=>ops.push([key,...args]))});
      assert.equal(drawMountedSword(ctx,{x:160,y:200},132,gear,weapon,fit,facing,time),phase);
      shots.push(ops);
      if(facing==='left'||facing==='right'){
       const pose=JSON.parse(canvas.dataset.sharedSwordAction);
       if(phase===2)assert.ok((pose.tip[0]-pose.grip[0])*(facing==='left'?-1:1)>0);
       assert.equal(ops.some(([op,x,y])=>op==='scale'&&x===-1&&y===1),facing==='left');
      }
     }
     for(const i of [1,4,5])assert.deepEqual(shots[i],shots[0]);
    }
   }
 }finally{globalThis.Image=previous;}
});
