import {isStructure,structureMax,gateOpen,fortifications,repairStructure,toggleGate,upgradeStructure} from './fortifications.mjs';

export function mountFortifications(getState,getDefense,save,notify,walk){
 const panel=document.createElement('section');panel.className='fortification-panel';
 panel.innerHTML='<h3>Care for your village</h3><p>Open a gate. Fix a wall. Keep friends safe.</p><label>Choose a building<select aria-label="Choose a building"></select></label><p class="building-status" role="status"></p><progress max="12" value="12" aria-label="Building strength"></progress><div class="building-actions"></div><details><summary>Make it stronger</summary><p>Craft kits with wood and stone. Elite challenges give spirit gems for upgrades.</p><div class="upgrade-actions"></div></details>';
 document.querySelector('main > aside').append(panel);const select=panel.querySelector('select');let last='';
 const selected=()=>select.value;
 const action=(label,fn,group='.building-actions')=>{const b=document.createElement('button');b.textContent=label;b.onclick=()=>{notify(fn());save();last='';update();};panel.querySelector(group).append(b);return b;};
 action('Walk there',()=>{if(getDefense().paused)return 'Tap Resume first.';const k=selected();if(!k)return 'Build a wall or gate first.';const[x,y]=k.split(',').map(Number);walk({x,y});return 'Walking to the building.';});
 const gate=action('Open gate',()=>toggleGate(getState(),getDefense(),selected()));
 const repair=action('Repair · 1 kit',()=>repairStructure(getState(),getDefense(),selected()));
 const strengthen=action('Strong wall · 1 kit',()=>upgradeStructure(getState(),getDefense(),selected(),'reinforce'),'.upgrade-actions');
 const ward=action('Ward light · 1 kit',()=>upgradeStructure(getState(),getDefense(),selected(),'beacon'),'.upgrade-actions');
 select.onchange=()=>{last='';update();};
 function update(){const s=getState(),d=getDefense(),list=[...s.tiles].filter(([,t])=>isStructure(t)||t.lantern),signature=JSON.stringify([list,d.damage?[...d.damage]:[],fortifications(s),d.paused,select.value]);if(signature===last)return;last=signature;
  const old=select.value;select.replaceChildren();for(const[k,t]of list){const option=document.createElement('option');option.value=k;option.textContent=`${t.gate?'Gate':t.tower?'Arrow tower':t.frost?'Ice tower':t.lantern?'Lantern':'Wall'} · ${k}`;select.append(option);}if(list.some(([k])=>k===old))select.value=old;
  const k=selected(),t=s.tiles.get(k),max=structureMax(s,k),damage=d.damage.get(k)||0;panel.querySelector('.building-status').textContent=!t?'Build a wall or gate to get started.':t.lantern?(fortifications(s).beacons.includes(k)?'Ward light · Slows raiders nearby':'A warm light. Add a ward to help defend.'):`Strength ${Math.max(0,max-damage)} / ${max}${damage>=max?' · Broken':t.gate?gateOpen(s,k)?' · Open':' · Closed':''}`;
  const progress=panel.querySelector('progress');progress.max=max;progress.value=Math.max(0,max-damage);progress.hidden=!isStructure(t);
  gate.hidden=!t?.gate;gate.textContent=gateOpen(s,k)?'Close gate':'Open gate';gate.disabled=d.paused||damage>=max;repair.hidden=!isStructure(t)||damage===0;repair.disabled=d.paused||damage===0;strengthen.hidden=!isStructure(t);strengthen.disabled=d.paused||fortifications(s).reinforced.includes(k);ward.hidden=!t?.lantern;ward.disabled=d.paused||fortifications(s).beacons.includes(k);
 }
 update();return update;
}

// Use the gate's own painted timber for the leaves, preserving the artwork's
// lighting. Two hinged leaves swing inward; the original arch stays still.
const gateAnimations=new Map();
export function drawGateLeaves(ctx,image,layout,key,open,clock){
 let animation=gateAnimations.get(key);if(!animation){animation={value:open?1:0,time:clock};gateAnimations.set(key,animation);}
 const elapsed=Math.min(.1,Math.max(0,clock-animation.time));animation.time=clock;animation.value+=(Number(open)-animation.value)*Math.min(1,elapsed*10);
 const a=animation.value,w=layout.width,h=layout.height;
 ctx.save();ctx.translate(layout.x,layout.y);
 for(const right of [false,true]){
  const hinge={x:w*(right?.748:.245),y:h*(right?.461:.255)},sign=right?-1:1,dx=sign*w*.251*(1-a*.88),dy=sign*h*.103-a*h*.08,height=h*.385;
  ctx.save();ctx.transform(dx,dy,0,height,hinge.x,hinge.y);ctx.drawImage(image,image.width*.162,image.height*.28,image.width*.055,image.height*.32,0,0,1,1);
  ctx.fillStyle='#4a2e1740';ctx.fillRect(0,0,1,1);ctx.strokeStyle='#554426';ctx.lineWidth=.025;ctx.strokeRect(0,0,1,1);
  for(const x of [.25,.5,.75]){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,1);ctx.stroke();}
  ctx.fillStyle='#bda167';ctx.fillRect(0,.12,1,.05);ctx.fillRect(0,.79,1,.05);ctx.fillStyle='#f2dc9d';ctx.fillRect(.84,.45,.045,.11);ctx.restore();
 }
 ctx.restore();
}
export function drawBuildingCondition(ctx,s,d,k,p,zoom,clock){
 const t=s.tiles.get(k),max=structureMax(s,k),damage=d.damage.get(k)||0;
 ctx.save();
 if(fortifications(s).beacons.includes(k)&&t?.lantern){ctx.strokeStyle='#b7f3d29a';ctx.lineWidth=1.5*zoom;ctx.beginPath();ctx.ellipse(p.x,p.y,27*zoom,13*zoom,0,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#dfffe3';for(let i=0;i<3;i++){const a=clock*.5+i*Math.PI*2/3;ctx.beginPath();ctx.arc(p.x+Math.cos(a)*20*zoom,p.y-38*zoom+Math.sin(a)*7*zoom,1.8*zoom,0,Math.PI*2);ctx.fill();}}
 if(isStructure(t)&&(damage||max>12)){
  const y=p.y-48*zoom;if(damage){ctx.strokeStyle='#362a22bc';ctx.lineWidth=1.6*zoom;ctx.beginPath();ctx.moveTo(p.x-8*zoom,y-14*zoom);ctx.lineTo(p.x-3*zoom,y-4*zoom);ctx.lineTo(p.x-7*zoom,y+2*zoom);ctx.lineTo(p.x+2*zoom,y+14*zoom);ctx.stroke();if(damage>=max*.5){ctx.beginPath();ctx.moveTo(p.x-3*zoom,y-4*zoom);ctx.lineTo(p.x+9*zoom,y-9*zoom);ctx.stroke();}}
  ctx.fillStyle='#17352bec';ctx.beginPath();ctx.roundRect(p.x-23*zoom,p.y-81*zoom,46*zoom,7*zoom,3*zoom);ctx.fill();ctx.fillStyle=damage>=max?'#d08c78':damage>max/2?'#efc37d':'#a1d6ba';ctx.fillRect(p.x-21*zoom,p.y-79*zoom,42*zoom*Math.max(0,1-damage/max),3*zoom);
  if(max>12){ctx.fillStyle='#f1d38a';ctx.fillRect(p.x-27*zoom,p.y-81*zoom,2*zoom,7*zoom);}
 }
 ctx.restore();
}
