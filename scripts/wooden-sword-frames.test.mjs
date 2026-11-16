import test from 'node:test';
import assert from 'node:assert/strict';
import { drawWoodenSwordFrames, warmWoodenSwordFrames, woodenSwordArtworkMatches, woodenSwordFrameIndex } from '../outputs/sky-island-preview/rig/woodenSwordFrames.mjs';
import {createAttackRenderMode} from '../outputs/sky-island-preview/rig/attackRenderMode.mjs';

const jade = {outfit:'waterfall-jade-armor',heroGender:'boy'};

test('wooden chop has six ordered poses and the impact pose begins at the existing contact phase', () => {
  assert.deepEqual([0,.12,.28,.42,.46,.85,1].map(t=>woodenSwordFrameIndex(.7*(1-t))), [0,1,2,3,4,5,-1]);
});

test('painted sprites do not replace an unrelated outfit, accessory, hero or weapon', () => {
  for(const fields of [{head:'hat'},{back:'cape'},{aura:'charm'},{shoes:'boots'},{handAsset:{}},{bodyAtlas:'other'},{outfit:'cloud-robes'}]){
    assert.equal(woodenSwordArtworkMatches({...jade,...fields},'practice'),false);
  }
  assert.equal(woodenSwordArtworkMatches(jade,'cloud-trident'),false);
  assert.equal(woodenSwordArtworkMatches(jade,'wooden-spirit-sword'),true);
});

test('girl jade chop has a six-pose composite if the dedicated sheet has not loaded',async()=>{
 const girl={...jade,heroGender:'girl'},layers=[],girlSources=[];
 const image=()=>({naturalWidth:768,naturalHeight:512,decode:async()=>{}});
 await warmWoodenSwordFrames(image,'girl');
 const original=globalThis.document;
 const originalImage=globalThis.Image;
 globalThis.Image=class{complete=false;async decode(){}};
 globalThis.document={createElement(){const layer={getContext:()=>({drawImage:(art,...args)=>girlSources.push([art.src,...args]),save(){},restore(){},translate(){},scale(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){}})};layers.push(layer);return layer;}};
 try{
  const ctx={canvas:{dataset:{}},drawImage(){}};
  for(const facing of ['front','back','left','right'])for(const [index,phase] of [.02,.12,.28,.42,.51,.86].entries()){
   assert.equal(drawWoodenSwordFrames(ctx,{x:100,y:200},132,girl,'practice',.7*(1-phase),0,{facing}),true);
   assert.equal(ctx.canvas.dataset.woodenSwordFrame,`${facing}:${index}`);
  }
  assert.equal(layers.length,24);assert.equal(girlSources.filter(d=>d[0].endsWith('/girl-heads-v1.png')).length,24);
 }finally{
  if(original===undefined)delete globalThis.document;else globalThis.document=original;
  if(originalImage===undefined)delete globalThis.Image;else globalThis.Image=originalImage;
 }
});

test('girl jade uses a separate four-direction full-body sheet with stable visible height and soles',async()=>{
 const {drawPaintedGear}=await import('../outputs/sky-island-preview/rig/paintedGearFrames.mjs?girl-jade-asset');
 const originalImage=globalThis.Image;
 globalThis.Image=class{complete=true;naturalWidth=1024;naturalHeight=768;async decode(){}};
 try{
  const context={canvas:{dataset:{}},drawImage(...args){this.args=args;}};
  const actress={...jade,heroGender:'girl'},height=104,foot={x:80,y:240};
  const artHeights=[[149,151,143,149],[147,146,146,145],[165,162,166,162]];
  for(const [column,facing] of ['front','back','left','right'].entries()){
   for(const [frame,attack] of [.68,.36,.03].entries()){
    assert.equal(drawPaintedGear(context,foot,height,actress,'practice',attack,0,{facing}),true);
    assert.ok(context.args[0].src.endsWith('/redraw-girl-jade-wood-v2.webp'));
    assert.deepEqual(context.args.slice(1,5),[column*256,frame*256,256,256]);
    const [, , , , ,left,top,width]=context.args;
    assert.ok(Math.abs(top+250.5*width/256-foot.y)<1e-8);
    assert.ok(Math.abs(left+128*width/256-foot.x)<1e-8);
    assert.ok(Math.abs(artHeights[frame][column]*width/256-height*.875*(frame===1?.96:1))<1e-8);
   }
  }
  const draw=(loadout,weapon='practice',moving=false)=>drawPaintedGear(context,foot,height,loadout,weapon,.36,0,{facing:'front'},moving);
  for(const slot of ['head','back','aura','shoes','handAsset'])assert.equal(draw({...actress,[slot]:'different gear'}),false);
  assert.equal(draw(jade),false);
  assert.equal(draw(actress,'practice',true),false);
 }finally{
  if(originalImage===undefined)delete globalThis.Image;else globalThis.Image=originalImage;
 }
});

test('walking swings do not flip to planted art at a cave wall or affect another scene',()=>{
 const choose=createAttackRenderMode(),island={},cave={};
 assert.equal(choose(cave,.70,true),true);
 assert.equal(choose(cave,.55,false),true);
 assert.equal(choose(island,.55,false),false);
 assert.equal(choose(cave,.18,false),true);
 assert.equal(choose(cave,0,false),false);
 assert.equal(choose(cave,.70,false),false);
 assert.equal(choose(cave,.45,true),true);
 assert.equal(choose(cave,.40,false),true);
 assert.equal(choose(cave,.70,false),false);
});

test('each direction uses its own decoded atlas once and no second weapon overlay', async () => {
  const {warmWoodenSwordFrames,drawWoodenSwordFrames}=await import('../outputs/sky-island-preview/rig/woodenSwordFrames.mjs?cache-test');
  let allocations=0;
  const warm=()=>warmWoodenSwordFrames(()=>{allocations++;return {naturalWidth:768,naturalHeight:512,decode:async()=>{}};});
  assert.equal(await warm(),true);
  assert.equal(await warm(),true);
  assert.equal(allocations,4);
  const draws=[];
  const ctx={canvas:{dataset:{}},drawImage:(...args)=>draws.push(args)};
  for(const facing of ['front','back','left','right']){
    assert.equal(drawWoodenSwordFrames(ctx,{x:100,y:200},132,jade,'practice',.36,0,{facing}),true);
    assert.equal(ctx.canvas.dataset.woodenSwordFrame,facing+':4');
    assert.equal(ctx.canvas.dataset.rigHandAsset,'practice');
  }
  assert.equal(new Set(draws.map(p=>p[0].src)).size,4);
  assert.deepEqual(draws.map(p=>p.slice(1,5)),Array(4).fill([256,256,256,256]));
  assert.equal(drawWoodenSwordFrames(ctx,{x:100,y:200},132,jade,'practice',.36,0,{facing:'back',airborne:true}),false);
  assert.equal(ctx.canvas.dataset.woodenSwordFrame,undefined);
  assert.equal(drawWoodenSwordFrames(ctx,{x:100,y:200},132,jade,'practice',.36,0,{facing:'right'},true),false);
  assert.equal(draws.length,4,'a moving strike leaves the gait to the layered rig');
});
