// The same staircase is used in both directions. Only a middle landing needs
// two targets. Keep the controls anchored to the painted stairs as the camera moves.
export function mountHouseStairs(stage,location,walk,walkPending,change,feedback,active,onStart){
 const marker=document.createElement('div');
 marker.className='house-stair-target';marker.hidden=true;stage.append(marker);
 let trip=null,changing=false;
 const buttons=[1,-1].map(direction=>{
  const button=document.createElement('button');
  button.type='button';button.textContent=direction===1?'↑':'↓';
  button.onclick=()=>start(direction);marker.append(button);
  return button;
 });
 function cancel(){trip=null;}
 function start(direction){
  const l=location();
  if(!l||!active()||changing)return;
  onStart();
  trip={id:l.id,floor:l.floor,direction,walking:false};
 }
 function place(p,width,height,level,count,label){
  if(marker.hidden!==(count<2))marker.hidden=count<2;
  if(marker.hidden)return;
  marker.style.left=p.x+'px';marker.style.top=p.y+'px';
  marker.style.width=Math.max(level>0&&level<count-1?88:44,width)+'px';
  marker.style.height=Math.max(44,height)+'px';
  if(buttons[0].hidden!==(level>=count-1))buttons[0].hidden=level>=count-1;
  if(buttons[1].hidden!==(level===0))buttons[1].hidden=level===0;
  for(let i=0;i<buttons.length;i++){
   const name=label(i===0);if(buttons[i].title!==name){buttons[i].setAttribute('aria-label',name);buttons[i].title=name;}
  }
 }
 function tick(pose,stairs){
  const job=trip,l=location();
  if(!job)return;
  if(!l||l.id!==job.id||l.floor!==job.floor||!active()){cancel();return;}
  if(walkPending())return;
  if(!pose.moving&&pose.x===stairs.x&&pose.y===stairs.y&&l.x===stairs.x&&l.y===stairs.y){
   cancel();changing=true;
   void Promise.resolve().then(()=>change(job.direction)).then(ok=>feedback(ok,job.direction),()=>feedback(false,job.direction)).finally(()=>{changing=false;});
  }else if(!job.walking){
   if(l.x===stairs.x&&l.y===stairs.y)return;
   job.walking=true;
   if(!walk(stairs.x,stairs.y,()=>{if(trip===job){cancel();feedback(false,job.direction);}})){
    cancel();feedback(false,job.direction);
   }
  }
 }
 function hide(){marker.hidden=true;cancel();}
 return {place,tick,start,cancel,hide};
}
