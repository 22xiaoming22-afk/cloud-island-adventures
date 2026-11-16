import test from 'node:test';
import assert from 'node:assert/strict';
import {drawPaintedGear} from '../outputs/sky-island-preview/rig/paintedGearFrames.mjs';

test('four independently fitted outfit atlases play all 48 poses and preserve loadout fallbacks',()=>{
 const OriginalImage=globalThis.Image;
 globalThis.Image=class{
  complete=true;
  naturalWidth=1024;
  naturalHeight=768;
  async decode(){}
 };
 try{
  const ctx={canvas:{dataset:{}},drawImage(...args){this.args=args;}};
  for(const outfit of ['quilted-samue','apron-cook','sailor-suit','garden-overalls']){
   const loadout={heroGender:'boy',outfit};
   const point={x:100,y:300};
   let registered;
   for(const [col,facing] of ['front','back','left','right'].entries()){
    for(const [row,time] of [.52,.36,.18].entries()){
     assert.equal(drawPaintedGear(ctx,point,104,loadout,'practice',time,0,{facing},false),true);
     assert.match(ctx.args[0].src,new RegExp('/redraw-boy-'+outfit+'-wood-v1\\.webp$'));
     assert.deepEqual(ctx.args.slice(1,5),[col*256,row*256,256,256]);
     registered??=ctx.args.slice(5);
     assert.deepEqual(ctx.args.slice(5),registered);
    }
   }
   const draw=(changes={},weapon='practice',motion={facing:'front'},moving=false)=>
    drawPaintedGear(ctx,point,104,{...loadout,...changes},weapon,.36,0,motion,moving);
   assert.equal(draw({},'wooden-spirit-sword'),true);
   for(const layer of ['head','back','aura','shoes','bodyAtlas','handAsset'])assert.equal(draw({[layer]:'other'}),false);
   assert.equal(draw({heroGender:'girl'}),true);
   assert.match(ctx.args[0].src,new RegExp('/redraw-girl-'+outfit+'-wood-v1\\.webp$'));
   assert.equal(draw({},'cloud-trident'),false);
   assert.equal(draw({},'practice',{facing:'front',airborne:true}),false);
   assert.equal(draw({},'practice',{facing:'front'},true),false);
  }
 }finally{
  if(OriginalImage)globalThis.Image=OriginalImage;
  else delete globalThis.Image;
 }
});
