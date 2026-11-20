import {caveRoute,caveWalkable,CAVE_WALK_SPEED} from '../cave/caveEngine.mjs';
import {REALMS} from '../cave/realmContent.mjs';

const FOREST=REALMS.find(realm=>realm.id==='mist-trail');
const FOLLOW_GAP=1,EPSILON=.00001;
const copy=point=>({x:point.x,y:point.y});
const distance=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
const active=phase=>['work','ready','done'].includes(phase);

// The isometric screen x coordinate is (world x - world y). The source
// Cloud Pup sheet faces left; the renderer mirrors it only for facing === 1.
export function realmFollowerFacing(dx,dy,previous=-1){
 const screenX=dx-dy;
 return Math.abs(screenX)>EPSILON?(screenX>0?1:-1):previous;
}

function clearSegment(from,to,layout){
 const steps=Math.max(1,Math.ceil(distance(from,to)/.08));
 for(let index=0;index<=steps;index++)if(!caveWalkable(from.x+(to.x-from.x)*index/steps,from.y+(to.y-from.y)*index/steps,layout))return false;
 return true;
}

// The selected travel companion and the quest pup are separate characters.
// Preserve the old offset everywhere else; in this forest pick an open sector
// of the hero's current floor cell instead of drawing both at the same feet.
export function realmCompanionPosition(run,followingPosition){
 const hero=run.hero,preferred={x:hero.x-1,y:hero.y};
 if(run.layout?.id!=='mist-trail'||!Number.isFinite(followingPosition?.x)||!Number.isFinite(followingPosition?.y))return preferred;
 const candidates=[preferred,{x:hero.x+1,y:hero.y},{x:hero.x,y:hero.y+1},{x:hero.x,y:hero.y-1},copy(hero)];
 const available=candidates.filter(point=>caveWalkable(point.x,point.y,run.layout)&&clearSegment(hero,point,run.layout));
 return copy(available.find(point=>distance(point,followingPosition)>=.8)||available.sort((a,b)=>distance(b,followingPosition)-distance(a,followingPosition))[0]||hero);
}

function route(from,to,layout){
 if(!caveWalkable(from.x,from.y,layout)||!caveWalkable(to.x,to.y,layout))return [];
 if(clearSegment(from,to,layout))return distance(from,to)>EPSILON?[copy(to)]:[];
 // Route through cell centres, never cut diagonally across a maze wall.
 const start={x:Math.round(from.x),y:Math.round(from.y)},end={x:Math.round(to.x),y:Math.round(to.y)},cells=caveRoute(start,end,layout);
 if(start.x!==end.x||start.y!==end.y){if(!cells.length)return [];}
 const result=[start,...cells,copy(to)].filter((point,index,points)=>distance(index?points[index-1]:from,point)>EPSILON);
 let previous=from;
 for(const point of result){if(!clearSegment(previous,point,layout))return [];previous=point;}
 return result;
}

function startingPosition(run){
 const hero=run.hero,sign=run.face===-1?-1:1;
 const candidates=[{x:hero.x-1,y:hero.y},{x:hero.x,y:hero.y+1},{x:hero.x+1,y:hero.y},{x:hero.x,y:hero.y-1}];
 candidates.sort((a,b)=>sign*((a.x-a.y)-(b.x-b.y)));
 return copy(candidates.find(point=>caveWalkable(point.x,point.y,run.layout)&&clearSegment(point,hero,run.layout))||hero);
}

// This is visual, per-visit state. Never attach it to a realm run or a save.
export function createRealmFollower(){
 let owner=null,layout=null,lastPhase=null,position=null,lastHero=null,trail=[],moving=false,walk=0,facing=-1;

 function reset(){owner=null;layout=null;lastPhase=null;position=null;lastHero=null;trail=[];moving=false;walk=0;facing=-1;}
 function ensure(run,phase){
  if(run?.layout?.id!=='mist-trail'||!run.hero){reset();return false;}
  if(owner!==run||layout!==run.layout){
   reset();owner=run;layout=run.layout;lastPhase=phase;
   position=active(phase)?startingPosition(run):{x:FOREST.goals[0].x+.5,y:FOREST.goals[0].y-.5};
   facing=active(phase)?realmFollowerFacing(run.hero.x-position.x,run.hero.y-position.y,1):-1;
   lastHero=copy(run.hero);trail=active(phase)?route(position,run.hero,layout):[];
  }else if(active(phase)!==active(lastPhase)){
   // Accepting the plan starts walking from the NPC already on screen.
   // A new visit in work/ready starts next to the hero instead.
   if(!active(phase)){position={x:FOREST.goals[0].x+.5,y:FOREST.goals[0].y-.5};walk=0;facing=-1;}
   else if(!caveWalkable(position.x,position.y,layout))position=startingPosition(run);
   trail=active(phase)?route(position,run.hero,layout):[];lastHero=copy(run.hero);moving=false;
  }
  lastPhase=phase;return true;
 }
 function snapshot(){return{position:copy(position),moving,frame:moving?Math.floor(walk)%4:0,facing};}
 function pose(run,phase){return ensure(run,phase)?snapshot():null;}
 function append(point){
  const last=trail.at(-1)||position;
  if(distance(last,point)<=EPSILON)return;
  const previous=trail.length>1?trail.at(-2):position,ax=last.x-previous.x,ay=last.y-previous.y,bx=point.x-last.x,by=point.y-last.y;
  // Keep straight paths small while retaining every actual corner/reversal.
  if(trail.length&&Math.abs(ax*by-ay*bx)<EPSILON&&ax*bx+ay*by>0&&clearSegment(previous,point,layout))trail[trail.length-1]=copy(point);
  else trail.push(copy(point));
 }
 function step(run,phase,dt,{paused=false,blocked=false}={}){
  if(!ensure(run,phase))return null;
  moving=false;
  if(!active(phase))return snapshot();
  const heroTravel=distance(lastHero,run.hero),elapsed=Math.min(.05,Math.max(0,Number(dt)||0));
  if(heroTravel>EPSILON){
   const tail=trail.at(-1)||position;
   if(clearSegment(tail,run.hero,layout))append(run.hero);
   else{const connection=route(tail,run.hero,layout);for(const point of connection)append(point);}
  }
  lastHero=copy(run.hero);
  // Feet and animation both stop immediately when the hero does, including
  // a held direction against a wall, a paused game and the speaking dialog.
  if(paused||blocked||!elapsed||heroTravel<=EPSILON)return snapshot();
  let length=0,previous=position;
  for(const point of trail){length+=distance(previous,point);previous=point;}
  const walkingSpeed=Number(run.moveSpeed)||CAVE_WALK_SPEED;
  const speed=Math.max(walkingSpeed*1.2,Math.min(heroTravel/elapsed,walkingSpeed*1.65)*1.12);
  let budget=Math.min(Math.max(0,length-FOLLOW_GAP),speed*elapsed),travel=0;
  while(budget>EPSILON&&trail.length){
   const target=trail[0],remaining=distance(position,target);
   if(remaining<=EPSILON){trail.shift();continue;}
   const amount=Math.min(remaining,budget),next={x:position.x+(target.x-position.x)*amount/remaining,y:position.y+(target.y-position.y)*amount/remaining};
   if(!clearSegment(position,next,layout)){trail=route(position,run.hero,layout);break;}
   facing=realmFollowerFacing(next.x-position.x,next.y-position.y,facing);position=next;budget-=amount;travel+=amount;
   if(amount>=remaining-EPSILON)trail.shift();
  }
  moving=travel>EPSILON;if(moving)walk+=travel*2.3;
  return snapshot();
 }
 return{reset,step,pose};
}
