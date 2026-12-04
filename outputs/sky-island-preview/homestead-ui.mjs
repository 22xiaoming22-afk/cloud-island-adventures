import {mountHouseStairs} from './rig/houseStairs.mjs';
import {islandHouseView} from './rig/islandHouseView.mjs';
import {floorPoint,floorCell} from './rig/cottageFloor.mjs';
import {homeChinese,mountHomePractice} from './rig/homePractice.mjs';
import {TRAIL_REVIEW_CATALOG as vocab} from './rig/trailReviewCatalog.mjs';
import {recordings} from './rig/trailReviewUI.mjs';
import {maxHeroHp} from './rig/speakingHealth.mjs';
import {homeStage,cozyHomes,welcomeFox} from './rig/homeAdventure.mjs';
import {furniturePlacementError} from './homestead.mjs';
import {createHomeRecovery} from './rig/homeRecovery.mjs';
import {homeExit,rescueExit} from './rig/homeExit.mjs';
import {recipes,deposits,mineEntrance,homestead,inventory,count,craft,homes,enterHome,enterMine,addFloor,changeFloor,placeFurniture,mine,furnitureKinds,editFurniture,undoFurniture,changeFurniture,storeMaterials,usePotion as drinkPotion} from './homestead.mjs';
import {indoorDefenseMessage} from './rig/indoorDefense.mjs';
import {atlasRect} from './animation.mjs';
import {createAdventureRig} from './rig/adventureRig.mjs';
import {mountIndoorWalk} from './rig/indoorWalk.mjs';
import {indoorLayout} from './house-layout.mjs';
const itemLabels={table:'Crafting table',bookshelf:'Bookcase',nest:'Spirit nest',wood:'🪵 Wood',stone:'🪨 Stone',crystal:'💎 Crystal',ironOre:'Iron ore',planks:'Planks',pickaxe:'Stone pick',ingot:'Iron ingot',ironPick:'Iron pick',stairs:'Stairs',lamp:'🏮 Lamp',chest:'📦 Chest',bed:'🛏 Bed',potion:'❤️ Potion',essence:'Spirit gems',repairKit:'Repair kit',reinforceKit:'Strong wall kit',wardBeacon:'Ward light'};
export function mountHomestead(getState,getDefense,save,walk,notify,spirits,playSound=()=>{},sendHome=null,connectedScope=null){
 const drawEquipment=createAdventureRig(),recovery=createHomeRecovery();let lastFrame=0;
 const panel=document.createElement('section');panel.className='save-panel homestead-panel';
 panel.innerHTML='<small>YOUR LITTLE WORLD</small><h3>🏠 Homes and mines</h3><p>Build a roof and a door. Walk to the door to go inside. Add up to three floors!</p><div class="house-list"></div><button class="mine-walk">⛏ Walk to the mine</button><button class="mine-enter">Enter mine</button><button class="workshop">🛠 Crafting table</button><button class="potion">❤️ Drink potion</button><p>Use wood and ore, not shop coins.</p>';
 if(sendHome){
  panel.querySelector('h3').textContent='🏠 Your houses';
  for(const node of panel.querySelectorAll('.mine-walk,.mine-enter,.workshop,.potion,p:last-child'))node.hidden=true;
 }
 document.querySelector('aside').prepend(panel);const houseList=panel.querySelector('.house-list');
 const scene=document.createElement('section');scene.className='homestead-scene';scene.hidden=true;scene.setAttribute('aria-label','Cloudhaven interior');scene.innerHTML='<div class="indoor-heading"><div><small>CLOUDHAVEN · YOUR LITTLE WORLD</small><h2></h2></div><button class="leave">← Go outside</button></div><div class="indoor-layout"><div><canvas width="760" height="400" aria-label="House interior or underground mine. Click a clear tile to walk; click ore to mine." tabindex="0"></canvas><p class="indoor-status" role="status"></p><div class="indoor-actions"></div></div><aside><h3>🛠 Make something</h3><p class="materials"></p><div class="recipes"></div><h3>🎒 Your items</h3><p class="inventory"></p><p>Make furniture here. My Room furniture stays in My Room.</p></aside></div>';
 document.querySelector('.stage').append(scene);const canvas=scene.querySelector('canvas'),ctx=canvas.getContext('2d');let action='walk',lastUI='',attackUntil=0,moveFrom=null,placementHints=[];
 const worldCanvas=document.getElementById('world');
 let inPlace=false,mapProject=null,exitWalk=false;
 const movement=mountIndoorWalk(document.querySelector('.stage'),getState,sendHome,()=>getDefense().paused,save,()=>inPlace?mapProject:geometry().painted?point:null,()=>!scene.hidden,(from,x,y)=>{
   const loc=getState().homestead?.location;
   if(!inPlace||loc?.floor!==0)return false;
   const q=indoorLayout(getState().homestead.homes[loc.id]);
   if(from.x!==q.exit.x||from.y!==q.exit.y||q.cells.some(p=>p.x===x&&p.y===y))return false;
   close();return true;
  });
 const stage=worldCanvas.closest('.stage');
 const stairsControl=mountHouseStairs(stage,()=>homestead(getState()).location,movement.walk,movement.isPending,async direction=>{
  if(sendHome)return sendHome({kind:'home_change_floor',direction});
  if(!changeFloor(getState(),direction))return false;
  refresh();await save();return true;
 },(ok,direction)=>status(ok?(direction>0?t('Up we go!','上樓了！'):t('Down we go!','下樓了！')):t('Tap the stairs to try again.','再點一次樓梯試試看。')),
 ()=>!scene.hidden&&!getDefense().paused,()=>{exitWalk=false;if(action!=='walk'){action='walk';refresh();}});
 stage.addEventListener('keydown',e=>{if(/^(Arrow(Up|Down|Left|Right)|[wasd])$/i.test(e.key))stairsControl.cancel();},true);
 const stairLabel=up=>up?t('Go up','上樓'):t('Go down','下樓');
 const recoveryLabel=document.createElement('p');recoveryLabel.className='indoor-recovery';recoveryLabel.setAttribute('role','status');recoveryLabel.style.cssText='margin:8px 0 14px;padding:12px 16px;border-radius:12px;background:#e4f1dc;color:#285640;font-weight:700;font-size:18px';scene.querySelector('.indoor-heading').after(recoveryLabel);
 const craftingDrawer=document.createElement('details'),craftingSummary=document.createElement('summary');craftingSummary.textContent='Make something';const craftingPanel=scene.querySelector('.indoor-layout > aside');craftingPanel.before(craftingDrawer);craftingDrawer.append(craftingSummary,craftingPanel);
 const roomDrawer=document.createElement('details'),roomSummary=document.createElement('summary');roomSummary.textContent='Decorate or change this room';const roomControls=scene.querySelector('.indoor-actions');roomControls.before(roomDrawer);roomDrawer.append(roomSummary,roomControls);
 const tools=document.createElement('section');tools.className='homestead-tools';tools.hidden=true;
 const craftNotice=document.createElement('div');craftNotice.className='craft-receipt';craftNotice.setAttribute('role','status');craftNotice.setAttribute('aria-atomic','true');document.body.append(craftNotice);
 const floorHint=document.createElement('p');floorHint.className='floor-material-hint';craftingPanel.querySelector('.recipes').after(floorHint);
 let craftBusy=false,craftVisit=0,receiptTimer;
 function showCraft(text,state,detail=''){
  clearTimeout(receiptTimer);craftNotice.replaceChildren();craftNotice.dataset.state=state;
  if(!text)return;
  const title=document.createElement('strong');title.textContent=text;craftNotice.append(title);
  if(detail){const line=document.createElement('span');line.textContent=detail;craftNotice.append(line);}
  if(state!=='pending')receiptTimer=setTimeout(()=>showCraft('',''),state==='error'?4000:2300);
 }
 tools.append(roomDrawer,craftingDrawer);
 function showScene(){
  document.querySelector('main > aside').prepend(tools);
  inPlace=!!islandHouseView(getState());
  document.body.classList.toggle('island-house-open',inPlace);document.body.classList.add('inside-homestead');
  scene.hidden=false;tools.hidden=false;(inPlace?worldCanvas:canvas).focus({preventScroll:true});
 }
 function hideScene(){
  craftVisit++;craftBusy=false;showCraft('','');
  stairsControl.hide();movement.reset();voice.stop();scene.hidden=true;tools.hidden=true;
  inPlace=false;mapProject=null;exitWalk=false;document.body.classList.remove('inside-homestead','island-house-open');
  document.getElementById('world').focus({preventScroll:true});
 }
 const art={};let roomArtStarted=false;
 function loadRoomArt(){if(roomArtStarted)return;roomArtStarted=true;for (const [name,url] of Object.entries({
   cottage:'/assets/room/decorations/woodland-loft-home-v3.webp',night:'/assets/room/decorations/woodland-loft-night-home-v3.webp',stairs:'/assets/room/decorations/forest-stairs-home-v2.webp',nest:'/assets/room/decorations/forest-mat-home-v2.webp'
  })) {const image=new Image();image.onload=()=>{art[name]=image;};image.src=url;}
  for(const[name,url]of Object.entries({hero:'/assets/room/cloudhaven-preview/hero-combat-v1.png',props:'/assets/room/cloudhaven-preview/village-props-v1.png',floor:'/assets/room/cloudhaven-preview/ground-materials-v1.png'})){const image=new Image();image.onload=()=>{art[name]=image;};image.src=url;}
  for(const item of Object.values(furnitureArt)){item.image=new Image();item.image.src='/assets/room/decorations/'+item.file+'.png';}
 }
 const siege=document.createElement('p');siege.className='indoor-siege';siege.setAttribute('role','status');siege.style.cssText='padding:14px 18px;background:#fff0c2;border:1px solid #c6ab62;border-radius:14px;color:#314e43;font-weight:700';scene.querySelector('.indoor-heading').after(siege);
 const resumeButton=document.createElement('button');resumeButton.textContent='Resume adventure';resumeButton.hidden=true;resumeButton.onclick=()=>{getDefense().paused=false;update();save();};siege.after(resumeButton);
 const rescueButton=document.createElement('button');rescueButton.textContent='Cloud Fox, help me out!';rescueButton.hidden=true;rescueButton.onclick=()=>close(true);siege.after(rescueButton);
 const status=text=>{scene.querySelector('.indoor-status').textContent=text;};
 const welcomeButton=document.createElement('button');welcomeButton.className='welcome-fox';welcomeButton.textContent='Welcome Cloud Fox';welcomeButton.hidden=true;scene.querySelector('.indoor-heading').append(welcomeButton);welcomeButton.onclick=()=>{const l=homestead(getState()).location;if(!allowed()||l?.kind!=='house')return;if(sendHome){void sendHome({kind:'home_welcome'}).then(ok=>{if(ok)status('Welcome home, Cloud Fox!');});return;}if(welcomeFox(getState(),l.id)){status('Welcome home, Cloud Fox! Your friend will help care for this house.');notify('Our cozy home is ready!');save();refresh();}};
 const review=mountHomePractice(getState,connectedScope),voice=recordings(msg=>{if(msg)status(msg);});
 const t=(en,zh)=>homeChinese(!!sendHome,getState().backpack?.slot||'1')?en+' · '+zh:en;
 const icon=(src)=>{const img=new Image();img.alt='';img.src=src;img.className='room-icon';return img;};
 const reviewButton=document.createElement('button'),hear=document.createElement('button');
 reviewButton.onclick=()=>review.open(null);hear.onclick=()=>{voice.prime();void voice.play(vocab.words.home.audio);};
 scene.querySelector('.indoor-heading').append(hear,reviewButton);
 const stepIcon='/assets/room/decorations/forest-stairs-home-v2.webp',woodIcon='/assets/ui/jade-v1/wood.webp';
 const furnitureArt={bed:{file:'jade-bed-v6',crop:[30,138,1624,744]},chest:{file:'lotus-chest-bench-v1'},table:{file:'tea-table-v1'},bookshelf:{file:'books-v6',crop:[55,82,1425,894]},nest:{file:'cushion-v6',crop:[17,109,1503,805]},lamp:{file:'lamp-v6',crop:[80,53,998,1251]}};
 // Indoor sprites are requested only on opening an interior.
 function drawFurniture(f,ctx2=ctx,p=point(f.x,f.y),scale=geometry().scale){const item=furnitureArt[f.kind],image=item.image;if(f.kind==='nest'&&art.nest){const w=49*scale;ctx2.drawImage(art.nest,p.x-w/2,p.y-w*.28,w,w*art.nest.height/art.nest.width);return;}if(!image.complete||!image.naturalWidth)return;const [x,y,w,h]=item.crop||[0,0,image.width,image.height],width=(f.kind==='lamp'?52:94)*scale,height=width*h/w;ctx2.save();ctx2.translate(p.x,p.y);if(f.rotation)ctx2.scale(-1,1);ctx2.drawImage(image,x,y,w,h,-width/2,-height+8*scale,width,height);ctx2.restore();}
 function refresh(){const s=getState(),h=homestead(s),l=h.location;reviewButton.hidden=l?.kind!=='house'||homeStage(s)!=='complete'||!review.available();reviewButton.textContent=t('Play with Fox','和雲狐玩聽音找圖');
 hear.hidden=l?.kind!=='house';hear.textContent='🔊';hear.setAttribute('aria-label',t('Hear the word home','聽「家」的英文'));
 scene.querySelector('.leave').textContent=t('← Go outside','出門');
 welcomeButton.textContent=t('Welcome Cloud Fox','邀請雲狐入住');
 craftingSummary.replaceChildren(icon(woodIcon),t('Craft','製作'));roomSummary.replaceChildren(icon(stepIcon),t('Change room','佈置木屋'));
 craftingPanel.querySelector('h3').hidden=true;craftingPanel.querySelector('p:last-child').hidden=true;
 craftingPanel.querySelectorAll('h3')[1].textContent=t('🎒 My items','我的物品');
 const showFloor=l?.kind==='house'&&h.homes[l.id].floors<3;
 const readyFloor=showFloor&&(s.creative||(inventory(s).stairs||0)>=1&&(inventory(s).planks||0)>=8);
 floorHint.hidden=!showFloor;floorHint.dataset.ready=String(!!readyFloor);
 floorHint.textContent=!showFloor?'':readyFloor?t('✓ Ready to add a floor!','✓ 材料齊了，可以加蓋一層！'):t('For the next floor','加蓋所需')+' · '+t('Planks','木板')+' '+Math.min(8,inventory(s).planks||0)+'/8 · '+t('Stair kit','樓梯組')+' '+Math.min(1,inventory(s).stairs||0)+'/1';
 placementHints=l?.kind==='house'&&furnitureKinds.includes(action)&&(s.creative||(inventory(s)[action]||0)>0)?indoorLayout(h.homes[l.id]).cells.filter(p=>!furniturePlacementError(s,action,p.x,p.y)):[];canvas.dataset.placementHints=JSON.stringify(placementHints);welcomeButton.hidden=!(l?.kind==='house'&&homeStage(s)==='home'&&cozyHomes(s).some(home=>home.id===l.id));scene.querySelector('h2').textContent=l?.kind==='house'?`${t('My home','我的家')} · ${l.floor+1} / ${h.homes[l.id].floors}`:l?.kind==='mine'?'💎 Crystal mine':'🛠 Crafting table';craftingPanel.querySelector('.materials').textContent=`🪵 ${s.materials.wood} · 🪨 ${s.materials.stone} · 💎 ${s.materials.crystal}${s.creative?' · Free Build: no materials needed':''}`;craftingPanel.querySelector('.inventory').textContent=Object.entries(inventory(s)).filter(([,n])=>n>0).map(([id,n])=>`${itemLabels[id]||id}：${n}`).join(' · ')||'No items yet. Gather some materials!';
 const recipeList=craftingPanel.querySelector('.recipes');recipeList.replaceChildren();for(const[id,r]of Object.entries(recipes)){if(sendHome&&!['planks','stairs'].includes(id))continue;const b=document.createElement('button');b.textContent=`${itemLabels[id]||r.name} — ${Object.entries(r.cost).map(([k,n])=>`${itemLabels[k]||k} ${n}`).join(' + ')}`;b.disabled=!s.creative&&Object.entries(r.cost).some(([k,n])=>count(s,k)<n)||!!(r.unique&&inventory(s)[r.output]);if(b.disabled&&!s.creative){const missing=Object.entries(r.cost).filter(([k,n])=>count(s,k)<n).map(([k,n])=>`${n-count(s,k)} ${itemLabels[k]||k}`);if(missing.length)b.textContent+=' · Need '+missing.join(' + ');}b.disabled ||= craftBusy;
  b.onclick=async()=>{
   if(craftBusy)return;
   const visit=craftVisit,before=inventory(getState())[r.output]||0;
   const name=id==='planks'?t('Planks','木板'):id==='stairs'?t('Stair kit','樓梯組'):r.name;
   craftBusy=true;showCraft(t('Making…','製作中…'),'pending');refresh();
   try{
    const ok=sendHome?await sendHome({kind:'home_craft',recipe:id}):craft(getState(),id).startsWith('Made ');
    if(!sendHome&&ok)await save();
    if(visit!==craftVisit)return;
    if(!ok){showCraft(t('Not confirmed. Check your items before trying again.','尚未確認成功，請先查看物品數量。'),'error');return;}
    const after=inventory(getState())[r.output]||0;
    showCraft(t('Made!','做好了！'),'success',name+' +'+r.count+'　'+before+' → '+after);
    playSound('craftDone');
   }catch{if(visit===craftVisit)showCraft(t('Not confirmed. Check your items.','尚未確認成功，請先查看物品數量。'),'error');}
   finally{if(visit===craftVisit){craftBusy=false;refresh();}}
  };if(id==='planks'||id==='stairs'){
  const name=document.createElement('strong'),cost=document.createElement('small');
  name.textContent=(id==='planks'?t('Planks','木板'):t('Stair kit','樓梯組'))+' +'+r.count;
  cost.textContent=id==='planks'?t('Wood','木頭')+' ×2':t('Planks','木板')+' ×6 + '+t('Stone','石頭')+' ×2';
  b.classList.add('craft-recipe');b.replaceChildren(icon(id==='planks'?woodIcon:stepIcon),name,cost);
 }recipeList.append(b);}
 const controls=roomControls;controls.replaceChildren();function button(label,fn){const b=document.createElement('button');b.textContent=label;b.onclick=()=>{fn();save();refresh();};controls.append(b);}
 if(sendHome){
  if(l?.kind!=='house')return;
  const house=h.homes[l.id],items=inventory(s);
  const request=(command,success)=>void sendHome(command).then(ok=>{if(ok)status(success);});
  if(house.floors<3)button(t('Add floor · 1 stair kit + 8 planks','加蓋一層 · 1 樓梯組＋8 木板'),()=>{
   if((items.stairs||0)<1||(items.planks||0)<8){craftingDrawer.open=true;status('Make a stair kit and 8 planks before adding a floor.');return;}
   request({kind:'home_add_floor'},'Floor added! Walk to the stairs to go up.');
  });
  if(inventory(s).nest>0)button(t('Place Spirit nest','放置睡墊'),()=>{action='nest';status('Tap a green tile.');});
  return;
 }
 if(l?.kind==='house'){button('Add a floor · 1 stairs + 8 planks',()=>status(addFloor(s)));for(const kind of furnitureKinds.filter(kind=>s.creative||(inventory(s)[kind]||0)>0))button(`Place ${itemLabels[kind]} (${inventory(s)[kind]||0})`,()=>{action=kind;moveFrom=null;status(inventory(s)[kind]>0||s.creative?'Tap a green tile. Door and stair paths stay clear.':'Craft this item first.');});for(const mode of ['move','turn','remove'])button(mode[0].toUpperCase()+mode.slice(1)+' furniture',()=>{action=mode;moveFrom=null;status('Choose a piece of furniture.');});button('Undo room edit',()=>status(undoFurniture(s)));button('Walk',()=>{action='walk';moveFrom=null;status('Click a clear spot to walk there.');});const store=document.createElement('div');store.className='chest-controls';const select=document.createElement('select');select.setAttribute('aria-label','Chest material');for(const k of ['wood','stone','crystal','ironOre','planks','ingot'])select.append(new Option(`${itemLabels[k]||k} · stored ${h.homes[l.id].storage?.[k]||0}`,k));store.append(select);for(const [label,n]of [['Store 5',5],['Take 5',-5]]){const b=document.createElement('button');b.textContent=label;b.onclick=()=>{status(storeMaterials(s,select.value,n));save();refresh();};store.append(b);}store.hidden=!h.homes[l.id].furniture.some(f=>f.kind==='chest'&&f.floor===l.floor);controls.append(store);}
 }
 function open(){loadRoomArt();recovery.reset();lastFrame=0;craftingDrawer.open=!homestead(getState()).location;roomDrawer.open=false;rescueButton.hidden=true;movement.reset();action='walk';const s=getState(),l=homestead(s).location;if(!sendHome&&l?.kind==='house')s.fortifications.openGates=s.fortifications.openGates.filter(k=>k!==l.id);showScene();const guideNest=l?.kind==='house'&&l.floor===0&&homeStage(s)==='home'&&!s.creative&&inventory(s).nest>0;update();if(guideNest)action='nest';refresh();status(guideNest?t('Tap a green tile.','點綠色地格放睡墊。'):t('Tap to walk.','點地板走路。'));if(!sendHome)save();}
 function allowed(){if(getDefense().paused){notify('Unpause to continue.');return false;}return true;}
 panel.querySelector('.mine-walk').onclick=()=>{if(allowed())walk(mineEntrance);};panel.querySelector('.mine-enter').onclick=()=>{if(!allowed())return;const error=enterMine(getState());if(error)notify(error);else open();};
 panel.querySelector('.workshop').onclick=()=>{if(allowed())open();};panel.querySelector('.potion').onclick=()=>{notify(drinkPotion(getState()));save();};
 function close(rescue=false){stairsControl.cancel();if(sendHome){void sendHome({kind:'home_leave'});return;}const s=getState(),l=homestead(s).location;if(l?.kind==='house'){const exit=rescue?rescueExit(s):homeExit(s,l.id);if(!exit){rescueButton.hidden=false;status('Door blocked. Ask Cloud Fox to take you to safety.');return;}s.hero={...exit};s.fox={...exit};}recovery.reset();homestead(s).location=null;hideScene();void Promise.resolve(save()).then(ok=>notify(ok===false?'Could not save. Keep this page open and export a backup.':'Welcome back! Your buildings and place are saved.'));}
 scene.querySelector('.leave').onclick=()=>close();document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!scene.hidden&&!document.querySelector('dialog[open]')){e.preventDefault();close();}});
 const geometry=()=>{const s=getState(),l=homestead(s).location,q=l?.kind==='house'?indoorLayout(homestead(s).homes[l.id]):{width:8,height:8};if(l?.kind==='house'&&q.cells.length===q.width*q.height){
   return {q,painted:true,scale:Math.min(1.25,8/Math.max(q.width,q.height)),ox:380};
  }const scale=Math.min(1.3,680/((q.width+q.height)*40),260/((q.width+q.height)*23));return {q,scale,ox:380-(q.width-q.height)*20*scale};};
 const point=(x,y,z=0)=>{const{scale,ox,painted,q}=geometry();if(painted)return floorPoint(q,x,y,z*scale);return{x:ox+(x-y)*40*scale,y:100+(x+y)*23*scale-z*scale};};
 function shape(points,fill,stroke){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.stroke();}}
 function sprite(image,index,cols,rows,p,size){if(!image)return;const r=atlasRect(image.width,image.height,cols,rows,index);ctx.drawImage(image,r.x,r.y,r.w,r.h,p.x-size/2,p.y-size*.98,size,size);}
 function draw(ms){const dt=lastFrame?Math.min(.1,(ms-lastFrame)/1000):0;lastFrame=ms;if(!scene.hidden){const s=getState(),h=homestead(s),l=h.location;
 const healed=!sendHome&&recovery.step(s,dt,{open:!scene.hidden,paused:getDefense().paused,hidden:document.hidden||!!document.querySelector('.entry-screen')});if(healed){save();status(s.hp>=maxHeroHp(s)?'All rested! Your hearts are full.':'+1 heart. Keep resting.');}recoveryLabel.hidden=!!sendHome||l?.kind!=='house';const healthText='♥ '+s.hp+' / '+maxHeroHp(s)+' · '+(getDefense().paused?'Paused':s.hp>=maxHeroHp(s)?'Your hearts are full.':'Rest here. +1 heart every 3 seconds.');if(recoveryLabel.textContent!==healthText)recoveryLabel.textContent=healthText;
 if(inPlace){requestAnimationFrame(draw);return;}
 ctx.clearRect(0,0,760,400);const g=ctx.createLinearGradient(0,0,0,400);g.addColorStop(0,l?.kind==='mine'?'#172f39':'#cedccd');g.addColorStop(1,l?.kind==='mine'?'#43626a':'#f2e6c9');ctx.fillStyle=g;ctx.fillRect(0,0,760,400);
 if(!l){ctx.fillStyle='#345447';ctx.textAlign='center';ctx.font='28px Georgia';ctx.fillText('Gather materials. Make something new!',380,210);sprite(art.props,3,3,3,{x:380,y:450},220);ctx.textAlign='start';}else{
 const hero=movement.frame(ms);
 const q=l.kind==='mine'?{width:8,height:8,cells:Array.from({length:64},(_,i)=>({x:i%8,y:Math.floor(i/8)}))}:indoorLayout(h.homes[l.id]),size=Math.max(q.width,q.height);
 const painted=geometry().painted&&art.cottage;
 if(painted){const im=nightShelter()?art.night||art.cottage:art.cottage,seam=Math.round(im.height*.583);
  ctx.drawImage(im,0,0,im.width,seam,0,0,760,194);
  ctx.drawImage(im,0,seam,im.width,im.height-seam,0,194,760,206);}else{
 for(let sum=0;sum<size*2;sum++)for(let x=0;x<size;x++){const y=sum-x;if(y<0||!q.cells.some(p=>p.x===x&&p.y===y))continue;const a=point(x-.49,y-.49),b=point(x+.49,y-.49),c=point(x+.49,y+.49),d=point(x-.49,y+.49);shape([a,b,c,d],l.kind==='mine'?(sum%2?'#587477':'#526e72'):(sum%2?'#b59b6d':'#c5ad7d'),'#ffffff20');if(art.floor){ctx.save();ctx.beginPath();[a,b,c,d].forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.clip();const r=atlasRect(art.floor.width,art.floor.height,2,2,l.kind==='mine'?1:2);ctx.globalAlpha=.45;ctx.drawImage(art.floor,r.x,r.y,r.w,r.h,a.x-40*geometry().scale,a.y,80*geometry().scale,46*geometry().scale);ctx.restore();}}
 for(const cell of q.cells){for(const[dx,dy]of [[0,-1],[-1,0]]){if(q.cells.some(p=>p.x===cell.x+dx&&p.y===cell.y+dy))continue;const {x,y}=cell,a=point(x-.5,y-.5),b=dx?point(x-.5,y+.5):point(x+.5,y-.5),height=58*geometry().scale;shape([a,b,{x:b.x,y:b.y-height},{x:a.x,y:a.y-height}],l.kind==='mine'?'#304b54':'#e8d5a7','#8b805a60');}}
 }
 for(const p of placementHints){shape([point(p.x-.43,p.y-.43,2),point(p.x+.43,p.y-.43,2),point(p.x+.43,p.y+.43,2),point(p.x-.43,p.y+.43,2)],'#b7edbb77','#f3ffe4');const a=point(p.x,p.y,3);ctx.fillStyle='#2f684b';ctx.font='bold 17px sans-serif';ctx.textAlign='center';ctx.fillText('+',a.x,a.y+5);ctx.textAlign='start';}
 const depth=(x,y)=>geometry().painted?y:x+y;
 const items=[];
 if(l.kind==='house'){
  const floor=h.homes[l.id],p=point(q.stairs.x,q.stairs.y),rect=canvas.getBoundingClientRect(),base=stage.getBoundingClientRect(),scale=rect.width/760,w=(geometry().painted?108:63)*geometry().scale;
  stairsControl.place({x:rect.left-base.left+p.x*scale,y:rect.top-base.top+(p.y+7)*scale},w*scale,w*scale*(art.stairs?art.stairs.height/art.stairs.width:.8),l.floor,floor.floors,stairLabel);
  stairsControl.tick(hero,q.stairs);
 }
 if(l.kind==='mine')for(const d of deposits.filter(d=>!h.mined.includes(d.id)))items.push({depth:d.x+d.y,draw:()=>{const p=point(d.x,d.y);sprite(art.props,2,3,3,p,72);ctx.fillStyle=d.kind==='crystal'?'#a8f4ff':d.kind==='ironOre'?'#f5c18a':'#eee9c6';ctx.font='10px sans-serif';ctx.textAlign='center';ctx.fillText(d.kind,p.x,p.y-53);ctx.textAlign='start';}});
 else{for(const f of h.homes[l.id].furniture.filter(f=>f.floor===l.floor))items.push({depth:depth(f.x,f.y),draw:()=>drawFurniture(f)});const st=q.stairs;if(h.homes[l.id].floors>1&&art.stairs)items.push({depth:depth(st.x,st.y),draw:()=>{
   const p=point(st.x,st.y),w=(geometry().painted?108:63)*geometry().scale,h=w*art.stairs.height/art.stairs.width;
   ctx.drawImage(art.stairs,p.x-w/2,p.y-h+7,w,h);
  }});}
 const exit=point(l.kind==='mine'?3:q.exit.x,l.kind==='mine'?7:q.exit.y);ctx.fillStyle='#ffe8a0';ctx.font='11px sans-serif';if(l.kind==='mine'||l.floor===0)ctx.fillText('Exit',exit.x-15,exit.y+12);
 if(l.kind==='house'&&l.floor===0){const spots=q.cells.filter(p=>!h.homes[l.id].furniture.some(f=>f.floor===0&&f.x===p.x&&f.y===p.y)&&Math.abs(p.x-q.exit.x)+Math.abs(p.y-q.exit.y)>1);for(const[i,resident]of (spirits?.indoor(l.id)||[]).entries()){const nest=h.homes[l.id].furniture.find(f=>f.kind==='nest'&&f.floor===0),nearNest=resident.spirit?.id==='guide'&&nest?spots.slice().sort((a,b)=>Math.hypot(a.x-nest.x,a.y-nest.y)-Math.hypot(b.x-nest.x,b.y-nest.y))[0]:null;const spot=nearNest||spots[Math.min(spots.length-1,i*2+2)];if(resident.spirit&&spot)items.push({depth:depth(spot.x,spot.y),draw:()=>spirits.draw(ctx,resident.spirit,point(spot.x+Math.sin(ms/2000)*.1,spot.y),l.kind==='house'?54*geometry().scale:76,true,-1,ms/1000)});}}
 items.push({depth:depth(hero.x,hero.y)+.1,draw:()=>{const p=point(hero.x,hero.y);ctx.fillStyle='#142e3c44';ctx.beginPath();ctx.ellipse(p.x,p.y,25,10,0,0,Math.PI*2);ctx.fill();drawEquipment(ctx,p,l.kind==='house'?(80+26*(hero.y+.5)/q.height)*geometry().scale:118,s.loadout||{},s.weapon||'practice',hero.moving,hero.face,ms/1000,ms<attackUntil?.4:0,0,hero.stride,false,{facing:hero.facing,running:false,stableBody:true});}});items.sort((a,b)=>a.depth-b.depth).forEach(i=>i.draw());
 } }requestAnimationFrame(draw);}
 canvas.onclick=e=>{const s=getState(),h=homestead(s),l=h.location;if(!l)return;const r=canvas.getBoundingClientRect(),g=geometry(),mx=(e.clientX-r.left)*760/r.width,my=(e.clientY-r.top)*400/r.height;
 const px=(mx-g.ox)/g.scale,py=(my-100)/g.scale;
 const {x,y}=g.painted?floorCell(g.q,mx,my):{x:Math.round((px/40+py/23)/2),y:Math.round((py/23-px/40)/2)};
 chooseTile(x,y);};
 function chooseTile(x,y){const s=getState(),h=homestead(s),l=h.location;if(!l)return;
 const q=l.kind==='house'?indoorLayout(h.homes[l.id]):null;
 exitWalk=false;stairsControl.cancel();
 if(q&&action==='walk'&&q.stairs.x===x&&q.stairs.y===y&&h.homes[l.id].floors>1){
  if(l.floor===0||l.floor===h.homes[l.id].floors-1){stairsControl.start(l.floor===0?1:-1);return;}
 }
 if(q&&l.floor===0&&action==='walk'&&((x===q.exit.x&&y===q.exit.y)||(inPlace&&!q.cells.some(p=>p.x===x&&p.y===y)))){
  if(!inPlace||l.x===q.exit.x&&l.y===q.exit.y)close();
  else exitWalk=movement.walk(q.exit.x,q.exit.y);
  return;
 }
 if(sendHome){if(action!=='nest'){status(movement.walk(x,y)?'On my way…':'Pick a clear spot you can reach.');return;}void sendHome({kind:'home_place_nest',x,y}).then(ok=>{if(ok){action='walk';refresh();status('Cozy nest ready! Choose Welcome Cloud Fox.');}});return;}if(l.kind==='house'&&action!=='walk'){if(action==='move'&&!moveFrom){if(!h.homes[l.id].furniture.some(f=>f.floor===l.floor&&f.x===x&&f.y===y)){status('Choose furniture first.');return;}moveFrom={x,y};status('Now choose a clear spot.');return;}const result=editFurniture(s,()=>furnitureKinds.includes(action)?placeFurniture(s,action,x,y):changeFurniture(s,moveFrom?.x??x,moveFrom?.y??y,action,{x,y}));status(result==='Placed!'&&action==='nest'?'Cozy nest ready! Choose Welcome Cloud Fox at the top.':result);if(result==='Placed!')action='walk';moveFrom=null;save();refresh();return;}if(l.kind==='mine'){const d=deposits.find(d=>d.x===x&&d.y===y&&!h.mined.includes(d.id));if(d){status(mine(s,d.id));attackUntil=performance.now()+400;save();refresh();return;}}else{const f=h.homes[l.id].furniture.find(f=>f.floor===l.floor&&f.x===x&&f.y===y);if(f){if(Math.hypot(l.x-x,l.y-y)>1.5){status('Walk closer first.');return;}if(f.kind==='bed'){s.hp=maxHeroHp(s);status('All rested! Health is full.');}else if(f.kind==='chest')status('Use Store 5 or Take 5 below.');else if(f.kind==='table')status('Choose a recipe at the crafting table.');else if(f.kind==='nest')status('A cozy place for your spirit friend!');else status('A warm light for your home.');save();refresh();return;}}status(movement.walk(x,y)?'On my way…':'Pick a clear spot you can reach.');};
 function islandActors(view,items,brush,project,zoom){
  const {house,room,level,z,position}=view;
  const screen=(x,y)=>{const tile=position(x,y);return project(tile.x,tile.y,z);};
  mapProject=screen;
  function actor(x,y,draw){const tile=position(x,y);items.push({depth:tile.x+tile.y+.005,draw:()=>draw(screen(x,y))});}
  for(const f of house.furniture)if(f.floor===level)actor(f.x,f.y,p=>drawFurniture(f,brush,p,.65*zoom));
  const stairPoint=screen(room.stairs.x,room.stairs.y),stairWidth=48*zoom;
  stairsControl.place(stairPoint,stairWidth,stairWidth*(art.stairs?art.stairs.height/art.stairs.width:.8),level,house.floors,stairLabel);
  if(house.floors>1&&art.stairs)actor(room.stairs.x,room.stairs.y,p=>{
   const w=48*zoom,h=w*art.stairs.height/art.stairs.width;
   brush.drawImage(art.stairs,p.x-w/2,p.y-h,w,h);
  });
  for(const tile of placementHints)actor(tile.x,tile.y,p=>{
   brush.fillStyle='#b8ffae';brush.beginPath();brush.ellipse(p.x,p.y,8*zoom,4*zoom,0,0,2*Math.PI);brush.fill();
  });
  if(level===0){
   const nest=house.furniture.find(f=>f.floor===0&&f.kind==='nest');
   const spots=room.cells.filter(p=>!house.furniture.some(f=>f.floor===0&&f.x===p.x&&f.y===p.y)&&(p.x!==room.exit.x||p.y!==room.exit.y));
   if(nest)spots.sort((a,b)=>Math.hypot(a.x-nest.x,a.y-nest.y)-Math.hypot(b.x-nest.x,b.y-nest.y));
   for(const [i,resident] of (spirits?.indoor(view.id)||[]).entries()){
    const spot=spots[i];if(spot&&resident.spirit)actor(spot.x,spot.y,p=>spirits.draw(brush,resident.spirit,p,46*zoom,false,-1,performance.now()/1000));
   }
  }
  const pose=movement.frame(performance.now());
  stairsControl.tick(pose,room.stairs);
  if(exitWalk&&!movement.isPending()&&!pose.moving&&pose.x===room.exit.x&&pose.y===room.exit.y){exitWalk=false;queueMicrotask(()=>{if(inPlace&&getState().homestead?.location?.floor===0)close();});}
  return {...pose,...position(pose.x,pose.y),z};
 }
 function nightShelter(){return getState().homestead?.location?.kind==='house'&&getDefense().phase==='night';}
 function update(){resumeButton.hidden=!getDefense().paused;siege.hidden=getDefense().phase==='day'&&!getDefense().paused;siege.textContent=nightShelter()?t('Safe inside. Your towers guard the village.','屋裡很安全，防禦塔正在守村。'):indoorDefenseMessage(getState(),getDefense());const s=getState(),list=homes(s),key=JSON.stringify(list);if(key!==lastUI){lastUI=key;const target=houseList;target.replaceChildren();if(!list.length)target.textContent='Build a home with a roof and door first!';for(const home of list){const row=document.createElement('div');for(const[label,fn]of [['🐾 Walk home',()=>walk(home)],['🚪 Go inside',()=>{if(sendHome){walk(home);return;}const error=enterHome(s,home.id);if(error)notify(error);else open();}]]){const b=document.createElement('button');b.textContent=`${label} (${home.id})`;b.onclick=()=>{if(allowed())fn();};row.append(b);}target.append(row);}}}
 update();if(!sendHome&&homestead(getState()).location)open();requestAnimationFrame(draw);
 let roomKey='';
 function applyLocation(){
  const location=homestead(getState()).location;
  if(location?.kind!=='house'){if(!scene.hidden)hideScene();roomKey='';return;}
  const s=getState(),h=homestead(s);
  const placement=action==='walk'?null:[location.x,location.y];
 const key=JSON.stringify([location.id,location.floor,placement,h.homes[location.id],h.inventory,s.materials,s.homeAdventure?.homeId]);
  if(scene.hidden)open();
  else if(key!==roomKey)refresh();
  roomKey=key;
 }
 return {update,applyLocation,onIsland:()=>inPlace,islandActors,chooseIslandTile:chooseTile,isOpen:()=>!scene.hidden,enter(id){if(!allowed())return;const error=enterHome(getState(),id);if(error)notify(error);else open();}};
}
