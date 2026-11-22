const pileArt={
 wood:'/assets/ui/jade-v1/wood.webp',
 stone:'/assets/ui/jade-v1/stone.webp',
 chest:'/assets/room/decorations/cloud-coin-chest-v1.png',
};

export const MAX_MATERIAL_FINDS=2;
export function pileGroundFrame({x,y},zoom,kind){
 const size=(kind==='chest'?86:56)*zoom;
 return {x:x-size/2,y:y-size*.91,size,baseX:x,baseY:y};
}

export function drawGroundPile(ctx,frame,image,selected,kind){
 const {x,y,size,baseX,baseY}=frame;
 ctx.save();
 ctx.fillStyle='#1e321e52';ctx.beginPath();
 ctx.ellipse(baseX,baseY-size*.045,size*.40,size*.115,0,0,Math.PI*2);ctx.fill();
 if(selected){
  ctx.strokeStyle='#eac77e';ctx.lineWidth=Math.max(1,size*.028);
  ctx.beginPath();ctx.ellipse(baseX,baseY-size*.04,size*.46,size*.145,0,0,Math.PI*2);ctx.stroke();
 }
 ctx.drawImage(image,x,y,size,size);
 // A small warm glint is the shared pickup cue; ordinary stones have none.
 const sx=baseX+size*.34,sy=baseY-size*.70,s=size*(kind==='chest'?.18:.13);
 ctx.fillStyle='#ffe6a5';ctx.beginPath();
 ctx.moveTo(sx,sy-s);ctx.lineTo(sx+s*.2,sy-s*.19);ctx.lineTo(sx+s*.65,sy);
 ctx.lineTo(sx+s*.2,sy+s*.19);ctx.lineTo(sx,sy+s);ctx.lineTo(sx-s*.2,sy+s*.19);
 ctx.lineTo(sx-s*.65,sy);ctx.lineTo(sx-s*.2,sy-s*.19);ctx.closePath();ctx.fill();
 ctx.restore();
}

const delay=rng=>180+Math.floor(rng()*121);
export function pickMaterialDrop(hero,{open,route,rng=Math.random,kind}){
 const x=Math.round(hero.x),y=Math.round(hero.y),candidates=[];
 for(let dx=-5;dx<=5;dx++)for(let dy=-5;dy<=5;dy++){
  const distance=Math.abs(dx)+Math.abs(dy);
  if(distance>=3&&distance<=6&&open(x+dx,y+dy))candidates.push({x:x+dx,y:y+dy});
 }
 for(let attempts=0;candidates.length&&attempts<12;attempts++){
  const [tile]=candidates.splice(Math.floor(rng()*candidates.length),1);
  const path=route(tile);if(!path.found||!path.path.length||path.path.length>10)continue;
  return {...tile,kind:kind??(rng()<.5?'wood':'stone'),amount:2+Math.floor(rng()*3),life:480};
 }
 return null;
}
export const pickupReward=(pile,retried)=>({resource:pile.kind,amount:retried?Math.floor(pile.amount/2):pile.amount});
export const chooseDropKind=(chestEligible,rng=Math.random)=>chestEligible&&rng()<.15?'chest':rng()<.5?'wood':'stone';
export function createMaterialDropClock(rng=Math.random){
 let remaining=delay(rng);
 return {
  ready(dt,active){if(active)remaining-=dt;return remaining<=0;},
  reset(){remaining=delay(rng);},
  previewDue(){remaining=0;},
 };
}

// This marker is an optional map target, not a collidable object or part of a save.
export function mountTrailMaterialDrop({canvas,container=document.body,getWorld,context,open,visibleSpot,route,walk,eligible,quiz,prime,notify,previewKind,connectedPiles=null}){
 const style=document.createElement('style');
 // This invisible hit area mirrors the ground sprite for touch and keyboard.
 style.textContent='.trail-map-pile[hidden]{display:none!important}button.trail-map-pile{appearance:none;position:fixed;top:0;left:0;z-index:5;display:block;min-width:0;min-height:0!important;width:var(--pile-size);height:var(--pile-size);padding:0!important;border:0!important;border-radius:9px;background:transparent!important;box-shadow:none!important;-webkit-tap-highlight-color:transparent;cursor:pointer;touch-action:manipulation;transform:translate(var(--pile-x),var(--pile-y))}.trail-map-pile:focus:not(:focus-visible){outline:none}.trail-map-pile:focus-visible{outline:2px solid #ffe6a5;outline-offset:1px}';
 document.head.append(style);
 const sprites={},entries=[];
 let owner=null,walking=null,preview=false,showOnGround=false;
 const timer=createMaterialDropClock();
 function cancel(){if(walking)walking.button.dataset.walking='false';walking=null;}
 function remove(entry){if(!entries.includes(entry))return;if(walking===entry)cancel();entries.splice(entries.indexOf(entry),1);entry.button.remove();}
 const closeEnough=pile=>{const hero=getWorld().hero;return Math.hypot(hero.x-pile.x,hero.y-pile.y)<=1.35;};
 function use(entry){if(!eligible(entry.pile.kind,entry.pile))return false;return quiz(entry.pile,()=>remove(entry));}
 function add(pile){
  if(!sprites[pile.kind]){const image=new Image();image.src=pileArt[pile.kind];sprites[pile.kind]=image;}
  const button=document.createElement('button'),entry={pile,button};
  button.type='button';button.hidden=true;button.className='trail-map-pile';button.dataset.kind=pile.kind;
  button.setAttribute('aria-label',pile.kind==='chest'?'Inspect treasure chest':'Pick up '+pile.kind);
  button.onclick=()=>{
   if(!context().safe)return;
   if(!eligible(pile.kind,pile)){notify('No words ready yet. Come back later!');return;}
   prime();cancel();
   if(closeEnough(pile)&&use(entry))return;
   if(walk(pile)){walking=entry;button.dataset.walking='true';}
  };
  entries.push(entry);container.append(button);
 }
 return {
  cancel,approaching:()=>!!walking,
  update(dt,ctx){
   if(connectedPiles){
    const snapshot=connectedPiles();
    for(const entry of [...entries])if(!snapshot.some(pile=>pile.id===entry.pile.id)&&!entry.pile.plan)remove(entry);
    for(const pile of snapshot){const entry=entries.find(entry=>entry.pile.id===pile.id);if(!entry)add({...pile});else entry.pile.solved=pile.solved;}
    showOnGround=ctx.safe&&!ctx.night;
    if(!showOnGround)for(const {button} of entries)button.hidden=true;
    if(walking&&ctx.safe&&ctx.idle&&closeEnough(walking.pile)){const entry=walking;cancel();use(entry);}
    return;
   }
   const world=getWorld();
   if(owner!==world){owner=world;for(const entry of [...entries])remove(entry);timer.reset();}
   for(const entry of [...entries]){
    if(ctx.counting)entry.pile.life-=dt;
    if(ctx.active&&(!open(entry.pile)||entry.pile.life<=0&&walking!==entry))remove(entry);
   }
   const ready=timer.ready(dt,ctx.counting&&!ctx.night);
   if(!ctx.night&&ctx.safe&&ready&&(ctx.counting||preview)&&entries.length<MAX_MATERIAL_FINDS){
    const kind=previewKind??chooseDropKind(!entries.some(row=>row.pile.kind==='chest')&&eligible('chest'));
    if(eligible(kind)){
     const pile=pickMaterialDrop(world.hero,{open:(x,y)=>visibleSpot(x,y)&&open({x,y})&&!entries.some(e=>e.pile.x===x&&e.pile.y===y),route,kind});
     if(pile)add(pile);
    }
    timer.reset();
   }
   preview=false;
   showOnGround=ctx.safe&&!ctx.night;
   if(!showOnGround)for(const {button} of entries)button.hidden=true;
   if(ctx.night||!ctx.active){cancel();return;}
   if(walking&&ctx.safe&&ctx.idle){
    const entry=walking;cancel();if(closeEnough(entry.pile))use(entry);
   }
  },
  actors(ctx,point,zoom){
   if(!entries.length)return [];
   const r=canvas.getBoundingClientRect();
   return entries.flatMap(entry=>{
   const {pile,button}=entry,image=sprites[pile.kind];
   if(!showOnGround||!image?.complete||!image.naturalWidth){button.hidden=true;return [];}
   const ground=point(pile.x,pile.y),frame=pileGroundFrame(ground,zoom,pile.kind);
   const visible=ground.x>=24&&ground.x<=r.width-24&&ground.y>=42&&ground.y<=r.height-9&&r.left+ground.x<innerWidth-16&&r.top+ground.y<innerHeight-9&&r.top+ground.y>50;
   button.hidden=!visible;if(!visible)return [];
   const hitSize=Math.max(frame.size,44);
   button.style.setProperty('--pile-x',Math.round(r.left+ground.x-hitSize/2)+'px');
   button.style.setProperty('--pile-y',Math.round(r.top+ground.y-hitSize*.91)+'px');
   button.style.setProperty('--pile-size',Math.round(hitSize)+'px');
   return [{depth:pile.x+pile.y+.04,draw:()=>drawGroundPile(ctx,frame,image,walking===entry,pile.kind)}];
   });
  },
  previewDue(){if(!previewKind)return;preview=true;timer.previewDue();},
 };
}
