import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {drawStarSwordWalk,STAR_SWORD_ID,STAR_SWORD_IMAGE} from '../outputs/sky-island-preview/rig/starSwordSide.mjs';
import {starSwordWalkCel,starSwordWalkFrame,starSwordWalkProfile} from '../outputs/sky-island-preview/rig/starSwordWalk.mjs';

const handAsset={id:STAR_SWORD_ID,image:STAR_SWORD_IMAGE};
test('Star Sword walk uses each of its four complete cels from travel, then loops',async()=>{
 const saved=globalThis.Image;
 globalThis.Image=class {
  get naturalWidth(){return this.src===STAR_SWORD_IMAGE?1330:this.src.includes('-rear-')?1254:1536;}
  get naturalHeight(){return this.src===STAR_SWORD_IMAGE?1182:this.src.includes('-rear-')?1254:1024;}
  async decode(){}
 };
 try{
  const ctx={canvas:{dataset:{}},ops:[]};
  for(const key of ['save','restore','translate','scale','rotate','drawImage'])ctx[key]=(...args)=>ctx.ops.push([key,...args]);
  const p={x:100,y:250},size=165;
  for(const heroGender of ['boy','girl'])for(const outfit of ['cloud-robes','waterfall-jade-armor']){
   const loadout={heroGender,outfit,handAsset};
   for(const facing of ['back','front','left','right']){
    const profile=starSwordWalkProfile(outfit==='cloud-robes'?outfit:'water-armor',heroGender,facing);
    const draw=(walk,weapon=STAR_SWORD_ID)=>drawStarSwordWalk(ctx,p,size,loadout,weapon,walk,facing);
    assert.equal(draw(1,'practice'),'unused');
    if(!profile){assert.equal(draw(1),'unused');continue;}
    assert.equal((await readFile(new URL(`../public${profile.image}`,import.meta.url))).toString('ascii',8,12),'WEBP');
    for(let i=0;i<5;i++){
     const expected=i%4,walk=(i+.12)/.68,scale=size/profile.density;
     assert.equal(starSwordWalkFrame(walk),expected);
     ctx.ops.length=0;
     assert.equal(draw(walk),'drawn');
     assert.equal(JSON.parse(ctx.canvas.dataset.starSwordWalk).frame,expected);
     const [groundX,sole,gripX,gripY]=profile.frames[expected],crop=starSwordWalkCel(facing,expected);
     const [sword,body]=ctx.ops.filter(x=>x[0]==='drawImage');
     assert.equal(sword[1].src,STAR_SWORD_IMAGE);
     assert.equal(body[1].src,profile.image);
     assert.deepEqual(body.slice(2),[...crop,0,0,crop[2],crop[3]]);
     assert.deepEqual(ctx.ops.filter(x=>x[0]==='translate'),[['translate',p.x-groundX*scale,p.y-sole*scale],['translate',gripX,gripY]]);
     assert.deepEqual(ctx.ops.filter(x=>x[0]==='scale'),[['scale',scale,scale]]);
    }
   }
  }
 } finally { globalThis.Image=saved; }
});
