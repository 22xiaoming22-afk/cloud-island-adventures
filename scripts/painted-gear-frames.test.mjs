import test from 'node:test';
import assert from 'node:assert/strict';
import {drawPaintedGear,paintedPoseScale} from '../outputs/sky-island-preview/rig/paintedGearFrames.mjs';

test('Phoenix wood slash keeps each facing and selects the exact worn bow only',()=>{
 class ReadyImage {
  complete=true;
  naturalWidth=1024;
  naturalHeight=768;
  decode(){return Promise.resolve();}
 }
 const original=globalThis.Image;
 globalThis.Image=ReadyImage;
 try{
  const draws=[];
  const ctx={canvas:{dataset:{}},drawImage:(...args)=>draws.push(args)};
  const draw=(extras={},facing='front',progress=.5,weapon='practice',moving=false)=>
   drawPaintedGear(ctx,{x:150,y:210},134,{outfit:'phoenix-robes',...extras},weapon,.7*(1-progress),0,{facing},moving);
  for(const [column,facing] of ['front','back','left','right'].entries()){
   for(const [frame,progress] of [.2,.5,.76].entries()){
    assert.equal(draw({head:'silk-bow'},facing,progress),true);
    assert.deepEqual(draws.at(-1).slice(1,5),[column*256,frame*256,256,256]);
    assert.equal(ctx.canvas.dataset.equipmentPaintedSet,'phoenix-wood-silk-bow');
   }
  }
  assert.equal(draw(),true);
  assert.equal(ctx.canvas.dataset.equipmentPaintedSet,'phoenix-wood');
  assert.equal(draw({head:'phoenix-circlet'},'back'),true);
  assert.equal(ctx.canvas.dataset.equipmentPaintedSet,'phoenix-wood-circlet');
  assert.equal(draw({bodyAtlas:'/assets/cultivation/waterward-armor-hero-storyboard-v2.png',head:'silk-bow'},'back'),true);
  assert.equal(ctx.canvas.dataset.equipmentPaintedSet,'jade-wood-silk-bow');
  assert.equal(ctx.canvas.dataset.bodyAtlasSprite,'true');
  for(const extra of [{head:'unused-head'},{head:'silk-bow',shoes:'moon-chelsea-boots'},{head:'silk-bow',back:'star-cape'},{head:'silk-bow',aura:'jade-halo'},{head:'silk-bow',heroGender:'girl'}])assert.equal(draw(extra),false);
  assert.equal(draw({},'front',.5,'cloud-trident'),false);
  assert.equal(draw({},'front',.5,'practice',true),false);
  for(const [extras,weapon,expected] of [
   [{},'jade-training-axe','phoenix-axe'],
   [{outfit:'forest-explorer'},'cloud-folding-fan','forest-fan'],
   [{outfit:'waterfall-jade-armor'},'cloud-trident','jade-thrust'],
   [{outfit:'waterfall-jade-armor'},'jade-flute','jade-flute'],
   [{outfit:'waterfall-jade-armor',handAsset:{id:'mist-flower-sword',image:'/assets/cultivation/realm-swords-worn-v2.png'}},'mist-flower-sword','jade-flower-sword'],
   [{outfit:'waterfall-jade-armor',handAsset:{id:'sky-seal-sword',image:'/assets/cultivation/realm-swords-worn-v2.png'}},'sky-seal-sword','jade-star-sword-chop'],
   [{},'moon-practice-sword','phoenix-moon-sword'],
   [{},'lotus-wand','phoenix-lotus-wand'],
   [{head:'moon-tiara'},'practice','phoenix-wood-moon-tiara'],
   [{heroGender:'girl'},'practice','girl-phoenix-wood'],
   [{heroGender:'girl',aura:'jade-halo'},'practice','girl-phoenix-wood-halo'],
   [{heroGender:'girl',head:'moon-tiara'},'practice','girl-phoenix-wood-moon-tiara'],
   [{heroGender:'girl',back:'star-cape'},'practice','girl-phoenix-wood-star-cape'],
   [{heroGender:'girl',shoes:'moon-chelsea-boots'},'practice','girl-phoenix-wood-chelsea'],
   [{heroGender:'girl',outfit:'waterfall-jade-armor'},'cloud-trident','girl-jade-trident'],
   [{shoes:'moon-chelsea-boots'},'practice','phoenix-wood-chelsea'],
   [{aura:'jade-halo'},'practice','phoenix-wood-jade-halo'],
   [{back:'star-cape'},'practice','phoenix-wood-star-cape'],
  ]){
   for(const [column,facing] of ['front','back','left','right'].entries()){
    for(const [frame,progress] of [.2,.5,.76].entries()){
     assert.equal(draw(extras,facing,progress,weapon),true);
     assert.deepEqual(draws.at(-1).slice(1,5),[column*256,frame*256,256,256]);
     assert.equal(ctx.canvas.dataset.equipmentPaintedSet,expected);
    }
   }
   assert.equal(draw({...extras,head:'unused-head'},'front',.5,weapon),false);
  }
  assert.equal(draw({heroGender:'girl',aura:'moon-halo'}),false);
  assert.equal(draw({heroGender:'girl',head:'moon-tiara',back:'star-cape'}),false);
  assert.equal(draw({heroGender:'girl',shoes:'moon-chelsea-boots',aura:'jade-halo'}),false);
  assert.equal(draw({heroGender:'girl',aura:'jade-halo'},'front',.5,'practice',true),false);
  for(const handAsset of [undefined,{id:'sky-seal-sword',image:'/assets/cultivation/realm-swords-worn-v2.png'},{id:'mist-flower-sword',image:'/asset-other.png'}]){
   assert.equal(draw({outfit:'waterfall-jade-armor',handAsset},'back',.5,'mist-flower-sword'),false);
  }
 }finally{
  if(original===undefined)delete globalThis.Image;
  else globalThis.Image=original;
 }
});

test('both Phoenix bodies stay near standing height at every painted key, excluding blades and halos',()=>{
 for(const [profile,height,facingRows] of [
  ['phoenix-wood',248,[[80,91,79],[85,94,81],[81,95,78],[81,97,78]]],
  ['girl-phoenix-wood',263,[[71,81,68],[74,80,70],[69,80,67],[72,80,67]]],
  ['girl-phoenix-wood-halo',266,[[69,71,65],[71,72,67],[71,69,66],[72,71,67]]],
 ])for(const [column,row] of facingRows.entries())for(const [frame,crown] of row.entries()){
  const actor=(256-crown)/256*362*.885/height*paintedPoseScale(profile,column,frame);
  assert.ok(Math.abs(actor-(frame===1?.84:.875))<.004,`${profile}, ${column}, ${frame}: ${actor}`);
 }
 assert.equal(paintedPoseScale('fitted-boy:quilted-samue',0,0),1);
});
