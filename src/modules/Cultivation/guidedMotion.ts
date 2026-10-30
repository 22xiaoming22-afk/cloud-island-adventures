// Waiting scenes are genuinely still. The authored action sequence owns all
// gestures: never stretch pixels in a face, mouth, ear, paw or tail.
export function guidedMotionSample(x:number,y:number,_time:number,_emotion:number):[number,number]{void _time;void _emotion;return[x,y];}
export const GUIDED_MOTION_VERTEX='attribute vec2 position;void main(){gl_Position=vec4(position,0.,1.);}';
export const GUIDED_MOTION_FRAGMENT='precision mediump float;void main(){gl_FragColor=vec4(0.);}';
export function mountGuidedMotion(root:HTMLElement){
 const scan=()=>{for(const el of root.querySelectorAll<HTMLElement>('.guided-fox-sprite'))el.dataset.motion='still';};
 const observer=new MutationObserver(scan);observer.observe(root,{childList:true,subtree:true});scan();
 return()=>{observer.disconnect();for(const el of root.querySelectorAll<HTMLElement>('.guided-fox-sprite'))delete el.dataset.motion;};
}
