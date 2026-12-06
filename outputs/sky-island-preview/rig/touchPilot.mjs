// Thumb direction is in screen space; the server world uses an isometric grid.
export function stickAxes(dx,dy,r){
 const mag=Math.hypot(dx,dy);if(mag<r*.20)return [0,0];
 const angle=Math.round(Math.atan2(dy,dx)/(Math.PI/4))*Math.PI/4;
 return [Math.round(Math.cos(angle))||0,Math.round(Math.sin(angle))||0];
}
export {gridAxes} from './steering.mjs';
export function groundStep(dir,alternate){return dir.x&&dir.y?(alternate?{x:0,y:dir.y}:{x:dir.x,y:0}):dir;}

const touchPlaySurface='.stage,main>aside,.cave-overlay,.realm-overlay,.snow-island,.island-pocket-menu,.touch-pilot';
const editableControl='input,textarea,select,[contenteditable]:not([contenteditable="false"])';
export function shouldBlockPlayCallout(event,coarse){
 // Older iPad Safari may emit a MouseEvent with no pointerType at all.
 if(event.pointerType!=='touch'&&(!coarse||event.pointerType==='mouse'))return false;
 const target=event.target?.closest?event.target:event.target?.parentElement;
 return !!target?.closest?.(touchPlaySurface)&&!target.closest(editableControl);
}

// Only occupies the two thumb targets. The rest of the canvas stays tappable.
export function mountTouchPilot({scene,move,attack,cancel=()=>{}}){
 const media=matchMedia('(any-pointer: coarse)');
 const root=document.documentElement,menu=document.createElement('button');
 const sidebar=document.querySelector('main > aside');
 const map=document.querySelector('#world');
 if(sidebar)sidebar.id='island-game-menu';
 menu.className='island-pocket-menu';menu.type='button';menu.textContent='Menu';
 menu.setAttribute('aria-expanded','false');if(sidebar)menu.setAttribute('aria-controls',sidebar.id);
 document.body.append(menu);
 function setMenu(open){
  root.classList.toggle('pocket-open',open);
  menu.textContent=open?'← Island':'Menu';
  menu.setAttribute('aria-label',open?'Back to island':'Menu');
  menu.setAttribute('aria-expanded',String(open));
  if(map)map.inert=open;
  if(open&&sidebar)sidebar.scrollTop=0;
  suspend();
  layout();
 }
 menu.onclick=()=>setMenu(!root.classList.contains('pocket-open'));
 const hud=document.createElement('div');hud.className='touch-pilot';hud.hidden=true;
 hud.innerHTML='<button type="button" class="pilot-stick" aria-label="Drag to move"><span aria-hidden="true">✥</span><b>Move</b></button><button type="button" class="pilot-hit" aria-label="Attack a creature">Attack</button>';
 const [stick,hit]=hud.children,knob=stick.firstElementChild;
 let pointer=null,pointerType='',axes=[0,0],owner=null,sceneId=null,timer=0;
 function steer(x,y){if(axes[0]!==x||axes[1]!==y){axes=[x,y];move(x,y);}}
 function stop(){const id=pointer;pointer=null;pointerType='';steer(0,0);knob.style.transform='';
  try{if(id!==null&&stick.hasPointerCapture(id))stick.releasePointerCapture(id);}catch{/* Already cancelled by the browser. */}
 }
 function layout(){
  const active=media.matches&&!document.hidden?scene():null;
  const menuOpen=root.classList.contains('pocket-open');
  if(menuOpen&&active?.coversPocketMenu){setMenu(false);return;}
  const s=menuOpen?null:active;
  if(!s||s.canvas!==owner||s.id!==sceneId){stop();cancel();}
  owner=s?.canvas;sceneId=s?.id;
  if(!s){hud.hidden=true;return;}
  if(hud.parentNode!==owner.parentNode)owner.parentNode.append(hud);
  const box=owner.getBoundingClientRect(),tools=s.tools?.getBoundingClientRect();
  const left=Math.max(box.left,0),right=Math.min(box.right,innerWidth);
  const bottom=Math.min(box.bottom,innerHeight,tools?.height&&tools.top>box.top?tools.top:Infinity);
  hud.hidden=right-left<175||bottom-Math.max(box.top,0)<100;
  if(hud.hidden){stop();return;}
  hud.style.left=left+'px';hud.style.width=(right-left)+'px';hud.style.bottom=(innerHeight-bottom)+'px';
 }
 function track(e){
  if(e.pointerId!==pointer)return;
  const b=stick.getBoundingClientRect(),r=b.width/2,x=e.clientX-b.left-r,y=e.clientY-b.top-b.height/2;
  // A captured thumb can slide beyond the artwork without releasing its direction.
  const factor=Math.min(1,18/(Math.hypot(x,y)||1));
  knob.style.transform='translate('+x*factor+'px,'+y*factor+'px)';steer(...stickAxes(x,y,r));
 }
 stick.onpointerdown=e=>{
  if(!scene()||e.button!==0)return;
  if(pointer!==null){
   // A fresh primary contact means the previous finger is no longer down.
   if(!e.isPrimary)return;
   stop();
  }
  e.preventDefault();pointer=e.pointerId;pointerType=e.pointerType;
  try{stick.setPointerCapture(pointer);}catch{/* Window listeners still track the thumb. */}
  track(e);
 };
 const endPointer=e=>{if(e.pointerId===pointer)stop();};
 const reconcileTouches=e=>{
  // touches includes the other fingers still down, even if Attack was the one released.
  if(pointerType==='touch'&&!Array.from(e.touches).some(t=>stick.contains(t.target)))stop();
 };
 stick.onlostpointercapture=endPointer;
 const gestureEvents=[['pointermove',track],['pointerup',endPointer],['pointercancel',endPointer],['touchend',reconcileTouches],['touchcancel',reconcileTouches]];
 for(const [type,handler] of gestureEvents)window.addEventListener(type,handler,{capture:true,passive:true});
 // Cloud input captures click on window. Use pointerdown for the touch button,
 // and accept detail=0 clicks separately for keyboard / assistive activation.
 hit.onpointerdown=e=>{if(e.button===0&&scene()){e.preventDefault();attack();}};
 hit.onclick=e=>{if(e.detail===0&&scene())attack();};
 // Long presses can also begin a selection or hit a tooltip/icon over the
 // canvas. Keep ordinary tap, scrolling and input handling untouched.
 function suppressTouchMenu(e){
  if(shouldBlockPlayCallout(e,media.matches))e.preventDefault();
 }
 function suspend(){stop();cancel();}
 function reset(){suspend();layout();}
 function schedule(){clearInterval(timer);setMenu(false);if(media.matches)timer=setInterval(layout,140);}
 window.addEventListener('blur',suspend);window.addEventListener('pagehide',suspend);window.addEventListener('resize',layout);
 for(const event of ['contextmenu','selectstart'])document.addEventListener(event,suppressTouchMenu,true);
 document.addEventListener('visibilitychange',reset);media.addEventListener('change',schedule);schedule();
 return ()=>{clearInterval(timer);suspend();for(const [type,handler] of gestureEvents)window.removeEventListener(type,handler,true);media.removeEventListener('change',schedule);window.removeEventListener('blur',suspend);window.removeEventListener('pagehide',suspend);window.removeEventListener('resize',layout);for(const event of ['contextmenu','selectstart'])document.removeEventListener(event,suppressTouchMenu,true);document.removeEventListener('visibilitychange',reset);if(map)map.inert=false;hud.remove();menu.remove();root.classList.remove('pocket-open');};
}
