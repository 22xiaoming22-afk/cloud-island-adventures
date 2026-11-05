// Run with: node --import ./scripts/slow-network-browser-qa.mjs scripts/server-world-browser-qa.mjs --actions
// QA_DELAYS='[650,2600,2000,300,2800]' varies response latency; default 2200ms.
// Disposable localhost-only browser fixture. Uses no production account or save.
import {registerHooks} from 'node:module';
import fs from 'node:fs';
const delays=JSON.parse(process.env.QA_DELAYS||'[2200]');
registerHooks({load(url,context,next){
 if(!url.endsWith('/scripts/server-world-browser-qa.mjs'))return next(url,context);
 let s=fs.readFileSync(new URL(url),'utf8');
 const replace=(a,b)=>{if(!s.includes(a))throw Error('Fixture anchor not found: '+a);s=s.replace(a,b);};
 replace('const reply=(res',`g.objects=g.objects.filter(o=>o.type!=='slime'||o===monster);seed.combat={immune:90,shots:[]};
 let testSpot;outer:for(let x=23;x<72;x++)inner:for(let y=12;y<56;y++){
 for(let i=-3;i<=5;i++)for(let j=-3;j<=3;j++)if(blocked(g,x+i,y+j))continue inner;
 testSpot={x,y};break outer;}assert.ok(testSpot);Object.assign(g.hero,testSpot);Object.assign(g.fox,testSpot);
 Object.assign(monster,{kind:'reed-toad',hp:40,maxHp:40,x:testSpot.x+3.8,y:testSpot.y,home:{x:testSpot.x+3.8,y:testSpot.y},windup:0,rest:0});
 g.creative=false;seed.defense.paused=false;seed.defense.phase='day';let slowReply=0;const delays=${JSON.stringify(delays)};
 const reply=(res`);
 replace('return reply(res,result.error?', 'await new Promise(resolve=>setTimeout(resolve,delays[slowReply++%delays.length]));return reply(res,result.error?');
 const begin=s.indexOf(' if(packedQA){const attempts='),end=s.lastIndexOf("}catch(e){console.error('World browser check failed:");
 if(begin<0||end<begin)throw Error('Fixture test boundaries not found');
 s=s.slice(0,begin)+`
 await a.locator('#world').focus();await a.waitForTimeout(500);
 await a.evaluate(()=>{window.motionFrames=[];window.motionDone=false;let last;
 const tick=t=>{const p=window.groundProbe();window.motionFrames.push({t,x:p.x,y:p.y,swing:p.swing,rev:p.revision,gap:last===undefined?0:t-last});last=t;if(!window.motionDone)requestAnimationFrame(tick)};requestAnimationFrame(tick);});
 for(let i=0;i<30;i++){
 const key=i%2?'a':'d';await a.keyboard.down(key);
 if(i%5===0)await a.keyboard.press('Space');
 await a.waitForTimeout(1000);await a.keyboard.up(key);
 }
 const report=await a.evaluate(()=>{window.motionDone=true;const f=window.motionFrames;let stopped=0,stopStart=null,longestStop=0;
 for(let i=1;i<f.length;i++){const same=Math.hypot(f[i].x-f[i-1].x,f[i].y-f[i-1].y)<.00001;
 if(same){stopStart??=f[i-1].t;longestStop=Math.max(longestStop,f[i].t-stopStart);if(f[i].t-stopStart>150)stopped+=f[i].gap;}else stopStart=null;}
 const gaps=f.slice(1).map(x=>x.gap).sort((a,b)=>a-b);
 return {duration:f.at(-1).t-f[0].t,frames:f.length,longestStop,stoppedOver150ms:stopped,p95Frame:gaps[Math.floor(gaps.length*.95)],maxFrame:gaps.at(-1),swings:f.filter(x=>x.swing>0).length,revisions:[...new Set(f.map(x=>x.rev))],first:f[0],last:f.at(-1)};});
 console.log('SLOW NETWORK BROWSER',JSON.stringify({delays,report,log,errors,net}));
 assert.deepEqual(errors,[]);assert.deepEqual(net,[]);assert.ok(report.longestStop<250,'unexpected walk pause '+report.longestStop);
 assert.ok(report.swings>20);assert.ok(report.revisions.length>8);assert.ok(report.p95Frame<50);
 `+s.slice(end);
 return {format:'module',shortCircuit:true,source:s};
}});
