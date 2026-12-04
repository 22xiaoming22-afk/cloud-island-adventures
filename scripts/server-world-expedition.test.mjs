import {test} from 'node:test';
import assert from 'node:assert/strict';
import {applyWorldIntent,freshServerWorld} from '../src/modules/ServerProgress/world-engine.mjs';
import {atFlightEdge} from '../src/modules/ServerProgress/world-flight.mjs';
import {packWorld,unpackWorld} from '../src/modules/ServerProgress/world-service.mjs';
import {blocked,land,WORLD_WIDTH,WORLD_HEIGHT} from '../outputs/sky-island-preview/world.mjs';
import {flightState,startIslandFlight,shouldAutoLand,predictFlightDisplay,createFlightPresentation,stepSkyRespawns,queueSkyRespawn,FLIGHT_SPEED,FLIGHT_PREVIEW_SECONDS,FLIGHT_LIFT_MS,FLIGHT_TOUCHDOWN_MS} from '../outputs/sky-island-preview/rig/islandFlight.mjs';

test('flight presentation eases up and down; the sword is gone on the touchdown frame',()=>{
 const pose=createFlightPresentation();
 const grounded={height:0,airborne:false,swordAlpha:0};
 assert.deepEqual(pose.sample(false,0),grounded);
 assert.equal(pose.sample(true,100).height,0);
 assert.ok(pose.sample(true,100+FLIGHT_LIFT_MS/2).height>0);
 const landing=100+FLIGHT_LIFT_MS;
 assert.equal(pose.sample(true,landing).height,28);
 assert.equal(pose.sample(false,landing).height,28);
 const descent=pose.sample(false,landing+FLIGHT_TOUCHDOWN_MS/2);
 assert.ok(descent.height>0&&descent.height<28&&descent.swordAlpha>0);
 assert.deepEqual(pose.sample(false,landing+FLIGHT_TOUCHDOWN_MS),grounded);
 assert.deepEqual(pose.sample(false,landing+2000),grounded);
});

test('quick landing reverses from the current height and reduced motion never waits',()=>{
 const pose=createFlightPresentation();
 pose.sample(false,0);
 pose.sample(true,100);
 const reversal=100+FLIGHT_LIFT_MS/2;
 const partial=pose.sample(true,reversal).height;
 assert.ok(partial>0&&partial<28);
 assert.equal(pose.sample(false,reversal).height,partial);
 assert.ok(pose.sample(false,reversal+80).height<partial);
 assert.deepEqual(pose.sample(false,reversal+90,true),{height:0,airborne:false,swordAlpha:0});
 pose.reset();
 assert.deepEqual(pose.sample(true,reversal+100),{height:28,airborne:true,swordAlpha:1});
});

test('flight display moves every frame before replies, with a bounded visual lead',()=>{
 const anchor={x:-2,y:5},dir={x:-1,y:0};let p=anchor;
 for(let i=0;i<25;i++){const next=predictFlightDisplay(p,anchor,dir,.016,100,100);assert.ok(next.x<p.x);p=next;}
 for(let i=0;i<120;i++)p=predictFlightDisplay(p,anchor,dir,.016,100,100);
 assert.ok(Math.abs(p.x-anchor.x)<=FLIGHT_SPEED*FLIGHT_PREVIEW_SECONDS+1e-6);
 assert.deepEqual(predictFlightDisplay(p,anchor,{x:0,y:0},.016,100,100,dir),p);
 const stopped=predictFlightDisplay(p,anchor,{x:0,y:0},.016,100,100);
 assert.ok(stopped.x>p.x&&stopped.x<anchor.x);
});
test('delayed flight receipts must not pull the rider opposite held input',()=>{
 for(const [x,y] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
  const d=Math.hypot(x,y),anchor={x:50,y:50},lead=FLIGHT_SPEED*FLIGHT_PREVIEW_SECONDS,p={x:anchor.x+x/d*lead,y:anchor.y+y/d*lead};
  const stale={x:anchor.x-(x+y)/d*.35,y:anchor.y-(y-x)/d*.35};
  const next=predictFlightDisplay(p,stale,{x,y},.016,100,100);
  assert.deepEqual(next,p);
  const catchingUp={x:anchor.x+x/d,y:anchor.y+y/d};
  const resumed=predictFlightDisplay(next,catchingUp,{x,y},.016,100,100);
  assert.ok((resumed.x-p.x)*x+(resumed.y-p.y)*y>0);
  const turned=predictFlightDisplay(resumed,catchingUp,{x:-x,y:-y},.016,100,100);
  assert.ok((turned.x-resumed.x)*x+(turned.y-resumed.y)*y<0);
 }
});
test('a 720ms flight delay with 200ms state ticks keeps all held frames moving',()=>{
 const input={x:1,y:0},idle={x:0,y:0};let p={x:10,y:20};
 for(let ms=16;ms<=4000;ms+=16){
  const confirmedAt=Math.max(0,Math.floor((ms-720)/200)*200);
  const pos={x:10+FLIGHT_SPEED*confirmedAt/1000,y:20};
  const next=predictFlightDisplay(p,pos,input,.016,100,100,confirmedAt?input:idle);
  assert.ok(next.x>p.x,`stall at ${ms}ms`);p=next;
 }
});
test('flight release waits in place until acknowledged, then settles without stepping onto land',()=>{
 const pos={x:12,y:20},ahead={x:13,y:20},input={x:1,y:0};
 assert.deepEqual(predictFlightDisplay(pos,ahead,{x:0,y:0},.016,100,100,input),pos);
 const stopped=predictFlightDisplay(pos,ahead,{x:0,y:0},.016,100,100,{x:0,y:0});
 assert.ok(stopped.x>pos.x&&stopped.x<ahead.x);
 assert.deepEqual(predictFlightDisplay(pos,pos,input,.016,100,100,input,p=>p.x<=12),pos);
 const parallel=predictFlightDisplay(pos,{x:12,y:21},input,.016,100,100,input,p=>p.y<=20);
 assert.ok(parallel.x>pos.x);
 assert.equal(parallel.y,pos.y);
});
test('the flying sword keeps its takeoff heading until steered, including on attack and landing',()=>{
 const pose=createFlightPresentation();
 pose.sample(false,0);
 pose.sample(true,100,false,'right');
 assert.equal(pose.heading('right'),0);
 pose.sample(true,2300,false,'back');
 assert.equal(pose.heading('back'),0);
 pose.steer('front');
 pose.sample(true,4500,false,'left');
 assert.equal(pose.heading('left'),Math.PI/2);
 pose.sample(false,4600,false,'right');
 assert.equal(pose.heading('right'),Math.PI/2);
 pose.sample(false,4600+FLIGHT_TOUCHDOWN_MS,false,'right');
 assert.equal(pose.heading('right'),0);
 pose.sample(true,5500,true,'back');
 assert.equal(pose.heading('front'),-Math.PI/2);
});
const reload=s=>unpackWorld(JSON.parse(JSON.stringify(packWorld(s))));
test('takeoff can hover on its shore tile, but inland or a return from open sky lands even at rest',()=>{
 const f=flightState(),isLand=(x,y)=>x>=0&&y>=0,shore={x:0,y:2};
 startIslandFlight(f,shore);
 assert.equal(shouldAutoLand(f,shore,isLand),false);
 assert.equal(shouldAutoLand(f,{x:1,y:2},isLand),true);
 assert.equal(shouldAutoLand(f,{x:0,y:3},isLand),true);
 assert.equal(shouldAutoLand(f,{x:-1,y:2},isLand),false);
 assert.equal(shouldAutoLand(f,{...shore,moving:false},isLand),true);
 f.active=false;startIslandFlight(f,shore);
 assert.equal(shouldAutoLand(f,shore,isLand),false);
});
test('server lands on the first shore tile after flying out and stops flight movement',()=>{
 let s=freshServerWorld(1000);const act=(cmd,dt=0)=>{const v=applyWorldIntent(s,cmd,s.last+dt);assert.equal(v.ok,true,v.reason);s=reload(v.next);};
 let shore;for(let y=0;y<WORLD_HEIGHT&&!shore;y++)for(let x=0;x<WORLD_WIDTH;x++)if(atFlightEdge({x,y})&&!blocked(s.state,x,y)&&!land(x-1,y)){shore={x,y};break;}
 assert.ok(shore);s.state.hero={...shore};act({kind:'takeoff'});
 act({kind:'flight_input',x:0,y:0},100);assert.equal(s.flight.active,true);
 act({kind:'flight_input',x:-1,y:0});act({kind:'flight_input',x:1,y:0},150);
 assert.equal(s.flight.active,true);assert.equal(s.flight.reachedOpenSky,true);
 act({kind:'flight_input',x:1,y:0},150);
 assert.equal(s.flight.active,false);
 assert.deepEqual({x:s.state.hero.x,y:s.state.hero.y},shore);
 assert.deepEqual(s.flight.input,{x:0,y:0});
});
test('flight requires a shore, persists everyone in the sky, rejects forged damage, pays once, and lands on valid ground',()=>{
 let s=freshServerWorld(1000);const act=(cmd,dt=0)=>{const v=applyWorldIntent(s,cmd,s.last+dt);if(v.ok)s=reload(v.next);return v;};
 assert.equal(act({kind:'takeoff'}).reason,'protected');
 let shore;for(let y=0;y<WORLD_HEIGHT&&!shore;y++)for(let x=0;x<WORLD_WIDTH;x++)if(atFlightEdge({x,y})&&!blocked(s.state,x,y)){shore={x,y};break;}
 assert.ok(shore);s.state.hero={...shore};assert.equal(act({kind:'takeoff'}).ok,true);assert.ok(s.flight.foes.length>=20);
 assert.equal(act({kind:'flight_input',x:3,y:0}).reason,'invalid_command');assert.equal(act({kind:'flight_input',x:1,y:0}).ok,true);
 const o=s.flight.foes[0];o.hp=1;Object.assign(o,s.flight.position);const before=s.state.materials.crystal;
 assert.equal(act({kind:'sky_attack',target:o.id,damage:99}).reason,'invalid_command');
 assert.equal(act({kind:'sky_attack',target:o.id}).ok,true);assert.ok(s.state.materials.crystal>before);assert.equal(s.state.defeated,1);
 assert.equal(act({kind:'sky_attack',target:o.id}).reason,'unknown_target');
 assert.equal(act({kind:'land'}).ok,true);assert.equal(s.flight.active,false);assert.equal(blocked(s.state,s.state.hero.x,s.state.hero.y),false);
});
test('sky respawn counts idle flight plus outdoor time after landing, not inactive time; rewards once per defeat',()=>{
 let s=freshServerWorld(1000);
 const act=(cmd,ms=0)=>{const v=applyWorldIntent(s,cmd,s.last+ms);assert.ok(v.ok,v.reason);s=v.next;};
 let shore;for(let y=0;y<WORLD_HEIGHT&&!shore;y++)for(let x=0;x<WORLD_WIDTH;x++)if(atFlightEdge({x,y})&&!blocked(s.state,x,y)){shore={x,y};break;}
 s.state.hero={...shore};s.state.objects=s.state.objects.filter(o=>o.type!=='slime');act({kind:'takeoff'});
 const candidate=s.flight.foes.find(o=>Math.hypot(o.homeX-shore.x,o.homeY-shore.y)>=7);
 assert.ok(candidate);const {id,homeX,homeY}=candidate,crystals=s.state.materials.crystal;
 Object.assign(candidate,{x:shore.x,y:shore.y,kind:'cloud-owl',hp:1,maxHp:4});s.flight.foes=[candidate];
 const foe=()=>s.flight.foes.find(o=>o.id===id);
 act({kind:'sky_attack',target:id});assert.equal(foe().hp,0);assert.equal(foe().respawnRemaining,120);
 assert.equal(s.state.materials.crystal,crystals+1);
 const timer=value=>assert.ok(Math.abs(foe().respawnRemaining-value)<1e-7,`expected ${value}, got ${foe().respawnRemaining}`);
 act({kind:'flight_input',x:0,y:0},500);timer(119.5);
 act({kind:'land'});s=reload(s);timer(119.5);
 act({kind:'outdoor_tick'},86400000);timer(119);
 for(let i=0;i<237;i++)act({kind:'outdoor_tick'},500);
 assert.equal(foe().hp,0);timer(.5);
 s.defense.paused=true;assert.equal(applyWorldIntent(s,{kind:'outdoor_tick'},s.last+500).reason,'world_paused');timer(.5);s.defense.paused=false;
 act({kind:'outdoor_tick'},500);
 assert.deepEqual({x:foe().x,y:foe().y,hp:foe().hp},{x:homeX,y:homeY,hp:4});
 assert.equal(foe().skyRewardClaimed,false);assert.equal(s.state.materials.crystal,crystals+1);
 s.state.hero={...shore};act({kind:'takeoff'});Object.assign(foe(),shore,{hp:1});act({kind:'sky_attack',target:id});
 assert.equal(s.state.materials.crystal,crystals+2);assert.equal(s.state.defeated,2);
});
test('elite sky creatures use five minutes and return clear of player, other creatures and land',()=>{
 const f=flightState(),hero={x:5,y:5},world={width:40,height:40,isLand:(x,y)=>y>=7};
 const elite={id:'elite',kind:'sky-ray',hp:0,maxHp:12,homeX:5,homeY:5,engaged:true,windup:1,skyRewardClaimed:true};
 const neighbor={id:'neighbor',hp:3,x:12,y:5};f.foes=[elite,neighbor];queueSkyRespawn(elite);
 stepSkyRespawns(f,hero,299,world);assert.equal(elite.hp,0);assert.equal(elite.respawnRemaining,1);
 stepSkyRespawns(f,hero,1,{...world,isLand:()=>true});assert.equal(elite.hp,0);assert.equal(elite.respawnRemaining,0);
 stepSkyRespawns(f,hero,.05,world);assert.equal(elite.hp,12);assert.equal(elite.respawnRemaining,null);assert.equal(elite.windup,0);
 assert.ok(!world.isLand(elite.x,elite.y));assert.ok(Math.hypot(elite.x-hero.x,elite.y-hero.y)>=7);
 assert.ok(Math.hypot(elite.x-neighbor.x,elite.y-neighbor.y)>=2.6);
 assert.deepEqual([elite.homeX,elite.homeY],[5,5]);
});
test('night completion is server-owned: winning the last wave pays once, survives reload and cannot be fast-forwarded',()=>{
 let s=freshServerWorld(1000);const act=(cmd,dt=0)=>{const v=applyWorldIntent(s,cmd,s.last+dt);if(v.ok)s=reload(v.next);return v;};
 assert.equal(act({kind:'start_night'}).reason,'protected');s.state.caveAdventure.rescued=['glow-grotto'];assert.equal(act({kind:'start_night'}).ok,true);
 assert.equal(s.defense.phase,'dusk');assert.equal(act({kind:'outdoor_tick'},3600000).ok,true);assert.equal(s.defense.phase,'dusk');assert.ok(s.defense.time>7);
 s.defense.phase='night';s.defense.wave=3;s.defense.time=0;const before=s.state.materials.crystal;
 assert.equal(act({kind:'outdoor_tick'},500).ok,true);assert.equal(s.state.materials.crystal,before+12);
 assert.equal(s.defense.phase,'dawn');assert.equal(act({kind:'outdoor_tick'},500).ok,true);assert.equal(s.state.materials.crystal,before+12);
});
test('an injured outdoor enemy heals across distinct checkpoints without wall-clock healing or reviving on reconnect',()=>{
 let s=freshServerWorld(1000);const id='wild-slime0';const o=s.state.objects.find(a=>a.id===id);o.hp=1;o.maxHp=5;
 const step=ms=>{const v=applyWorldIntent(s,{kind:'outdoor_tick'},s.last+ms);assert.ok(v.ok);s=reload(v.next);};
 step(86400000);assert.equal(s.state.objects.find(a=>a.id===id).hp,1);
 for(let i=0;i<16;i++)step(500);assert.ok(s.state.objects.find(a=>a.id===id).hp>1);
});

test('one sky attack never steers, chases a saved target, or repeats on idle ticks',()=>{
 let world=freshServerWorld(1000);
 const shore={x:0,y:0};
 const flight=flightState();
 startIslandFlight(flight,shore);
 flight.position={x:10,y:-4};flight.input={x:0,y:0};flight.reachedOpenSky=true;
 flight.foes=flight.foes.slice(0,1);
 const foe=flight.foes[0];
 Object.assign(foe,{x:16,y:-4,homeX:16,homeY:-4,hp:6,maxHp:6});
 flight.target=foe.id;
 world.flight=flight;
 const idle={kind:'flight_input',x:0,y:0},attack={kind:'sky_attack',target:foe.id};
 const act=(command,dt=0)=>{
  const result=applyWorldIntent(world,command,world.last+dt);
  assert.ok(result.ok,result.reason);world=result.next;
 };
 const start={...flight.position};
 act(attack);
 for(let i=0;i<6;i++)act(idle,200);
 assert.equal(world.flight.foes[0].hp,6);
 assert.deepEqual([world.flight.position.x,world.flight.position.y],[start.x,start.y]);
 Object.assign(world.flight.foes[0],start);
 act(attack);assert.equal(world.flight.foes[0].hp,5);
 for(let i=0;i<6;i++)act(idle,200);
 assert.equal(world.flight.foes[0].hp,5);
 Object.assign(world.flight.foes[0],start);
 act({kind:'flight_input',x:1,y:0});
 act(attack);assert.equal(world.flight.foes[0].hp,4);
 assert.deepEqual(world.flight.input,{x:1,y:0});
 act({kind:'flight_input',x:1,y:0},100);
 assert.ok(world.flight.position.x>start.x);
});
