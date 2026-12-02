import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import sharp from 'sharp';
import {weapons} from '../outputs/sky-island-preview/equipment.mjs';
import {isActiveGear} from '../outputs/sky-island-preview/rig/archivedGear.mjs';
import {rareArmorLoadout} from '../outputs/sky-island-preview/rig/rareGearUI.mjs';
import {drawSharedWeaponIdle,drawSharedWeaponWalk,sharedWeaponIdleProfile,sharedWalkProfile,sharedWalkFamily,walkingPlacement,woodenPalm} from '../outputs/sky-island-preview/rig/sharedWeaponWalk.mjs';
import {adventureSheathedSwordPose} from '../outputs/sky-island-preview/rig/handEquipment.mjs';
import {depthCarryEdge} from '../outputs/sky-island-preview/rig/starSwordSide.mjs';
import {starSwordDepthAngle} from '../outputs/sky-island-preview/rig/starSwordDepth.mjs';
import {frontToolPalms,rearRightPalms,sideToolPalms} from '../outputs/sky-island-preview/rig/sharedWalkRegistrations.mjs';

const headings=['back','front','left','right'],outfits=['cloud-robes','waterfall-jade-armor'],genders=['boy','girl'];
const avail=Object.keys(weapons).filter(isActiveGear);
const tips={
 practice:[.908,.012],
 'wooden-spirit-sword':[.908,.012],
 'bamboo-sheath-sword':[.527,.015],
 'mist-flower-sword':[119/245,12/1182],
 'sky-seal-sword':[141/305,12/1182],
};
const armor='waterfall-jade-armor',quests=['sky-seal-sword','mist-flower-sword'];
const wooden=id=>id==='practice'||id==='wooden-spirit-sword';

test('a known image size cannot publish the weapon before the character pixels decode',async()=>{
 const {drawSharedWeaponWalk:draw}=await import('../outputs/sky-island-preview/rig/sharedWeaponWalk.mjs?decode-test');
 const Original=globalThis.Image,wait=new Map(),ops=[];
 globalThis.Image=class{
  complete=true;
  get naturalWidth(){return this.src.includes('-side-walk-')?1536:400;}
  get naturalHeight(){return this.naturalWidth===1536?1024:700;}
  decode(){return new Promise(resolve=>wait.set(this.src,resolve));}
 };
 try{
  const c=new Proxy({canvas:{dataset:{}}},{get:(o,k)=>o[k]??((...args)=>ops.push([k,...args]))});
  const paint=()=>draw(c,{x:0,y:0},150,{outfit:armor,heroGender:'girl'},'cloud-folding-fan',0,'left');
  assert.equal(paint(),'pending');
  const [body,item]=[...wait.values()];item();await Promise.resolve();
  assert.equal(paint(),'pending');assert.equal(ops.length,0);
  body();await Promise.resolve();assert.equal(paint(),'drawn');
 }finally{globalThis.Image=Original;}
});

test('sword scabbards stay on the same shoulder as stand transitions into a side step',()=>{
 const [x,y]=[200,105];
 for(const [facing,sign] of [['left',1],['right',-1]]){
  const idle=adventureSheathedSwordPose(facing,x,y,560,245,false);
  assert.deepEqual(adventureSheathedSwordPose(facing,x,y,560,245,true),idle);
  assert.equal(idle.x,x+sign*39);
  assert.equal(idle.height,245);
  assert.equal(idle.widthScale,1);
 }
});

test('all released weapons have planted poses paired to the walking character palette, size and grip',async()=>{
 const images=new Map();
 const sample=async(profile,frame,loadout,facing,idle)=>{
  const [cx,cy,w,h]=profile.cel(frame),[,,handX,handY,,hy]=profile.frames[frame];
  const [gx,gy]=woodenPalm(loadout,facing,idle,handX,handY,frame);
  if(!images.has(profile.image)){
   const source=await readFile(new URL('../public'+profile.image,import.meta.url));
   images.set(profile.image,await sharp(source).ensureAlpha().raw().toBuffer({resolveWithObject:true}));
  }
  const {data,info}=images.get(profile.image);
  let skin=0;
  for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
   const p=4*((cy+gy+dy)*info.width+cx+gx+dx),[r,g,b,a]=data.subarray(p,p+4);
   if(a>200&&r>g+18&&g>b+9)skin++;
  }
  assert.ok(skin>=20,`${profile.image} ${facing} ${frame} grip ${cx+gx},${cy+gy} must be on the painted palm, not just any opaque pixel`);
  let left=w,right=0,top=h,count=0;const brown=[0,0,0];
  for(let y=0;y<hy*1.35;y++)for(let x=0;x<w;x++){
   const k=4*((cy+y)*info.width+cx+x),r=data[k],g=data[k+1],b=data[k+2];
   if(data[k+3]<210)continue;
   left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);
   if(y>top+8&&y<hy&&r<166&&r>g*1.2&&g>b*1.12&&r>b*1.44){brown[0]+=r;brown[1]+=g;brown[2]+=b;count++;}
  }
  assert.ok(count>200,'sample includes the actual brown hair');
  return{width:(right-left)/profile.density,brown:brown.map(n=>n/count)};
 };
 for(const outfit of outfits)for(const heroGender of genders)for(const facing of headings){
  const loadout={outfit,heroGender},idle=sharedWeaponIdleProfile(loadout,'practice',facing),walk=sharedWalkProfile(loadout,facing);
  for(const id of avail)assert.equal(sharedWeaponIdleProfile(loadout,id,facing),idle);
  const key=[outfit,heroGender,facing].join('/');
  const stand=await sample(idle,0,loadout,facing,true),stride=await Promise.all([0,1,2,3].map(i=>sample(walk,i,loadout,facing,false)));
  const average=f=>stride.reduce((sum,s)=>sum+f(s),0)/stride.length;
  assert.ok(Math.abs(stand.width/average(s=>s.width)-1)<.075,key+' head width');
  assert.ok(stand.brown.every((n,i)=>Math.abs(n-average(s=>s.brown[i]))<12),key+' hair palette');
 }
 assert.equal(drawSharedWeaponIdle({},null,132,{outfit:'cloud-robes'},'moon-practice-sword','left'),'unused');
});

test('all active weapon options use shared full-body walking artwork in both outfits and all views',async()=>{
 const profiles=new Map();
 for(const id of Object.keys(weapons))assert.equal(!!sharedWalkFamily(id),isActiveGear(id),id);
 for(const outfit of outfits)for(const heroGender of genders)for(const dir of headings){
  const profile=sharedWalkProfile({outfit,heroGender},dir),{image,frames,dimensions}=profile;
  if(!profiles.has(image)){
   const bytes=await readFile(new URL('../public'+image,import.meta.url));
   assert.equal(bytes.toString('ascii',8,12),'WEBP',image);
   const rgba=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});
   assert.deepEqual([rgba.info.width,rgba.info.height],dimensions);
   profiles.set(image,rgba);
  }
  const {data,info}=profiles.get(image);
  assert.equal(frames.length,4);
  assert.equal(new Set(frames.map(p=>p.join(','))).size,4);
  for(const [i,pose] of frames.entries()){
   const [sx,sy,w,h]=profile.cel(i);
   for(const [j,point] of pose.entries())assert.ok(point>0&&point<(j%2?h:w),[outfit,heroGender,dir,i,j,point].join('/'));
   const [,,gx,gy]=pose;
   assert.ok(data[4*((sy+gy)*info.width+sx+gx)+3]>200,
    'A grip must be a painted pixel, not a transparent space: '+[outfit,heroGender,dir,i].join('/'));
  }
 }
 assert.equal(profiles.size,12);
 assert.equal(sharedWalkProfile({outfit:'forest-explorer',heroGender:'girl'},'front'),undefined);
});

test('all weapon walks pin the original item to its own grip and present one undeformed body cel',()=>{
 const original=globalThis.Image;
 globalThis.Image=class {
  get naturalWidth(){return this.src.includes('shared-walk-')&&this.src.includes('-sides-')?1774:this.src.includes('-side-walk-')?1536:this.src.includes('-walk-')?1254:400;}
  get naturalHeight(){return this.naturalWidth===1774?887:this.naturalWidth===1536?1024:this.naturalWidth===1254?1254:700;}
  async decode(){}
 };
 try{
  const ops=[],canvas={dataset:{}};
  const ctx=new Proxy({canvas},{get(target,key){return target[key]??((...args)=>ops.push([key,...args]));}});
  for(const outfit of outfits)for(const gender of genders)for(const id of avail)for(const facing of headings){
   const gear=rareArmorLoadout({loadout:{outfit},weapon:id,rareGear:{owned:[armor,...quests],armor:outfit===armor?armor:null},backpack:{heroGender:gender}});
   const profile=sharedWalkProfile(gear,facing),mode=walkingPlacement(id,facing,profile);
   for(let expected=0;expected<4;expected++){
    ops.length=0;
    assert.equal(drawSharedWeaponWalk(ctx,{x:200,y:400},137,gear,id,(expected+.1)/.68,facing),'drawn');
    const {id:held,family,frame,inFront}=JSON.parse(canvas.dataset.sharedWeaponWalk);
    const sideTool=['left','right'].includes(facing)&&!['sword','sheathed','flute'].includes(mode.family);
    const hiddenFist=sideTool&&outfit===armor&&gender==='boy'&&facing==='left'&&frame===2;
    assert.equal(held,id);assert.equal(family,mode.family);assert.equal(frame,expected);assert.equal(inFront,hiddenFist?false:mode.inFront);
    const paint=ops.filter(([op])=>op==='drawImage');
    assert.equal(paint.length,inFront&&mode.family!=='sheathed'?3:2);
    const body=paint[inFront?0:1],crop=profile.cel(frame);
    assert.equal(body[1].src,profile.image);
    assert.deepEqual(body.slice(2),[...crop,0,0,crop[2],crop[3]]);
    if(paint.length===3)assert.deepEqual(paint[2],body); // same pixels, clipped, never re-posed
    const scale=ops.find(([op])=>op==='scale');
    assert.equal(scale[1],scale[2]);
    assert.ok(!ops.some(([op])=>['transform','clearRect','setTransform'].includes(op)));
    if(mode.family==='sheathed')assert.ok(!ops.some(([op])=>op==='ellipse'));
    else{
     const [,,handX,handY]=profile.frames[frame];
     const side=['left','right'].includes(facing);
     const key=(outfit===armor?'water-armor':'cloud-robes')+':'+gender;
     const rearTool=facing==='back'&&mode.family!=='sword'&&id!=='jade-flute';
     const [gx,gy]=sideTool?sideToolPalms[key+':'+facing][frame+1]:rearTool?rearRightPalms[key][frame+1]:facing==='front'&&mode.family!=='sword'?frontToolPalms[key][frame+1]:wooden(id)||side&&mode.family==='sword'?woodenPalm(gear,facing,false,handX,handY,frame):[handX,handY];
     if(sideTool)assert.ok(gx<profile.frames[frame][0]||facing==='right'&&outfit===armor&&gender==='girl','the wrist must belong to the painted right arm');
     if(rearTool)assert.ok(gx>profile.frames[frame][0],id+' stays in the right hand when seen from behind');
     if(facing==='front'&&mode.family!=='sword')assert.ok(gx<profile.frames[frame][0]&&mode.angle<=0,id+' stays on the side of its painted attack hand');
     if(side)assert.ok((inFront||hiddenFist)&&(facing==='right'?1:-1)*mode.angle>0,id+' carries forward even when the palm is occluded by armor');
     if(side&&id==='silk-lantern-pole')assert.equal(mode.flip,facing==='left');
     assert.ok(ops.some(([op,x,y])=>op==='translate'&&x===gx&&y===gy));
     assert.equal(ops.some(([op])=>op==='ellipse'),inFront);
     if(wooden(id)||side&&mode.family==='sword'){
      assert.equal(inFront,true);
      const ellipse=ops.find(([op])=>op==='ellipse');
      assert.deepEqual(ellipse.slice(1,3),[gx,gy],'the original fingers cover the handle at the same point');
     }
    }
    if(tips[id]){
     const blade=paint[inFront?1:0];
     const [,angle]=ops.find(([op])=>op==='rotate');
     const edge=facing==='front'&&depthCarryEdge(id),tip=edge?edge.tip:tips[id];
     if(edge){assert.equal(blade[1].src,edge.image);assert.deepEqual(blade.slice(2,6),edge.crop);}
     const tipX=blade[6]+blade[8]*tip[0],tipY=blade[7]+blade[9]*tip[1];
     const down=tipX*Math.sin(angle)+tipY*Math.cos(angle);
     const across=tipX*Math.cos(angle)-tipY*Math.sin(angle);
     if(wooden(id)||facing==='left'||facing==='right'){
      const forward=facing==='left'||facing==='back'?-1:1;
      assert.ok(down<0&&forward*across>0,'the actual tip, not merely the palm, must point in the facing direction');
      if(facing==='left'||facing==='right')assert.ok(forward*across>-down,'side guard projects ahead, not almost vertically over the fist');
     }else{
      assert.ok(-down>Math.abs(across));
      assert.ok(Math.abs(Math.atan2(across,-down)-starSwordDepthAngle(facing,0))<1e-6,id+' matches first strike guard');
     }
     if(!wooden(id)&&(facing==='left'||facing==='right')){
      assert.equal(Math.sign(across),facing==='left'?-1:1);
      assert.equal(inFront,true,'the grip stays in front of the side-facing torso');
      const mask=ops.find(([op])=>op==='ellipse');
      assert.ok(mask[3]>=16*profile.density/560,'the painted fingers cover the handle');
     }
    }
    if(mode.family==='lantern')assert.equal(mode.angle,0);
   }
  }
 }finally{globalThis.Image=original;}
});

test('footstep art is only selected for ordinary ground walking, after the attack path',async()=>{
 const rig=await readFile(new URL('../outputs/sky-island-preview/rig/adventureRig.mjs',import.meta.url),'utf8');
 assert.match(rig,/if \(!\(attack > 0\) && moving && hurt <= 1\.6 && !locomotion\.airborne\) \{\s*const result = drawSharedWeaponWalk/);
 const game=await readFile(new URL('../outputs/sky-island-preview/game.mjs',import.meta.url),'utf8');
 assert.match(game,/mountCaveAdventure\(\{[^\n]+sharedHero:drawCombatEquipment/);
});
