import test from 'node:test';
import assert from 'node:assert/strict';
import {actorFrames,createGroundMotion} from '../outputs/sky-island-preview/rig/groundMotion.mjs';
import {MAX_STEER_BATCH,MAX_STEER_PENDING,STEP_MS} from '../outputs/sky-island-preview/rig/steering.mjs';
import {freshServerWorld,applyWorldIntent} from '../src/modules/ServerProgress/world-engine.mjs';

for(const delays of [[650],[1200],[1800],[2200],[2800],[650,2600,2000,300,2800]])test('30s steering, reply delays '+delays.join('/')+'ms',()=>{
 const m=createGroundMotion({start:{x:7,y:9},blocked:()=>false,animate(){}});
 let state=freshServerWorld(10000),ack=null,replies=0,maxPending=0;
 for(let ms=0;ms<=30000;ms+=STEP_MS){
  if(ack&&ms>=ack.at){assert(m.ack(ack.end));ack=null;replies++;}
  // Back-and-forth on the same clear fraction of a tile; no wall can explain a stop.
  assert(m.steer((ms/STEP_MS)%2? -1:1,0,ms),'input stopped at '+ms);
  maxPending=Math.max(maxPending,m.pending());
  if(!ack){const cmd=m.next(ms,false);if(cmd){
   const r=applyWorldIntent(state,cmd,10000+ms);assert(r.ok,JSON.stringify({ms,error:r.reason}));state=r.next;
   ack={at:ms+delays[replies%delays.length],end:{...state.state.hero}};
  }}
 }
 assert(replies>=9);assert(maxPending<=MAX_STEER_PENDING);
});

test('no replies still stop bounded prediction; death/teleport acknowledgement discards stale path',()=>{
 const m=createGroundMotion({start:{x:7,y:9},blocked:()=>false,animate(){}});
 for(let i=0;i<MAX_STEER_PENDING;i++)assert(m.steer(1,0,i*STEP_MS));
 assert.equal(m.pending(),MAX_STEER_PENDING);
 assert.equal(m.steer(1,0,100000),false);
 assert.equal(m.next(100000,true).dirs.length,MAX_STEER_BATCH);
 assert.equal(m.ack({x:7,y:9}),false);assert.equal(m.pending(),0);
});

test('larger batches never grant speed, teleport through walls or duplicate rewards',()=>{
 const s=freshServerWorld(0),cmd={kind:'steer_path',fromX:7,fromY:9,dirs:'26'.repeat(MAX_STEER_BATCH/2)};
 const deadline=(MAX_STEER_BATCH-1)*STEP_MS;
 assert.equal(applyWorldIntent(s,cmd,deadline-1).reason,'cooldown');
 const r=applyWorldIntent(s,cmd,deadline);assert(r.ok);
 assert.equal(r.next.state.hero.x,7);assert.deepEqual(r.next.state.materials,s.state.materials);
 assert.equal(applyWorldIntent(r.next,cmd,deadline).reason,'cooldown');
 assert.equal(applyWorldIntent(s,{...cmd,dirs:cmd.dirs+'2'},10000).reason,'invalid_command');
 assert.equal(applyWorldIntent(s,{...cmd,fromX:20},10000).reason,'blocked');
 s.state.objects.push({id:'test-wall',type:'tree',hp:1,x:8,y:9});
 assert.equal(applyWorldIntent(s,{...cmd,dirs:'2'.repeat(40)},10000).reason,'blocked');
 assert.equal(s.state.hero.x,7);
});

test('packet arrival jitter preserves unused server-clock credit, but cannot mint steps',()=>{
 let s=freshServerWorld(0),steps=0;
 const send=(n,now)=>{const r=applyWorldIntent(s,{kind:'steer_path',fromX:s.state.hero.x,fromY:s.state.hero.y,dirs:'26'.repeat(Math.ceil(n/2)).slice(0,n)},now);if(r.ok){s=r.next;steps+=n;}return r;};
 assert(send(2,100).ok);assert.equal(s.nextStep,100);
 assert(send(45,2301).ok);assert.equal(s.nextStep,2350);
 // The previous 1ms processing jitter must not reject this legal batch.
 assert(send(44,4500).ok);assert.equal(s.nextStep,4550);
 assert.equal(send(1,4500).reason,'cooldown');
 assert.equal(steps,91);assert.equal(steps*STEP_MS,s.nextStep);
 // Long offline time never accumulates an unlimited movement budget.
 assert(send(128,1000000).ok);assert.equal(s.nextStep,1000050);
 assert.equal(send(1,1000000).reason,'cooldown');
});

test('slow monster snapshots continue past 1.25s; clustered receipts do not reset to 50ms',()=>{
 const f=actorFrames();let actor={id:'wolf',hp:3,x:0,y:0,walk:0};f.accept([actor],0);
 actor={...actor,x:1};f.accept([actor],2200);
 const a=f.pose(actor,3450).x,b=f.pose(actor,4200).x;
 assert(a<b&&b<1);assert.equal(f.pose(actor,4400).x,1);
 actor={...actor,x:2};f.accept([actor],4400);
 actor={...actor,x:2.1};f.accept([actor],4450);
 assert(f.pose(actor,4650).x<1.3);
 assert.equal(f.pose(actor,20000).x,2.1); // no fabricated future path when offline
 assert.equal(actor.x,2.1);
});
