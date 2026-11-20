import {pickBuilding,buildingName} from './buildingActions.mjs';
import {hitHomeGift,giftName} from './homeGathering.mjs';
import {encounterFor} from './encounters.mjs';
import {creatureKinds} from '../animation.mjs';
import {summonedRenderSize} from './summonerView.mjs';
import {isLiveIslandObject} from './meadowTrees.mjs';

// One hit test serves both the pointer preview and the eventual click.
export function pickInteraction(s,mx,my,tile,point,zoom,gift=null,enemyHits=null){
 if(hitHomeGift(gift,mx,my,point,zoom))return {...gift,kind:'gift',label:giftName(gift.kind),size:95};
 const candidates=[];
 const building=pickBuilding(s,mx,my,point,zoom);
 if(building){const[x,y]=building.split(',').map(Number);candidates.push({kind:'building',key:building,x,y,label:buildingName(s.tiles.get(building)),size:125,depth:x+y});}
 const home=s.tiles.get(`${tile.x},${tile.y}`);
 if(home?.garden||home?.campfire)candidates.push({kind:'home',...tile,label:home.garden?'Garden':'Campfire',size:100,depth:tile.x+tile.y});
 for(const object of s.objects){
  if(!isLiveIslandObject(object))continue;
  if(object.type==='slime'&&enemyHits?.has(object)){
   if(enemyHits.hit(mx,my,o=>o===object)){const d=encounterFor(object)||creatureKinds[object.kind];candidates.push({kind:'object',object,x:object.x,y:object.y,label:d?.name||'Monster',size:d?.size||76,depth:object.x+object.y});}
   continue;
  }
  const p=point(object.x,object.y),encounter=encounterFor(object),creature=creatureKinds[object.kind],baseHeight=object.type==='tree'?170:object.type==='rock'?70:encounter?.size||creature?.size||76,height=object.type==='slime'?summonedRenderSize(object,baseHeight):baseHeight,scale=height/baseHeight;
  if(Math.abs(mx-p.x)>=(object.type==='tree'?43:32)*zoom*scale||my<=p.y-height*zoom||my>=p.y+15*zoom)continue;
  candidates.push({kind:'object',object,x:object.x,y:object.y,label:object.type==='tree'?'Tree':object.type==='rock'?'Rock':(object.isSummoned?'Summoned ':'')+(encounter?.name||creature?.name||'Creature'),size:object.type==='tree'?145:object.type==='rock'?100:height,depth:object.x+object.y});
 }
 candidates.sort((a,b)=>b.depth-a.depth);
 return candidates[0]||null;
}

export function drawHoverInteraction(ctx,target,point,zoom){
 if(!target)return;
 const p=point(target.x,target.y),rx=Math.max(20,Math.min(42,target.size*.24))*zoom,ry=rx*.43;
 ctx.save();ctx.fillStyle='#ffe59c20';ctx.strokeStyle='#ffeaa9';ctx.lineWidth=2.5*zoom;ctx.shadowColor='#ffe6a3';ctx.shadowBlur=7*zoom;
 ctx.beginPath();ctx.ellipse(p.x,p.y+2*zoom,rx,ry,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.shadowBlur=0;
 ctx.strokeStyle='#244b3a99';ctx.lineWidth=1*zoom;ctx.beginPath();ctx.ellipse(p.x,p.y+2*zoom,rx+3*zoom,ry+2*zoom,0,0,Math.PI*2);ctx.stroke();ctx.restore();
}
