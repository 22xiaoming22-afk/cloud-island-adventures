import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createImpactLayer,playCombatContact} from '../outputs/sky-island-preview/rig/impactLayer.mjs';
import {drawMeleeTrace} from '../outputs/sky-island-preview/rig/spellArt.mjs';
import {drawWeaponImpact} from '../outputs/sky-island-preview/rig/weaponEffects.mjs';

const sword={id:'practice'}, trident={id:'cloud-trident'};
const frog=Object.freeze({id:'frog',kind:'reed-toad',x:4,y:6,hp:3,moving:true,warn:.2});
function canvas(){
 const calls=[];
 return [new Proxy({}, {get:(_,key)=>(...args)=>calls.push([key,...args])}),calls];
}

test('confirmed health edges play exactly once and paint a readable impact',()=>{
 const layer=createImpactLayer(),sounds=[];
 const onHit=(e,w)=>playCombatContact({play:cue=>sounds.push(cue)},e,w);
 const hit=Object.freeze({...frog,hp:2});
 layer.observe([frog],1,sword,onHit);
 layer.observe([hit],1.1,sword,onHit);
 layer.observe([hit],1.2,sword,onHit);
 assert.deepEqual(sounds,['weapon:blade:hit:practice','creature:reed-toad:hurt']);
 assert.ok(layer.hurt(frog.id,1.21)>0);
 const [ctx,calls]=canvas();
 layer.draw(ctx,(x,y)=>({x,y}),1,1.21);
 assert.ok(calls.some(([action,text])=>action==='fillText'&&text==='−1'));
 layer.draw(ctx,()=>assert.fail('expired effect'),1,2);
 layer.observe([{...hit,hp:3}],2,sword,onHit);
 assert.equal(sounds.length,2);
});

test('death fades independently of later snapshots, without reviving the actor',()=>{
 const layer=createImpactLayer(),sounds=[],onHit=(e,w)=>playCombatContact({play:cue=>sounds.push(cue)},e,w);
 const dead=Object.freeze({...frog,hp:0});
 layer.observe([frog],1,trident,onHit);
 layer.observe([dead],2,trident,onHit);
 assert.deepEqual(sounds,['weapon:jade:hit:cloud-trident','creature:reed-toad:death']);
 layer.observe([],2.2,trident,onHit);
 const [ghost]=layer.fading(2.25);
 assert.equal(ghost.hp,0);
 assert.equal(ghost.moving,false);
 assert.equal(ghost.warn,0);
 assert.ok(ghost.deathAlpha>0&&ghost.deathAlpha<1);
 assert.deepEqual(layer.fading(2.8),[]);
 const [ctx,calls]=canvas();
 layer.draw(ctx,(x,y)=>({x,y}),1,2.21);
 assert.ok(calls.some(([action,text])=>action==='fillText'&&text==='Defeated!'));
 layer.reset();
 layer.observe([dead],3,trident,onHit);
 assert.deepEqual(layer.fading(3.1),[]);
 assert.equal(sounds.length,2);
 assert.equal(dead.moving,true);
});

test('a missing actor is not reported as dead and a respawn removes its fade',()=>{
 const layer=createImpactLayer();
 layer.observe([frog],1,sword);
 layer.observe([],1.1,sword,()=>assert.fail('a disappearance is not a hit'));
 assert.deepEqual(layer.fading(1.2),[]);
 layer.observe([frog],1.2,sword);
 layer.observe([{...frog,hp:0}],1.3,sword);
 layer.observe([frog],1.4,sword,()=>assert.fail('a respawn is not a hit'));
 assert.deepEqual(layer.fading(1.5),[]);
});

test('trident removes the long swing line and keeps a compact contact burst',()=>{
 const [ctx,calls]=canvas(),point={x:100,y:100};
 drawMeleeTrace(ctx,point,1,1,.5,'staff',0,trident.id);
 assert.deepEqual(calls,[]);
 drawWeaponImpact(ctx,point,1,trident,.24);
 assert.ok(calls.some(([action])=>action==='arc'));
 assert.ok(!calls.some(([action])=>action==='quadraticCurveTo'));
 const before=calls.length;
 for(const id of ['practice','wooden-spirit-sword','mist-flower-sword']){
  drawMeleeTrace(ctx,point,1,1,.5,'sword',0,id);
  assert.equal(calls.length,before,`${id} skips the generic swing trail`);
  const [hit,marks]=canvas();
  drawWeaponImpact(hit,point,1,{id},.24);
  assert.ok(marks.some(([action])=>action==='lineTo'),`${id} retains the contact sparks`);
  assert.ok(!marks.some(([action])=>action==='quadraticCurveTo'),`${id} skips the second arc on contact`);
 }
 drawMeleeTrace(ctx,point,1,1,.5,'sword',0,'moon-practice-sword');
 assert.ok(calls.some(([action])=>action==='bezierCurveTo'));
});
