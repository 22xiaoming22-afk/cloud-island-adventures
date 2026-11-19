import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {drawPaintedGear,paintedGearDirections} from '../outputs/sky-island-preview/rig/paintedGearFrames.mjs';
import {supplementalGear} from '../outputs/sky-island-preview/rig/supplementalPaintedGear.mjs';

const cases=[
 ...Object.entries(supplementalGear).map(([key,definition])=>{
  const [look,weapon,worn]=key.split(':');
  const [slot,item]=(worn||'').split('=');
  const dash=look.indexOf('-');
  const version=definition.url.endsWith('-wear-v1.webp')?'wear-v1':'action-v1';
  return [look.slice(0,dash),look.slice(dash+1),worn?'practice':weapon,item||weapon,version,slot,item,definition.ground];
 }),
 ['girl','waterfall-jade-armor','sky-seal-sword','jade-star-sword','registered-v1','',''],
 ['girl','phoenix-robes','jade-training-axe','phoenix-axe','registered-v1','',''],
 ['girl','phoenix-robes','moon-practice-sword','phoenix-moon-sword','registered-v1','',''],
 ['girl','phoenix-robes','lotus-wand','phoenix-lotus-wand','registered-v1','',''],
 ['boy','jade-swordsman','practice','tea-leaf-fascinator','registered-v1','head','tea-leaf-fascinator'],
 ['boy','jade-swordsman','practice','little-dragon-kite','registered-v1','back','little-dragon-kite'],
 ['boy','jade-swordsman','practice','moon-chelsea-boots','registered-v1','shoes','moon-chelsea-boots'],
 ['boy','jade-swordsman','practice','cloud-aura','registered-v1','aura','cloud-aura'],
 ['boy','jade-swordsman','bamboo-training-mallet','sage-bamboo-training-mallet','registered-v1','',''],
 ['boy','jade-swordsman','moon-lantern','sage-moon-lantern','registered-v1','',''],
 ['girl','jade-swordsman','practice','tea-leaf-fascinator','registered-v1','head','tea-leaf-fascinator'],
 ['girl','jade-swordsman','practice','little-dragon-kite','registered-v1','back','little-dragon-kite'],
 ['girl','jade-swordsman','practice','moon-chelsea-boots','registered-v1','shoes','moon-chelsea-boots'],
 ['girl','jade-swordsman','practice','cloud-aura','registered-v1','aura','cloud-aura'],
 ['girl','jade-swordsman','bamboo-training-mallet','sage-bamboo-training-mallet','registered-v1','',''],
 ['girl','jade-swordsman','moon-lantern','sage-moon-lantern','registered-v1','',''],
 ['boy','storybook-pajamas','practice','storybook-pajamas-wood'],
 ['boy','workshop-smock','practice','workshop-smock-wood'],
 ['boy','cloud-raincoat','practice','cloud-raincoat-wood'],
 ['girl','nomad-vest','practice','nomad-vest-wood'],
 ['boy','kungfu-jumpsuit','practice','kungfu-jumpsuit-wood'],
 ['girl','kungfu-jumpsuit','practice','kungfu-jumpsuit-wood'],
 ['boy','trail-tunic','practice','trail-tunic-wood'],
 ['girl','patchwork-poncho','practice','patchwork-poncho-wood'],
 ['girl','storybook-pajamas','practice','storybook-pajamas-wood'],
 ['boy','festival-hanfu','practice','festival-hanfu-wood'],
 ['boy','riding-jacket','practice','riding-jacket-wood'],
 ['girl','festival-hanfu','practice','festival-hanfu-wood'],
 ['girl','workshop-smock','practice','workshop-smock-wood'],
 ['girl','riding-jacket','practice','riding-jacket-wood'],
 ['girl','cloud-raincoat','practice','cloud-raincoat-wood'],
 ['boy','nomad-vest','practice','nomad-vest-wood'],
 ['boy','festival-drummer','practice','festival-drummer-wood'],
 ['girl','festival-drummer','practice','festival-drummer-wood'],
 ['boy','jade-armor','practice','jade-armor-wood'],
 ['boy','winter-coat','practice','winter-coat-wood'],
 ['girl','winter-coat','practice','winter-coat-wood'],
 ['girl','jade-armor','practice','jade-armor-wood'],
 ['girl','trail-tunic','practice','trail-tunic-wood'],
 ['boy','patchwork-poncho','practice','patchwork-poncho-wood'],
 ['boy','martial-wrap','practice','martial-wrap-wood'],
 ['girl','martial-wrap','practice','martial-wrap-wood'],
 ['boy','cloud-suspender-set','practice','cloud-suspender-set-wood'],
 ['girl','cloud-suspender-set','practice','cloud-suspender-set-wood'],
 ['girl','bell-sleeve-suit','practice','bell-sleeve-suit-wood'],
 ['boy','bell-sleeve-suit','practice','bell-sleeve-suit-wood'],
 ['girl','quilted-samue','practice','quilted-samue-wood'],
 ['girl','apron-cook','practice','apron-cook-wood'],
 ['boy','petal-bubble-suit','practice','petal-bubble-suit-wood'],
 ['girl','festival-jester','practice','festival-jester-wood'],
 ['boy','silk-waist-wrap','practice','silk-waist-wrap-wood'],
 ['girl','silk-waist-wrap','practice','silk-waist-wrap-wood'],
 ['boy','little-band-leader','practice','little-band-leader-wood'],
 ['boy','festival-jester','practice','festival-jester-wood'],
 ['girl','little-band-leader','practice','little-band-leader-wood'],
 ['boy','wool-pinafore','practice','wool-pinafore-wood'],
 ['girl','wool-pinafore','practice','wool-pinafore-wood'],
 ['boy','cloud-duffel-set','practice','cloud-duffel-set-wood'],
 ['girl','cloud-duffel-set','practice','cloud-duffel-set-wood'],
 ['girl','silk-cocoon-coat','practice','silk-cocoon-coat-wood'],
 ['boy','silk-cocoon-coat','practice','silk-cocoon-coat-wood'],
 ['boy','acorn-dungaree','practice','acorn-dungaree-wood'],
 ['girl','acorn-dungaree','practice','acorn-dungaree-wood'],
 ['boy','tassel-trouser-set','practice','tassel-trouser-set-wood'],
 ['girl','paper-fold-jacket','practice','paper-fold-jacket-wood'],
 ['boy','paper-fold-jacket','practice','paper-fold-jacket-wood'],
 ['girl','tassel-trouser-set','practice','tassel-trouser-set-wood'],
 ['boy','cloud-mage','practice','cloud-mage-wood'],
 ['girl','cloud-mage','practice','cloud-mage-wood'],
 ['boy','cloud-mail-coat','practice','cloud-mail-coat-wood'],
 ['girl','cloud-mail-coat','practice','cloud-mail-coat-wood'],
 ['boy','pearl-tide-tunic','practice','pearl-tide-tunic-wood'],
 ['girl','pearl-tide-tunic','practice','pearl-tide-tunic-wood'],
 ['boy','ribbon-dance-suit','practice','ribbon-dance-suit-wood'],
 ['girl','ribbon-dance-suit','practice','ribbon-dance-suit-wood'],
 ['boy','tea-host-jacket','practice','tea-host-jacket-wood'],
 ['girl','tea-host-jacket','practice','tea-host-jacket-wood'],
 ['girl','petal-bubble-suit','practice','petal-bubble-suit-wood'],
 ['boy','cloud-flight-suit','practice','cloud-flight-suit-wood'],
 ['girl','cloud-flight-suit','practice','cloud-flight-suit-wood'],
 ...['forest-explorer','jade-swordsman','star-ranger'].flatMap(outfit=>['boy','girl'].map(gender=>[gender,outfit,'practice',outfit+'-wood'])),
 ['boy','cloud-robes','practice','cloud-robes-wood','v3'],
 ['girl','sailor-suit','practice','sailor-suit-wood'],
 ['girl','garden-overalls','practice','garden-overalls-wood'],
 ['girl','cloud-robes','practice','cloud-robes-wood'],
 ['girl','forest-explorer','cloud-folding-fan','forest-fan'],
 ['girl','waterfall-jade-armor','jade-flute','jade-flute'],
];
test('each new dedicated sheet uses twelve distinct cells and never replaces layered accessories or gait',()=>{
 const original=globalThis.Image;
 globalThis.Image=class{complete=true;naturalWidth=1024;naturalHeight=768;async decode(){}};
 try{
  const ctx={canvas:{dataset:{}},drawImage(...args){this.args=args;}},foot={x:100,y:200};
  for(const [heroGender,outfit,weapon,asset,version='v1',slot='',item='',ground=250.5] of cases){
   const expected='/assets/room/avatars/redraw-'+heroGender+'-'+asset+'-'+version+'.webp';
   const bytes=readFileSync(new URL('../public'+expected,import.meta.url));
   assert.ok(bytes.length>30&&bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP',expected);
   const rare=weapon==='sky-seal-sword'||weapon==='mist-flower-sword';
   const loadout={heroGender,outfit,...(slot?{[slot]:item}:{}),...(rare?{handAsset:{id:weapon,image:'/assets/cultivation/realm-swords-worn-v2.png'},bodyAtlas:'/assets/cultivation/waterward-armor-hero-storyboard-v2.png'}:{})},size=132;
   assert.deepEqual(paintedGearDirections(loadout,weapon),['front','back','left','right']);
   for(const [column,facing] of ['front','back','left','right'].entries())for(const [frame,attack] of [.68,.36,.04].entries()){
    assert.equal(drawPaintedGear(ctx,foot,size,loadout,weapon,attack,0,{facing}),true);
    assert.equal(ctx.args[0].src,expected);
    assert.deepEqual(ctx.args.slice(1,5),[column*256,frame*256,256,256]);
    const [x,y,w,h]=ctx.args.slice(5);
    assert.ok(Math.abs(x+w/2-foot.x)<1e-8);
    assert.ok(Math.abs(y+h*ground/256-foot.y)<1e-8);
    assert.equal(ctx.canvas.dataset.bodyAtlasSprite,String(weapon==='jade-flute'||rare));
   }
   const render=(gear,attackWeapon=weapon,moving=false)=>drawPaintedGear(ctx,foot,size,gear,attackWeapon,.36,0,{facing:'right'},moving);
   for(const key of ['aura','head','shoes','back','handAsset','bodyAtlas'])assert.equal(render({...loadout,[key]:'unrelated'}),false);
   assert.equal(render(loadout,'toy-nonexistent'),false);
   assert.equal(render(loadout,weapon,true),false);
  }
 }finally{
  if(original===undefined)delete globalThis.Image;else globalThis.Image=original;
 }
});
