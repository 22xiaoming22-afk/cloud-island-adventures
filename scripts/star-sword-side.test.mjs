import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {drawStarSwordSide, starSwordSideFrame, starSwordSideProfile, STAR_SWORD_ID, STAR_SWORD_IMAGE, THREE_SWORD_EDGES_IMAGE, swordDepthContact} from '../outputs/sky-island-preview/rig/starSwordSide.mjs';
import {starSwordDepthProfile} from '../outputs/sky-island-preview/rig/starSwordDepth.mjs';
import {sharedWeaponIdleProfile} from '../outputs/sky-island-preview/rig/sharedWeaponWalk.mjs';

const star = {id: STAR_SWORD_ID, image: STAR_SWORD_IMAGE};
const outfits = ['cloud-robes', 'waterfall-jade-armor'];
const genders = ['boy', 'girl'];
const at = (progress) => .7 * (1 - progress);

test('new side art covers only Star Sword in the two released outfits', () => {
 const sheets = new Set();
 for(const outfit of outfits)for(const heroGender of genders){
  const loadout={outfit,heroGender,handAsset:star};
  const profile = starSwordSideProfile(loadout, STAR_SWORD_ID);
  sheets.add(profile.image);
  for(const weapon of ['practice','wooden-spirit-sword','mist-flower-sword','moon-practice-sword'])assert.equal(starSwordSideProfile(loadout, weapon),undefined);
  assert.equal(starSwordSideProfile({...loadout,handAsset:{...star,image:'/other.png'}},STAR_SWORD_ID),undefined);
  assert.equal(starSwordSideProfile({...loadout,outfit:'phoenix-robes'},STAR_SWORD_ID),undefined);
  assert.equal(starSwordSideProfile({...loadout,back:'star-cape'},STAR_SWORD_ID),undefined);
 }
 assert.equal(sheets.size,4);
});

test('shared side renderer uses exact left/right cells, one scale, and one sword grip per pose', async () => {
 const OriginalImage = globalThis.Image;
 const ready = new Set();
 globalThis.Image = class {
  get naturalWidth(){return ready.has(this.src)?this.src===STAR_SWORD_IMAGE?1330:1536:0;}
  get naturalHeight(){return this.src===STAR_SWORD_IMAGE?1182:1024;}
  async decode(){}
 };
 try{
  const ctx={canvas:{dataset:{}},ops:[]};
  for(const name of ['save','restore','translate','scale','rotate','drawImage','arc','clip','beginPath'])ctx[name]=(...args)=>ctx.ops.push([name,...args]);
  for(const heroGender of genders)for(const outfit of outfits){
   const loadout={outfit,heroGender,handAsset:star}, p={x:90,y:110},size=175;
   const profile=starSwordSideProfile(loadout,STAR_SWORD_ID);
   const file=await readFile(new URL(`../public${profile.image}`,import.meta.url));
   assert.equal(file.toString('ascii',8,12),'WEBP');
   const draw=(facing,attack)=>drawStarSwordSide(ctx,p,size,loadout,STAR_SWORD_ID,attack,0,{facing});
   assert.equal(draw('left',.7),'pending');
   assert.equal(draw('diagonal',.7),'unused');
   assert.equal(draw('left',0),'unused');
   ready.add(profile.image).add(STAR_SWORD_IMAGE);
   for(const facing of ['left','right'])for(const [index,phase] of [.05,.24,.47,.85].entries()){
    ctx.ops.length=0;
    assert.equal(starSwordSideFrame(at(phase)),index);
    assert.equal(draw(facing,at(phase)),'drawn');
    assert.equal(ctx.canvas.dataset.equipmentAttackFrame,`${STAR_SWORD_ID}:${facing}:star-${index}`);
    const paints=ctx.ops.filter(([op])=>op==='drawImage'),guard=index===0||index===3;
    const weapon=paints[guard?1:0],body=paints[guard?0:1];
    if(guard){
     assert.deepEqual(paints[2],body);
     const {tip,grip}=JSON.parse(ctx.canvas.dataset.sharedSwordAction);
     assert.ok((facing==='left'?-1:1)*(tip[0]-grip[0])>grip[1]-tip[1]&&grip[1]>tip[1]);
    }
    assert.equal(weapon[1].src,STAR_SWORD_IMAGE);
    assert.deepEqual(weapon.slice(2,6),[750,0,305,1182]);
    assert.equal(body[1].src,profile.image);
    assert.deepEqual(body.slice(2),[384*index,facing==='left'?0:512,384,512,0,0,384,512]);
    const stand=sharedWeaponIdleProfile(loadout,STAR_SWORD_ID,facing);
    assert.deepEqual(ctx.ops.filter(([op])=>op==='scale'),[['scale',size/stand.density,size/stand.density]]);
    const [, , gripX, gripY]=profile[facing][index];
    assert.deepEqual(ctx.ops.filter(([op])=>op==='translate').at(-1),['translate',gripX,gripY]);
   }
  }
 }finally{globalThis.Image=OriginalImage;}
});

test('front/back Star Sword frames keep the same anatomical hand and land toward the target lane', async () => {
 const OriginalImage = globalThis.Image;
 globalThis.Image = class {
  get naturalWidth(){return this.src.includes('-contact-')?768:this.src===STAR_SWORD_IMAGE?1330:this.src===THREE_SWORD_EDGES_IMAGE?384:1536;}
  get naturalHeight(){return this.src.includes('-contact-')?512:this.src===STAR_SWORD_IMAGE?1182:this.src===THREE_SWORD_EDGES_IMAGE?768:1024;}
  async decode(){}
 };
 try {
  const ctx={canvas:{dataset:{}},ops:[]};
  for(const name of ['save','restore','translate','scale','rotate','drawImage','beginPath','arc','ellipse','clip'])ctx[name]=(...args)=>ctx.ops.push([name,...args]);
  for(const heroGender of genders)for(const outfit of outfits){
   const costume=outfit==='cloud-robes'?outfit:'water-armor';
   const profile=starSwordDepthProfile(costume,heroGender);
   const contact=swordDepthContact(costume,heroGender);
   assert.equal((await readFile(new URL(`../public${profile.image}`,import.meta.url))).toString('ascii',8,12),'WEBP');
   const loadout={outfit,heroGender,handAsset:star};
   for(const facing of ['front','back'])for(const [frame,phase] of [.04,.22,.48,.82].entries()){
    ctx.ops.length=0;
    assert.equal(drawStarSwordSide(ctx,{x:80,y:140},180,loadout,STAR_SWORD_ID,at(phase),0,{facing}),'drawn');
    const landed=frame===2;
    assert.equal(ctx.canvas.dataset.starSwordDepth,landed?contact.image:profile.image);
    const [origin,sole,gripX,gripY]=landed?contact[facing]:profile[facing][frame];
    if(!landed)assert.ok(facing==='front'?gripX>origin:gripX<origin,'left hand appears on the correct side of each facing');
    assert.deepEqual(ctx.ops.filter(([n])=>n==='translate').at(-1),['translate',gripX,gripY]);
    const paints=ctx.ops.filter(([n])=>n==='drawImage');
    const blade=paints[facing==='front'?1:0];
    const body=paints[facing==='front'?0:1];
    const front=facing==='front';
    if(front){
     const mask=ctx.ops.find(([name])=>name==='ellipse');
     assert.ok(mask[3]>=18&&mask[4]>=18,'the fingers cover the hilt across the width of the painted fist');
     assert.deepEqual(paints.at(-1),body,'repaint the original hand in place above the sword');
    }
    const edgeOn=front!==landed;
    assert.equal(blade[1].src,edgeOn?THREE_SWORD_EDGES_IMAGE:STAR_SWORD_IMAGE);
    assert.deepEqual(blade.slice(2,6),edgeOn?[256,0,128,768]:[750,0,305,1182]);
    assert.deepEqual(body.slice(2,6),landed?[front?0:384,0,384,512]:[384*frame,front?0:512,384,512]);
    const {density}=sharedWeaponIdleProfile(loadout,STAR_SWORD_ID,facing);
    assert.deepEqual(ctx.ops.filter(([n])=>n==='scale'),[['scale',180/density,180/density]]);
    const [,angle]=ctx.ops.find(([n])=>n==='rotate');
    if(frame===3)assert.ok(Math.cos(angle)>.75,'recovery returns to guard');
    if(landed){
     const {tip,grip}=JSON.parse(ctx.canvas.dataset.sharedSwordAction);
     assert.deepEqual(grip,[gripX,gripY]);
     assert.ok(tip[0]>grip[0]+40);
     assert.ok((front?1:-1)*(tip[1]-grip[1])>100,'blade leaves the thumb side');
     assert.ok(tip[1]<sole-8,'the tip stays above the soles');
    }
   }
  }
 }finally{globalThis.Image=OriginalImage;}
});
