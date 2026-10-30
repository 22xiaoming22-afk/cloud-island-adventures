import {structureMax,repairStructure,upgradeStructure,fortifications,toggleGate,gateOpen} from './fortifications.mjs';
import {gateDirection,placementGateDirection,gateValue} from './gates.mjs';
import {connectedHomes,wallDirections} from '../house-layout.mjs';
import {wallEndpoints} from './walls.mjs';
import {constructionEdit,turnConstruction} from '../construction.mjs';
export function buildingName(t){return t?.gate?'Gate':t?.tower?'Arrow tower':t?.frost?'Ice tower':t?.lantern?'Lantern':'Wall';}
export function hitsWall(t,x,y,mx,my,point,zoom){
 if(t.wall===undefined)return false;
 return wallDirections(t.wall).some(dir=>{const[a,b]=wallEndpoints(x,y,dir).map(v=>point(v.x,v.y)),dx=b.x-a.x;if(Math.abs(dx)<.001)return false;const u=(mx-a.x)/dx;if(u<-.08||u>1.08)return false;const ground=a.y+(b.y-a.y)*u;return my>=ground-65*zoom&&my<=ground+8*zoom;});
}
export function pickBuilding(s,mx,my,point,zoom){
 return [...s.tiles].filter(([,t])=>t.gate||t.tower||t.frost||t.wall!==undefined||t.lantern).map(([key,t])=>{
  const [x,y]=key.split(',').map(Number),p=point(x,y),height=t.tower?150:t.frost?135:t.lantern?90:62,width=t.gate?18:t.tower||t.frost?27:22;
  return {key,t,x,y,p,height,width};
 }).filter(b=>b.t.wall!==undefined?hitsWall(b.t,b.x,b.y,mx,my,point,zoom):Math.abs(mx-b.p.x)<b.width*zoom&&my>b.p.y-b.height*zoom&&my<b.p.y+8*zoom).sort((a,b)=>(b.x+b.y)-(a.x+a.y))[0]?.key;
}
export function mountBuildingActions(getState,getDefense,save,notify,walk,enterHome,onSelect=()=>{}){
 const panel=document.createElement('section');panel.className='building-context';panel.hidden=true;panel.setAttribute('aria-label','Selected building');
 panel.innerHTML='<button class="context-close" aria-label="Close building actions">×</button><h3></h3><p role="status"></p><div class="context-actions"></div>';
 document.querySelector('.stage').append(panel);let selected=null;
 const close=()=>{selected=null;panel.hidden=true;};panel.querySelector('.context-close').onclick=close;
 function update(){
  if(!selected)return;const s=getState(),d=getDefense(),t=s.tiles.get(selected);if(!t){close();return;}
  panel.querySelector('h3').textContent=buildingName(t);const damage=d.damage.get(selected)||0,max=structureMax(s,selected),f=fortifications(s),actions=panel.querySelector('.context-actions');
  panel.querySelector('p').textContent=damage?`Health ${Math.max(0,max-damage)} / ${max}`:t.tower||t.frost?'Protects your village.':'Ready!';actions.replaceChildren();
  const add=(label,fn)=>{const b=document.createElement('button');b.textContent=label;b.disabled=d.paused;b.onclick=()=>{notify(fn());save();update();};actions.append(b);};
  const[x,y]=selected.split(',').map(Number);
  if(Math.hypot(s.hero.x-x,s.hero.y-y)>2)add('Walk here',()=>{walk({x,y});return 'On my way!';});
  if(t.gate)add(gateOpen(s,selected)?'Close gate':'Open gate',()=>toggleGate(s,d,selected));
  if(t.wall!==undefined)add('Turn wall ↻',()=>constructionEdit(s,d,()=>turnConstruction(s,selected)).message);
  if(t.gate){
   const home=connectedHomes(s).find(h=>h.id===selected);if(home&&enterHome)add('Go inside',()=>{enterHome(home);close();return 'Going to the door.';});
   add('Turn gate',()=>{t.gate=gateValue(1-gateDirection(s,x,y));return 'Gate turned. Direction saved.';});
   add('Auto-align gate',()=>{t.gate=gateValue(placementGateDirection(s,x,y,gateDirection(s,x,y)));return 'Gate aligned with nearby walls.';});
  }
  if(damage)add('Fix · 1 repair kit',()=>repairStructure(s,d,selected));
  if((t.tower||t.frost)&&!f.reinforced.includes(selected))add('Upgrade · 1 strength kit',()=>upgradeStructure(s,d,selected,'reinforce'));
  if((t.tower||t.frost)&&!f.reinforced.includes(selected)&&!damage)panel.querySelector('p').textContent='Upgrade: twice as much health.';
  panel.hidden=false;
 }
 return {selectedKey:()=>selected,select(key){onSelect();const t=getState().tiles.get(key);if(!t?.gate&&!t?.tower&&!t?.frost&&!t?.lantern&&t?.wall===undefined&&!(getDefense().damage.get(key)>0)){close();notify('This building is ready!');return;}selected=key;update();},close};
}
