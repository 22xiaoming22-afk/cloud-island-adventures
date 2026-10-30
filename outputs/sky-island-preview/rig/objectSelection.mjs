import {drawTargetRing} from './ribbonCombat.mjs';
import {buildingName} from './buildingActions.mjs';

export function selectedInteraction(state,target,buildingKey,pendingHome){
 if(target&&target.hp>0&&state.objects.includes(target)&&target.type!=='slime')return {...target,label:target.type==='tree'?'Tree':'Rock',height:target.type==='tree'?155:72,size:target.type==='tree'?145:100};
 if(buildingKey&&state.tiles.has(buildingKey)){
  const t=state.tiles.get(buildingKey),[x,y]=buildingKey.split(',').map(Number);
  return {x,y,label:buildingName(t),height:t.tower?155:t.frost?140:t.lantern?98:78,size:130};
 }
 if(pendingHome){const t=state.tiles.get(`${pendingHome.x},${pendingHome.y}`);if(t?.garden||t?.campfire)return {...pendingHome,label:t.garden?'Garden':'Campfire',height:65,size:110};}
 return null;
}

export function drawInteractionSelection(ctx,selection,point,zoom,width,height){
 if(!selection)return;
 const p=point(selection.x,selection.y);
 if(p.x<-100||p.x>width+100||p.y<-50||p.y>height+180)return;
 // A steady, high-contrast ring remains visible while approaching. No flashing.
 drawTargetRing(ctx,p,selection.size,zoom);
 ctx.save();ctx.font=`600 ${Math.max(12,12*zoom)}px Inter, Noto Sans TC, sans-serif`;
 const text=`${selection.label} · Selected`,w=ctx.measureText(text).width+24;
 const x=Math.max(w/2+8,Math.min(width-w/2-8,p.x)),y=Math.max(24,Math.min(height-16,p.y-selection.height*zoom-12));
 ctx.fillStyle='#173e35f2';ctx.strokeStyle='#ffe49a';ctx.lineWidth=1.5;
 ctx.beginPath();ctx.roundRect(x-w/2,y-20,w,29,10);ctx.fill();ctx.stroke();
 ctx.textAlign='center';ctx.fillStyle='#fff2c5';ctx.fillText(text,x,y);ctx.restore();
}
